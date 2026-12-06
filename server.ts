import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { eq } from 'drizzle-orm';
import { db } from './src/db/index.ts';
import {
  companies,
  companyProfiles,
  consentPolicies,
  opportunities,
  wtcLocations,
} from './src/db/schema.ts';
import { ensureSeeded } from './src/db/seed.ts';
import {
  NexusRequest,
  requireRole,
  resolveActorContext,
} from './src/middleware/auth.ts';
import {
  getAiExecutionRecordsList,
  getAllCompaniesWithProfiles,
  getAuditLogsList,
  getConsentPoliciesList,
  getEventsList,
  getOpportunitiesList,
  getRelationshipsList,
  getRequirementsList,
  getWtcLocations,
  importAuthorizedCompany,
  writeAiExecutionRecord,
  writeAuditLog,
} from './src/services/nexusRepository.ts';
import { rankComplementaryPartners } from './src/intelligence/complementarity.ts';
import { buildKnowledgeGraph, findExplainablePath } from './src/intelligence/graph.ts';
import { computeDashboardMetrics } from './src/intelligence/metrics.ts';
import {
  validateImportedCompany,
  validateOpportunityStageTransition,
} from './src/intelligence/guardrails.ts';
import {
  analyzeTradeDocument,
  runGroundedTradeResearch,
  runSemanticSearch,
  runTradeIntelligenceRag,
  translateTextsToPersian,
} from './src/services/geminiService.ts';
import {
  DataVisibility,
  OpportunityStage,
  RelationshipVerificationStatus,
} from './src/types/nexus.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '25mb' }));

// Simple per-IP in-memory rate limiter for API protection
const rateHits = new Map<string, { count: number; resetAt: number }>();
app.use('/api', (req, res, next) => {
  const key = req.ip || 'local';
  const now = Date.now();
  const bucket = rateHits.get(key);
  if (!bucket || bucket.resetAt < now) {
    rateHits.set(key, { count: 1, resetAt: now + 60_000 });
    return next();
  }
  bucket.count += 1;
  if (bucket.count > 240) {
    return res.status(429).json({ error: 'Rate limit exceeded. Please retry shortly.' });
  }
  return next();
});

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', service: 'wtc-nexus-api', timestamp: new Date().toISOString() });
});

app.use('/api/v1', resolveActorContext);

// Session / Actor context
app.get('/api/v1/me', async (req: NexusRequest, res: Response) => {
  try {
    await ensureSeeded();
    const locations = await getWtcLocations();
    res.json({
      actor: req.actor,
      locations,
    });
  } catch (err) {
    console.error('Error in /api/v1/me:', err);
    res.status(500).json({ error: 'Failed to load workspace context.' });
  }
});

// MODULE A — Executive Intelligence Dashboard
app.get('/api/v1/dashboard', async (req: NexusRequest, res: Response) => {
  try {
    const actor = req.actor!;
    const industryFilter = typeof req.query.industry === 'string' ? req.query.industry : 'all';
    const marketFilter = typeof req.query.market === 'string' ? req.query.market : 'all';
    const dataScope = typeof req.query.dataScope === 'string' ? req.query.dataScope : 'all';

    const [allCompanies, allOpps, consents, eventsList] = await Promise.all([
      getAllCompaniesWithProfiles(actor.wtcCode, actor.role, true),
      getOpportunitiesList(actor.wtcCode, actor.role),
      getConsentPoliciesList(),
      getEventsList(),
    ]);

    const filteredCompanies = allCompanies.filter((c) => {
      if (industryFilter !== 'all' && c.industry !== industryFilter) return false;
      if (dataScope === 'real_only' && c.isDemoData) return false;
      if (dataScope === 'demo_only' && !c.isDemoData) return false;
      return true;
    });

    const filteredOpps = allOpps.filter((o) => {
      if (industryFilter !== 'all' && o.industry !== industryFilter) return false;
      if (marketFilter !== 'all' && o.geographicMarket !== marketFilter) return false;
      if (dataScope === 'real_only' && o.isDemoData) return false;
      if (dataScope === 'demo_only' && !o.isDemoData) return false;
      return true;
    });

    const metrics = computeDashboardMetrics({
      companies: filteredCompanies,
      opportunities: filteredOpps,
      consents,
      events: eventsList,
      scopeLabel: `${actor.wtcCode} Authorized View`,
    });

    res.json({
      metrics,
      industries: Array.from(new Set(allCompanies.map((c) => c.industry))).sort(),
      markets: Array.from(new Set(allOpps.map((o) => o.geographicMarket))).sort(),
      recentOpportunities: filteredOpps.slice(0, 6),
    });
  } catch (err) {
    console.error('Error in /api/v1/dashboard:', err);
    res.status(500).json({ error: 'Failed to compute dashboard intelligence.' });
  }
});

// MODULE D — Company Intelligence (Global Opportunity Twin)
app.get('/api/v1/companies', async (req: NexusRequest, res: Response) => {
  try {
    const actor = req.actor!;
    const list = await getAllCompaniesWithProfiles(actor.wtcCode, actor.role, true);
    res.json({ companies: list });
  } catch (err) {
    console.error('Error in /api/v1/companies:', err);
    res.status(500).json({ error: 'Failed to load company profiles.' });
  }
});

