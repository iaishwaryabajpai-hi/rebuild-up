// ============================================================================
// Rebuild Up — Core Enumerations
// Single source of truth for all status types, roles, and classification enums
// ============================================================================

// ── Auth & RBAC ──────────────────────────────────────────────────────────────

/** 8 personas from Spec §4 — strict RBAC boundaries */
export enum UserRole {
  PATIENT = 'PATIENT',
  CLINICIAN = 'CLINICIAN',
  COACH = 'COACH',
  COORDINATOR = 'COORDINATOR',
  MEDICAL_ADMIN = 'MEDICAL_ADMIN',
  ORG_ADMIN = 'ORG_ADMIN',
  RESEARCH = 'RESEARCH',
  SUPER_ADMIN = 'SUPER_ADMIN',
}

export enum SessionStatus {
  ACTIVE = 'ACTIVE',
  REVOKED = 'REVOKED',
  EXPIRED = 'EXPIRED',
}

// ── Patient Onboarding ───────────────────────────────────────────────────────

export enum OnboardingStage {
  IDENTITY = 'IDENTITY',
  CONSENT = 'CONSENT',
  BASELINE = 'BASELINE',
  PREFERENCES = 'PREFERENCES',
  ACTIVE = 'ACTIVE',
}

// ── Consent (Spec §54) ──────────────────────────────────────────────────────

export enum ConsentPurpose {
  CARE = 'CARE',
  ANALYTICS = 'ANALYTICS',
  COMMUNICATIONS = 'COMMUNICATIONS',
  RESEARCH = 'RESEARCH',
  MARKETING = 'MARKETING',
  THIRD_PARTY = 'THIRD_PARTY',
}

export enum ConsentAction {
  GRANTED = 'GRANTED',
  REVOKED = 'REVOKED',
}

// ── Data Provenance (Spec §31) ──────────────────────────────────────────────

/** Source type for every clinically meaningful value */
export enum SourceType {
  MEASURED = 'MEASURED',
  IMPORTED = 'IMPORTED',
  ESTIMATED = 'ESTIMATED',
  SELF_REPORTED = 'SELF_REPORTED',
  CLINICIAN_ENTERED = 'CLINICIAN_ENTERED',
}

// ── Visit & Clinical Form Engine (Spec §11, PRD §10) ────────────────────────

/** Supported question types — PRD §10.1 */
export enum QuestionType {
  SINGLE_SELECT = 'SINGLE_SELECT',
  MULTI_SELECT = 'MULTI_SELECT',
  YES_NO = 'YES_NO',
  SCALE_0_10 = 'SCALE_0_10',
  NUMERIC = 'NUMERIC',
  FREQUENCY = 'FREQUENCY',
  DURATION = 'DURATION',
  DATE_TIME = 'DATE_TIME',
  FREE_TEXT = 'FREE_TEXT',
  OTHER_WITH_TEXT = 'OTHER_WITH_TEXT',
  NOT_APPLICABLE = 'NOT_APPLICABLE',
  PATIENT_UNSURE = 'PATIENT_UNSURE',
}

/** Visit state machine — Spec §11.3 */
export enum VisitStatus {
  SCHEDULED = 'SCHEDULED',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETING = 'COMPLETING',
  COMPLETED = 'COMPLETED',
  AMENDED = 'AMENDED',
}

/** Visit answer provenance — distinguishes who entered what and when */
export enum VisitAnswerSource {
  PATIENT_PREVISIT = 'PATIENT_PREVISIT',
  PATIENT_IN_VISIT = 'PATIENT_IN_VISIT',
  CLINICIAN_OBSERVED = 'CLINICIAN_OBSERVED',
  CLINICIAN_EDITED = 'CLINICIAN_EDITED',
  SYSTEM_IMPORTED = 'SYSTEM_IMPORTED',
}

/** Branch action directives returned by the form engine */
export enum BranchAction {
  SHOW = 'SHOW',
  HIDE = 'HIDE',
  SKIP = 'SKIP',
}

// ── Clinical Form Template Lifecycle ────────────────────────────────────────

export enum FormTemplateStatus {
  DRAFT = 'DRAFT',
  MEDICAL_REVIEW = 'MEDICAL_REVIEW',
  APPROVED = 'APPROVED',
  ACTIVE = 'ACTIVE',
  RETIRED = 'RETIRED',
}

// ── Medication (Spec §14) ───────────────────────────────────────────────────

export enum MedicationStatus {
  ACTIVE = 'ACTIVE',
  ON_HOLD = 'ON_HOLD',
  DISCONTINUED = 'DISCONTINUED',
  COMPLETED = 'COMPLETED',
}

/** Patient adherence event — strictly behavioral, never modifies prescription */
export enum MedicationEventStatus {
  TAKEN = 'TAKEN',
  MISSED = 'MISSED',
  DELAYED = 'DELAYED',
  UNSURE = 'UNSURE',
}

export enum ReminderChannel {
  PUSH = 'PUSH',
  EMAIL = 'EMAIL',
  SMS = 'SMS',
  IN_APP = 'IN_APP',
}

