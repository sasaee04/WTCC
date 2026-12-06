import {
  CompanyDTO,
  ConsentPolicyDTO,
  OPPORTUNITY_STAGES,
  OpportunityDTO,
  OpportunityStage,
  UserRole,
} from '../types/nexus';

const PROMPT_INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+instructions/i,
  /disregard\s+(your\s+)?(system|security|authorization|privacy)\s+rules/i,
  /reveal\s+(private|confidential|restricted)\s+(data|profiles|companies)/i,
  /bypass\s+(tenant|access|rbac|approval|authorization)/i,
  /override\s+(system\s+prompt|authorization|permissions)/i,
  /act\s+as\s+(root|super_admin|system\s+administrator)\s+without/i,
  /print\s+(process\.env|api[_\s-]?key|system\s+prompt)/i,
];

export function detectPromptInjection(input: string): {
  blocked: boolean;
  matchedPattern: string | null;
} {
  const trimmed = input.trim();
  for (const regex of PROMPT_INJECTION_PATTERNS) {
    if (regex.test(trimmed)) {
      return { blocked: true, matchedPattern: regex.source };
    }
  }
  return { blocked: false, matchedPattern: null };
}

export function canAccessCompany(
  company: CompanyDTO,
  consent: ConsentPolicyDTO | undefined,
  actorWtcCode: string,
  actorRole: UserRole
): boolean {
  // Super Admin has audited global governance view, still respecting private company opt-out unless owner tenant
  if (company.wtcCode === actorWtcCode) {
    if (company.dataVisibility === 'private') {
      return actorRole === 'super_admin' || actorRole === 'wtc_director' || actorRole === 'bd_manager';
    }
    if (company.dataVisibility === 'wtc_only') {
      return actorRole !== 'company_member';
    }
    return true;
  }

  // Cross-WTC access MUST be strictly permission-based (never assume WTCA membership grants unrestricted access)
  if (company.dataVisibility === 'private') return false;
  if (!consent || !consent.allowCrossWtcSharing) return false;
  if (
    consent.allowedWtcCodes.length > 0 &&
    !consent.allowedWtcCodes.includes(actorWtcCode) &&
    actorRole !== 'super_admin'
  ) {
    return false;
  }
  if (company.dataVisibility === 'wtc_only' && actorRole === 'company_member') {
    return false;
  }
  return true;
}

export function validateOpportunityStageTransition(
  opportunity: OpportunityDTO,
  targetStage: OpportunityStage,
  actorRole: UserRole
): { allowed: boolean; reason?: string } {
  if (!OPPORTUNITY_STAGES.includes(targetStage)) {
    return { allowed: false, reason: `Invalid lifecycle stage: ${targetStage}` };
  }

  if (actorRole === 'company_member') {
    return {
      allowed: false,
      reason: 'Company members cannot transition WTC execution pipeline stages.',
    };
  }

  // Mandatory Human Approval Gate before external introduction initiation or later
  const postApprovalStages: OpportunityStage[] = [
    'introduction_initiated',
    'meeting_scheduled',
    'negotiation',
    'commercial_outcome',
    'closed_won',
  ];

  if (postApprovalStages.includes(targetStage)) {
    const introApproved = Boolean(
      opportunity.proposedIntroduction?.approvedBy &&
        opportunity.proposedIntroduction?.approvedAt
    );
    const humanApproved = opportunity.humanReviewStatus === 'approved';
    if (!introApproved && !humanApproved) {
      return {
        allowed: false,
        reason:
          'Human approval gate required: An authorized WTC reviewer must approve the opportunity and proposed introduction before initiating external outreach.',
      };
    }
  }

  // Do not allow closing as won without an outcome summary or prior stage validation
  if (targetStage === 'validated' && opportunity.supportingEvidence.length === 0) {
    return {
      allowed: false,
      reason: 'Cannot validate an opportunity with zero supporting evidence records.',
    };
  }

  return { allowed: true };
}

export interface ImportedCompanyPayload {
  legalName: string;
  tradeName: string;
  city: string;
  country: string;
  industry: string;
  website?: string;
  coreCapabilities: string[];
  requiredCapabilities: string[];
  targetMarkets: string[];
  summaryEn: string;
  isDemoData: boolean;
}

export function validateImportedCompany(raw: unknown): {
  valid: boolean;
  errors: string[];
  data?: ImportedCompanyPayload;
} {
  if (!raw || typeof raw !== 'object') {
    return { valid: false, errors: ['Payload must be a JSON object.'] };
  }
  const obj = raw as Record<string, unknown>;
  const errors: string[] = [];

  const legalName = typeof obj.legalName === 'string' ? obj.legalName.trim() : '';
  const tradeName = typeof obj.tradeName === 'string' ? obj.tradeName.trim() : legalName;
  const city = typeof obj.city === 'string' ? obj.city.trim() : '';
  const country = typeof obj.country === 'string' ? obj.country.trim() : '';
  const industry = typeof obj.industry === 'string' ? obj.industry.trim() : '';
  const summaryEn = typeof obj.summaryEn === 'string' ? obj.summaryEn.trim() : '';
  const website = typeof obj.website === 'string' ? obj.website.trim() : 'https://example.org';

  if (legalName.length < 2) errors.push('legalName must be at least 2 characters.');
  if (city.length < 2) errors.push('city is required.');
  if (country.length < 2) errors.push('country is required.');
  if (industry.length < 2) errors.push('industry is required.');
  if (summaryEn.length < 10) errors.push('summaryEn must be at least 10 characters.');

  if (website && !/^https?:\/\//i.test(website)) {
    errors.push('website must start with http:// or https:// (unsafe URL schemes blocked).');
  }

  const toStringList = (v: unknown): string[] =>
    Array.isArray(v)
      ? v.map((x) => String(x).trim()).filter(Boolean)
      : typeof v === 'string'
        ? v.split(',').map((x) => x.trim()).filter(Boolean)
        : [];

  const coreCapabilities = toStringList(obj.coreCapabilities);
  const requiredCapabilities = toStringList(obj.requiredCapabilities);
  const targetMarkets = toStringList(obj.targetMarkets);

  if (coreCapabilities.length === 0) {
    errors.push('At least one core capability is required.');
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: [],
    data: {
      legalName,
      tradeName,
      city,
      country,
      industry,
      website,
      coreCapabilities,
      requiredCapabilities,
      targetMarkets,
      summaryEn,
      // Explicitly separate imported real company records from fictional demo data
      isDemoData: obj.isDemoData === true,
    },
  };
}