app.patch(
  '/api/v1/companies/:id/visibility',
  requireRole(['super_admin', 'wtc_director', 'bd_manager']),
  async (req: NexusRequest, res: Response) => {
    try {
      const actor = req.actor!;
      const companyId = String(req.params.id);
      const visibility = req.body?.dataVisibility as DataVisibility;
      if (!['private', 'wtc_only', 'community'].includes(visibility)) {
        return res.status(400).json({ error: 'Invalid dataVisibility value.' });
      }
      const [updated] = await db
        .update(companies)
        .set({ dataVisibility: visibility, updatedAt: new Date() })
        .where(eq(companies.id, companyId))
        .returning();

      if (!updated) return res.status(404).json({ error: 'Company not found.' });

      // Keep profile version history & consent directory sync
      const [prof] = await db
        .select()
        .from(companyProfiles)
        .where(eq(companyProfiles.companyId, companyId))
        .limit(1);
      if (prof) {
        const nextVer = prof.versionNumber + 1;
        await db
          .update(companyProfiles)
          .set({
            versionNumber: nextVer,
            versionHistory: [
              ...prof.versionHistory,
              {
                version: nextVer,
                updatedAt: new Date().toISOString(),
                updatedBy: actor.email,
                changeNote: `Updated company data visibility to "${visibility}".`,
              },
            ],
            updatedAt: new Date(),
          })
          .where(eq(companyProfiles.id, prof.id));
      }

      await writeAuditLog({
        wtcLocationId: actor.wtcLocationId,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: 'COMPANY_VISIBILITY_UPDATED',
        resourceType: 'company',
        resourceId: companyId,
        details: { dataVisibility: visibility },
      });

      res.json({ ok: true, dataVisibility: visibility });
    } catch (err) {
      console.error('Error updating company visibility:', err);
      res.status(500).json({ error: 'Failed to update company visibility.' });
    }
  }
);

// GDPR Data Subject / Company Profile Export
app.get('/api/v1/companies/:id/export', async (req: NexusRequest, res: Response) => {
  try {
    const actor = req.actor!;
    const companyId = String(req.params.id);
    const list = await getAllCompaniesWithProfiles(actor.wtcCode, actor.role, true);
    const company = list.find((c) => c.id === companyId);
    if (!company) {
      return res.status(404).json({ error: 'Company not found or not authorized for your WTC tenant.' });
    }
    const consents = await getConsentPoliciesList();
    const consent = consents.find((c) => c.companyId === companyId) ?? null;

    await writeAuditLog({
      wtcLocationId: actor.wtcLocationId,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'GDPR_DATA_EXPORT',
      resourceType: 'company',
      resourceId: companyId,
      details: { tradeName: company.tradeName },
    });

    res.json({
      exportedAt: new Date().toISOString(),
      exportedBy: actor.email,
      gdprNotice: 'WTC Nexus structured data portability export (GDPR Art. 20).',
      company,
      consentPolicy: consent,
    });
  } catch (err) {
    console.error('Error in GDPR export:', err);
    res.status(500).json({ error: 'Failed to export company data.' });
  }
});

// Admin Import Authorized Real Company Data
app.post(
  '/api/v1/companies/import',
  requireRole(['super_admin', 'wtc_director', 'bd_manager']),
  async (req: NexusRequest, res: Response) => {
    try {
      const actor = req.actor!;
      const validation = validateImportedCompany(req.body);
      if (!validation.valid || !validation.data) {
        return res.status(400).json({ error: validation.errors.join(' ') });
      }
      const wtcCode =
        typeof req.body.wtcCode === 'string' && req.body.wtcCode.trim()
          ? req.body.wtcCode.trim()
          : actor.wtcCode;
      const created = await importAuthorizedCompany(
        validation.data,
        wtcCode,
        actor.email,
        actor.role
      );
      res.status(201).json({ company: created });
    } catch (err) {
      console.error('Error importing company:', err);
      res.status(500).json({ error: 'Failed to import company profile.' });
    }
  }
);

// MODULE B & E — Opportunity Radar + Complementarity Intelligence Engine
app.get('/api/v1/radar', async (req: NexusRequest, res: Response) => {
  try {
    const actor = req.actor!;
    const [opps, reqs, comps] = await Promise.all([
      getOpportunitiesList(actor.wtcCode, actor.role),
      getRequirementsList(),
      getAllCompaniesWithProfiles(actor.wtcCode, actor.role, true),
    ]);
    res.json({
      opportunities: opps,
      requirements: reqs,
      companies: comps,
    });
  } catch (err) {
    console.error('Error in /api/v1/radar:', err);
    res.status(500).json({ error: 'Failed to load Opportunity Radar data.' });
  }
});

