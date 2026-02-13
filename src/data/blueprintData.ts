// =============================================================================
// Blueprint — Migration Plan Generator
// =============================================================================
// Generates a realistic 2-year Veeva CRM → Salesforce Life Sciences Cloud migration plan
// based on user-supplied constraints (start date, strategy, affiliate count,
// and selected Veeva modules with complexity ratings).
// =============================================================================

import type {
  ArchitectureMapping,
  DateRange,
  Epic,
  LSCObjectFamily,
  Milestone,
  MigrationPlan,
  MigrationStrategy,
  ModuleComplexity,
  Phase,
  PhaseId,
  PhaseLabel,
  PhaseResourcePlan,
  ProgramKPIs,
  ResourceAllocation,
  Risk,
  RiskCategory,
  RiskSeverity,
  Status,
  TeamRole,
  VeevaModule,
  VeevaModuleId,
  Workstream,
} from '../types';

/* -------------------------------------------------------------------------- */
/*  Helpers                                                                   */
/* -------------------------------------------------------------------------- */

function addMonths(date: Date, months: number): Date {
  const d = new Date(date);
  d.setMonth(d.getMonth() + months);
  return d;
}

function addWeeks(date: Date, weeks: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + weeks * 7);
  return d;
}

function dateAtFraction(range: DateRange, fraction: number): Date {
  const start = range.start.getTime();
  const end = range.end.getTime();
  return new Date(start + (end - start) * Math.min(Math.max(fraction, 0), 1));
}

let _counter = 0;
function nextId(prefix: string): string {
  _counter += 1;
  return `${prefix}-${String(_counter).padStart(4, '0')}`;
}

/** Complexity → numeric multiplier for effort / duration / cost. */
const COMPLEXITY_MULTIPLIER: Record<ModuleComplexity, number> = {
  Low: 1.0,
  Medium: 1.4,
  High: 1.9,
};

/** Extra months added to the expansion phase per selected module complexity. */
const COMPLEXITY_DURATION_BONUS: Record<ModuleComplexity, number> = {
  Low: 1,
  Medium: 2,
  High: 3,
};

/* -------------------------------------------------------------------------- */
/*  Default Modules (exported so Context can initialise state)                */
/* -------------------------------------------------------------------------- */

export const DEFAULT_MODULES: VeevaModule[] = [
  {
    id: 'core_crm',
    name: 'Core CRM',
    description: 'HCP engagement, call planning, consent, and sample management — the baseline.',
    isRequired: true,
    isSelected: true,
    complexity: 'Medium',
  },
  {
    id: 'promomats',
    name: 'Vault PromoMats',
    description: 'Promotional material review & approval workflows (MLR). Replaces Veeva Vault PromoMats.',
    isRequired: false,
    isSelected: false,
    complexity: 'Medium',
  },
  {
    id: 'medical',
    name: 'Medical Affairs',
    description: 'Medical Information requests, KOL engagement, publication planning & MSL activity capture.',
    isRequired: false,
    isSelected: false,
    complexity: 'Medium',
  },
  {
    id: 'clinical',
    name: 'Vault Clinical / CTMS',
    description: 'Clinical trial management — site identification, investigator profiles, and study feasibility.',
    isRequired: false,
    isSelected: false,
    complexity: 'High',
  },
  {
    id: 'safety',
    name: 'Vault Safety',
    description: 'Adverse Event intake, case processing, and regulatory submission (ICSRs / E2B).',
    isRequired: false,
    isSelected: false,
    complexity: 'High',
  },
  {
    id: 'quality',
    name: 'Vault Quality / QMS',
    description: 'Quality management — CAPA, deviations, change control, and document management.',
    isRequired: false,
    isSelected: false,
    complexity: 'Medium',
  },
];

/* -------------------------------------------------------------------------- */
/*  Architecture Mappings (Solution Approach view)                             */
/* -------------------------------------------------------------------------- */

export const ARCHITECTURE_MAPPINGS: ArchitectureMapping[] = [
  /* ======================================================================== */
  /*  Core CRM                                                                */
  /* ======================================================================== */
  {
    module: 'core_crm',
    veevaComponent: 'Veeva Network (HCP/HCO Master Data)',
    lscComponent: 'Data Cloud — Identity Resolution',
    migrationMethod: 'Re-implementation',
    complexity: 'High',
    rationale: 'Data Cloud provides native identity resolution and unified HCP profiles, replacing Veeva Network with a Salesforce-native MDM approach.',
  },
  {
    module: 'core_crm',
    veevaComponent: 'Veeva OpenData Connector',
    lscComponent: 'Data Cloud — Ingestion API',
    migrationMethod: 'API Integration',
    complexity: 'Medium',
    rationale: 'IQVIA OneKey / Veeva OpenData feeds are rerouted into Data Cloud via streaming ingestion, maintaining reference data freshness.',
  },
  {
    module: 'core_crm',
    veevaComponent: 'Veeva CRM Call Report',
    lscComponent: 'LSC Visit / VisitedParty Objects',
    migrationMethod: 'Re-implementation',
    complexity: 'High',
    rationale: 'LSC Visit and VisitedParty provide a purpose-built call management data model with OmniScript-powered pre/post-call workflows.',
  },
  {
    module: 'core_crm',
    veevaComponent: 'Veeva CLM (Closed Loop Marketing)',
    lscComponent: 'LSC FlexCard + OmniScript Detailing',
    migrationMethod: 'Re-implementation',
    complexity: 'High',
    rationale: 'OmniStudio FlexCards replace the CLM rendering engine, enabling dynamic content display within the LSC mobile experience.',
  },
  {
    module: 'core_crm',
    veevaComponent: 'Veeva Consent Management',
    lscComponent: 'LSC IndividualConsent / AuthorizationForm',
    migrationMethod: 'Data Migration',
    complexity: 'High',
    rationale: 'LSC provides GDPR-compliant consent objects with full audit trail. Historical consent records must be migrated with hash-level validation.',
  },
  {
    module: 'core_crm',
    veevaComponent: 'Veeva CRM Sample Management',
    lscComponent: 'LSC ReceivedDocument + Custom Sample Objects',
    migrationMethod: 'Re-implementation',
    complexity: 'Medium',
    rationale: 'Custom sample lot and transaction objects on LSC replicate PDMA-compliant tracking with native reporting.',
  },
  {
    module: 'core_crm',
    veevaComponent: 'Veeva Cycle Plans',
    lscComponent: 'LSC ActionPlanTemplate / Territory Planning',
    migrationMethod: 'Re-implementation',
    complexity: 'Medium',
    rationale: 'ActionPlanTemplates provide configurable cycle plan structures with territory alignment and frequency goals.',
  },
  {
    module: 'core_crm',
    veevaComponent: 'Veeva MyInsights',
    lscComponent: 'Tableau Next (Pulse)',
    migrationMethod: 'Re-implementation',
    complexity: 'Medium',
    rationale: 'Headless BI and automated insights pushed directly to the user flow. Tableau Pulse surfaces anomalies and trends without manual dashboard navigation.',
  },
  {
    module: 'core_crm',
    veevaComponent: 'Veeva Suggestions',
    lscComponent: 'Agentforce (Sales Agent)',
    migrationMethod: 'Re-implementation',
    complexity: 'High',
    rationale: 'Autonomous agents executing actions, not just passive suggestions. Agentforce Sales Agent proactively creates tasks, drafts call plans, and orchestrates follow-ups with guardrails.',
  },
  {
    module: 'core_crm',
    veevaComponent: 'Structured Data (EDW)',
    lscComponent: 'Data Cloud Semantic Layer',
    migrationMethod: 'Re-implementation',
    complexity: 'High',
    rationale: 'Unified semantic layer provides consistent business definitions across all Salesforce clouds. Replaces point-to-point ETL with declarative data modeling.',
  },
  {
    module: 'core_crm',
    veevaComponent: 'Unstructured Data (Call Notes)',
    lscComponent: 'Data Cloud Intelligent Context (Vector DB)',
    migrationMethod: 'Re-implementation',
    complexity: 'High',
    rationale: 'Vector embeddings enable semantic search across historical call notes and documents. Powers Agentforce with contextual retrieval augmented generation (RAG).',
  },
  {
    module: 'core_crm',
    veevaComponent: 'Veeva Approved Email',
    lscComponent: 'Marketing Cloud — Approved Email Journeys',
    migrationMethod: 'Re-implementation',
    complexity: 'Medium',
    rationale: 'Marketing Cloud provides enterprise-grade email journeys with consent-aware send classification and real-time analytics.',
  },
  {
    module: 'core_crm',
    veevaComponent: 'Veeva Engage (Remote Detailing)',
    lscComponent: 'Marketing Cloud + LSC OmniScript',
    migrationMethod: 'Re-implementation',
    complexity: 'Medium',
    rationale: 'Remote detailing is rebuilt using OmniScript for scheduling and MC for content delivery, integrated via Platform Events.',
  },

  /* ======================================================================== */
  /*  PromoMats                                                               */
  /* ======================================================================== */
  {
    module: 'promomats',
    veevaComponent: 'Vault PromoMats (Content Repository)',
    lscComponent: 'Salesforce CMS + Custom Content Objects',
    migrationMethod: 'Data Migration',
    complexity: 'High',
    rationale: 'Promotional material metadata and assets are migrated to Salesforce CMS with custom objects for MLR workflow tracking.',
  },
  {
    module: 'promomats',
    veevaComponent: 'Vault PromoMats MLR Workflow',
    lscComponent: 'Salesforce Approval Processes + Flow',
    migrationMethod: 'Re-implementation',
    complexity: 'Medium',
    rationale: 'Salesforce Approval Processes provide configurable MLR routing with escalation rules and mobile approval support.',
  },
  {
    module: 'promomats',
    veevaComponent: 'Vault PromoMats Distribution',
    lscComponent: 'Marketing Cloud Content Builder',
    migrationMethod: 'Re-implementation',
    complexity: 'Medium',
    rationale: 'MC Content Builder enables omnichannel distribution of approved materials with expiry tracking and withdrawal automation.',
  },

  /* ======================================================================== */
  /*  Medical Affairs                                                         */
  /* ======================================================================== */
  {
    module: 'medical',
    veevaComponent: 'Veeva Medical CRM (MSL Activity)',
    lscComponent: 'LSC Visit (Medical Record Type)',
    migrationMethod: 'Configuration',
    complexity: 'Medium',
    rationale: 'A dedicated Visit record type for MSL interactions leverages existing Visit infrastructure with medical-specific field sets.',
  },
  {
    module: 'medical',
    veevaComponent: 'Veeva Medical Information',
    lscComponent: 'LSC OmniScript + Case Object',
    migrationMethod: 'Re-implementation',
    complexity: 'Medium',
    rationale: 'MI request intake via OmniScript with triage routing and Case-based tracking provides a unified queue for medical teams.',
  },
  {
    module: 'medical',
    veevaComponent: 'Veeva KOL Management',
    lscComponent: 'LSC PersonAccount + Custom Scoring',
    migrationMethod: 'Re-implementation',
    complexity: 'Low',
    rationale: 'PersonAccount extensions with calculated engagement scores and Data Cloud segments provide richer KOL profiling.',
  },
  {
    module: 'medical',
    veevaComponent: 'Veeva Events Management',
    lscComponent: 'LSC Campaign + Custom Congress Object',
    migrationMethod: 'Re-implementation',
    complexity: 'Low',
    rationale: 'Campaign objects combined with custom congress interaction records track MSL attendance and scientific engagement.',
  },

  /* ======================================================================== */
  /*  Clinical / CTMS                                                         */
  /* ======================================================================== */
  {
    module: 'clinical',
    veevaComponent: 'Vault CTMS (Trial Management)',
    lscComponent: 'LSC CareProgram / CareProgramEnrollee',
    migrationMethod: 'API Integration',
    complexity: 'High',
    rationale: 'CareProgram objects model clinical trials; MuleSoft integration maintains bidirectional sync with existing CTMS.',
  },
  {
    module: 'clinical',
    veevaComponent: 'Veeva Site Connect',
    lscComponent: 'LSC AssessmentTask + Experience Cloud',
    migrationMethod: 'Re-implementation',
    complexity: 'High',
    rationale: 'AssessmentTask objects support site feasibility scoring, while Experience Cloud provides investigator-facing portals.',
  },
  {
    module: 'clinical',
    veevaComponent: 'Vault CTMS Study Startup',
    lscComponent: 'LSC ActionPlanTemplate + Flow Orchestration',
    migrationMethod: 'Re-implementation',
    complexity: 'Medium',
    rationale: 'Flow Orchestration automates study startup checklists with milestone tracking and approval routing.',
  },

  /* ======================================================================== */
  /*  Safety                                                                  */
  /* ======================================================================== */
  {
    module: 'safety',
    veevaComponent: 'Vault Safety (AE Intake)',
    lscComponent: 'LSC OmniScript + Case Management',
    migrationMethod: 'Re-implementation',
    complexity: 'High',
    rationale: 'OmniScript-driven AE intake with MedDRA coding, feeding into Case Management for triage and regulatory clock-start tracking.',
  },
  {
    module: 'safety',
    veevaComponent: 'Vault Safety (Case Processing)',
    lscComponent: 'LSC IntegrationProcedure + MuleSoft',
    migrationMethod: 'API Integration',
    complexity: 'High',
    rationale: 'Complex case processing remains in Vault Safety; MuleSoft integration provides bidirectional sync for field-initiated AEs.',
  },
  {
    module: 'safety',
    veevaComponent: 'Vault Safety (E2B Submissions)',
    lscComponent: 'Custom E2B XML Builder + Gateway',
    migrationMethod: 'Re-implementation',
    complexity: 'High',
    rationale: 'Automated ICSR generation and E2B(R3) XML submission pipeline built on Integration Procedures with audit trail.',
  },
  {
    module: 'safety',
    veevaComponent: 'Vault Safety (Signal Detection)',
    lscComponent: 'Tableau Next (Pulse) + Data Cloud Segments',
    migrationMethod: 'Re-implementation',
    complexity: 'Medium',
    rationale: 'Safety signal dashboards leverage Tableau Pulse with Data Cloud aggregation for trending and threshold alerting. Automated anomaly detection for signal triage.',
  },

  /* ======================================================================== */
  /*  Quality / QMS                                                           */
  /* ======================================================================== */
  {
    module: 'quality',
    veevaComponent: 'Vault QMS (CAPA)',
    lscComponent: 'LSC OmniScript + ActionPlanTemplate',
    migrationMethod: 'Re-implementation',
    complexity: 'Medium',
    rationale: 'CAPA workflows built on OmniScript with ActionPlanTemplates for structured corrective action tracking.',
  },
  {
    module: 'quality',
    veevaComponent: 'Vault QMS (Deviations)',
    lscComponent: 'LSC OmniScript + Custom Deviation Object',
    migrationMethod: 'Re-implementation',
    complexity: 'Medium',
    rationale: 'OmniScript-driven deviation intake with root cause analysis forms and quality event trending dashboards.',
  },
  {
    module: 'quality',
    veevaComponent: 'Vault QMS (Change Control)',
    lscComponent: 'Salesforce Approval Process + Flow',
    migrationMethod: 'Re-implementation',
    complexity: 'Medium',
    rationale: 'Change control workflows leverage Flow Builder for impact assessment routing and Approval Processes for sign-off.',
  },
  {
    module: 'quality',
    veevaComponent: 'Vault QualityDocs',
    lscComponent: 'Salesforce Files + ReceivedDocument',
    migrationMethod: 'Data Migration',
    complexity: 'Low',
    rationale: 'Controlled documents migrate to Salesforce Files with ReceivedDocument metadata for lifecycle management.',
  },
];