export enum RefillStatus {
  PENDING = 'PENDING',
  REQUESTED = 'REQUESTED',
  FULFILLED = 'FULFILLED',
  OVERDUE = 'OVERDUE',
}

// ── Care Plan ───────────────────────────────────────────────────────────────

export enum CarePlanStatus {
  DRAFT = 'DRAFT',
  ACTIVE = 'ACTIVE',
  COMPLETED = 'COMPLETED',
  SUPERSEDED = 'SUPERSEDED',
}

export enum TaskStatus {
  PENDING = 'PENDING',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
  OVERDUE = 'OVERDUE',
}

// ── Clinical Safety Rules (Spec §20, §57) ───────────────────────────────────

/** Rule lifecycle — DB enforces only ACTIVE rules are evaluated */
export enum ClinicalRuleStatus {
  DRAFT = 'DRAFT',
  MEDICAL_REVIEW = 'MEDICAL_REVIEW',
  APPROVED = 'APPROVED',
  SCHEDULED = 'SCHEDULED',
  ACTIVE = 'ACTIVE',
  RETIRED = 'RETIRED',
}

/** Alert escalation tiers — PRD §20 */
export enum AlertSeverity {
  INFORMATIONAL = 'INFORMATIONAL',
  ATTENTION = 'ATTENTION',
  CLINICAL_REVIEW = 'CLINICAL_REVIEW',
  URGENT = 'URGENT',
}

export enum AlertStatus {
  OPEN = 'OPEN',
  ACKNOWLEDGED = 'ACKNOWLEDGED',
  IN_REVIEW = 'IN_REVIEW',
  RESOLVED = 'RESOLVED',
  DISMISSED = 'DISMISSED',
}

// ── Symptoms ────────────────────────────────────────────────────────────────

export enum SymptomSeverity {
  NONE = 'NONE',
  MILD = 'MILD',
  MODERATE = 'MODERATE',
  SEVERE = 'SEVERE',
}

export enum SymptomReviewStatus {
  NONE = 'NONE',
  PENDING = 'PENDING',
  REVIEWED = 'REVIEWED',
  CLOSED = 'CLOSED',
}

// ── Audit (Spec §30) ───────────────────────────────────────────────────────

export enum AuditAction {
  CREATE = 'CREATE',
  UPDATE = 'UPDATE',
  DELETE = 'DELETE',
  VIEW = 'VIEW',
  EXPORT = 'EXPORT',
  BREAK_GLASS = 'BREAK_GLASS',
}

export enum AuditSource {
  PATIENT = 'PATIENT',
  CLINICIAN = 'CLINICIAN',
  DEVICE = 'DEVICE',
  AI = 'AI',
  API = 'API',
  SYSTEM = 'SYSTEM',
}

// ── Vitals ──────────────────────────────────────────────────────────────────

export enum VitalType {
  WEIGHT = 'WEIGHT',
  WAIST_CIRCUMFERENCE = 'WAIST_CIRCUMFERENCE',
  BLOOD_PRESSURE_SYSTOLIC = 'BLOOD_PRESSURE_SYSTOLIC',
  BLOOD_PRESSURE_DIASTOLIC = 'BLOOD_PRESSURE_DIASTOLIC',
  HEART_RATE = 'HEART_RATE',
  HEIGHT = 'HEIGHT',
}

// ── Food & Nutrition (schema reserved for Phase 2) ──────────────────────────

export enum MealType {
  BREAKFAST = 'BREAKFAST',
  LUNCH = 'LUNCH',
  DINNER = 'DINNER',
  SNACK = 'SNACK',
  BEVERAGE = 'BEVERAGE',
}

export enum FoodConfidence {
  HIGH = 'HIGH',
  MEDIUM = 'MEDIUM',
  LOW = 'LOW',
}

export enum FoodReviewStatus {
  APPROVED = 'APPROVED',
  PENDING = 'PENDING',
  RETIRED = 'RETIRED',
}

// ── Notifications ───────────────────────────────────────────────────────────

export enum NotificationChannel {
  PUSH = 'PUSH',
  EMAIL = 'EMAIL',
  SMS = 'SMS',
  IN_APP = 'IN_APP',
  WHATSAPP = 'WHATSAPP',
}

export enum NotificationStatus {
  QUEUED = 'QUEUED',
  SENT = 'SENT',
  DELIVERED = 'DELIVERED',
  FAILED = 'FAILED',
  OPTED_OUT = 'OPTED_OUT',
}

// ── Feature Flags ───────────────────────────────────────────────────────────

export enum FeatureFlagScope {
  GLOBAL = 'GLOBAL',
  ORGANIZATION = 'ORGANIZATION',
  USER = 'USER',
}

// ── Analytics Data Classification (Spec §68) ────────────────────────────────

export enum AnalyticsDataClass {
  P0_UI_TELEMETRY = 'P0',
  P1_FEATURE_USAGE = 'P1',
  P2_HEALTH_BEHAVIOR = 'P2',
  P3_CLINICAL_DIAGNOSTIC = 'P3',
  P4_SENSITIVE_RECORDS = 'P4',
}