app.post('/api/v1/complementarity/analyze', async (req: NexusRequest, res: Response) => {
  try {
    const start = Date.now();
    const actor = req.actor!;
    const leadCompanyId = String(req.body?.leadCompanyId ?? '');
    const targetMarket =
      typeof req.body?.targetMarket === 'string' && req.body.targetMarket.trim()
        ? req.body.targetMarket.trim()
        : undefined;

    const [authorizedCompanies, rels] = await Promise.all([
      getAllCompaniesWithProfiles(actor.wtcCode, actor.role, true),
      getRelationshipsList(),
    ]);

    const lead = authorizedCompanies.find((c) => c.id === leadCompanyId);
    if (!lead) {
      return res.status(404).json({ error: 'Lead company not found in authorized tenant scope.' });
    }

    const matches = rankComplementaryPartners(lead, authorizedCompanies, rels, targetMarket);

    await writeAiExecutionRecord({
      wtcLocationId: actor.wtcLocationId,
      actorEmail: actor.email,
      module: 'complementarity_engine',
      modelUsed: 'deterministic-complementarity-v1',
      promptSummary: `Complementarity analysis for ${lead.tradeName} (market: ${targetMarket ?? 'all'})`,
      citedRecordIds: [lead.id, ...matches.slice(0, 5).map((m) => m.candidateCompanyId)],
      guardrailStatus: 'passed',
      latencyMs: Date.now() - start,
    });

    res.json({
      leadCompany: lead,
      targetMarket: targetMarket ?? 'All target markets',
      matches,
      methodologyNote:
        'Composite index (0–100) reflects weighted capability complementarity, reciprocal demand, geographic fit, and evidence quality. It is NOT a statistically calibrated probability of commercial closing.',
    });
  } catch (err) {
    console.error('Error in complementarity analysis:', err);
    res.status(500).json({ error: 'Failed to run complementarity analysis.' });
  }
});

// Create a new Opportunity from a Complementarity Match (End-to-End Scenario support)
app.post(
  '/api/v1/opportunities',
  requireRole(['super_admin', 'wtc_director', 'bd_manager', 'analyst']),
  async (req: NexusRequest, res: Response) => {
    try {
      const actor = req.actor!;
      const {
        leadCompanyId,
        counterpartyCompanyId,
        title,
        description,
        businessNeed,
        collaborationType,
        geographicMarket,
        classification,
        confidenceLevel,
        supportingEvidence,
        missingInformation,
        potentialRisks,
        recommendedNextAction,
      } = req.body ?? {};

      if (!leadCompanyId || !title || !businessNeed) {
        return res.status(400).json({ error: 'leadCompanyId, title, and businessNeed are required.' });
      }

      const authorizedCompanies = await getAllCompaniesWithProfiles(actor.wtcCode, actor.role, true);
      const lead = authorizedCompanies.find((c) => c.id === leadCompanyId);
      const counter = counterpartyCompanyId
        ? authorizedCompanies.find((c) => c.id === counterpartyCompanyId)
        : null;
      if (!lead) {
        return res.status(404).json({ error: 'Lead company not found.' });
      }

      const [loc] = await db
        .select()
        .from(wtcLocations)
        .where(eq(wtcLocations.code, actor.wtcCode))
        .limit(1);

      const code = `OPP-${actor.wtcCode.replace('WTC-', '')}-${Math.floor(100 + Math.random() * 899)}`;
      const nowIso = new Date().toISOString();

      const [created] = await db
        .insert(opportunities)
        .values({
          code,
          wtcLocationId: loc?.id ?? lead.wtcLocationId,
          title: String(title).slice(0, 180),
          description: String(description || businessNeed),
          leadCompanyId: lead.id,
          counterpartyCompanyId: counter?.id ?? null,
          stakeholders: [
            {
              name: `${lead.tradeName} Export Lead`,
              role: 'Lead Company Representative',
              companyName: lead.tradeName,
              verified: lead.verificationStatus === 'verified',
            },
            ...(counter
              ? [
                  {
                    name: `${counter.tradeName} Partner Lead`,
                    role: 'Counterparty Representative',
                    companyName: counter.tradeName,
                    verified: counter.verificationStatus === 'verified',
                  },
                ]
              : []),
          ],
          businessNeed: String(businessNeed),
          collaborationType: String(collaborationType || 'Distribution Partnership'),
          industry: lead.industry,
          geographicMarket: String(geographicMarket || counter?.country || 'Germany'),
          classification:
            classification === 'confirmed_requirement' || classification === 'evidence_supported'
              ? classification
              : 'ai_hypothesis',
          stage: 'identified',
          ownerName: actor.fullName,
          confidenceLevel: Math.max(20, Math.min(99, Number(confidenceLevel) || 75)),
          evidenceFreshness: 'fresh_30d',
          supportingEvidence: Array.isArray(supportingEvidence) ? supportingEvidence : [],
          missingInformation: Array.isArray(missingInformation) ? missingInformation : [],
          potentialRisks: Array.isArray(potentialRisks)
            ? potentialRisks
            : ['Commercial terms and exclusivity scope require human verification.'],
          recommendedNextAction: String(
            recommendedNextAction ||
              'Review supporting evidence, verify missing information, and request WTC Director approval for introduction.'
          ),
          humanReviewStatus: 'pending_review',
          proposedIntroduction: null,
          meetings: [],
          tasks: [
            {
              id: `tsk-${Date.now()}`,
              title: 'Validate partner documentation and request introduction approval',
              assignee: actor.fullName,
              dueDate: new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 10),
              done: false,
            },
          ],
          communications: [],
          recordedOutcome: null,
          assessmentHistory: [
            {
              timestamp: nowIso,
              actor: actor.email,
              stage: 'identified',
              note: 'Opportunity created from Complementarity Intelligence Engine.',
            },
          ],
          isDemoData: lead.isDemoData || Boolean(counter?.isDemoData),
        })
        .returning();

      await writeAuditLog({
        wtcLocationId: actor.wtcLocationId,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: 'OPPORTUNITY_CREATED',
        resourceType: 'opportunity',
        resourceId: created.id,
        details: { code: created.code, title: created.title },
      });

      const list = await getOpportunitiesList(actor.wtcCode, actor.role);
      res.status(201).json({ opportunity: list.find((o) => o.id === created.id) });
    } catch (err) {
      console.error('Error creating opportunity:', err);
      res.status(500).json({ error: 'Failed to create opportunity.' });
    }
  }
);