/* -------------------------------------------------------------------------- */
/*  Phase Duration Matrix                                                     */
/* -------------------------------------------------------------------------- */

interface PhaseTiming {
  durationMonths: number;
  overlapWithNext: number;
}

const PHASE_TIMINGS: Record<MigrationStrategy, Record<PhaseId, PhaseTiming>> = {
  Speed: {
    foundation: { durationMonths: 4, overlapWithNext: 1 },
    commercial_core: { durationMonths: 6, overlapWithNext: 2 },
    omnichannel: { durationMonths: 5, overlapWithNext: 1 },
    expansion: { durationMonths: 7, overlapWithNext: 0 },
  },
  Compliance: {
    foundation: { durationMonths: 5, overlapWithNext: 0 },
    commercial_core: { durationMonths: 8, overlapWithNext: 1 },
    omnichannel: { durationMonths: 6, overlapWithNext: 0 },
    expansion: { durationMonths: 8, overlapWithNext: 0 },
  },
};

export const PHASE_ORDER: PhaseId[] = [
  'foundation',
  'commercial_core',
  'omnichannel',
  'expansion',
];

export const PHASE_LABELS: Record<PhaseId, PhaseLabel> = {
  foundation: 'Foundation',
  commercial_core: 'Commercial Core',
  omnichannel: 'Omnichannel Engagement',
  expansion: 'Expansion & Global Rollout',
};

const PHASE_DESCRIPTIONS: Record<PhaseId, string> = {
  foundation:
    'Establish the Salesforce Org strategy, configure Data Cloud foundations, and migrate Core Consent from Veeva Vault to LSC IndividualConsent / AuthorizationForm objects. Stand up DevOps pipelines and governance frameworks.',
  commercial_core:
    'Build the HCP 360 profile on Data Cloud, implement Visit Management with LSC Visit / VisitedParty objects, and replace Veeva MyInsights with Tableau Next (Pulse) for embedded insights.',
  omnichannel:
    'Integrate Marketing Cloud for Approved Email and multi-channel journeys. Deploy Agentforce (Sales Agent) to autonomously orchestrate HCP engagement with AI guardrails.',
  expansion:
    'Extend the platform to Clinical Operations (AssessmentTask, CareProgram), Medical Affairs workflows, and roll out to remaining global affiliates with localized compliance packs.',
};

/* -------------------------------------------------------------------------- */
/*  Key Deliverables (Base + Module-Specific)                                 */
/* -------------------------------------------------------------------------- */

/** Base deliverables for each phase (Core CRM only). */
const BASE_DELIVERABLES: Record<PhaseId, string[]> = {
  foundation: [
    'Org Architecture & Security',
    'Data Cloud Identity Resolution',
    'Core Consent Management',
  ],
  commercial_core: [
    'HCP 360 Profile',
    'Call Planning & Visit Management',
    'Sample Tracking',
  ],
  omnichannel: [
    'Marketing Cloud Integration',
    'Approved Email Journeys',
    'Next Best Action Engine',
  ],
  expansion: [
    'Global Affiliate Rollout',
    'Veeva Decommissioning',
  ],
};

/** Module-specific deliverables injected when a module is selected. */
interface ModuleDeliverable {
  moduleId: VeevaModuleId;
  targetPhase: PhaseId;
  deliverable: string;
}

const MODULE_DELIVERABLES: ModuleDeliverable[] = [
  /* PromoMats */
  { moduleId: 'promomats', targetPhase: 'commercial_core', deliverable: 'MLR Review Workflow' },
  { moduleId: 'promomats', targetPhase: 'omnichannel', deliverable: 'Approved Content Distribution' },

  /* Medical Affairs */
  { moduleId: 'medical', targetPhase: 'expansion', deliverable: 'Medical Information Requests' },
  { moduleId: 'medical', targetPhase: 'expansion', deliverable: 'KOL Engagement Tracking' },

  /* Clinical */
  { moduleId: 'clinical', targetPhase: 'commercial_core', deliverable: 'Site Management (CTMS)' },
  { moduleId: 'clinical', targetPhase: 'expansion', deliverable: 'Study Startup & Enrollment' },

  /* Safety */
  { moduleId: 'safety', targetPhase: 'commercial_core', deliverable: 'Adverse Event Capture' },
  { moduleId: 'safety', targetPhase: 'omnichannel', deliverable: 'Safety Signal Integration' },
  { moduleId: 'safety', targetPhase: 'expansion', deliverable: 'E2B(R3) Submission Pipeline' },

  /* Quality */
  { moduleId: 'quality', targetPhase: 'expansion', deliverable: 'CAPA & Deviation Management' },
  { moduleId: 'quality', targetPhase: 'expansion', deliverable: 'Change Control Workflows' },
];

/* -------------------------------------------------------------------------- */
/*  Epic Templates — Base Plan (Core CRM)                                     */
/* -------------------------------------------------------------------------- */

interface EpicTemplate {
  name: string;
  description: string;
  effortPoints: number;
  lscObjects: LSCObjectFamily[];
  veevaModulesReplaced: string[];
  features: string[];
  milestoneFractions: { name: string; fraction: number; isGate: boolean }[];
  internalDeps: string[];
}

