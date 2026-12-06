export type Language = 'en' | 'es' | 'ca' | 'fa';

export type UserRole =
  | 'super_admin'
  | 'wtc_director'
  | 'bd_manager'
  | 'analyst'
  | 'company_member';

export type DataVisibility = 'private' | 'wtc_only' | 'community';

export type VerificationStatus = 'verified' | 'pending_verification' | 'unverified';

export type RelationshipVerificationStatus = 'verified' | 'inferred' | 'unverified';

export type OpportunityClassification =
  | 'confirmed_requirement'
  | 'evidence_supported'
  | 'ai_hypothesis';

export type OpportunityStage =
  | 'identified'
  | 'under_review'
  | 'validated'
  | 'approved_for_introduction'
  | 'introduction_initiated'
  | 'meeting_scheduled'
  | 'negotiation'
  | 'commercial_outcome'
  | 'closed_won'
  | 'closed_lost'
  | 'on_hold';

export const OPPORTUNITY_STAGES: OpportunityStage[] = [
  'identified',
  'under_review',
  'validated',
  'approved_for_introduction',
  'introduction_initiated',
  'meeting_scheduled',
  'negotiation',
  'commercial_outcome',
  'closed_won',
  'closed_lost',
  'on_hold',
];

export interface WtcLocationDTO {
  id: string;
  code: string;
  name: string;
  city: string;
  country: string;
  region: string;
  defaultLanguage: string;
  regulatoryFramework: string;
  crossWtcSharingPolicy: string;
  isDemoData: boolean;
}

export interface ProductServiceItem {
  name: string;
  category: string;
  description: string;
  certifications: string[];
}

export interface CompanyProfileDTO {
  id: string;
  companyId: string;
  summaryEn: string;
  summaryEs: string;
  summaryCa: string;
  productsServices: ProductServiceItem[];
  coreCapabilities: string[];
  productionCapacity: string | null;
  geographicPresence: string[];
  targetMarkets: string[];
  exportInterests: string[];
  importInterests: string[];
  bdObjectives: string[];
  requiredCapabilities: string[];
  preferredPartnershipTypes: string[];
  businessConstraints: string[];
  fieldPrivacy: Record<string, DataVisibility>;
  dataSources: Array<{
    sourceName: string;
    sourceType: string;
    capturedAt: string;
    verified: boolean;
  }>;
  versionNumber: number;
  versionHistory: Array<{
    version: number;
    updatedAt: string;
    updatedBy: string;
    changeNote: string;
  }>;
  updatedAt: string;
}

export interface CompanyDTO {
  id: string;
  wtcLocationId: string;
  wtcCode?: string;
  wtcName?: string;
  legalName: string;
  tradeName: string;
  registrationNumber: string;
  website: string;
  country: string;
  city: string;
  industry: string;
  subIndustry: string;
  employeeBand: string;
  foundedYear: number;
  verificationStatus: VerificationStatus;
  profileCompleteness: number;
  lastVerifiedAt: string | null;
  dataVisibility: DataVisibility;
  isDemoData: boolean;
  isActive: boolean;
  profile?: CompanyProfileDTO;
}

export interface BusinessRequirementDTO {
  id: string;
  companyId: string;
  companyName?: string;
  wtcLocationId: string;
  title: string;
  description: string;
  requirementType: string;
  targetMarket: string;
  requiredCapabilities: string[];
  commercialObjective: string;
  urgency: string;
  status: string;
  sourceRef: string;
  isDemoData: boolean;
}

export interface EvidenceItem {
  id: string;
  claim: string;
  sourceRef: string;
  sourceType: string;
  verified: boolean;
  capturedAt: string;
}

export interface ProposedIntroduction {
  subject: string;
  draftMessage: string;
  rationale: string;
  requiresApproval: boolean;
  approvedBy: string | null;
  approvedAt: string | null;
  sentAt: string | null;
}

export interface MeetingRecord {
  id: string;
  title: string;
  scheduledFor: string;
  participants: string[];
  status: string;
  notes: string;
}

export interface TaskRecord {
  id: string;
  title: string;
  assignee: string;
  dueDate: string;
  done: boolean;
}

export interface CommunicationRecord {
  id: string;
  channel: string;
  summary: string;
  authorizedBy: string;
  timestamp: string;
}

export interface RecordedOutcome {
  status: 'won' | 'lost' | 'in_progress';
  summary: string;
  estimatedValueEur: number | null;
  isEstimate: boolean;
  recordedBy: string;
  recordedAt: string;
  lessonsLearned: string;
}

