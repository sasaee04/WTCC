import { desc, eq, isNull } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  aiExecutionRecords,
  auditLogs,
  businessRequirements,
  companies,
  companyProfiles,
  consentPolicies,
  events,
  opportunities,
  relationships,
  wtcLocations,
} from '../db/schema.ts';
import { ensureSeeded } from '../db/seed.ts';
import {
  AiExecutionRecordDTO,
  AuditLogDTO,
  BusinessRequirementDTO,
  CompanyDTO,
  ConsentPolicyDTO,
  EventDTO,
  OpportunityDTO,
  OpportunityStage,
  RelationshipDTO,
  UserRole,
  WtcLocationDTO,
} from '../types/nexus.ts';
import { canAccessCompany, ImportedCompanyPayload } from '../intelligence/guardrails.ts';

export async function getWtcLocations(): Promise<WtcLocationDTO[]> {
  try {
    await ensureSeeded();
    const rows = await db.select().from(wtcLocations);
    return rows.map((r) => ({
      id: r.id,
      code: r.code,
      name: r.name,
      city: r.city,
      country: r.country,
      region: r.region,
      defaultLanguage: r.defaultLanguage,
      regulatoryFramework: r.regulatoryFramework,
      crossWtcSharingPolicy: r.crossWtcSharingPolicy,
      isDemoData: r.isDemoData,
    }));
  } catch (error) {
    console.error('Database query failed (getWtcLocations):', error);
    throw new Error('Failed to load WTC locations from database.', { cause: error });
  }
}

export async function getAllCompaniesWithProfiles(
  actorWtcCode: string,
  actorRole: UserRole,
  enforceTenantIsolation = true
): Promise<CompanyDTO[]> {
  try {
    await ensureSeeded();
    const [locs, compRows, profRows, consentRows] = await Promise.all([
      db.select().from(wtcLocations),
      db.select().from(companies).where(isNull(companies.deletedAt)),
      db.select().from(companyProfiles),
      db.select().from(consentPolicies),
    ]);

    const locMap = new Map(locs.map((l) => [l.id, l]));
    const profMap = new Map(profRows.map((p) => [p.companyId, p]));
    const consentMap = new Map(
      consentRows.map((c) => [
        c.companyId,
        {
          id: c.id,
          companyId: c.companyId,
          wtcLocationId: c.wtcLocationId,
          lawfulBasis: c.lawfulBasis,
          allowWtcPersonnel: c.allowWtcPersonnel,
          allowCommunityDirectory: c.allowCommunityDirectory,
          allowCrossWtcSharing: c.allowCrossWtcSharing,
          allowedWtcCodes: c.allowedWtcCodes,
          retentionDays: c.retentionDays,
          lastReviewedAt: c.lastReviewedAt.toISOString(),
          updatedBy: c.updatedBy,
          isDemoData: c.isDemoData,
        } satisfies ConsentPolicyDTO,
      ])
    );

    const mapped: CompanyDTO[] = compRows.map((c) => {
      const loc = locMap.get(c.wtcLocationId);
      const prof = profMap.get(c.id);
      return {
        id: c.id,
        wtcLocationId: c.wtcLocationId,
        wtcCode: loc?.code ?? 'WTC',
        wtcName: loc?.name ?? 'WTC',
        legalName: c.legalName,
        tradeName: c.tradeName,
        registrationNumber: c.registrationNumber,
        website: c.website,
        country: c.country,
        city: c.city,
        industry: c.industry,
        subIndustry: c.subIndustry,
        employeeBand: c.employeeBand,
        foundedYear: c.foundedYear,
        verificationStatus: c.verificationStatus as CompanyDTO['verificationStatus'],
        profileCompleteness: c.profileCompleteness,
        lastVerifiedAt: c.lastVerifiedAt ? c.lastVerifiedAt.toISOString() : null,
        dataVisibility: c.dataVisibility as CompanyDTO['dataVisibility'],
        isDemoData: c.isDemoData,
        isActive: c.isActive,
        profile: prof
          ? {
              id: prof.id,
              companyId: prof.companyId,
              summaryEn: prof.summaryEn,
              summaryEs: prof.summaryEs,
              summaryCa: prof.summaryCa,
              productsServices: prof.productsServices,
              coreCapabilities: prof.coreCapabilities,
              productionCapacity: prof.productionCapacity,
              geographicPresence: prof.geographicPresence,
              targetMarkets: prof.targetMarkets,
              exportInterests: prof.exportInterests,
              importInterests: prof.importInterests,
              bdObjectives: prof.bdObjectives,
              requiredCapabilities: prof.requiredCapabilities,
              preferredPartnershipTypes: prof.preferredPartnershipTypes,
              businessConstraints: prof.businessConstraints,
              fieldPrivacy: prof.fieldPrivacy,
              dataSources: prof.dataSources,
              versionNumber: prof.versionNumber,
              versionHistory: prof.versionHistory,
              updatedAt: prof.updatedAt.toISOString(),
            }
          : undefined,
      };
    });

    if (!enforceTenantIsolation) return mapped;
    return mapped.filter((comp) =>
      canAccessCompany(comp, consentMap.get(comp.id), actorWtcCode, actorRole)
    );
  } catch (error) {
    console.error('Database query failed (getAllCompaniesWithProfiles):', error);
    throw new Error('Failed to load company profiles from database.', { cause: error });
  }
}