const EPIC_TEMPLATES: Record<PhaseId, EpicTemplate[]> = {
  foundation: [
    {
      name: 'Salesforce Org Strategy & Provisioning',
      description:
        'Define single-org vs. multi-org architecture, provision Production + sandbox tiers, configure Shield encryption, Event Monitoring, and Field Audit Trail for GxP readiness.',
      effortPoints: 34,
      lscObjects: ['Account', 'PersonAccount'],
      veevaModulesReplaced: ['Veeva CRM Org'],
      features: [
        'Single vs. Multi-Org Architecture Decision',
        'Production & Sandbox Tier Provisioning',
        'Shield Platform Encryption Setup',
        'Event Monitoring Configuration',
        'Field Audit Trail for GxP Readiness',
      ],
      milestoneFractions: [
        { name: 'Architecture Decision Record signed off', fraction: 0.25, isGate: true },
        { name: 'Production org provisioned', fraction: 0.5, isGate: false },
        { name: 'Shield & Event Monitoring configured', fraction: 0.75, isGate: false },
        { name: 'Org Strategy gate review', fraction: 0.95, isGate: true },
      ],
      internalDeps: [],
    },
    {
      name: 'Data Cloud Setup & Identity Resolution',
      description:
        'Ingest HCP/HCO reference data (IQVIA OneKey, Veeva OpenData) into Data Cloud. Configure Identity Resolution rulesets to create unified HCP profiles across affiliates.',
      effortPoints: 55,
      lscObjects: ['DataCloudIdentityResolution', 'DataCloudSegment', 'PersonAccount'],
      veevaModulesReplaced: ['Veeva Network', 'Veeva OpenData Connector'],
      features: [
        'HCP/HCO Reference Data Ingestion Pipeline',
        'IQVIA OneKey Connector Integration',
        'Identity Resolution Ruleset Configuration',
        'Unified Profile Validation & QA',
        'Golden Record Match Rate Scoring (≥ 95%)',
      ],
      milestoneFractions: [
        { name: 'Data ingestion pipelines live (DEV)', fraction: 0.3, isGate: false },
        { name: 'Identity Resolution rules validated', fraction: 0.6, isGate: true },
        { name: 'Golden Record match rate ≥ 95%', fraction: 0.85, isGate: true },
      ],
      internalDeps: ['Salesforce Org Strategy & Provisioning'],
    },
    {
      name: 'Core Consent Migration',
      description:
        'Migrate Veeva Vault consent records to LSC IndividualConsent, ConsentDocument, and AuthorizationForm objects. Map Veeva consent types to DataUsePurpose and ContactPointConsent. Validate regulatory traceability for GDPR / PDPA markets.',
      effortPoints: 89,
      lscObjects: [
        'IndividualConsent',
        'ConsentDocument',
        'AuthorizationForm',
        'DataUsePurpose',
        'ContactPointConsent',
      ],
      veevaModulesReplaced: ['Veeva Consent', 'Veeva Vault eConsent'],
      features: [
        'Consent Type Mapping (Veeva → LSC)',
        'ETL Pipeline for Consent Records',
        'IndividualConsent & AuthorizationForm Load',
        'DataUsePurpose & ContactPointConsent Mapping',
        'GDPR / PDPA Regulatory Traceability Audit',
      ],
      milestoneFractions: [
        { name: 'Consent data mapping document approved', fraction: 0.15, isGate: true },
        { name: 'ETL pipeline for consent records complete', fraction: 0.4, isGate: false },
        { name: 'Regulatory traceability audit passed', fraction: 0.7, isGate: true },
        { name: 'Consent UAT sign-off (pilot market)', fraction: 0.9, isGate: true },
      ],
      internalDeps: ['Data Cloud Setup & Identity Resolution'],
    },
    {
      name: 'DevOps & CI/CD Pipeline',
      description:
        'Implement Salesforce DX project structure, GitHub branching strategy, scratch-org-based CI with Copado or Gearset, and automated PMD / ESLint quality gates.',
      effortPoints: 21,
      lscObjects: [],
      veevaModulesReplaced: [],
      features: [
        'SFDX Project Structure & Metadata Layout',
        'GitHub Branching Strategy & PR Workflow',
        'Scratch-Org CI with Copado / Gearset',
        'Automated PMD & ESLint Quality Gates',
        'Continuous Deployment to UAT Sandbox',
      ],
      milestoneFractions: [
        { name: 'SFDX project scaffold and repo created', fraction: 0.2, isGate: false },
        { name: 'CI pipeline green on first PR', fraction: 0.5, isGate: false },
        { name: 'CD to UAT sandbox automated', fraction: 0.8, isGate: false },
      ],
      internalDeps: ['Salesforce Org Strategy & Provisioning'],
    },
  ],

  commercial_core: [
    {
      name: 'HCP 360 Profile',
      description:
        'Build a unified HCP 360 view using Data Cloud calculated insights, LSC PersonAccount extensions, and Address standardization. Integrate territory alignment and affiliation hierarchies.',
      effortPoints: 89,
      lscObjects: ['PersonAccount', 'Account', 'Address', 'DataCloudSegment'],
      veevaModulesReplaced: ['Veeva CRM Account Profile', 'Veeva KOL Management'],
      features: [
        'Timeline Activity View (interactions, consents, samples)',
        'Affiliation Hierarchy Management',
        'Territory Alignment Import & Validation',
        'Data Cloud Calculated Insights Configuration',
        'HCP Profile Lightning Page Layout',
      ],
      milestoneFractions: [
        { name: 'HCP data model design review', fraction: 0.1, isGate: true },
        { name: 'Data Cloud calculated insights live', fraction: 0.35, isGate: false },
        { name: 'Territory alignment imported & validated', fraction: 0.55, isGate: false },
        { name: 'HCP 360 page layout UAT complete', fraction: 0.8, isGate: true },
        { name: 'Performance benchmark ≤ 2s load time', fraction: 0.95, isGate: false },
      ],
      internalDeps: [],
    },
    {
      name: 'Visit Management (Call Planning)',
      description:
        'Replace Veeva CRM Call Report with LSC Visit and VisitedParty objects. Build pre-call planning OmniScripts, in-call CLM/detailing launcher, and post-call survey integration.',
      effortPoints: 110,
      lscObjects: ['Visit', 'VisitedParty', 'ActionPlanTemplate', 'OmniScript', 'FlexCard'],
      veevaModulesReplaced: ['Veeva CRM Call Report', 'Veeva CLM', 'Veeva Engage'],
      features: [
        'Pre-Call Planning OmniScript',
        'In-Call CLM / Detailing Launcher',
        'Post-Call Survey Flow & Notes',
        'Offline-Capable Mobile Visit Flow',
        'VisitedParty Multi-Attendee Support',
      ],
      milestoneFractions: [
        { name: 'Visit object schema & page layouts finalized', fraction: 0.15, isGate: false },
        { name: 'Pre-call OmniScript prototype demo', fraction: 0.35, isGate: false },
        { name: 'CLM content rendering POC', fraction: 0.5, isGate: true },
        { name: 'Offline-capable mobile visit flow', fraction: 0.7, isGate: false },
        { name: 'Visit Management UAT sign-off', fraction: 0.9, isGate: true },
      ],
      internalDeps: ['HCP 360 Profile'],
    },
    {
      name: 'Tableau Next & Pulse Insights',
      description:
        'Replace Veeva MyInsights with Tableau Next (Pulse) for embedded, AI-powered insights. Build KPI lenses for call frequency, reach/frequency, and sample drop compliance with automated anomaly detection.',
      effortPoints: 55,
      lscObjects: ['CRMAnalyticsDashboard'],
      veevaModulesReplaced: ['Veeva MyInsights', 'Veeva CRM Reporting'],
      features: [
        'Call Frequency KPI Lens',
        'Reach & Frequency Dashboard',
        'Sample Drop Compliance Report',
        'Tableau CRM Connector Setup',
        'Row-Level Security Predicates',
      ],
      milestoneFractions: [
        { name: 'Analytics data model & security predicates defined', fraction: 0.2, isGate: false },
        { name: 'Core KPI dashboards deployed to UAT', fraction: 0.5, isGate: false },
        { name: 'Tableau CRM connector validated', fraction: 0.75, isGate: false },
        { name: 'Field user acceptance testing complete', fraction: 0.9, isGate: true },
      ],
      internalDeps: ['Visit Management (Call Planning)'],
    },
    {
      name: 'Sample Management',
      description:
        'Implement compliant sample tracking using LSC ReceivedDocument objects and custom Sample Lot / Sample Transaction entities. Integrate with PDMA reporting requirements.',
      effortPoints: 68,
      lscObjects: ['ReceivedDocument', 'Account', 'Visit'],
      veevaModulesReplaced: ['Veeva CRM Sample Management', 'Veeva PDMA Compliance'],
      features: [
        'Sample Lot Tracking & Inventory',
        'Reconciliation Flow Automation',
        'PDMA Report Generation & Export',
        'Sample Transaction Audit Trail',
        'Compliance Sign-Off Workflow',
      ],
      milestoneFractions: [
        { name: 'Sample data model approved by compliance', fraction: 0.2, isGate: true },
        { name: 'Lot tracking & reconciliation flows built', fraction: 0.5, isGate: false },
        { name: 'PDMA report generation validated', fraction: 0.75, isGate: true },
        { name: 'Sample Management UAT sign-off', fraction: 0.9, isGate: true },
      ],
      internalDeps: ['Visit Management (Call Planning)'],
    },
  ],

  omnichannel: [
    {
      name: 'Marketing Cloud Integration',
      description:
        'Connect Marketing Cloud (MC) to LSC via Marketing Cloud Connect. Build Approved Email journeys, configure send classification for HCP opt-in tiers, and map consent status from LSC IndividualConsent to MC Contact model.',
      effortPoints: 89,
      lscObjects: ['MarketingCloudJourney', 'IndividualConsent', 'ContactPointConsent'],
      veevaModulesReplaced: ['Veeva Approved Email', 'Veeva CRM Engage Meeting'],
      features: [
        'Marketing Cloud Connect Configuration',
        'Approved Email Journey Builder Templates',
        'HCP Opt-In Tier Send Classification',
        'Consent-to-MC Bidirectional Sync',
        'Journey Performance Analytics Dashboard',
      ],
      milestoneFractions: [
        { name: 'MC Connect configured in sandbox', fraction: 0.15, isGate: false },
        { name: 'Approved Email journey template live', fraction: 0.4, isGate: false },
        { name: 'Consent-to-MC sync validated end-to-end', fraction: 0.6, isGate: true },
        { name: 'Omnichannel journey UAT sign-off', fraction: 0.85, isGate: true },
      ],
      internalDeps: [],
    },
    {
      name: 'Agentforce (Sales Agent)',
      description:
        'Deploy Agentforce Sales Agent for autonomous HCP engagement orchestration. Configure guardrails (compliance, frequency caps), train on historical call data, and enable proactive task creation and call plan generation.',
      effortPoints: 89,
      lscObjects: ['EinsteinRecommendation', 'FlexCard', 'OmniScript'],
      veevaModulesReplaced: ['Veeva Suggestions', 'Veeva CRM MyInsights Recommendations'],
      features: [
        'Agentforce Agent Configuration & Guardrails',
        'Training Dataset Curation & QA',
        'NBA FlexCard Component for Reps',
        'A/B Testing Framework',
        'Model Performance Monitoring Dashboard',
      ],
      milestoneFractions: [
        { name: 'NBA strategy & data inputs defined', fraction: 0.2, isGate: false },
        { name: 'Model training dataset curated', fraction: 0.4, isGate: false },
        { name: 'NBA recommendations surfacing in DEV', fraction: 0.65, isGate: false },
        { name: 'Business validation of recommendation quality', fraction: 0.85, isGate: true },
      ],
      internalDeps: ['Marketing Cloud Integration'],
    },
    {
      name: 'Omnichannel Orchestration Layer',
      description:
        'Build a unified orchestration layer that coordinates touchpoints across field visits, approved emails, remote detailing (Engage), and third-party congress interactions.',
      effortPoints: 68,
      lscObjects: ['IntegrationProcedure', 'OmniScript', 'DataCloudSegment'],
      veevaModulesReplaced: ['Veeva CRM Multichannel CRM', 'Veeva Engage'],
      features: [
        'Channel Priority Rules Engine',
        'Field Visit Coordination Flows',
        'Remote Detailing (Engage) Integration',
        'Congress Interaction Capture',
        'Cross-Channel Touchpoint Analytics',
      ],
      milestoneFractions: [
        { name: 'Orchestration architecture approved', fraction: 0.2, isGate: true },
        { name: 'Flow Orchestration prototype demo', fraction: 0.45, isGate: false },
        { name: 'Channel priority rules engine tested', fraction: 0.7, isGate: false },
        { name: 'Orchestration layer UAT sign-off', fraction: 0.9, isGate: true },
      ],
      internalDeps: ['Marketing Cloud Integration', 'Agentforce (Sales Agent)'],
    },
  ],

  expansion: [
    {
      name: 'Global Affiliate Rollout',
      description:
        'Package the core LSC solution into an unlocked package with locale-specific metadata sets. Execute phased rollout across remaining affiliates with localized consent packs, language translations, and regional compliance validations.',
      effortPoints: 144,
      lscObjects: [
        'IndividualConsent',
        'AuthorizationForm',
        'DataUsePurpose',
        'PersonAccount',
        'Visit',
      ],
      veevaModulesReplaced: ['Veeva CRM Global Instance'],
      features: [
        'Unlocked Package Build & Versioning',
        'Locale-Specific Metadata Sets',
        'Wave 1 Deployment (3 pilot markets)',
        'Wave 2 Deployment (5 markets)',
        'Regional Compliance Pack Validation',
      ],
      milestoneFractions: [
        { name: 'Unlocked package v1.0 created', fraction: 0.1, isGate: false },
        { name: 'Wave 1 affiliates (3 markets) go-live', fraction: 0.3, isGate: true },
        { name: 'Wave 2 affiliates (5 markets) go-live', fraction: 0.55, isGate: true },
        { name: 'Wave 3 affiliates (remaining) go-live', fraction: 0.8, isGate: true },
        { name: 'Global hypercare complete', fraction: 0.95, isGate: false },
      ],
      internalDeps: [],
    },
    {
      name: 'Veeva Decommissioning & Data Archival',
      description:
        'Execute the phased shutdown of Veeva CRM instances. Archive historical call data, consent audit trails, and sample transaction logs into Salesforce Big Objects and cold storage (S3 / Glacier).',
      effortPoints: 34,
      lscObjects: [],
      veevaModulesReplaced: ['Veeva CRM (all modules)'],
      features: [
        'Data Archival Strategy & Mapping',
        'Historical Data Migration to Big Objects',
        'Cold Storage Export (S3 / Glacier)',
        'Veeva License Termination Workflow',
        'Environment Teardown & Audit',
      ],
      milestoneFractions: [
        { name: 'Data archival strategy approved', fraction: 0.2, isGate: true },
        { name: 'Historical data migrated to Big Objects', fraction: 0.5, isGate: false },
        { name: 'Veeva license termination notice sent', fraction: 0.75, isGate: true },
        { name: 'Final decommission & environment teardown', fraction: 0.95, isGate: true },
      ],
      internalDeps: ['Global Affiliate Rollout'],
    },
  ],
};