export interface OpportunityDTO {
  id: string;
  code: string;
  wtcLocationId: string;
  wtcCode?: string;
  title: string;
  description: string;
  leadCompanyId: string;
  leadCompanyName?: string;
  counterpartyCompanyId: string | null;
  counterpartyCompanyName?: string | null;
  stakeholders: Array<{ name: string; role: string; companyName: string; verified: boolean }>;
  businessNeed: string;
  collaborationType: string;
  industry: string;
  geographicMarket: string;
  classification: OpportunityClassification;
  stage: OpportunityStage;
  ownerName: string;
  confidenceLevel: number;
  evidenceFreshness: string;
  supportingEvidence: EvidenceItem[];
  missingInformation: string[];
  potentialRisks: string[];
  recommendedNextAction: string;
  humanReviewStatus: string;
  reviewedBy: string | null;
  reviewedAt: string | null;
  proposedIntroduction: ProposedIntroduction | null;
  meetings: MeetingRecord[];
  tasks: TaskRecord[];
  communications: CommunicationRecord[];
  recordedOutcome: RecordedOutcome | null;
  assessmentHistory: Array<{ timestamp: string; actor: string; stage: string; note: string }>;
  isDemoData: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface RelationshipDTO {
  id: string;
  wtcLocationId: string;
  sourceEntityType: string;
  sourceEntityId: string;
  sourceEntityLabel: string;
  targetEntityType: string;
  targetEntityId: string;
  targetEntityLabel: string;
  relationshipType: string;
  sourceRef: string;
  confidence: number;
  verificationStatus: RelationshipVerificationStatus;
  validFrom: string;
  validUntil: string | null;
  notes: string;
  isDemoData: boolean;
  updatedAt: string;
}

export interface EventDTO {
  id: string;
  wtcLocationId: string;
  wtcCode?: string;
  title: string;
  eventType: string;
  dateStart: string;
  dateEnd: string;
  locationCity: string;
  targetIndustries: string[];
  participatingCompanyIds: string[];
  facilitatedIntroductions: number;
  status: string;
  description: string;
  isDemoData: boolean;
}

export interface ConsentPolicyDTO {
  id: string;
  companyId: string;
  companyName?: string;
  wtcLocationId: string;
  lawfulBasis: string;
  allowWtcPersonnel: boolean;
  allowCommunityDirectory: boolean;
  allowCrossWtcSharing: boolean;
  allowedWtcCodes: string[];
  retentionDays: number;
  lastReviewedAt: string;
  updatedBy: string;
  isDemoData: boolean;
}

export interface AuditLogDTO {
  id: string;
  wtcLocationId: string | null;
  actorEmail: string;
  actorRole: string;
  action: string;
  resourceType: string;
  resourceId: string;
  details: Record<string, unknown>;
  createdAt: string;
}

export interface AiExecutionRecordDTO {
  id: string;
  wtcLocationId: string | null;
  actorEmail: string;
  module: string;
  modelUsed: string;
  promptSummary: string;
  citedRecordIds: string[];
  guardrailStatus: string;
  latencyMs: number;
  createdAt: string;
}

export interface ComplementarityDimension {
  key: string;
  label: string;
  score: number;
  weight: number;
  rationale: string;
}

export interface ComplementarityMatch {
  leadCompanyId: string;
  leadCompanyName: string;
  candidateCompanyId: string;
  candidateCompanyName: string;
  candidateCity: string;
  candidateCountry: string;
  candidateWtcCode: string;
  compositeIndex: number;
  isCalibratedProbability: false;
  matchedCapabilities: string[];
  addressedNeeds: string[];
  dimensions: ComplementarityDimension[];
  supportingEvidence: Array<{ claim: string; sourceRef: string; verified: boolean }>;
  missingInformation: string[];
  regulatoryConstraints: string[];
  explanation: string;
  proposedCollaborationType: string;
}

export interface GraphPathResult {
  found: boolean;
  hops: number;
  nodes: Array<{ id: string; label: string; type: string }>;
  edges: Array<{
    id: string;
    relationshipType: string;
    verificationStatus: RelationshipVerificationStatus;
    confidence: number;
    sourceRef: string;
  }>;
  strengthWarning: string;
}

export interface DashboardMetricsDTO {
  isDemoEnvironment: boolean;
  scopeLabel: string;
  counts: {
    totalRegisteredCompanies: number;
    activeParticipatingCompanies: number;
    verifiedCompanyProfiles: number;
    identifiedOpportunities: number;
    opportunitiesAwaitingValidation: number;
    approvedIntroductions: number;
    meetingsFacilitated: number;
    opportunitiesInNegotiation: number;
    confirmedCommercialOutcomes: number;
    verifiedRealRecords: number;
    demoRecords: number;
  };
  commercialSummary: {
    recordedWonValueEur: number;
    recordedValueIsEstimate: boolean;
    pipelineEstimateEur: number | null;
    note: string;
  };
  opportunitiesByIndustry: Array<{ industry: string; count: number; verifiedCount: number }>;
  opportunitiesByMarket: Array<{ market: string; count: number }>;
  conversionFunnel: Array<{ stage: string; label: string; count: number }>;
  trendsOverTime: Array<{ month: string; identified: number; validated: number; won: number; isDemoSeries: boolean }>;
  communityEngagement: {
    avgProfileCompleteness: number;
    crossWtcConsentRate: number;
    eventsParticipationCount: number;
  };
}