export async function getOpportunitiesList(
  actorWtcCode: string,
  actorRole: UserRole
): Promise<OpportunityDTO[]> {
  try {
    await ensureSeeded();
    const [locs, compRows, oppRows] = await Promise.all([
      db.select().from(wtcLocations),
      db.select().from(companies),
      db.select().from(opportunities).where(isNull(opportunities.deletedAt)).orderBy(desc(opportunities.updatedAt)),
    ]);

    const locMap = new Map(locs.map((l) => [l.id, l]));
    const compMap = new Map(compRows.map((c) => [c.id, c]));

    return oppRows
      .map((o) => {
        const loc = locMap.get(o.wtcLocationId);
        const lead = compMap.get(o.leadCompanyId);
        const counter = o.counterpartyCompanyId ? compMap.get(o.counterpartyCompanyId) : null;
        return {
          id: o.id,
          code: o.code,
          wtcLocationId: o.wtcLocationId,
          wtcCode: loc?.code ?? 'WTC-BCN',
          title: o.title,
          description: o.description,
          leadCompanyId: o.leadCompanyId,
          leadCompanyName: lead?.tradeName ?? 'Unknown Company',
          counterpartyCompanyId: o.counterpartyCompanyId,
          counterpartyCompanyName: counter?.tradeName ?? null,
          stakeholders: o.stakeholders,
          businessNeed: o.businessNeed,
          collaborationType: o.collaborationType,
          industry: o.industry,
          geographicMarket: o.geographicMarket,
          classification: o.classification as OpportunityDTO['classification'],
          stage: o.stage as OpportunityStage,
          ownerName: o.ownerName,
          confidenceLevel: o.confidenceLevel,
          evidenceFreshness: o.evidenceFreshness,
          supportingEvidence: o.supportingEvidence,
          missingInformation: o.missingInformation,
          potentialRisks: o.potentialRisks,
          recommendedNextAction: o.recommendedNextAction,
          humanReviewStatus: o.humanReviewStatus,
          reviewedBy: o.reviewedBy,
          reviewedAt: o.reviewedAt ? o.reviewedAt.toISOString() : null,
          proposedIntroduction: o.proposedIntroduction,
          meetings: o.meetings,
          tasks: o.tasks,
          communications: o.communications,
          recordedOutcome: o.recordedOutcome,
          assessmentHistory: o.assessmentHistory,
          isDemoData: o.isDemoData,
          createdAt: o.createdAt.toISOString(),
          updatedAt: o.updatedAt.toISOString(),
        };
      })
      .filter((o) => {
        if (actorRole === 'super_admin' || actorWtcCode === 'WTC-BCN') return true;
        // Cross-WTC users see opportunities owned by their WTC or involving a company in their WTC
        const lead = compMap.get(o.leadCompanyId);
        const counter = o.counterpartyCompanyId ? compMap.get(o.counterpartyCompanyId) : null;
        const leadWtc = lead ? locMap.get(lead.wtcLocationId)?.code : null;
        const counterWtc = counter ? locMap.get(counter.wtcLocationId)?.code : null;
        return o.wtcCode === actorWtcCode || leadWtc === actorWtcCode || counterWtc === actorWtcCode;
      });
  } catch (error) {
    console.error('Database query failed (getOpportunitiesList):', error);
    throw new Error('Failed to load opportunities from database.', { cause: error });
  }
}