// MODULE G — Opportunity Execution Workspace Endpoints
app.get('/api/v1/opportunities', async (req: NexusRequest, res: Response) => {
  try {
    const actor = req.actor!;
    const list = await getOpportunitiesList(actor.wtcCode, actor.role);
    res.json({ opportunities: list });
  } catch (err) {
    console.error('Error fetching opportunities:', err);
    res.status(500).json({ error: 'Failed to load opportunities.' });
  }
});

// Generate Proposed Introduction (requires Human Approval before sending)
app.post(
  '/api/v1/opportunities/:id/propose-introduction',
  requireRole(['super_admin', 'wtc_director', 'bd_manager', 'analyst']),
  async (req: NexusRequest, res: Response) => {
    try {
      const actor = req.actor!;
      const oppId = String(req.params.id);
      const list = await getOpportunitiesList(actor.wtcCode, actor.role);
      const opp = list.find((o) => o.id === oppId);
      if (!opp) return res.status(404).json({ error: 'Opportunity not found.' });

      const subject = `Authorized WTC Bilateral Introduction: ${opp.leadCompanyName} × ${opp.counterpartyCompanyName ?? 'Partner'} (${opp.geographicMarket})`;
      const draftMessage = `Dear Executive Teams,\n\nUnder the bilateral trade facilitation protocol of ${opp.wtcCode ?? 'WTC Barcelona'}, we are proposing an executive introduction between ${opp.leadCompanyName} and ${opp.counterpartyCompanyName ?? 'your organization'}.\n\nDocumented Commercial Rationale:\n${opp.businessNeed}\n\nProposed Collaboration Model: ${opp.collaborationType}\nKey Verification Items Ahead of First Call:\n${opp.missingInformation.map((m, i) => `${i + 1}. ${m}`).join('\n') || 'Standard bilateral NDA and technical datasheet exchange.'}\n\nNote: This draft awaits explicit WTC human authorization before any external transmission.`;

      const proposedIntroduction = {
        subject,
        draftMessage,
        rationale: opp.businessNeed,
        requiresApproval: true,
        approvedBy: null,
        approvedAt: null,
        sentAt: null,
      };

      const nowIso = new Date().toISOString();
      await db
        .update(opportunities)
        .set({
          proposedIntroduction,
          stage: opp.stage === 'identified' || opp.stage === 'under_review' ? 'validated' : opp.stage,
          assessmentHistory: [
            ...opp.assessmentHistory,
            {
              timestamp: nowIso,
              actor: actor.email,
              stage: opp.stage,
              note: 'Generated proposed bilateral introduction draft (awaiting mandatory human approval).',
            },
          ],
          updatedAt: new Date(),
        })
        .where(eq(opportunities.id, oppId));

      await writeAuditLog({
        wtcLocationId: actor.wtcLocationId,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: 'INTRODUCTION_DRAFT_PROPOSED',
        resourceType: 'opportunity',
        resourceId: oppId,
        details: { code: opp.code, requiresApproval: true },
      });

      const refreshed = await getOpportunitiesList(actor.wtcCode, actor.role);
      res.json({ opportunity: refreshed.find((o) => o.id === oppId) });
    } catch (err) {
      console.error('Error proposing introduction:', err);
      res.status(500).json({ error: 'Failed to generate proposed introduction.' });
    }
  }
);

// Mandatory Human Approval Gate for Introduction
app.post(
  '/api/v1/opportunities/:id/approve-introduction',
  requireRole(['super_admin', 'wtc_director', 'bd_manager']),
  async (req: NexusRequest, res: Response) => {
    try {
      const actor = req.actor!;
      const oppId = String(req.params.id);
      const list = await getOpportunitiesList(actor.wtcCode, actor.role);
      const opp = list.find((o) => o.id === oppId);
      if (!opp) return res.status(404).json({ error: 'Opportunity not found.' });
      if (!opp.proposedIntroduction) {
        return res.status(400).json({
          error: 'No proposed introduction draft exists yet. Generate a proposed introduction first.',
        });
      }

      const nowIso = new Date().toISOString();
      const updatedIntro = {
        ...opp.proposedIntroduction,
        approvedBy: actor.fullName,
        approvedAt: nowIso,
        sentAt: req.body?.initiateOutreach ? nowIso : opp.proposedIntroduction.sentAt,
      };

      const nextStage: OpportunityStage = req.body?.initiateOutreach
        ? 'introduction_initiated'
        : 'approved_for_introduction';

      const nextComms = req.body?.initiateOutreach
        ? [
            ...opp.communications,
            {
              id: `com-${Date.now()}`,
              channel: 'Authorized WTC Bilateral Email',
              summary: `Human-approved bilateral introduction dispatched for ${opp.leadCompanyName} × ${opp.counterpartyCompanyName ?? 'Partner'}.`,
              authorizedBy: actor.fullName,
              timestamp: nowIso,
            },
          ]
        : opp.communications;

      await db
        .update(opportunities)
        .set({
          humanReviewStatus: 'approved',
          reviewedBy: actor.fullName,
          reviewedAt: new Date(),
          proposedIntroduction: updatedIntro,
          stage: nextStage,
          communications: nextComms,
          assessmentHistory: [
            ...opp.assessmentHistory,
            {
              timestamp: nowIso,
              actor: actor.email,
              stage: nextStage,
              note: req.body?.initiateOutreach
                ? `Introduction explicitly approved and initiated by ${actor.fullName}.`
                : `Introduction explicitly approved by ${actor.fullName} (human gate satisfied).`,
            },
          ],
          updatedAt: new Date(),
        })
        .where(eq(opportunities.id, oppId));

      await writeAuditLog({
        wtcLocationId: actor.wtcLocationId,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: 'HUMAN_INTRODUCTION_APPROVED',
        resourceType: 'opportunity',
        resourceId: oppId,
        details: { code: opp.code, nextStage, initiateOutreach: Boolean(req.body?.initiateOutreach) },
      });

      const refreshed = await getOpportunitiesList(actor.wtcCode, actor.role);
      res.json({ opportunity: refreshed.find((o) => o.id === oppId) });
    } catch (err) {
      console.error('Error approving introduction:', err);
      res.status(500).json({ error: 'Failed to approve introduction.' });
    }
  }
);