/* -------------------------------------------------------------------------- */
/*  Module-Injected Epic Templates                                            */
/* -------------------------------------------------------------------------- */
/*  Each optional Veeva module, when selected, injects additional epics into  */
/*  the appropriate phase. The effort / milestones scale with complexity.      */
/* -------------------------------------------------------------------------- */

interface ModuleEpicTemplate extends EpicTemplate {
  /** Which phase this epic should be injected into. */
  targetPhase: PhaseId;
  /** The module that owns this epic. */
  moduleId: VeevaModuleId;
}

const MODULE_EPIC_TEMPLATES: ModuleEpicTemplate[] = [
  /* ---- PromoMats ---- */
  {
    moduleId: 'promomats',
    targetPhase: 'commercial_core',
    name: 'PromoMats: MLR Review Workflow',
    description:
      'Build Medical-Legal-Review (MLR) workflow on Salesforce using Approval Processes and custom PromoMats objects. Migrate promotional material metadata from Veeva Vault PromoMats. Integrate with CLM content library.',
    effortPoints: 55,
    lscObjects: ['ReceivedDocument', 'ActionPlanTemplate'],
    veevaModulesReplaced: ['Veeva Vault PromoMats'],
    features: [
      'MLR Approval Process Builder',
      'PromoMats Metadata Migration ETL',
      'CLM Content Library Integration',
      'Review Cycle Status Tracking',
      'Material Expiry & Withdrawal Management',
    ],
    milestoneFractions: [
      { name: 'MLR workflow design approved', fraction: 0.15, isGate: true },
      { name: 'PromoMats metadata migration complete', fraction: 0.45, isGate: false },
      { name: 'Content library integration tested', fraction: 0.7, isGate: false },
      { name: 'PromoMats UAT sign-off', fraction: 0.9, isGate: true },
    ],
    internalDeps: [],
  },
  {
    moduleId: 'promomats',
    targetPhase: 'omnichannel',
    name: 'PromoMats: Approved Content Distribution',
    description:
      'Enable omnichannel distribution of MLR-approved content through Marketing Cloud, CLM, and Approved Email channels with expiry and withdrawal tracking.',
    effortPoints: 34,
    lscObjects: ['MarketingCloudJourney', 'FlexCard'],
    veevaModulesReplaced: ['Veeva Vault PromoMats Distribution'],
    features: [
      'MC Content Sync Pipeline',
      'CLM Channel Distribution Rules',
      'Approved Email Asset Publishing',
      'Content Withdrawal Tracking',
      'Distribution Analytics Dashboard',
    ],
    milestoneFractions: [
      { name: 'Content distribution architecture approved', fraction: 0.2, isGate: true },
      { name: 'MC content sync pipeline live', fraction: 0.55, isGate: false },
      { name: 'Content Distribution UAT sign-off', fraction: 0.85, isGate: true },
    ],
    internalDeps: ['Marketing Cloud Integration'],
  },

  /* ---- Medical Affairs ---- */
  {
    moduleId: 'medical',
    targetPhase: 'expansion',
    name: 'Medical Affairs: MI Request Handling',
    description:
      'Build Medical Information request intake, triage, and response workflows. Map MSL interactions to a dedicated Visit Record Type with compliant activity capture. Integrate with publication planning.',
    effortPoints: 68,
    lscObjects: ['Visit', 'VisitedParty', 'ActionPlanTemplate', 'ReceivedDocument'],
    veevaModulesReplaced: ['Veeva Medical CRM', 'Veeva Vault MedComms (partial)'],
    features: [
      'MI Request Intake Form (OmniScript)',
      'Triage & Routing Rules Engine',
      'Standard Response Template Library',
      'MSL Visit Record Type Configuration',
      'Publication Planning Integration',
    ],
    milestoneFractions: [
      { name: 'Med Affairs requirements workshop complete', fraction: 0.15, isGate: false },
      { name: 'MI request handling flows deployed', fraction: 0.4, isGate: false },
      { name: 'KOL engagement scorecard live', fraction: 0.65, isGate: false },
      { name: 'Medical Affairs UAT sign-off', fraction: 0.85, isGate: true },
    ],
    internalDeps: [],
  },
  {
    moduleId: 'medical',
    targetPhase: 'expansion',
    name: 'Medical Affairs: KOL Management & Congress Tracking',
    description:
      'Implement KOL profiling, engagement scoring, and congress interaction tracking. Build dashboards for MSL territory management and scientific engagement metrics.',
    effortPoints: 42,
    lscObjects: ['PersonAccount', 'Visit', 'CRMAnalyticsDashboard'],
    veevaModulesReplaced: ['Veeva KOL Management', 'Veeva Events Management (partial)'],
    features: [
      'KOL Profile & Engagement Scorecard',
      'Engagement History Timeline View',
      'Congress Interaction Capture',
      'MSL Territory Management Dashboard',
      'Scientific Engagement Metrics',
    ],
    milestoneFractions: [
      { name: 'KOL data model approved', fraction: 0.2, isGate: true },
      { name: 'Congress tracking flows live in DEV', fraction: 0.5, isGate: false },
      { name: 'KOL Management UAT sign-off', fraction: 0.85, isGate: true },
    ],
    internalDeps: ['Medical Affairs: MI Request Handling'],
  },

  /* ---- Clinical / CTMS ---- */
  {
    moduleId: 'clinical',
    targetPhase: 'expansion',
    name: 'Clinical: Site Identification & Feasibility',
    description:
      'Extend LSC with AssessmentTask and CareProgram objects to support site identification, investigator profiling, and clinical trial feasibility. Integrate with Veeva Vault CTMS data via MuleSoft.',
    effortPoints: 89,
    lscObjects: ['AssessmentTask', 'CareProgram', 'CareProgramEnrollee', 'CareProgramProduct'],
    veevaModulesReplaced: ['Veeva Vault CTMS (partial)', 'Veeva Site Connect'],
    features: [
      'Site Database Integration (MuleSoft)',
      'Investigator Profile Builder',
      'Feasibility Scoring Model',
      'Site Selection Workflow',
      'CareProgram Object Configuration',
    ],
    milestoneFractions: [
      { name: 'Clinical data model design review', fraction: 0.1, isGate: true },
      { name: 'MuleSoft CTMS integration POC', fraction: 0.3, isGate: false },
      { name: 'Site identification workflows live', fraction: 0.55, isGate: false },
      { name: 'Clinical Ops UAT sign-off', fraction: 0.8, isGate: true },
    ],
    internalDeps: [],
  },
  {
    moduleId: 'clinical',
    targetPhase: 'expansion',
    name: 'Clinical: Study Startup & Enrollment Tracking',
    description:
      'Build study startup workflows, enrollment tracking dashboards, and investigator communication portals. Integrate with CTMS for milestone tracking and payment scheduling.',
    effortPoints: 68,
    lscObjects: ['CareProgram', 'CareProgramEnrollee', 'CRMAnalyticsDashboard'],
    veevaModulesReplaced: ['Veeva Vault CTMS Study Startup'],
    features: [
      'Study Startup Checklist Automation',
      'Enrollment Tracking Dashboard',
      'Investigator Communication Portal',
      'CTMS Milestone Sync (MuleSoft)',
      'Payment Scheduling Module',
    ],
    milestoneFractions: [
      { name: 'Study startup workflow design approved', fraction: 0.15, isGate: true },
      { name: 'Enrollment dashboards deployed to UAT', fraction: 0.5, isGate: false },
      { name: 'CTMS milestone sync validated', fraction: 0.75, isGate: false },
      { name: 'Study Startup UAT sign-off', fraction: 0.9, isGate: true },
    ],
    internalDeps: ['Clinical: Site Identification & Feasibility'],
  },

  /* ---- Safety ---- */
  {
    moduleId: 'safety',
    targetPhase: 'expansion',
    name: 'Safety: Adverse Event Intake & Triage',
    description:
      'Build field-facing AE intake forms via OmniScript with mandatory MedDRA coding. Implement auto-triage rules and regulatory clock-start tracking. Integrate with Veeva Vault Safety for case processing.',
    effortPoints: 89,
    lscObjects: ['OmniScript', 'FlexCard', 'IntegrationProcedure'],
    veevaModulesReplaced: ['Veeva Vault Safety (field intake)'],
    features: [
      'AE Intake OmniScript (field-facing)',
      'MedDRA Coding Integration',
      'Auto-Triage Rules Engine',
      'Regulatory Clock-Start Tracking',
      'GxP Validation Test Scripts (IQ/OQ/PQ)',
    ],
    milestoneFractions: [
      { name: 'AE intake OmniScript prototype', fraction: 0.15, isGate: false },
      { name: 'MedDRA coding integration live', fraction: 0.35, isGate: true },
      { name: 'Regulatory clock-start logic validated', fraction: 0.6, isGate: true },
      { name: 'GxP Validation — Safety Module', fraction: 0.85, isGate: true },
      { name: 'Safety Module UAT sign-off', fraction: 0.95, isGate: true },
    ],
    internalDeps: [],
  },
  {
    moduleId: 'safety',
    targetPhase: 'expansion',
    name: 'Safety: E2B/R3 Submission Pipeline',
    description:
      'Build automated ICSR generation and E2B(R3) XML submission pipeline to regulatory authorities. Implement audit trail and submission tracking dashboard.',
    effortPoints: 55,
    lscObjects: ['IntegrationProcedure', 'CRMAnalyticsDashboard'],
    veevaModulesReplaced: ['Veeva Vault Safety Submissions'],
    features: [
      'ICSR Auto-Generation Engine',
      'E2B(R3) XML Builder & Validator',
      'Regulatory Gateway Registration',
      'Submission Tracking Dashboard',
      'Full Audit Trail Module',
    ],
    milestoneFractions: [
      { name: 'E2B schema mapping approved', fraction: 0.2, isGate: true },
      { name: 'Submission pipeline end-to-end test', fraction: 0.55, isGate: false },
      { name: 'Regulatory authority connectivity verified', fraction: 0.75, isGate: true },
      { name: 'E2B Pipeline UAT sign-off', fraction: 0.9, isGate: true },
    ],
    internalDeps: ['Safety: Adverse Event Intake & Triage'],
  },

  /* ---- Quality / QMS ---- */
  {
    moduleId: 'quality',
    targetPhase: 'expansion',
    name: 'Quality: CAPA & Deviation Management',
    description:
      'Implement Corrective and Preventive Action (CAPA) workflows, deviation tracking, and root cause analysis forms. Build quality event dashboards with trending analytics.',
    effortPoints: 55,
    lscObjects: ['ActionPlanTemplate', 'OmniScript', 'CRMAnalyticsDashboard'],
    veevaModulesReplaced: ['Veeva Vault QMS (partial)'],
    features: [
      'CAPA Workflow Builder',
      'Deviation Tracking Form (OmniScript)',
      'Root Cause Analysis Tool',
      'Quality Event Trending Dashboard',
      'Corrective Action Verification',
    ],
    milestoneFractions: [
      { name: 'CAPA workflow design approved', fraction: 0.15, isGate: true },
      { name: 'Deviation tracking forms live in DEV', fraction: 0.4, isGate: false },
      { name: 'Quality trending dashboards deployed', fraction: 0.65, isGate: false },
      { name: 'GxP Validation — QMS Module', fraction: 0.85, isGate: true },
      { name: 'Quality UAT sign-off', fraction: 0.92, isGate: true },
    ],
    internalDeps: [],
  },
  {
    moduleId: 'quality',
    targetPhase: 'expansion',
    name: 'Quality: Change Control & Document Management',
    description:
      'Build change control workflows with impact assessment, approval routing, and implementation tracking. Integrate document management with controlled document lifecycle.',
    effortPoints: 42,
    lscObjects: ['ReceivedDocument', 'ActionPlanTemplate', 'IntegrationProcedure'],
    veevaModulesReplaced: ['Veeva Vault QMS Change Control', 'Veeva Vault QualityDocs'],
    features: [
      'Change Impact Assessment Form',
      'Approval Routing Engine',
      'Implementation Tracker',
      'Controlled Document Lifecycle Manager',
      'Document Version Control & Audit',
    ],
    milestoneFractions: [
      { name: 'Change control process mapping approved', fraction: 0.2, isGate: true },
      { name: 'Document lifecycle workflows live', fraction: 0.5, isGate: false },
      { name: 'Change Control UAT sign-off', fraction: 0.85, isGate: true },
    ],
    internalDeps: ['Quality: CAPA & Deviation Management'],
  },
];