export async function getRelationshipsList(): Promise<RelationshipDTO[]> {
  try {
    await ensureSeeded();
    const rows = await db.select().from(relationships);
    return rows.map((r) => ({
      id: r.id,
      wtcLocationId: r.wtcLocationId,
      sourceEntityType: r.sourceEntityType,
      sourceEntityId: r.sourceEntityId,
      sourceEntityLabel: r.sourceEntityLabel,
      targetEntityType: r.targetEntityType,
      targetEntityId: r.targetEntityId,
      targetEntityLabel: r.targetEntityLabel,
      relationshipType: r.relationshipType,
      sourceRef: r.sourceRef,
      confidence: r.confidence,
      verificationStatus: r.verificationStatus as RelationshipDTO['verificationStatus'],
      validFrom: r.validFrom.toISOString(),
      validUntil: r.validUntil ? r.validUntil.toISOString() : null,
      notes: r.notes,
      isDemoData: r.isDemoData,
      updatedAt: r.updatedAt.toISOString(),
    }));
  } catch (error) {
    console.error('Database query failed (getRelationshipsList):', error);
    throw new Error('Failed to load relationships from database.', { cause: error });
  }
}

export async function getRequirementsList(): Promise<BusinessRequirementDTO[]> {
  try {
    await ensureSeeded();
    const [reqs, comps] = await Promise.all([
      db.select().from(businessRequirements),
      db.select().from(companies),
    ]);
    const compMap = new Map(comps.map((c) => [c.id, c.tradeName]));
    return reqs.map((r) => ({
      id: r.id,
      companyId: r.companyId,
      companyName: compMap.get(r.companyId) ?? 'Unknown',
      wtcLocationId: r.wtcLocationId,
      title: r.title,
      description: r.description,
      requirementType: r.requirementType,
      targetMarket: r.targetMarket,
      requiredCapabilities: r.requiredCapabilities,
      commercialObjective: r.commercialObjective,
      urgency: r.urgency,
      status: r.status,
      sourceRef: r.sourceRef,
      isDemoData: r.isDemoData,
    }));
  } catch (error) {
    console.error('Database query failed (getRequirementsList):', error);
    throw new Error('Failed to load business requirements.', { cause: error });
  }
}

export async function getEventsList(): Promise<EventDTO[]> {
  try {
    await ensureSeeded();
    const [evRows, locs] = await Promise.all([
      db.select().from(events),
      db.select().from(wtcLocations),
    ]);
    const locMap = new Map(locs.map((l) => [l.id, l.code]));
    return evRows.map((e) => ({
      id: e.id,
      wtcLocationId: e.wtcLocationId,
      wtcCode: locMap.get(e.wtcLocationId) ?? 'WTC',
      title: e.title,
      eventType: e.eventType,
      dateStart: e.dateStart,
      dateEnd: e.dateEnd,
      locationCity: e.locationCity,
      targetIndustries: e.targetIndustries,
      participatingCompanyIds: e.participatingCompanyIds,
      facilitatedIntroductions: e.facilitatedIntroductions,
      status: e.status,
      description: e.description,
      isDemoData: e.isDemoData,
    }));
  } catch (error) {
    console.error('Database query failed (getEventsList):', error);
    throw new Error('Failed to load WTC events.', { cause: error });
  }
}