// Transition Opportunity Stage (enforcing Human Approval Gate!)
app.patch(
  '/api/v1/opportunities/:id/stage',
  requireRole(['super_admin', 'wtc_director', 'bd_manager', 'analyst']),
  async (req: NexusRequest, res: Response) => {
    try {
      const actor = req.actor!;
      const oppId = String(req.params.id);
      const targetStage = String(req.body?.stage ?? '') as OpportunityStage;
      const note = typeof req.body?.note === 'string' ? req.body.note.trim() : '';

      const list = await getOpportunitiesList(actor.wtcCode, actor.role);
      const opp = list.find((o) => o.id === oppId);
      if (!opp) return res.status(404).json({ error: 'Opportunity not found.' });

      const check = validateOpportunityStageTransition(opp, targetStage, actor.role);
      if (!check.allowed) {
        return res.status(400).json({ error: check.reason });
      }

      const nowIso = new Date().toISOString();
      await db
        .update(opportunities)
        .set({
          stage: targetStage,
          assessmentHistory: [
            ...opp.assessmentHistory,
            {
              timestamp: nowIso,
              actor: actor.email,
              stage: targetStage,
              note: note || `Transitioned stage from ${opp.stage} to ${targetStage}.`,
            },
          ],
          updatedAt: new Date(),
        })
        .where(eq(opportunities.id, oppId));

      await writeAuditLog({
        wtcLocationId: actor.wtcLocationId,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: 'OPPORTUNITY_STAGE_UPDATED',
        resourceType: 'opportunity',
        resourceId: oppId,
        details: { code: opp.code, from: opp.stage, to: targetStage },
      });

      const refreshed = await getOpportunitiesList(actor.wtcCode, actor.role);
      res.json({ opportunity: refreshed.find((o) => o.id === oppId) });
    } catch (err) {
      console.error('Error updating opportunity stage:', err);
      res.status(500).json({ error: 'Failed to update opportunity stage.' });
    }
  }
);

// Schedule a Meeting on an Opportunity
app.post(
  '/api/v1/opportunities/:id/meetings',
  requireRole(['super_admin', 'wtc_director', 'bd_manager']),
  async (req: NexusRequest, res: Response) => {
    try {
      const actor = req.actor!;
      const oppId = String(req.params.id);
      const { title, scheduledFor, participants, notes } = req.body ?? {};
      if (!title || !scheduledFor) {
        return res.status(400).json({ error: 'Meeting title and scheduledFor date are required.' });
      }

      const list = await getOpportunitiesList(actor.wtcCode, actor.role);
      const opp = list.find((o) => o.id === oppId);
      if (!opp) return res.status(404).json({ error: 'Opportunity not found.' });

      const check = validateOpportunityStageTransition(opp, 'meeting_scheduled', actor.role);
      if (!check.allowed) {
        return res.status(400).json({ error: check.reason });
      }

      const newMeeting = {
        id: `mtg-${Date.now()}`,
        title: String(title).trim(),
        scheduledFor: String(scheduledFor),
        participants: Array.isArray(participants)
          ? participants.map(String)
          : String(participants || `${opp.leadCompanyName}, ${opp.counterpartyCompanyName ?? 'Partner'}`)
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean),
        status: 'scheduled',
        notes: String(notes || 'Facilitated bilateral commercial scoping meeting.'),
      };

      const nextStage: OpportunityStage =
        ['negotiation', 'commercial_outcome', 'closed_won'].includes(opp.stage)
          ? opp.stage
          : 'meeting_scheduled';

      await db
        .update(opportunities)
        .set({
          stage: nextStage,
          meetings: [...opp.meetings, newMeeting],
          assessmentHistory: [
            ...opp.assessmentHistory,
            {
              timestamp: new Date().toISOString(),
              actor: actor.email,
              stage: nextStage,
              note: `Scheduled meeting: ${newMeeting.title}`,
            },
          ],
          updatedAt: new Date(),
        })
        .where(eq(opportunities.id, oppId));

      await writeAuditLog({
        wtcLocationId: actor.wtcLocationId,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: 'MEETING_SCHEDULED',
        resourceType: 'opportunity',
        resourceId: oppId,
        details: { code: opp.code, meetingTitle: newMeeting.title },
      });

      const refreshed = await getOpportunitiesList(actor.wtcCode, actor.role);
      res.status(201).json({ opportunity: refreshed.find((o) => o.id === oppId) });
    } catch (err) {
      console.error('Error scheduling meeting:', err);
      res.status(500).json({ error: 'Failed to schedule meeting.' });
    }
  }
);

