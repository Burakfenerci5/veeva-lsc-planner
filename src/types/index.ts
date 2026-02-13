// =============================================================================
// Blueprint — Migration Master Plan Type System
// =============================================================================
// Domain: Veeva CRM → Salesforce Life Sciences Cloud (LSC)
// Scope : 2-year strategic migration with 4 phases + modular scope selection
// =============================================================================

/* -------------------------------------------------------------------------- */
/*  Enums & Literal Unions                                                    */
/* -------------------------------------------------------------------------- */

/** High-level migration strategy chosen by the CRM Director. */
export type MigrationStrategy = 'Speed' | 'Compliance';

/** The four canonical phases of a Veeva → LSC migration. */
export type PhaseId =
  | 'foundation'
  | 'commercial_core'
  | 'omnichannel'
  | 'expansion';

/** Human-readable phase labels. */
export type PhaseLabel =
  | 'Foundation'
  | 'Commercial Core'
  | 'Omnichannel Engagement'
  | 'Expansion & Global Rollout';

/** Lifecycle status for phases, epics, and milestones. */
export type Status =
  | 'not_started'
  | 'in_progress'
  | 'at_risk'
  | 'completed'
  | 'blocked';

/** Risk severity levels. */
export type RiskSeverity = 'low' | 'medium' | 'high' | 'critical';

/** Risk categories relevant to Life Sciences CRM migrations. */
export type RiskCategory =
  | 'data_migration'
  | 'integration'
  | 'regulatory_compliance'
  | 'change_management'
  | 'technical'
  | 'timeline'
  | 'vendor_dependency'
  | 'resource';

/**
 * Enterprise role taxonomy for a multi-workstream Life Sciences CRM
 * transformation program (Veeva → Salesforce LSC).
 */
export type TeamRole =
  /* PMO & Governance */
  | 'program_director'
  | 'project_manager'
  | 'scrum_master'
  /* Functional & Product */
  | 'global_process_owner'
  | 'business_analyst'
  /* Technical & Architecture */
  | 'lsc_solution_architect'
  | 'sf_lead_developer'
  | 'mulesoft_integration_lead'
  | 'release_manager'
  /* Data & Migration */
  | 'data_migration_lead'
  | 'etl_developer'
  /* Quality & Validation (GxP) */
  | 'csv_validation_lead'
  | 'uat_coordinator'
  /* OCM & Training */
  | 'change_management_lead'
  | 'training_lead';

/** Program workstream — the organizational grouping for resource planning. */
export type Workstream =
  | 'PMO & Governance'
  | 'Functional & Product'
  | 'Technical & Architecture'
  | 'Data & Migration'
  | 'Quality & Validation'
  | 'OCM & Training';

/** Salesforce LSC object families referenced in the migration. */
export type LSCObjectFamily =
  | 'Account'
  | 'PersonAccount'
  | 'Address'
  | 'AssessmentTask'
  | 'CareProgram'
  | 'CareProgramEnrollee'
  | 'CareProgramProduct'
  | 'Visit'
  | 'VisitedParty'
  | 'ActionPlanTemplate'
  | 'ReceivedDocument'
  | 'IndividualConsent'
  | 'ConsentDocument'
  | 'AuthorizationForm'
  | 'DataUsePurpose'
  | 'ContactPointConsent'
  | 'DataCloudSegment'
  | 'DataCloudIdentityResolution'
  | 'CRMAnalyticsDashboard'
  | 'EinsteinRecommendation'
  | 'MarketingCloudJourney'
  | 'OmniScript'
  | 'FlexCard'
  | 'IntegrationProcedure';

/* -------------------------------------------------------------------------- */
/*  Module Selection (Scoping Engine)                                         */
/* -------------------------------------------------------------------------- */

/** Complexity rating for a selected Veeva module. */
export type ModuleComplexity = 'Low' | 'Medium' | 'High';

/** Canonical Veeva module identifiers. */
export type VeevaModuleId =
  | 'core_crm'
  | 'promomats'
  | 'medical'
  | 'clinical'
  | 'safety'
  | 'quality';

/** A selectable Veeva Vault / CRM module that shapes the migration scope. */
export interface VeevaModule {
  id: VeevaModuleId;
  name: string;
  description: string;
  isRequired: boolean;
  isSelected: boolean;
  complexity: ModuleComplexity;
}

/* -------------------------------------------------------------------------- */
/*  Core Domain Models                                                        */
/* -------------------------------------------------------------------------- */

/** A date range used across phases, epics, and milestones. */
export interface DateRange {
  start: Date;
  end: Date;
}