/* -------------------------------------------------------------------------- */
/*  Module-Injected Risk Templates                                            */
/* -------------------------------------------------------------------------- */

interface ModuleRiskTemplate {
  moduleId: VeevaModuleId;
  targetPhase: PhaseId;
  category: RiskCategory;
  severity: RiskSeverity;
  title: string;
  description: string;
  mitigation: string;
  likelihood: number;
  impact: number;
  owner: TeamRole;
}

const MODULE_RISK_TEMPLATES: ModuleRiskTemplate[] = [
  {
    moduleId: 'promomats',
    targetPhase: 'commercial_core',
    category: 'change_management',
    severity: 'medium',
    title: 'MLR reviewer adoption of new workflow',
    description: 'Medical-Legal-Review team may resist switching from familiar Vault PromoMats UI to new Salesforce-based approval process.',
    mitigation: 'Co-design MLR workflow with reviewers. Provide side-by-side training. Run pilot with single brand team before full rollout.',
    likelihood: 0.45,
    impact: 0.55,
    owner: 'change_management_lead',
  },
  {
    moduleId: 'medical',
    targetPhase: 'expansion',
    category: 'change_management',
    severity: 'medium',
    title: 'MSL workflow adoption resistance',
    description: 'MSLs may perceive new LSC-based activity capture as overly burdensome compared to lightweight Veeva Medical CRM.',
    mitigation: 'Co-design workflows with MSL advisory board. Minimize mandatory fields. Provide voice-to-text call note capture.',
    likelihood: 0.45,
    impact: 0.5,
    owner: 'change_management_lead',
  },
  {
    moduleId: 'clinical',
    targetPhase: 'expansion',
    category: 'data_migration',
    severity: 'high',
    title: 'CTMS integration data quality issues',
    description: 'Clinical trial data from Veeva Vault CTMS may have inconsistent site IDs and investigator records, breaking LSC AssessmentTask linkages.',
    mitigation: 'Run data profiling on CTMS exports. Implement fuzzy-match reconciliation with MDM layer. Validate with clinical ops team.',
    likelihood: 0.4,
    impact: 0.7,
    owner: 'data_migration_lead',
  },
  {
    moduleId: 'clinical',
    targetPhase: 'expansion',
    category: 'integration',
    severity: 'high',
    title: 'MuleSoft CTMS API latency',
    description: 'Real-time CTMS data sync via MuleSoft may exceed acceptable latency thresholds for site-facing workflows.',
    mitigation: 'Implement async integration with CDC. Use Data Cloud for near-real-time materialized views. Set SLA with MuleSoft team.',
    likelihood: 0.35,
    impact: 0.65,
    owner: 'mulesoft_integration_lead',
  },
  {
    moduleId: 'safety',
    targetPhase: 'expansion',
    category: 'regulatory_compliance',
    severity: 'critical',
    title: 'GxP validation failure for Safety module',
    description: 'The AE intake and E2B submission pipeline must pass Computer System Validation (CSV). Failures delay regulatory agency connectivity and risk non-compliance with pharmacovigilance timelines.',
    mitigation: 'Engage CSV specialist from day 1. Build IQ/OQ/PQ test scripts in parallel with development. Schedule pre-validation dry run at 60% completion.',
    likelihood: 0.3,
    impact: 0.95,
    owner: 'csv_validation_lead',
  },
  {
    moduleId: 'safety',
    targetPhase: 'expansion',
    category: 'timeline',
    severity: 'high',
    title: 'Regulatory authority E2B gateway delays',
    description: 'Establishing connectivity with EMA EudraVigilance or FDA FAERS gateways may take longer than planned due to registration and testing requirements.',
    mitigation: 'Begin gateway registration 6 months early. Use sandbox/test gateways for development. Maintain manual submission fallback.',
    likelihood: 0.5,
    impact: 0.7,
    owner: 'csv_validation_lead',
  },
  {
    moduleId: 'quality',
    targetPhase: 'expansion',
    category: 'regulatory_compliance',
    severity: 'high',
    title: 'GxP validation scope creep for QMS',
    description: 'Quality module validation scope may expand beyond CAPA to include all document management, significantly increasing validation effort and timeline.',
    mitigation: 'Define validation scope early with QA. Use risk-based approach (GAMP 5). Implement phased validation with core CAPA first.',
    likelihood: 0.4,
    impact: 0.7,
    owner: 'csv_validation_lead',
  },
];

/* -------------------------------------------------------------------------- */
/*  Module-Injected Resource Additions                                        */
/* -------------------------------------------------------------------------- */

interface ModuleResourceAddition {
  moduleId: VeevaModuleId;
  targetPhase: PhaseId;
  additions: { role: TeamRole; fte: number; isExternal: boolean }[];
}

const MODULE_RESOURCE_ADDITIONS: ModuleResourceAddition[] = [
  { moduleId: 'promomats', targetPhase: 'commercial_core', additions: [
    { role: 'business_analyst', fte: 0.5, isExternal: false },
    { role: 'sf_lead_developer', fte: 1, isExternal: true },
  ]},
  { moduleId: 'promomats', targetPhase: 'omnichannel', additions: [
    { role: 'mulesoft_integration_lead', fte: 0.5, isExternal: true },
  ]},
  { moduleId: 'medical', targetPhase: 'expansion', additions: [
    { role: 'global_process_owner', fte: 0.5, isExternal: false },
    { role: 'sf_lead_developer', fte: 1, isExternal: true },
    { role: 'change_management_lead', fte: 0.5, isExternal: false },
  ]},
  { moduleId: 'clinical', targetPhase: 'expansion', additions: [
    { role: 'etl_developer', fte: 1, isExternal: true },
    { role: 'mulesoft_integration_lead', fte: 1, isExternal: true },
    { role: 'sf_lead_developer', fte: 1, isExternal: true },
    { role: 'csv_validation_lead', fte: 0.5, isExternal: false },
  ]},
  { moduleId: 'safety', targetPhase: 'expansion', additions: [
    { role: 'csv_validation_lead', fte: 1, isExternal: false },
    { role: 'uat_coordinator', fte: 1, isExternal: false },
    { role: 'mulesoft_integration_lead', fte: 1, isExternal: true },
    { role: 'sf_lead_developer', fte: 1, isExternal: true },
  ]},
  { moduleId: 'quality', targetPhase: 'expansion', additions: [
    { role: 'csv_validation_lead', fte: 1, isExternal: false },
    { role: 'business_analyst', fte: 0.5, isExternal: false },
    { role: 'sf_lead_developer', fte: 1, isExternal: true },
  ]},
];

/* -------------------------------------------------------------------------- */
/*  Risk Templates — Base Plan                                                */
/* -------------------------------------------------------------------------- */

interface RiskTemplate {
  category: RiskCategory;
  severity: RiskSeverity;
  title: string;
  description: string;
  mitigation: string;
  likelihood: number;
  impact: number;
  owner: TeamRole;
}