// Record Commercial Outcome (Updates Executive Dashboard live!)
app.post(
  '/api/v1/opportunities/:id/outcome',
  requireRole(['super_admin', 'wtc_director', 'bd_manager']),
  async (req: NexusRequest, res: Response) => {
    try {
      const actor = req.actor!;
      const oppId = String(req.params.id);
      const { status, summary, estimatedValueEur, isEstimate, lessonsLearned } = req.body ?? {};

      if (!summary || String(summary).trim().length < 5) {
        return res.status(400).json({ error: 'Outcome summary is required (min 5 characters).' });
      }
      const normalizedStatus = status === 'lost' ? 'lost' : 'won';
      const targetStage: OpportunityStage = normalizedStatus === 'won' ? 'closed_won' : 'closed_lost';

      const list = await getOpportunitiesList(actor.wtcCode, actor.role);
      const opp = list.find((o) => o.id === oppId);
      if (!opp) return res.status(404).json({ error: 'Opportunity not found.' });

      const check = validateOpportunityStageTransition(opp, targetStage, actor.role);
      if (!check.allowed) {
        return res.status(400).json({ error: check.reason });
      }

      const nowIso = new Date().toISOString();
      const numericVal =
        estimatedValueEur !== null && estimatedValueEur !== undefined && estimatedValueEur !== ''
          ? Number(estimatedValueEur)
          : null;

      const recordedOutcome = {
        status: normalizedStatus as 'won' | 'lost',
        summary: String(summary).trim(),
        estimatedValueEur: numericVal !== null && !Number.isNaN(numericVal) ? numericVal : null,
        isEstimate: Boolean(isEstimate),
        recordedBy: actor.fullName,
        recordedAt: nowIso,
        lessonsLearned: String(lessonsLearned || 'Recorded in WTC Nexus institutional memory.').trim(),
      };

      await db
        .update(opportunities)
        .set({
          stage: targetStage,
          recordedOutcome,
          assessmentHistory: [
            ...opp.assessmentHistory,
            {
              timestamp: nowIso,
              actor: actor.email,
              stage: targetStage,
              note: `Recorded commercial outcome (${normalizedStatus}): ${recordedOutcome.summary}`,
            },
          ],
          updatedAt: new Date(),
        })
        .where(eq(opportunities.id, oppId));

      await writeAuditLog({
        wtcLocationId: actor.wtcLocationId,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: 'COMMERCIAL_OUTCOME_RECORDED',
        resourceType: 'opportunity',
        resourceId: oppId,
        details: {
          code: opp.code,
          status: normalizedStatus,
          estimatedValueEur: recordedOutcome.estimatedValueEur,
          isEstimate: recordedOutcome.isEstimate,
        },
      });

      const refreshed = await getOpportunitiesList(actor.wtcCode, actor.role);
      res.json({ opportunity: refreshed.find((o) => o.id === oppId) });
    } catch (err) {
      console.error('Error recording outcome:', err);
      res.status(500).json({ error: 'Failed to record commercial outcome.' });
    }
  }
);

// MODULE C — Global Relationship Graph & Pathfinding
app.get('/api/v1/graph', async (req: NexusRequest, res: Response) => {
  try {
    const actor = req.actor!;
    const verificationFilter =
      typeof req.query.verification === 'string'
        ? (req.query.verification as RelationshipVerificationStatus | 'all')
        : 'all';

    const [locations, authorizedCompanies, rels] = await Promise.all([
      getWtcLocations(),
      getAllCompaniesWithProfiles(actor.wtcCode, actor.role, true),
      getRelationshipsList(),
    ]);

    const authorizedCompanyIds = new Set(authorizedCompanies.map((c) => c.id));
    const filteredRels = rels.filter((r) => {
      if (r.sourceEntityType === 'company' && !authorizedCompanyIds.has(r.sourceEntityId)) return false;
      if (r.targetEntityType === 'company' && !authorizedCompanyIds.has(r.targetEntityId)) return false;
      return true;
    });

    const graph = buildKnowledgeGraph(locations, authorizedCompanies, filteredRels, verificationFilter);
    res.json({ graph });
  } catch (err) {
    console.error('Error building graph:', err);
    res.status(500).json({ error: 'Failed to build relationship graph.' });
  }
});