/** A single trackable milestone within an epic. */
export interface Milestone {
  id: string;
  name: string;
  description: string;
  targetDate: Date;
  status: Status;
  /** Whether this milestone is a hard governance gate (e.g., GxP validation). */
  isGate: boolean;
}

/** An epic represents a body of work — maps roughly to a SAFe Feature. */
export interface Epic {
  id: string;
  phaseId: PhaseId;
  name: string;
  description: string;
  dateRange: DateRange;
  status: Status;
  /** Effort estimate in story points (portfolio-level). */
  effortPoints: number;
  /** LSC objects / capabilities this epic touches. */
  lscObjects: LSCObjectFamily[];
  /** Veeva modules being replaced or deprecated. */
  veevaModulesReplaced: string[];
  milestones: Milestone[];
  /** High-level features / user stories that break down this epic. */
  features: string[];
  /** IDs of epics that must be completed first. */
  dependencies: string[];
  /** Which scoping module injected this epic (undefined = base plan). */
  sourceModule?: VeevaModuleId;
}

/** A risk item tracked at the program level. */
export interface Risk {
  id: string;
  phaseId: PhaseId;
  category: RiskCategory;
  severity: RiskSeverity;
  title: string;
  description: string;
  mitigation: string;
  /** Probability 0–1. */
  likelihood: number;
  /** Impact 0–1. */
  impact: number;
  owner: TeamRole;
  /** Which scoping module injected this risk (undefined = base plan). */
  sourceModule?: VeevaModuleId;
}

/** Resource allocation for a single role within a time period. */
export interface ResourceAllocation {
  role: TeamRole;
  /** Full-time equivalents. */
  fte: number;
  /** Whether this is an external / SI partner resource. */
  isExternal: boolean;
}

/** Aggregated resource plan per phase. */
export interface PhaseResourcePlan {
  phaseId: PhaseId;
  allocations: ResourceAllocation[];
  /** Estimated cost bucket in USD (low / high). */
  estimatedCostRange: { low: number; high: number };
}

/** A migration phase — the highest planning unit. */
export interface Phase {
  id: PhaseId;
  label: PhaseLabel;
  description: string;
  /** High-level deliverables for this phase (dynamically populated from selected modules). */
  keyDeliverables: string[];
  dateRange: DateRange;
  status: Status;
  epics: Epic[];
  risks: Risk[];
  resourcePlan: PhaseResourcePlan;
  /** Key decision records or governance gates. */
  gates: Milestone[];
}

/* -------------------------------------------------------------------------- */
/*  Program-Level Aggregates                                                */
/* -------------------------------------------------------------------------- */

/** Summary KPIs surfaced on the dashboard. */
export interface ProgramKPIs {
  totalEpics: number;
  completedEpics: number;
  atRiskEpics: number;
  totalMilestones: number;
  completedMilestones: number;
  overdueMilestones: number;
  criticalRisks: number;
  totalFTE: number;
  totalEstimatedCost: { low: number; high: number };
  /** Complexity score (0–100) derived from modules + affiliates. */
  complexityScore: number;
}

/** User-provided constraints that drive plan generation. */
export interface PlanConstraints {
  startDate: Date;
  strategy: MigrationStrategy;
  /** Number of countries / affiliates targeted for rollout. */
  affiliateCount: number;
  /** Selected Veeva modules and their complexity ratings. */
  modules: VeevaModule[];
}

/* -------------------------------------------------------------------------- */
/*  Architecture Mapping (Solution Approach)                                   */
/* -------------------------------------------------------------------------- */

/** How a Veeva component is being migrated to the LSC platform. */
export type MigrationMethod =
  | 'Re-implementation'
  | 'Data Migration'
  | 'Lift & Shift'
  | 'API Integration'
  | 'Configuration';

/** Maps a single Veeva capability to its target LSC equivalent. */
export interface ArchitectureMapping {
  /** Which scoping module this mapping belongs to. */
  module: VeevaModuleId;
  /** The Veeva source component being retired or migrated. */
  veevaComponent: string;
  /** The Salesforce / LSC target component. */
  lscComponent: string;
  /** Migration strategy for this specific mapping. */
  migrationMethod: MigrationMethod;
  /** Relative complexity of this migration line item. */
  complexity: ModuleComplexity;
  /** Brief rationale for choosing this LSC component. */
  rationale: string;
}

/* -------------------------------------------------------------------------- */
/*  Top-Level Migration Plan                                                  */
/* -------------------------------------------------------------------------- */

/** The complete Migration Master Plan — the root object of the app. */
export interface MigrationPlan {
  id: string;
  name: string;
  generatedAt: Date;
  constraints: PlanConstraints;
  /** Overall program date range. */
  dateRange: DateRange;
  phases: Phase[];
  kpis: ProgramKPIs;
}