export async function getConsentPoliciesList(): Promise<ConsentPolicyDTO[]> {
  try {
    await ensureSeeded();
    const [rows, comps] = await Promise.all([
      db.select().from(consentPolicies),
      db.select().from(companies),
    ]);
    const compMap = new Map(comps.map((c) => [c.id, c.tradeName]));
    return rows.map((c) => ({
      id: c.id,
      companyId: c.companyId,
      companyName: compMap.get(c.companyId) ?? 'Unknown',
      wtcLocationId: c.wtcLocationId,
      lawfulBasis: c.lawfulBasis,
      allowWtcPersonnel: c.allowWtcPersonnel,
      allowCommunityDirectory: c.allowCommunityDirectory,
      allowCrossWtcSharing: c.allowCrossWtcSharing,
      allowedWtcCodes: c.allowedWtcCodes,
      retentionDays: c.retentionDays,
      lastReviewedAt: c.lastReviewedAt.toISOString(),
      updatedBy: c.updatedBy,
      isDemoData: c.isDemoData,
    }));
  } catch (error) {
    console.error('Database query failed (getConsentPoliciesList):', error);
    throw new Error('Failed to load consent policies.', { cause: error });
  }
}

export async function getAuditLogsList(): Promise<AuditLogDTO[]> {
  try {
    await ensureSeeded();
    const rows = await db
      .select()
      .from(auditLogs)
      .orderBy(desc(auditLogs.createdAt))
      .limit(50);
    return rows.map((r) => ({
      id: r.id,
      wtcLocationId: r.wtcLocationId,
      actorEmail: r.actorEmail,
      actorRole: r.actorRole,
      action: r.action,
      resourceType: r.resourceType,
      resourceId: r.resourceId,
      details: r.details,
      createdAt: r.createdAt.toISOString(),
    }));
  } catch (error) {
    console.error('Database query failed (getAuditLogsList):', error);
    throw new Error('Failed to load audit logs.', { cause: error });
  }
}

export async function getAiExecutionRecordsList(): Promise<AiExecutionRecordDTO[]> {
  try {
    await ensureSeeded();
    const rows = await db
      .select()
      .from(aiExecutionRecords)
      .orderBy(desc(aiExecutionRecords.createdAt))
      .limit(30);
    return rows.map((r) => ({
      id: r.id,
      wtcLocationId: r.wtcLocationId,
      actorEmail: r.actorEmail,
      module: r.module,
      modelUsed: r.modelUsed,
      promptSummary: r.promptSummary,
      citedRecordIds: r.citedRecordIds,
      guardrailStatus: r.guardrailStatus,
      latencyMs: r.latencyMs,
      createdAt: r.createdAt.toISOString(),
    }));
  } catch (error) {
    console.error('Database query failed (getAiExecutionRecordsList):', error);
    throw new Error('Failed to load AI execution records.', { cause: error });
  }
}

export async function writeAuditLog(entry: {
  wtcLocationId: string | null;
  actorEmail: string;
  actorRole: string;
  action: string;
  resourceType: string;
  resourceId: string;
  details: Record<string, unknown>;
}): Promise<void> {
  try {
    await db.insert(auditLogs).values(entry);
  } catch (error) {
    console.error('Failed to persist audit log:', error);
  }
}

export async function writeAiExecutionRecord(entry: {
  wtcLocationId: string | null;
  actorEmail: string;
  module: string;
  modelUsed: string;
  promptSummary: string;
  citedRecordIds: string[];
  guardrailStatus: string;
  latencyMs: number;
}): Promise<void> {
  try {
    await db.insert(aiExecutionRecords).values(entry);
  } catch (error) {
    console.error('Failed to persist AI execution record:', error);
  }
}