app.post('/api/v1/graph/path', async (req: NexusRequest, res: Response) => {
  try {
    const actor = req.actor!;
    const startNodeId = String(req.body?.startNodeId ?? '');
    const endNodeId = String(req.body?.endNodeId ?? '');
    const verifiedOnly = Boolean(req.body?.verifiedOnly);

    const [locations, authorizedCompanies, rels] = await Promise.all([
      getWtcLocations(),
      getAllCompaniesWithProfiles(actor.wtcCode, actor.role, true),
      getRelationshipsList(),
    ]);

    const authorizedCompanyIds = new Set(authorizedCompanies.map((c) => c.id));
    const filteredRels = rels.filter((r) => {
      if (r.sourceEntityType === 'company' && !authorizedCompanyIds.has(r.sourceEntityId)) return false;
      if (r.targetEntityType === 'company' && !authorizedCompanyIds.has(r.targetEntityId)) return false;
      return true;
    });

    const graph = buildKnowledgeGraph(locations, authorizedCompanies, filteredRels, 'all');
    const result = findExplainablePath(graph, startNodeId, endNodeId, verifiedOnly);
    res.json({ path: result });
  } catch (err) {
    console.error('Error computing graph path:', err);
    res.status(500).json({ error: 'Failed to compute relationship path.' });
  }
});

// MODULE F — Trade Intelligence Assistant (Server-side Gemini RAG)
app.post('/api/v1/assistant/query', async (req: NexusRequest, res: Response) => {
  try {
    const actor = req.actor!;
    const question = String(req.body?.question ?? '').trim();
    const language = typeof req.body?.language === 'string' ? req.body.language : 'en';

    if (question.length < 3) {
      return res.status(400).json({ error: 'Please enter a valid trade intelligence question.' });
    }

    const [authorizedCompanies, authorizedOpportunities, rels] = await Promise.all([
      getAllCompaniesWithProfiles(actor.wtcCode, actor.role, true),
      getOpportunitiesList(actor.wtcCode, actor.role),
      getRelationshipsList(),
    ]);

    const authorizedCompanyIds = new Set(authorizedCompanies.map((c) => c.id));
    const authorizedRelationships = rels.filter((r) => {
      if (r.sourceEntityType === 'company' && !authorizedCompanyIds.has(r.sourceEntityId)) return false;
      if (r.targetEntityType === 'company' && !authorizedCompanyIds.has(r.targetEntityId)) return false;
      return true;
    });

    const ragResult = await runTradeIntelligenceRag({
      question,
      language,
      actorWtcCode: actor.wtcCode,
      actorRole: actor.role,
      authorizedCompanies,
      authorizedOpportunities,
      authorizedRelationships,
    });

    await writeAiExecutionRecord({
      wtcLocationId: actor.wtcLocationId,
      actorEmail: actor.email,
      module: 'assistant_rag',
      modelUsed: ragResult.modelUsed,
      promptSummary: question.slice(0, 140),
      citedRecordIds: ragResult.citations.map((c) => c.recordId),
      guardrailStatus: ragResult.guardrailStatus,
      latencyMs: ragResult.latencyMs,
    });

    res.json(ragResult);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Assistant query failed.';
    console.error('Error in Trade Intelligence Assistant:', err);
    res.status(502).json({ error: message });
  }
});

// Live Persian Translation Endpoint (Gemini-backed with server cache for any dynamic/imported records)
app.post('/api/v1/translate', async (req: NexusRequest, res: Response) => {
  try {
    const texts = Array.isArray(req.body?.texts)
      ? req.body.texts.filter((x: unknown): x is string => typeof x === 'string')
      : [];
    const targetLanguage = String(req.body?.targetLanguage ?? 'fa');
    if (targetLanguage !== 'fa' || texts.length === 0) {
      return res.json({ translations: {} });
    }
    const translations = await translateTextsToPersian(texts);
    res.json({ translations });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Translation service temporarily busy.';
    console.warn('Transient fallback in /api/v1/translate:', message);
    res.status(200).json({ translations: {}, degraded: true });
  }
});

// Document & File Analyzer (PDF, DOCX, XLSX, PPTX, CSV, TXT, images via gemini-4-hydrogen)
app.post('/api/v1/documents/analyze', async (req: NexusRequest, res: Response) => {
  try {
    const actor = req.actor!;
    const fileName = String(req.body?.fileName ?? 'document').slice(0, 180);
    const mimeType = String(req.body?.mimeType ?? '').trim();
    const base64Data = String(req.body?.base64Data ?? '').trim();
    const question = typeof req.body?.question === 'string' ? req.body.question : undefined;
    const language = typeof req.body?.language === 'string' ? req.body.language : 'en';

    if (!mimeType || !base64Data) {
      return res.status(400).json({ error: 'fileName, mimeType, and base64Data are required.' });
    }

    const analysis = await analyzeTradeDocument({
      fileName,
      mimeType,
      base64Data,
      question,
      language,
    });

    await writeAiExecutionRecord({
      wtcLocationId: actor.wtcLocationId,
      actorEmail: actor.email,
      module: 'document_analyzer',
      modelUsed: analysis.modelUsed,
      promptSummary: `Doc analysis: ${fileName} (${mimeType})`,
      citedRecordIds: [fileName],
      guardrailStatus: 'passed',
      latencyMs: analysis.latencyMs,
    });

    res.json(analysis);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Document analysis failed.';
    console.error('Error in /api/v1/documents/analyze:', err);
    res.status(502).json({ error: message });
  }
});