const RISK_TEMPLATES: Record<PhaseId, RiskTemplate[]> = {
  foundation: [
    {
      category: 'regulatory_compliance',
      severity: 'critical',
      title: 'Consent data loss during migration',
      description: 'Incorrect mapping of Veeva Vault consent records to LSC IndividualConsent may result in lost or corrupted consent audit trails, risking GDPR non-compliance.',
      mitigation: 'Implement row-level hash validation between source and target. Run parallel consent systems for 30 days post-migration with automated reconciliation.',
      likelihood: 0.3, impact: 0.95, owner: 'csv_validation_lead',
    },
    {
      category: 'technical',
      severity: 'high',
      title: 'Data Cloud identity resolution accuracy',
      description: 'Low match rates on HCP identity resolution could undermine the entire HCP 360 strategy, leading to duplicate records and unreliable segmentation.',
      mitigation: 'Define acceptance criteria (≥ 95% match rate) early. Engage IQVIA/Veeva OpenData to provide supplementary matching keys.',
      likelihood: 0.4, impact: 0.8, owner: 'data_migration_lead',
    },
    {
      category: 'vendor_dependency',
      severity: 'medium',
      title: 'Salesforce LSC feature GA timing',
      description: 'Certain LSC objects (e.g., enhanced Visit features) may still be in beta/pilot. GA delays could force workarounds or postpone epics.',
      mitigation: 'Maintain a feature dependency register reviewed monthly. Engage Salesforce LSC product team via Premier Success for early access.',
      likelihood: 0.35, impact: 0.6, owner: 'lsc_solution_architect',
    },
  ],
  commercial_core: [
    {
      category: 'change_management',
      severity: 'high',
      title: 'Field user adoption resistance',
      description: 'Sales reps accustomed to Veeva CRM may resist the new Visit Management UX, reducing call logging compliance and data quality.',
      mitigation: 'Run "CRM Champion" program in each affiliate. Deploy interactive walkthroughs (WalkMe / in-app guidance). Measure adoption weekly.',
      likelihood: 0.6, impact: 0.7, owner: 'change_management_lead',
    },
    {
      category: 'data_migration',
      severity: 'high',
      title: 'Historical call data volume exceeds limits',
      description: 'Migrating 5+ years of Veeva Call Reports may breach Salesforce storage allocations and degrade Visit object query performance.',
      mitigation: 'Tier data: migrate 24 months to LSC Visit, archive older data to Big Objects. Pre-purchase additional storage if needed.',
      likelihood: 0.45, impact: 0.65, owner: 'data_migration_lead',
    },
    {
      category: 'integration',
      severity: 'medium',
      title: 'CLM content rendering gaps',
      description: 'Veeva CLM HTML5 presentations may not render identically in the LSC mobile container, requiring content re-authoring.',
      mitigation: 'Audit top 20 CLM decks for compatibility. Budget for re-authoring 30% of content. Evaluate Pitcher or IQVIA OCE Detailer as interim.',
      likelihood: 0.5, impact: 0.5, owner: 'sf_lead_developer',
    },
    {
      category: 'regulatory_compliance',
      severity: 'critical',
      title: 'Sample Management PDMA audit failure',
      description: 'Incomplete sample lot tracking during migration could result in PDMA audit findings, risking FDA warning letters.',
      mitigation: 'Run dual-system sample tracking for 90 days. Perform mock PDMA audit pre-cutover. Engage compliance officer for sign-off.',
      likelihood: 0.25, impact: 0.95, owner: 'csv_validation_lead',
    },
  ],
  omnichannel: [
    {
      category: 'technical',
      severity: 'high',
      title: 'Agentforce model accuracy below threshold',
      description: 'Insufficient or biased historical call data may yield Agentforce actions with < 60% relevance, eroding rep trust and requiring excessive manual override.',
      mitigation: 'Establish minimum training dataset requirements. Implement A/B testing framework with human-in-the-loop validation before full autonomous deployment. Configure strict guardrails.',
      likelihood: 0.4, impact: 0.7, owner: 'data_migration_lead',
    },
    {
      category: 'integration',
      severity: 'medium',
      title: 'Marketing Cloud consent sync latency',
      description: 'Near-real-time consent status sync between LSC and MC may suffer latency, risking non-compliant email sends to opted-out HCPs.',
      mitigation: 'Implement event-driven sync via Platform Events. Add pre-send consent verification in MC Journey Builder decision splits.',
      likelihood: 0.35, impact: 0.8, owner: 'mulesoft_integration_lead',
    },
    {
      category: 'resource',
      severity: 'medium',
      title: 'Marketing Cloud specialist availability',
      description: 'MC specialists with Life Sciences experience are scarce. Delays in onboarding could push Approved Email journeys past target dates.',
      mitigation: 'Engage Salesforce Professional Services or certified SI partner. Cross-train existing team on MC fundamentals.',
      likelihood: 0.5, impact: 0.55, owner: 'program_director',
    },
  ],
  expansion: [
    {
      category: 'timeline',
      severity: 'high',
      title: 'Affiliate rollout delays due to local regulations',
      description: 'Each market may impose unique data residency, consent, or labeling requirements that slow down the unlocked package deployment.',
      mitigation: 'Create per-market compliance checklists. Assign regional compliance SMEs. Allow 4-week buffer per wave.',
      likelihood: 0.6, impact: 0.65, owner: 'csv_validation_lead',
    },
    {
      category: 'vendor_dependency',
      severity: 'critical',
      title: 'Veeva contractual exit complexity',
      description: 'Multi-year Veeva contracts with auto-renewal clauses may impose financial penalties or restrict data export during migration.',
      mitigation: 'Engage legal counsel 12 months before planned decommission. Negotiate data portability terms. Escrow critical datasets.',
      likelihood: 0.3, impact: 0.9, owner: 'program_director',
    },
  ],
};

/* -------------------------------------------------------------------------- */
/*  Resource Plan Templates — Base Plan                                       */
/* -------------------------------------------------------------------------- */

interface ResourceTemplate {
  role: TeamRole;
  baseFte: number;
  isExternal: boolean;
}

/**
 * Base FTE allocations per phase reflecting enterprise ramping curves:
 *   • Data team  — starts LOW in P1, PEAKS in P2/P3, tapers in P4
 *   • OCM team   — LOW in P1, builds P2/P3, PEAKS in P4 (Global Rollout)
 *   • Quality    — steady-state with spikes before phase gates
 *   • Tech       — HIGH in P1 (Foundation) & P2 (Core Build), moderate P3/P4
 *   • PMO        — consistent governance across all phases
 *   • Functional — ramps with delivery phases
 */
const RESOURCE_TEMPLATES: Record<PhaseId, ResourceTemplate[]> = {
  foundation: [
    /* PMO & Governance — full presence from day 1 */
    { role: 'program_director', baseFte: 1, isExternal: false },
    { role: 'project_manager', baseFte: 1, isExternal: false },
    { role: 'scrum_master', baseFte: 0.5, isExternal: false },
    /* Functional & Product — requirements gathering */
    { role: 'global_process_owner', baseFte: 1, isExternal: false },
    { role: 'business_analyst', baseFte: 1, isExternal: false },
    /* Technical & Architecture — HIGH (org strategy, Data Cloud setup) */
    { role: 'lsc_solution_architect', baseFte: 1.5, isExternal: false },
    { role: 'sf_lead_developer', baseFte: 1, isExternal: true },
    { role: 'mulesoft_integration_lead', baseFte: 0.5, isExternal: true },
    { role: 'release_manager', baseFte: 0.5, isExternal: true },
    /* Data & Migration — LOW start (profiling & mapping) */
    { role: 'data_migration_lead', baseFte: 0.5, isExternal: false },
    { role: 'etl_developer', baseFte: 0.5, isExternal: true },
    /* Quality & Validation — light; setting up CSV framework */
    { role: 'csv_validation_lead', baseFte: 0.5, isExternal: false },
    /* OCM & Training — LOW (stakeholder mapping only) */
    { role: 'change_management_lead', baseFte: 0.5, isExternal: false },
  ],
  commercial_core: [
    /* PMO */
    { role: 'program_director', baseFte: 1, isExternal: false },
    { role: 'project_manager', baseFte: 1, isExternal: false },
    { role: 'scrum_master', baseFte: 1, isExternal: false },
    /* Functional — deep process design */
    { role: 'global_process_owner', baseFte: 1.5, isExternal: false },
    { role: 'business_analyst', baseFte: 2, isExternal: false },
    /* Technical — HIGH (core build) */
    { role: 'lsc_solution_architect', baseFte: 1, isExternal: false },
    { role: 'sf_lead_developer', baseFte: 3, isExternal: true },
    { role: 'mulesoft_integration_lead', baseFte: 1.5, isExternal: true },
    { role: 'release_manager', baseFte: 1, isExternal: true },
    /* Data — PEAK (Veeva data extraction & loading) */
    { role: 'data_migration_lead', baseFte: 1.5, isExternal: false },
    { role: 'etl_developer', baseFte: 2, isExternal: true },
    /* Quality — steady + gate spike */
    { role: 'csv_validation_lead', baseFte: 1, isExternal: false },
    { role: 'uat_coordinator', baseFte: 1, isExternal: false },
    /* OCM — building momentum */
    { role: 'change_management_lead', baseFte: 1, isExternal: false },
    { role: 'training_lead', baseFte: 0.5, isExternal: false },
  ],
  omnichannel: [
    /* PMO */
    { role: 'program_director', baseFte: 1, isExternal: false },
    { role: 'project_manager', baseFte: 1, isExternal: false },
    { role: 'scrum_master', baseFte: 1, isExternal: false },
    /* Functional */
    { role: 'global_process_owner', baseFte: 1, isExternal: false },
    { role: 'business_analyst', baseFte: 1.5, isExternal: false },
    /* Technical — integration-heavy (Marketing Cloud, Agentforce) */
    { role: 'lsc_solution_architect', baseFte: 1, isExternal: false },
    { role: 'sf_lead_developer', baseFte: 2, isExternal: true },
    { role: 'mulesoft_integration_lead', baseFte: 2, isExternal: true },
    { role: 'release_manager', baseFte: 1, isExternal: true },
    /* Data — PEAK (consent sync, segment migration) */
    { role: 'data_migration_lead', baseFte: 1.5, isExternal: false },
    { role: 'etl_developer', baseFte: 1.5, isExternal: true },
    /* Quality — spike before omnichannel gate */
    { role: 'csv_validation_lead', baseFte: 1.5, isExternal: false },
    { role: 'uat_coordinator', baseFte: 1, isExternal: false },
    /* OCM — accelerating adoption programs */
    { role: 'change_management_lead', baseFte: 1.5, isExternal: false },
    { role: 'training_lead', baseFte: 1, isExternal: false },
  ],
  expansion: [
    /* PMO — sustained governance through rollout waves */
    { role: 'program_director', baseFte: 1, isExternal: false },
    { role: 'project_manager', baseFte: 1, isExternal: false },
    { role: 'scrum_master', baseFte: 0.5, isExternal: false },
    /* Functional — affiliate adaptation */
    { role: 'global_process_owner', baseFte: 1.5, isExternal: false },
    { role: 'business_analyst', baseFte: 1.5, isExternal: false },
    /* Technical — moderate (config per market, not new build) */
    { role: 'lsc_solution_architect', baseFte: 0.5, isExternal: false },
    { role: 'sf_lead_developer', baseFte: 2, isExternal: true },
    { role: 'mulesoft_integration_lead', baseFte: 1, isExternal: true },
    { role: 'release_manager', baseFte: 1.5, isExternal: true },
    /* Data — taper (mostly verification & delta loads) */
    { role: 'data_migration_lead', baseFte: 0.5, isExternal: false },
    { role: 'etl_developer', baseFte: 0.5, isExternal: true },
    /* Quality — spike (per-market validation, GxP modules) */
    { role: 'csv_validation_lead', baseFte: 1.5, isExternal: false },
    { role: 'uat_coordinator', baseFte: 1.5, isExternal: false },
    /* OCM — PEAK (global training rollout, hyper-care) */
    { role: 'change_management_lead', baseFte: 2, isExternal: false },
    { role: 'training_lead', baseFte: 2, isExternal: false },
  ],
};

/** Monthly blended rate per FTE by role (USD). Exported for use in Resource Plan view. */
export const MONTHLY_COST_PER_FTE: Record<TeamRole, number> = {
  /* PMO & Governance */
  program_director: 25_000,
  project_manager: 18_000,
  scrum_master: 14_000,
  /* Functional & Product */
  global_process_owner: 22_000,
  business_analyst: 15_000,
  /* Technical & Architecture */
  lsc_solution_architect: 24_000,
  sf_lead_developer: 18_000,
  mulesoft_integration_lead: 20_000,
  release_manager: 16_000,
  /* Data & Migration */
  data_migration_lead: 19_000,
  etl_developer: 16_000,
  /* Quality & Validation */
  csv_validation_lead: 17_000,
  uat_coordinator: 14_000,
  /* OCM & Training */
  change_management_lead: 18_000,
  training_lead: 15_000,
};

