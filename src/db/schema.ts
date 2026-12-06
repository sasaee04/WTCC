import {
  boolean,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';

export const wtcLocations = pgTable('wtc_locations', {
  id: uuid('id').defaultRandom().primaryKey(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  city: text('city').notNull(),
  country: text('country').notNull(),
  region: text('region').notNull(),
  defaultLanguage: text('default_language').notNull().default('en'),
  regulatoryFramework: text('regulatory_framework').notNull().default('GDPR / EU Trade'),
  crossWtcSharingPolicy: text('cross_wtc_sharing_policy').notNull().default('opt_in_approved'),
  isDemoData: boolean('is_demo_data').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  fullName: text('full_name').notNull(),
  role: text('role').notNull().default('bd_manager'),
  wtcLocationId: uuid('wtc_location_id').references(() => wtcLocations.id),
  preferredLanguage: text('preferred_language').notNull().default('en'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const companies = pgTable('companies', {
  id: uuid('id').defaultRandom().primaryKey(),
  wtcLocationId: uuid('wtc_location_id')
    .references(() => wtcLocations.id)
    .notNull(),
  legalName: text('legal_name').notNull(),
  tradeName: text('trade_name').notNull(),
  registrationNumber: text('registration_number').notNull(),
  website: text('website').notNull(),
  country: text('country').notNull(),
  city: text('city').notNull(),
  industry: text('industry').notNull(),
  subIndustry: text('sub_industry').notNull(),
  employeeBand: text('employee_band').notNull(),
  foundedYear: integer('founded_year').notNull(),
  verificationStatus: text('verification_status').notNull().default('verified'),
  profileCompleteness: integer('profile_completeness').notNull().default(80),
  lastVerifiedAt: timestamp('last_verified_at'),
  dataVisibility: text('data_visibility').notNull().default('wtc_only'),
  isDemoData: boolean('is_demo_data').notNull().default(true),
  isActive: boolean('is_active').notNull().default(true),
  deletedAt: timestamp('deleted_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const companyProfiles = pgTable('company_profiles', {
  id: uuid('id').defaultRandom().primaryKey(),
  companyId: uuid('company_id')
    .references(() => companies.id)
    .notNull()
    .unique(),
  summaryEn: text('summary_en').notNull(),
  summaryEs: text('summary_es').notNull(),
  summaryCa: text('summary_ca').notNull(),
  productsServices: jsonb('products_services').$type<
    Array<{ name: string; category: string; description: string; certifications: string[] }>
  >().notNull(),
  coreCapabilities: jsonb('core_capabilities').$type<string[]>().notNull(),
  productionCapacity: text('production_capacity'),
  geographicPresence: jsonb('geographic_presence').$type<string[]>().notNull(),
  targetMarkets: jsonb('target_markets').$type<string[]>().notNull(),
  exportInterests: jsonb('export_interests').$type<string[]>().notNull(),
  importInterests: jsonb('import_interests').$type<string[]>().notNull(),
  bdObjectives: jsonb('bd_objectives').$type<string[]>().notNull(),
  requiredCapabilities: jsonb('required_capabilities').$type<string[]>().notNull(),
  preferredPartnershipTypes: jsonb('preferred_partnership_types').$type<string[]>().notNull(),
  businessConstraints: jsonb('business_constraints').$type<string[]>().notNull(),
  fieldPrivacy: jsonb('field_privacy').$type<Record<string, 'private' | 'wtc_only' | 'community'>>().notNull(),
  dataSources: jsonb('data_sources').$type<
    Array<{ sourceName: string; sourceType: string; capturedAt: string; verified: boolean }>
  >().notNull(),
  versionNumber: integer('version_number').notNull().default(1),
  versionHistory: jsonb('version_history').$type<
    Array<{ version: number; updatedAt: string; updatedBy: string; changeNote: string }>
  >().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const businessRequirements = pgTable('business_requirements', {
  id: uuid('id').defaultRandom().primaryKey(),
  companyId: uuid('company_id')
    .references(() => companies.id)
    .notNull(),
  wtcLocationId: uuid('wtc_location_id')
    .references(() => wtcLocations.id)
    .notNull(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  requirementType: text('requirement_type').notNull(),
  targetMarket: text('target_market').notNull(),
  requiredCapabilities: jsonb('required_capabilities').$type<string[]>().notNull(),
  commercialObjective: text('commercial_objective').notNull(),
  urgency: text('urgency').notNull().default('high'),
  status: text('status').notNull().default('confirmed'),
  sourceRef: text('source_ref').notNull(),
  isDemoData: boolean('is_demo_data').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const sources = pgTable('sources', {
  id: uuid('id').defaultRandom().primaryKey(),
  wtcLocationId: uuid('wtc_location_id')
    .references(() => wtcLocations.id)
    .notNull(),
  name: text('name').notNull(),
  sourceType: text('source_type').notNull(),
  url: text('url'),
  reliabilityTier: text('reliability_tier').notNull().default('primary_verified'),
  capturedAt: timestamp('captured_at').defaultNow().notNull(),
  isDemoData: boolean('is_demo_data').notNull().default(true),
});

export const relationships = pgTable('relationships', {
  id: uuid('id').defaultRandom().primaryKey(),
  wtcLocationId: uuid('wtc_location_id')
    .references(() => wtcLocations.id)
    .notNull(),
  sourceEntityType: text('source_entity_type').notNull(),
  sourceEntityId: text('source_entity_id').notNull(),
  sourceEntityLabel: text('source_entity_label').notNull(),
  targetEntityType: text('target_entity_type').notNull(),
  targetEntityId: text('target_entity_id').notNull(),
  targetEntityLabel: text('target_entity_label').notNull(),
  relationshipType: text('relationship_type').notNull(),
  sourceRef: text('source_ref').notNull(),
  confidence: integer('confidence').notNull().default(85),
  verificationStatus: text('verification_status').notNull().default('verified'),
  validFrom: timestamp('valid_from').defaultNow().notNull(),
  validUntil: timestamp('valid_until'),
  notes: text('notes').notNull().default(''),
  isDemoData: boolean('is_demo_data').notNull().default(true),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const opportunities = pgTable('opportunities', {
  id: uuid('id').defaultRandom().primaryKey(),
  code: text('code').notNull().unique(),
  wtcLocationId: uuid('wtc_location_id')
    .references(() => wtcLocations.id)
    .notNull(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  leadCompanyId: uuid('lead_company_id')
    .references(() => companies.id)
    .notNull(),
  counterpartyCompanyId: uuid('counterparty_company_id').references(() => companies.id),
  stakeholders: jsonb('stakeholders').$type<
    Array<{ name: string; role: string; companyName: string; verified: boolean }>
  >().notNull(),
  businessNeed: text('business_need').notNull(),
  collaborationType: text('collaboration_type').notNull(),
  industry: text('industry').notNull(),
  geographicMarket: text('geographic_market').notNull(),
  classification: text('classification').notNull(),
  stage: text('stage').notNull().default('identified'),
  ownerName: text('owner_name').notNull(),
  confidenceLevel: integer('confidence_level').notNull().default(75),
  evidenceFreshness: text('evidence_freshness').notNull().default('fresh_30d'),
  supportingEvidence: jsonb('supporting_evidence').$type<
    Array<{
      id: string;
      claim: string;
      sourceRef: string;
      sourceType: string;
      verified: boolean;
      capturedAt: string;
    }>
  >().notNull(),
  missingInformation: jsonb('missing_information').$type<string[]>().notNull(),
  potentialRisks: jsonb('potential_risks').$type<string[]>().notNull(),
  recommendedNextAction: text('recommended_next_action').notNull(),
  humanReviewStatus: text('human_review_status').notNull().default('pending_review'),
  reviewedBy: text('reviewed_by'),
  reviewedAt: timestamp('reviewed_at'),
  proposedIntroduction: jsonb('proposed_introduction').$type<{
    subject: string;
    draftMessage: string;
    rationale: string;
    requiresApproval: boolean;
    approvedBy: string | null;
    approvedAt: string | null;
    sentAt: string | null;
  } | null>(),
  meetings: jsonb('meetings').$type<
    Array<{ id: string; title: string; scheduledFor: string; participants: string[]; status: string; notes: string }>
  >().notNull(),
  tasks: jsonb('tasks').$type<
    Array<{ id: string; title: string; assignee: string; dueDate: string; done: boolean }>
  >().notNull(),
  communications: jsonb('communications').$type<
    Array<{ id: string; channel: string; summary: string; authorizedBy: string; timestamp: string }>
  >().notNull(),
  recordedOutcome: jsonb('recorded_outcome').$type<{
    status: 'won' | 'lost' | 'in_progress';
    summary: string;
    estimatedValueEur: number | null;
    isEstimate: boolean;
    recordedBy: string;
    recordedAt: string;
    lessonsLearned: string;
  } | null>(),
  assessmentHistory: jsonb('assessment_history').$type<
    Array<{ timestamp: string; actor: string; stage: string; note: string }>
  >().notNull(),
  isDemoData: boolean('is_demo_data').notNull().default(true),
  deletedAt: timestamp('deleted_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const events = pgTable('events', {
  id: uuid('id').defaultRandom().primaryKey(),
  wtcLocationId: uuid('wtc_location_id')
    .references(() => wtcLocations.id)
    .notNull(),
  title: text('title').notNull(),
  eventType: text('event_type').notNull(),
  dateStart: text('date_start').notNull(),
  dateEnd: text('date_end').notNull(),
  locationCity: text('location_city').notNull(),
  targetIndustries: jsonb('target_industries').$type<string[]>().notNull(),
  participatingCompanyIds: jsonb('participating_company_ids').$type<string[]>().notNull(),
  facilitatedIntroductions: integer('facilitated_introductions').notNull().default(0),
  status: text('status').notNull().default('upcoming'),
  description: text('description').notNull(),
  isDemoData: boolean('is_demo_data').notNull().default(true),
});

export const consentPolicies = pgTable('consent_policies', {
  id: uuid('id').defaultRandom().primaryKey(),
  companyId: uuid('company_id')
    .references(() => companies.id)
    .notNull()
    .unique(),
  wtcLocationId: uuid('wtc_location_id')
    .references(() => wtcLocations.id)
    .notNull(),
  lawfulBasis: text('lawful_basis').notNull().default('consent'),
  allowWtcPersonnel: boolean('allow_wtc_personnel').notNull().default(true),
  allowCommunityDirectory: boolean('allow_community_directory').notNull().default(true),
  allowCrossWtcSharing: boolean('allow_cross_wtc_sharing').notNull().default(false),
  allowedWtcCodes: jsonb('allowed_wtc_codes').$type<string[]>().notNull(),
  retentionDays: integer('retention_days').notNull().default(730),
  lastReviewedAt: timestamp('last_reviewed_at').defaultNow().notNull(),
  updatedBy: text('updated_by').notNull().default('dpo@wtcbarcelona.demo'),
  isDemoData: boolean('is_demo_data').notNull().default(true),
});

export const auditLogs = pgTable('audit_logs', {
  id: uuid('id').defaultRandom().primaryKey(),
  wtcLocationId: uuid('wtc_location_id').references(() => wtcLocations.id),
  actorEmail: text('actor_email').notNull(),
  actorRole: text('actor_role').notNull(),
  action: text('action').notNull(),
  resourceType: text('resource_type').notNull(),
  resourceId: text('resource_id').notNull(),
  details: jsonb('details').$type<Record<string, unknown>>().notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const aiExecutionRecords = pgTable('ai_execution_records', {
  id: uuid('id').defaultRandom().primaryKey(),
  wtcLocationId: uuid('wtc_location_id').references(() => wtcLocations.id),
  actorEmail: text('actor_email').notNull(),
  module: text('module').notNull(),
  modelUsed: text('model_used').notNull(),
  promptSummary: text('prompt_summary').notNull(),
  citedRecordIds: jsonb('cited_record_ids').$type<string[]>().notNull(),
  guardrailStatus: text('guardrail_status').notNull(),
  latencyMs: integer('latency_ms').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