// Smart Semantic & Multimodal Search (gemini-embedding-2 + cosine similarity)
app.post('/api/v1/search/semantic', async (req: NexusRequest, res: Response) => {
  try {
    const actor = req.actor!;
    const query = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
    const imageBase64 = typeof req.body?.imageBase64 === 'string' ? req.body.imageBase64 : undefined;
    const imageMimeType = typeof req.body?.imageMimeType === 'string' ? req.body.imageMimeType : undefined;
    const language = typeof req.body?.language === 'string' ? req.body.language : 'en';

    if (!query && !imageBase64) {
      return res.status(400).json({ error: 'Provide a search query or an image for semantic matching.' });
    }

    const [authorizedCompanies, authorizedOpportunities] = await Promise.all([
      getAllCompaniesWithProfiles(actor.wtcCode, actor.role, true),
      getOpportunitiesList(actor.wtcCode, actor.role),
    ]);

    const result = await runSemanticSearch({
      query,
      imageBase64,
      imageMimeType,
      authorizedCompanies,
      authorizedOpportunities,
      language,
    });

    await writeAiExecutionRecord({
      wtcLocationId: actor.wtcLocationId,
      actorEmail: actor.email,
      module: 'semantic_search',
      modelUsed: result.modelUsed,
      promptSummary: `Semantic search (${result.multimodal ? 'multimodal' : 'text'}): ${result.query.slice(0, 100)}`,
      citedRecordIds: result.results.slice(0, 5).map((r) => r.code ?? r.id),
      guardrailStatus: 'passed',
      latencyMs: result.latencyMs,
    });

    res.json(result);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Semantic search failed.';
    console.error('Error in /api/v1/search/semantic:', err);
    res.status(502).json({ error: message });
  }
});

// Web-Grounded Trade Research (gemini-4-hydrogen + Google Search grounding)
app.post('/api/v1/research/grounded', async (req: NexusRequest, res: Response) => {
  try {
    const actor = req.actor!;
    const topic = String(req.body?.topic ?? '').trim();
    const language = typeof req.body?.language === 'string' ? req.body.language : 'en';

    if (topic.length < 4) {
      return res.status(400).json({ error: 'Please provide a trade research topic (min 4 characters).' });
    }

    const result = await runGroundedTradeResearch({
      topic,
      language,
      wtcCode: actor.wtcCode,
    });

    await writeAiExecutionRecord({
      wtcLocationId: actor.wtcLocationId,
      actorEmail: actor.email,
      module: 'grounded_trade_research',
      modelUsed: result.modelUsed,
      promptSummary: `Grounded research: ${topic.slice(0, 120)}`,
      citedRecordIds: result.sources.slice(0, 5).map((s) => s.uri),
      guardrailStatus: 'passed',
      latencyMs: result.latencyMs,
    });

    res.json(result);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Grounded trade research failed.';
    console.error('Error in /api/v1/research/grounded:', err);
    res.status(502).json({ error: message });
  }
});

// MODULE H & Events & Admin Endpoints
app.get('/api/v1/events', async (_req: NexusRequest, res: Response) => {
  try {
    const [eventsList, comps] = await Promise.all([
      getEventsList(),
      getAllCompaniesWithProfiles('WTC-BCN', 'super_admin', false),
    ]);
    res.json({ events: eventsList, companies: comps });
  } catch (err) {
    console.error('Error loading events:', err);
    res.status(500).json({ error: 'Failed to load WTC events.' });
  }
});

app.get('/api/v1/governance', async (_req: NexusRequest, res: Response) => {
  try {
    const [locations, consents, logs, aiLogs] = await Promise.all([
      getWtcLocations(),
      getConsentPoliciesList(),
      getAuditLogsList(),
      getAiExecutionRecordsList(),
    ]);
    res.json({
      locations,
      consents,
      auditLogs: logs,
      aiExecutionRecords: aiLogs,
    });
  } catch (err) {
    console.error('Error loading governance data:', err);
    res.status(500).json({ error: 'Failed to load governance records.' });
  }
});

app.patch(
  '/api/v1/governance/consents/:id',
  requireRole(['super_admin', 'wtc_director']),
  async (req: NexusRequest, res: Response) => {
    try {
      const actor = req.actor!;
      const consentId = String(req.params.id);
      const allowCrossWtcSharing = Boolean(req.body?.allowCrossWtcSharing);
      const allowCommunityDirectory = Boolean(req.body?.allowCommunityDirectory);

      const [updated] = await db
        .update(consentPolicies)
        .set({
          allowCrossWtcSharing,
          allowCommunityDirectory,
          lastReviewedAt: new Date(),
          updatedBy: actor.email,
        })
        .where(eq(consentPolicies.id, consentId))
        .returning();

      if (!updated) return res.status(404).json({ error: 'Consent policy not found.' });

      await writeAuditLog({
        wtcLocationId: actor.wtcLocationId,
        actorEmail: actor.email,
        actorRole: actor.role,
        action: 'GDPR_CONSENT_UPDATED',
        resourceType: 'consent_policy',
        resourceId: consentId,
        details: { allowCrossWtcSharing, allowCommunityDirectory },
      });

      res.json({ ok: true, consent: updated });
    } catch (err) {
      console.error('Error updating consent policy:', err);
      res.status(500).json({ error: 'Failed to update GDPR consent policy.' });
    }
  }
);

async function startServer() {
  const PORT = 3000;
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`WTC Nexus Enterprise Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