/** Human-readable labels for each TeamRole. */
export const ROLE_LABELS: Record<TeamRole, string> = {
  program_director: 'Program Director',
  project_manager: 'Project Manager',
  scrum_master: 'Scrum Master',
  global_process_owner: 'Global Process Owner',
  business_analyst: 'Business Analyst',
  lsc_solution_architect: 'LSC Solution Architect',
  sf_lead_developer: 'Salesforce Lead Developer',
  mulesoft_integration_lead: 'MuleSoft Integration Lead',
  release_manager: 'Release Manager',
  data_migration_lead: 'Data Migration Lead',
  etl_developer: 'ETL Developer (Veeva Extract)',
  csv_validation_lead: 'CSV / Validation Lead',
  uat_coordinator: 'UAT Coordinator',
  change_management_lead: 'Change Management Lead',
  training_lead: 'Training Lead',
};

/** Workstream assignment for each role. */
export const ROLE_WORKSTREAM: Record<TeamRole, Workstream> = {
  program_director: 'PMO & Governance',
  project_manager: 'PMO & Governance',
  scrum_master: 'PMO & Governance',
  global_process_owner: 'Functional & Product',
  business_analyst: 'Functional & Product',
  lsc_solution_architect: 'Technical & Architecture',
  sf_lead_developer: 'Technical & Architecture',
  mulesoft_integration_lead: 'Technical & Architecture',
  release_manager: 'Technical & Architecture',
  data_migration_lead: 'Data & Migration',
  etl_developer: 'Data & Migration',
  csv_validation_lead: 'Quality & Validation',
  uat_coordinator: 'Quality & Validation',
  change_management_lead: 'OCM & Training',
  training_lead: 'OCM & Training',
};

/**
 * Role category buckets for cost-curve breakdown.
 * Derived from workstream: Technical = build/test/data, Business = governance/change/product.
 */
export const ROLE_CATEGORY: Record<TeamRole, 'Technical' | 'Business'> = {
  program_director: 'Business',
  project_manager: 'Business',
  scrum_master: 'Business',
  global_process_owner: 'Business',
  business_analyst: 'Business',
  lsc_solution_architect: 'Technical',
  sf_lead_developer: 'Technical',
  mulesoft_integration_lead: 'Technical',
  release_manager: 'Technical',
  data_migration_lead: 'Technical',
  etl_developer: 'Technical',
  csv_validation_lead: 'Technical',
  uat_coordinator: 'Technical',
  change_management_lead: 'Business',
  training_lead: 'Business',
};

/* -------------------------------------------------------------------------- */
/*  Generator Logic                                                           */
/* -------------------------------------------------------------------------- */

/**
 * Compute the total duration bonus (in months) added to the expansion phase
 * from selected optional modules.
 */
function computeModuleDurationBonus(modules: VeevaModule[]): number {
  let bonus = 0;
  for (const m of modules) {
    if (m.isSelected && !m.isRequired) {
      bonus += COMPLEXITY_DURATION_BONUS[m.complexity];
    }
  }
  return bonus;
}

/**
 * Compute phase date ranges. The expansion phase stretches with module count.
 */
function computePhaseDateRanges(
  startDate: Date,
  strategy: MigrationStrategy,
  modules: VeevaModule[],
): Record<PhaseId, DateRange> {
  const timings = PHASE_TIMINGS[strategy];
  const moduleDurationBonus = computeModuleDurationBonus(modules);
  const ranges = {} as Record<PhaseId, DateRange>;
  let cursor = new Date(startDate);

  for (let i = 0; i < PHASE_ORDER.length; i++) {
    const phaseId = PHASE_ORDER[i];
    const baseTiming = timings[phaseId];
    // Expansion phase absorbs most module-injected work
    const extraMonths = phaseId === 'expansion' ? moduleDurationBonus : 0;
    const durationMonths = baseTiming.durationMonths + extraMonths;

    const phaseStart = new Date(cursor);
    const phaseEnd = addMonths(phaseStart, durationMonths);
    ranges[phaseId] = { start: phaseStart, end: phaseEnd };

    if (i < PHASE_ORDER.length - 1) {
      cursor = addMonths(phaseStart, durationMonths - baseTiming.overlapWithNext);
    }
  }

  return ranges;
}

function scaleFte(baseFte: number, phaseId: PhaseId, affiliateCount: number): number {
  const scaleFactor =
    phaseId === 'expansion'
      ? 1 + (affiliateCount - 1) * 0.08
      : phaseId === 'commercial_core'
        ? 1 + (affiliateCount - 1) * 0.04
        : 1 + (affiliateCount - 1) * 0.02;
  return Math.round(baseFte * scaleFactor * 10) / 10;
}

function buildResourcePlan(
  phaseId: PhaseId,
  durationMonths: number,
  strategy: MigrationStrategy,
  affiliateCount: number,
  modules: VeevaModule[],
): PhaseResourcePlan {
  const templates = RESOURCE_TEMPLATES[phaseId];
  // Speed = 1.2 (compression penalty — more parallel resources needed)
  // Compliance = 1.15 (additional validation / regulatory overhead)
  const strategyMultiplier = strategy === 'Speed' ? 1.2 : 1.15;

  const allocations: ResourceAllocation[] = templates.map((t) => ({
    role: t.role,
    fte: scaleFte(t.baseFte * strategyMultiplier, phaseId, affiliateCount),
    isExternal: t.isExternal,
  }));

  // Inject module-specific resource additions
  const selectedModuleIds = new Set(
    modules.filter((m) => m.isSelected && !m.isRequired).map((m) => m.id),
  );
  const complexityMap = new Map(modules.map((m) => [m.id, m.complexity]));

  for (const addition of MODULE_RESOURCE_ADDITIONS) {
    if (addition.targetPhase !== phaseId) continue;
    if (!selectedModuleIds.has(addition.moduleId)) continue;
    const cplx = complexityMap.get(addition.moduleId) ?? 'Medium';
    const cplxMult = COMPLEXITY_MULTIPLIER[cplx];

    for (const add of addition.additions) {
      const existing = allocations.find((a) => a.role === add.role);
      const scaledFte = Math.round(add.fte * cplxMult * 10) / 10;
      if (existing) {
        existing.fte = Math.round((existing.fte + scaledFte) * 10) / 10;
      } else {
        allocations.push({ role: add.role, fte: scaledFte, isExternal: add.isExternal });
      }
    }
  }

  const monthlyCost = allocations.reduce(
    (sum, a) => sum + a.fte * MONTHLY_COST_PER_FTE[a.role],
    0,
  );
  const totalCost = monthlyCost * durationMonths;

  return {
    phaseId,
    allocations,
    estimatedCostRange: {
      low: Math.round(totalCost * 0.85),
      high: Math.round(totalCost * 1.2),
    },
  };
}

function buildEpics(
  phaseId: PhaseId,
  phaseDateRange: DateRange,
  strategy: MigrationStrategy,
  modules: VeevaModule[],
): Epic[] {
  // --- Base epics ---
  const baseTemplates = EPIC_TEMPLATES[phaseId];
  const nameToId: Record<string, string> = {};

  // First, gather ALL epic names (base + module) for this phase so deps resolve
  const selectedModuleIds = new Set(
    modules.filter((m) => m.isSelected && !m.isRequired).map((m) => m.id),
  );
  const complexityMap = new Map(modules.map((m) => [m.id, m.complexity]));

  const moduleTemplatesForPhase = MODULE_EPIC_TEMPLATES.filter(
    (t) => t.targetPhase === phaseId && selectedModuleIds.has(t.moduleId),
  );

  // Assign IDs
  for (const tmpl of baseTemplates) {
    nameToId[tmpl.name] = nextId('epic');
  }
  for (const tmpl of moduleTemplatesForPhase) {
    nameToId[tmpl.name] = nextId('epic');
  }

  // Helper to build a single epic from a template
  const buildOne = (
    tmpl: EpicTemplate,
    sourceModule?: VeevaModuleId,
  ): Epic => {
    const epicId = nameToId[tmpl.name];
    const cplx = sourceModule ? (complexityMap.get(sourceModule) ?? 'Medium') : 'Medium';
    const cplxMult = sourceModule ? COMPLEXITY_MULTIPLIER[cplx] : 1.0;
    const strategyMult = strategy === 'Compliance' ? 1.1 : 1.0;
    const adjustedEffort = Math.round(tmpl.effortPoints * cplxMult * strategyMult);

    const milestones: Milestone[] = tmpl.milestoneFractions.map((mf) => ({
      id: nextId('ms'),
      name: mf.name,
      description: `Gate for: ${tmpl.name}`,
      targetDate: dateAtFraction(phaseDateRange, mf.fraction),
      status: 'not_started' as Status,
      isGate: mf.isGate,
    }));

    if (strategy === 'Compliance') {
      const hasLateGate = milestones.some(
        (m) => m.isGate && m.targetDate >= dateAtFraction(phaseDateRange, 0.85),
      );
      if (!hasLateGate) {
        milestones.push({
          id: nextId('ms'),
          name: `GxP Validation Gate — ${tmpl.name}`,
          description: `Compliance-mandated validation checkpoint for ${tmpl.name}`,
          targetDate: dateAtFraction(phaseDateRange, 0.92),
          status: 'not_started',
          isGate: true,
        });
      }
    }

    return {
      id: epicId,
      phaseId,
      name: tmpl.name,
      description: tmpl.description,
      dateRange: { ...phaseDateRange },
      status: 'not_started',
      effortPoints: adjustedEffort,
      lscObjects: tmpl.lscObjects,
      veevaModulesReplaced: tmpl.veevaModulesReplaced,
      milestones,
      features: [...tmpl.features],
      dependencies: tmpl.internalDeps
        .map((depName) => nameToId[depName])
        .filter(Boolean),
      sourceModule,
    };
  };

  const epics: Epic[] = [];
  for (const tmpl of baseTemplates) {
    epics.push(buildOne(tmpl));
  }
  for (const tmpl of moduleTemplatesForPhase) {
    epics.push(buildOne(tmpl, tmpl.moduleId));
  }

  return epics;
}

function buildRisks(
  phaseId: PhaseId,
  strategy: MigrationStrategy,
  modules: VeevaModule[],
): Risk[] {
  // Base risks
  const risks: Risk[] = (RISK_TEMPLATES[phaseId] ?? []).map((t) => {
    let adjustedLikelihood = t.likelihood;
    if (strategy === 'Speed' && (t.category === 'timeline' || t.category === 'resource')) {
      adjustedLikelihood = Math.min(1, t.likelihood * 1.25);
    }
    if (strategy === 'Compliance' && t.category === 'regulatory_compliance') {
      adjustedLikelihood = Math.max(0, t.likelihood * 0.75);
    }

    return {
      id: nextId('risk'),
      phaseId,
      category: t.category,
      severity: t.severity,
      title: t.title,
      description: t.description,
      mitigation: t.mitigation,
      likelihood: Math.round(adjustedLikelihood * 100) / 100,
      impact: t.impact,
      owner: t.owner,
    };
  });

  // Module-injected risks
  const selectedModuleIds = new Set(
    modules.filter((m) => m.isSelected && !m.isRequired).map((m) => m.id),
  );

  for (const mrt of MODULE_RISK_TEMPLATES) {
    if (mrt.targetPhase !== phaseId) continue;
    if (!selectedModuleIds.has(mrt.moduleId)) continue;

    let adjustedLikelihood = mrt.likelihood;
    if (strategy === 'Speed' && (mrt.category === 'timeline' || mrt.category === 'resource')) {
      adjustedLikelihood = Math.min(1, mrt.likelihood * 1.25);
    }
    if (strategy === 'Compliance' && mrt.category === 'regulatory_compliance') {
      adjustedLikelihood = Math.max(0, mrt.likelihood * 0.75);
    }

    risks.push({
      id: nextId('risk'),
      phaseId,
      category: mrt.category,
      severity: mrt.severity,
      title: mrt.title,
      description: mrt.description,
      mitigation: mrt.mitigation,
      likelihood: Math.round(adjustedLikelihood * 100) / 100,
      impact: mrt.impact,
      owner: mrt.owner,
      sourceModule: mrt.moduleId,
    });
  }

  return risks;
}