export async function importAuthorizedCompany(
  payload: ImportedCompanyPayload,
  wtcCode: string,
  actorEmail: string,
  actorRole: string
): Promise<CompanyDTO> {
  try {
    await ensureSeeded();
    const [loc] = await db
      .select()
      .from(wtcLocations)
      .where(eq(wtcLocations.code, wtcCode))
      .limit(1);
    if (!loc) {
      throw new Error(`Unknown WTC location code: ${wtcCode}`);
    }

    const completeness = Math.min(
      100,
      55 +
        (payload.coreCapabilities.length > 0 ? 15 : 0) +
        (payload.requiredCapabilities.length > 0 ? 15 : 0) +
        (payload.targetMarkets.length > 0 ? 10 : 0) +
        (payload.website ? 5 : 0)
    );

    const [created] = await db
      .insert(companies)
      .values({
        wtcLocationId: loc.id,
        legalName: payload.legalName,
        tradeName: payload.tradeName,
        registrationNumber: `IMP-${Date.now().toString(36).toUpperCase()}`,
        website: payload.website || 'https://example.org',
        country: payload.country,
        city: payload.city,
        industry: payload.industry,
        subIndustry: payload.industry,
        employeeBand: '50-149',
        foundedYear: 2020,
        verificationStatus: payload.isDemoData ? 'pending_verification' : 'verified',
        profileCompleteness: completeness,
        lastVerifiedAt: payload.isDemoData ? null : new Date(),
        dataVisibility: 'wtc_only',
        isDemoData: payload.isDemoData,
        isActive: true,
      })
      .returning();

    const nowIso = new Date().toISOString();
    await db.insert(companyProfiles).values({
      companyId: created.id,
      summaryEn: payload.summaryEn,
      summaryEs: payload.summaryEn,
      summaryCa: payload.summaryEn,
      productsServices: [
        {
          name: `${payload.tradeName} Core Offering`,
          category: payload.industry,
          description: payload.summaryEn,
          certifications: [],
        },
      ],
      coreCapabilities: payload.coreCapabilities,
      productionCapacity: null,
      geographicPresence: [payload.country],
      targetMarkets: payload.targetMarkets.length > 0 ? payload.targetMarkets : [payload.country],
      exportInterests: payload.targetMarkets,
      importInterests: [],
      bdObjectives:
        payload.requiredCapabilities.length > 0
          ? [`Secure partner capabilities: ${payload.requiredCapabilities.join(', ')}`]
          : ['Explore international B2B trade collaboration'],
      requiredCapabilities: payload.requiredCapabilities,
      preferredPartnershipTypes: ['Distribution Partnership', 'Technology Partnership'],
      businessConstraints: ['Requires WTC compliance confirmation prior to introduction'],
      fieldPrivacy: {
        productsServices: 'community',
        productionCapacity: 'wtc_only',
        bdObjectives: 'wtc_only',
        businessConstraints: 'wtc_only',
      },
      dataSources: [
        {
          sourceName: `Authorized Admin Import by ${actorEmail}`,
          sourceType: 'company_submission',
          capturedAt: nowIso,
          verified: !payload.isDemoData,
        },
      ],
      versionNumber: 1,
      versionHistory: [
        {
          version: 1,
          updatedAt: nowIso,
          updatedBy: actorEmail,
          changeNote: payload.isDemoData
            ? 'Imported as demonstration record.'
            : 'Imported as authorized real company profile.',
        },
      ],
    });

    await db.insert(consentPolicies).values({
      companyId: created.id,
      wtcLocationId: loc.id,
      lawfulBasis: 'consent',
      allowWtcPersonnel: true,
      allowCommunityDirectory: false,
      allowCrossWtcSharing: false,
      allowedWtcCodes: [],
      retentionDays: 730,
      updatedBy: actorEmail,
      isDemoData: payload.isDemoData,
    });

    await writeAuditLog({
      wtcLocationId: loc.id,
      actorEmail,
      actorRole,
      action: 'COMPANY_IMPORTED',
      resourceType: 'company',
      resourceId: created.id,
      details: {
        tradeName: created.tradeName,
        isDemoData: created.isDemoData,
        wtcCode,
      },
    });

    const list = await getAllCompaniesWithProfiles(wtcCode, actorRole as UserRole, false);
    return list.find((c) => c.id === created.id)!;
  } catch (error) {
    console.error('Database write failed (importAuthorizedCompany):', error);
    throw new Error('Failed to import company profile.', { cause: error });
  }
}