/* -------------------------------------------------------------------------- */
/*  Complexity Score                                                          */
/* -------------------------------------------------------------------------- */

/**
 * Compute a 0–100 complexity score based on:
 * - Number of selected modules (weight: 40)
 * - Average module complexity (weight: 30)
 * - Affiliate count (weight: 20)
 * - Strategy (weight: 10)
 */
function computeComplexityScore(
  modules: VeevaModule[],
  affiliateCount: number,
  strategy: MigrationStrategy,
): number {
  const selected = modules.filter((m) => m.isSelected);
  const maxModules = 6;
  const moduleCountScore = (selected.length / maxModules) * 40;

  const complexityValues: Record<ModuleComplexity, number> = { Low: 0.33, Medium: 0.66, High: 1.0 };
  const avgComplexity =
    selected.length > 0
      ? selected.reduce((sum, m) => sum + complexityValues[m.complexity], 0) / selected.length
      : 0;
  const complexityScore = avgComplexity * 30;

  const affiliateScore = Math.min(affiliateCount / 50, 1) * 20;

  const strategyScore = strategy === 'Compliance' ? 10 : 5;

  return Math.round(moduleCountScore + complexityScore + affiliateScore + strategyScore);
}

/* -------------------------------------------------------------------------- */
/*  KPI Computation                                                           */
/* -------------------------------------------------------------------------- */

function computeKPIs(
  phases: Phase[],
  modules: VeevaModule[],
  affiliateCount: number,
  strategy: MigrationStrategy,
): ProgramKPIs {
  let totalEpics = 0;
  let completedEpics = 0;
  let atRiskEpics = 0;
  let totalMilestones = 0;
  let completedMilestones = 0;
  let overdueMilestones = 0;
  let criticalRisks = 0;
  let totalFTE = 0;
  let costLow = 0;
  let costHigh = 0;

  const now = new Date();

  for (const phase of phases) {
    totalEpics += phase.epics.length;
    completedEpics += phase.epics.filter((e) => e.status === 'completed').length;
    atRiskEpics += phase.epics.filter((e) => e.status === 'at_risk').length;

    for (const epic of phase.epics) {
      totalMilestones += epic.milestones.length;
      completedMilestones += epic.milestones.filter((m) => m.status === 'completed').length;
      overdueMilestones += epic.milestones.filter(
        (m) => m.status !== 'completed' && m.targetDate < now,
      ).length;
    }

    totalMilestones += phase.gates.length;
    completedMilestones += phase.gates.filter((g) => g.status === 'completed').length;
    overdueMilestones += phase.gates.filter(
      (g) => g.status !== 'completed' && g.targetDate < now,
    ).length;

    criticalRisks += phase.risks.filter((r) => r.severity === 'critical').length;
    totalFTE += phase.resourcePlan.allocations.reduce((sum, a) => sum + a.fte, 0);
    costLow += phase.resourcePlan.estimatedCostRange.low;
    costHigh += phase.resourcePlan.estimatedCostRange.high;
  }

  return {
    totalEpics,
    completedEpics,
    atRiskEpics,
    totalMilestones,
    completedMilestones,
    overdueMilestones,
    criticalRisks,
    totalFTE: Math.round(totalFTE * 10) / 10,
    totalEstimatedCost: { low: costLow, high: costHigh },
    complexityScore: computeComplexityScore(modules, affiliateCount, strategy),
  };
}

/* -------------------------------------------------------------------------- */
/*  Public API                                                                */
/* -------------------------------------------------------------------------- */

/**
 * Generate a complete Migration Master Plan based on user constraints.
 *
 * @param startDate      - Program kick-off date.
 * @param strategy       - 'Speed' or 'Compliance'.
 * @param affiliateCount - Number of countries / affiliates (1–50).
 * @param modules        - Selected Veeva modules with complexity ratings.
 * @returns A fully-populated `MigrationPlan` object.
 */
export function generateBlueprint(
  startDate: Date,
  strategy: MigrationStrategy,
  affiliateCount: number = 1,
  modules: VeevaModule[] = DEFAULT_MODULES,
): MigrationPlan {
  _counter = 0;

  const phaseDateRanges = computePhaseDateRanges(startDate, strategy, modules);
  const moduleDurationBonus = computeModuleDurationBonus(modules);

  const phases: Phase[] = PHASE_ORDER.map((phaseId) => {
    const dateRange = phaseDateRanges[phaseId];
    const baseTiming = PHASE_TIMINGS[strategy][phaseId];
    const extraMonths = phaseId === 'expansion' ? moduleDurationBonus : 0;
    const durationMonths = baseTiming.durationMonths + extraMonths;

    const epics = buildEpics(phaseId, dateRange, strategy, modules);
    const risks = buildRisks(phaseId, strategy, modules);
    const resourcePlan = buildResourcePlan(
      phaseId,
      durationMonths,
      strategy,
      affiliateCount,
      modules,
    );

    const gates: Milestone[] = [
      {
        id: nextId('gate'),
        name: `${PHASE_LABELS[phaseId]} — Phase Kick-off`,
        description: `Formal kick-off and scope confirmation for the ${PHASE_LABELS[phaseId]} phase.`,
        targetDate: addWeeks(dateRange.start, 1),
        status: 'not_started',
        isGate: true,
      },
      {
        id: nextId('gate'),
        name: `${PHASE_LABELS[phaseId]} — Mid-Phase Review`,
        description: `Steering committee checkpoint at the midpoint of the ${PHASE_LABELS[phaseId]} phase.`,
        targetDate: dateAtFraction(dateRange, 0.5),
        status: 'not_started',
        isGate: true,
      },
      {
        id: nextId('gate'),
        name: `${PHASE_LABELS[phaseId]} — Phase Exit / Go-No-Go`,
        description: `Go/No-Go decision gate for proceeding beyond the ${PHASE_LABELS[phaseId]} phase.`,
        targetDate: addWeeks(dateRange.end, -1),
        status: 'not_started',
        isGate: true,
      },
    ];

    // Build key deliverables: base + module-specific
    const keyDeliverables: string[] = [...BASE_DELIVERABLES[phaseId]];
    const selectedModuleIds = new Set(
      modules.filter((m) => m.isSelected).map((m) => m.id),
    );
    for (const md of MODULE_DELIVERABLES) {
      if (md.targetPhase === phaseId && selectedModuleIds.has(md.moduleId)) {
        keyDeliverables.push(md.deliverable);
      }
    }

    return {
      id: phaseId,
      label: PHASE_LABELS[phaseId],
      description: PHASE_DESCRIPTIONS[phaseId],
      keyDeliverables,
      dateRange,
      status: 'not_started' as Status,
      epics,
      risks,
      resourcePlan,
      gates,
    };
  });

  const programStart = phases[0].dateRange.start;
  const programEnd = phases[phases.length - 1].dateRange.end;
  const kpis = computeKPIs(phases, modules, affiliateCount, strategy);

  return {
    id: nextId('plan'),
    name: `Veeva → Salesforce Life Sciences Cloud Migration Blueprint (${strategy})`,
    generatedAt: new Date(),
    constraints: { startDate, strategy, affiliateCount, modules },
    dateRange: { start: programStart, end: programEnd },
    phases,
    kpis,
  };
}

/* -------------------------------------------------------------------------- */
/*  Executive Summary — High-level aggregations for C-Suite presentation     */
/* -------------------------------------------------------------------------- */

export interface ExecutiveSummary {
  /** Total program investment (sum of all phase costs). */
  totalBudget: { low: number; high: number };
  /** Target go-live date (end of Commercial Core phase — Phase 2). */
  goLiveDate: Date;
  /** Top 3 highest-impact risks (sorted by impact × likelihood). */
  topRisks: Risk[];
  /** Strategic benefits derived from strategy + module selection. */
  strategicBenefits: string[];
}

/**
 * Generate executive summary aggregations for C-Suite presentation.
 *
 * @param plan - The full migration plan.
 * @returns High-level summary with total budget, go-live date, top risks, and strategic benefits.
 */
export function getExecutiveSummary(plan: MigrationPlan): ExecutiveSummary {
  const { phases, constraints } = plan;
  const { strategy, modules } = constraints;

  // 1. Total budget — sum of all phase cost ranges
  let totalBudgetLow = 0;
  let totalBudgetHigh = 0;
  for (const phase of phases) {
    totalBudgetLow += phase.resourcePlan.estimatedCostRange.low;
    totalBudgetHigh += phase.resourcePlan.estimatedCostRange.high;
  }

  // 2. Go-live date — end of Commercial Core phase (Phase 2)
  const commercialPhase = phases.find((p) => p.id === 'commercial_core');
  const goLiveDate = commercialPhase?.dateRange.end ?? phases[1]?.dateRange.end ?? new Date();

  // 3. Top 3 risks — sort by risk score (impact × likelihood), descending
  const allRisks: Risk[] = [];
  for (const phase of phases) {
    allRisks.push(...phase.risks);
  }
  const sortedRisks = allRisks
    .map((r) => ({
      risk: r,
      score: r.impact * r.likelihood,
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((item) => item.risk);

  // 4. Strategic benefits — dynamically generated based on strategy + modules
  const benefits: string[] = [];

  if (strategy === 'Speed') {
    benefits.push('Accelerated Time-to-Market (20% faster delivery)');
    benefits.push('MVP-First Approach — phased feature rollout');
    benefits.push('Parallel execution minimizes elapsed time');
  } else {
    benefits.push('Risk-Averse GxP Validation Framework');
    benefits.push('Audit-Ready Documentation & Traceability');
    benefits.push('Regulatory-First Design (21 CFR Part 11)');
  }

  const selectedModuleIds = new Set(modules.filter((m) => m.isSelected).map((m) => m.id));

  if (selectedModuleIds.has('safety')) {
    benefits.push('Unified Pharmacovigilance & Safety Signal Detection');
  }
  if (selectedModuleIds.has('clinical')) {
    benefits.push('Seamless Clinical-Commercial Feedback Loop');
  }
  if (selectedModuleIds.has('medical')) {
    benefits.push('Integrated MSL Engagement & HCP Insights');
  }
  if (selectedModuleIds.has('quality')) {
    benefits.push('End-to-End Quality & CAPA Management');
  }
  if (selectedModuleIds.has('promomats')) {
    benefits.push('Accelerated MLR Review Cycle for PromoMats');
  }

  // Always include foundational benefits
  benefits.push('Single Source of Truth — HCP 360 via Data Cloud');
  benefits.push('Agentforce Autonomous Sales Agent (AI-Powered)');
  benefits.push('Tableau Next (Pulse) — Embedded Insights Without Dashboards');

  return {
    totalBudget: { low: totalBudgetLow, high: totalBudgetHigh },
    goLiveDate,
    topRisks: sortedRisks,
    strategicBenefits: benefits,
  };
}
