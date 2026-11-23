// ============================================================================
// Rebuild Up — Core Interfaces & DTOs
// Shared contract definitions used by API, clients, and internal packages
// ============================================================================

import {
  UserRole,
  OnboardingStage,
  ConsentPurpose,
  ConsentAction,
  SourceType,
  QuestionType,
  VisitStatus,
  VisitAnswerSource,
  BranchAction,
  FormTemplateStatus,
  MedicationStatus,
  MedicationEventStatus,
  CarePlanStatus,
  TaskStatus,
  ClinicalRuleStatus,
  AlertSeverity,
  AlertStatus,
  SymptomSeverity,
  AuditAction,
  AuditSource,
  VitalType,
  MealType,
  FoodConfidence,
  ReminderChannel,
} from './enums';

// ── Auth ─────────────────────────────────────────────────────────────────────

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface LoginRequest {
  email: string;
  password?: string;
  otpCode?: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  organizationId?: string;
}

export interface JwtPayload {
  sub: string; // user ID
  email: string;
  role: UserRole;
  orgId: string | null;
  sessionId: string;
  iat: number;
  exp: number;
}

// ── User / Profile ──────────────────────────────────────────────────────────

export interface UserProfile {
  id: string;
  userId: string;
  firstName: string;
  lastName: string;
  dateOfBirth?: string;
  gender?: string;
  phone?: string;
  timezone: string; // IANA timezone (Spec §39)
  locale: string;
  onboardingStage: OnboardingStage;
  createdAt: string;
  updatedAt: string;
}

// ── Consent ─────────────────────────────────────────────────────────────────

export interface ConsentGrant {
  id: string;
  userId: string;
  purpose: ConsentPurpose;
  action: ConsentAction;
  grantedAt: string;
  revokedAt?: string;
  version: string;
}

export interface ConsentState {
  purpose: ConsentPurpose;
  granted: boolean;
  lastUpdated: string;
}

// ── Care Plan ───────────────────────────────────────────────────────────────

export interface CarePlanGoal {
  id: string;
  metric: string;
  targetValue: number;
  targetUnit: string;
  frequency: string;
  source: SourceType;
}

export interface CarePlanTask {
  id: string;
  type: string;
  description: string;
  schedule?: string;
  recurrence?: string;
  ownerId: string;
  dueAt?: string;
  status: TaskStatus;
}

export interface CarePlanConstraint {
  id: string;
  type: string; // dietary, exercise, accessibility, clinician
  description: string;
  source: string;
}

export interface CarePlanInstruction {
  id: string;
  text: string;
  source: string;
  version: string;
}

export interface CarePlanVersion {
  id: string;
  carePlanId: string;
  versionNumber: number;
  status: CarePlanStatus;
  goals: CarePlanGoal[];
  tasks: CarePlanTask[];
  constraints: CarePlanConstraint[];
  instructions: CarePlanInstruction[];
  nextVisitAt?: string;
  reviewerId?: string;
  createdBy: string;
  createdAt: string;
}

// ── Medication ──────────────────────────────────────────────────────────────

export interface Medication {
  id: string;
  patientId: string;
  genericName: string;
  brandName?: string;
  formulation: string;
  route: string;
  strength: string;
  prescriberId: string;
  status: MedicationStatus;
  createdAt: string;
}

/** Immutable clinical instruction — editing creates a new version */
export interface Prescription {
  id: string;
  medicationId: string;
  version: number;
  sigText: string;
  doseValue: number;
  doseUnit: string;
  frequency: string;
  startDate: string;
  endDate?: string;
  instructionsSource: string;
  prescribedBy: string;
  createdAt: string;
}

/** Patient adherence event — never modifies prescription */
export interface MedicationEvent {
  id: string;
  prescriptionId: string;
  scheduledAt: string;
  occurredAt?: string;
  status: MedicationEventStatus;
  reportedDoseValue?: number;
  reportedDoseUnit?: string;
  source: SourceType;
  idempotencyKey: string;
  createdAt: string;
}

export interface CreateMedicationEventRequest {
  prescriptionId: string;
  scheduledAt: string;
  occurredAt?: string;
  status: MedicationEventStatus;
  reportedDoseValue?: number;
  reportedDoseUnit?: string;
  idempotencyKey: string;
}

// ── Clinical Form Engine ────────────────────────────────────────────────────

export interface FormTemplate {
  id: string;
  name: string;
  description: string;
  specialty?: string;
  formType: string;
  authorId: string;
  orgId?: string;
  status: FormTemplateStatus;
  currentVersionId?: string;
  createdAt: string;
}

export interface FormSection {
  id: string;
  title: string;
  description?: string;
  order: number;
  questions: Question[];
}

export interface Question {
  id: string;
  sectionId: string;
  text: string;
  helpText?: string;
  type: QuestionType;
  required: boolean;
  order: number;
  options: QuestionOption[];
  branches: QuestionBranch[];
}

export interface QuestionOption {
  id: string;
  questionId: string;
  label: string;
  value: string;
  order: number;
  allowsFreeText: boolean;
}

export interface QuestionBranch {
  id: string;
  sourceQuestionId: string;
  conditionType: string; // 'EQUALS', 'CONTAINS', 'GREATER_THAN', etc.
  conditionValue: string;
  targetQuestionId: string;
  action: BranchAction;
}

export interface BranchActionResult {
  action: BranchAction;
  questionId: string;
}

// ── Visit ───────────────────────────────────────────────────────────────────

export interface StartVisitRequest {
  patientId: string;
  appointmentId?: string;
  templateId: string;
  templateVersion: number;
}

export interface StartVisitResponse {
  visitId: string;
  status: VisitStatus;
  templateVersion: number;
  startedAt: string;
}

export interface SaveVisitAnswerRequest {
  questionId: string;
  selectedOptionIds?: string[];
  freeText?: string | null;
  numericValue?: number | null;
  scaleValue?: number | null;
  source: VisitAnswerSource;
}

export interface SaveVisitAnswerResponse {
  answerId: string;
  questionId: string;
  branchActions: BranchActionResult[];
  auditEventId: string;
}

export interface VisitAnswer {
  id: string;
  visitId: string;
  questionId: string;
  selectedOptionIds: string[];
  freeText?: string | null;
  numericValue?: number | null;
  scaleValue?: number | null;
  source: VisitAnswerSource;
  answeredBy: string;
  answeredAt: string;
  originalAnswerId?: string | null; // links to prior answer if CLINICIAN_EDITED
  idempotencyKey: string;
  createdAt: string;
}

// ── Vitals ──────────────────────────────────────────────────────────────────

export interface Vital {
  id: string;
  patientId: string;
  type: VitalType;
  value: number;
  unit: string;
  source: SourceType;
  measuredAt: string;
  deviceId?: string;
  createdAt: string;
}

// ── Clinical Rules & Alerts ─────────────────────────────────────────────────

export interface ClinicalRule {
  id: string;
  ruleIdHuman: string; // e.g., "GI-001"
  sourceDocument: string;
  sourceVersion: string;
  description: string;
  status: ClinicalRuleStatus;
  severity: AlertSeverity;
  ownerId: string;
  reviewDate: string;
  orgId?: string;
}

export interface Alert {
  id: string;
  patientId: string;
  ruleId?: string;
  ruleVersionId?: string;
  severity: AlertSeverity;
  status: AlertStatus;
  title: string;
  description: string;
  patientActionText?: string;
  triggeredAt: string;
  acknowledgedBy?: string;
  acknowledgedAt?: string;
  resolvedAt?: string;
}

// ── Audit ───────────────────────────────────────────────────────────────────

export interface AuditEvent {
  id: string;
  actorId: string;
  actorRole: UserRole;
  organizationId?: string;
  action: AuditAction;
  resourceType: string;
  resourceId: string;
  beforeHash?: string;
  afterHash?: string;
  source: AuditSource;
  requestId: string;
  ipAddress?: string;
  deviceMetadata?: string;
  timestamp: string;
  reason?: string;
}

// ── API Conventions ─────────────────────────────────────────────────────────

/** RFC 7807 Problem Details */
export interface ProblemDetails {
  type: string;
  title: string;
  status: number;
  detail: string;
  instance?: string;
  traceId?: string;
}

/** Cursor-based pagination */
export interface PaginatedResponse<T> {
  data: T[];
  cursor?: string;
  hasMore: boolean;
  total?: number;
}

/** Standard API envelope */
export interface ApiResponse<T> {
  data: T;
  meta?: Record<string, unknown>;
}

// ── Food Provider Interfaces (Phase 2 — interfaces defined now) ─────────────

export interface FoodRecognitionResult {
  candidates: FoodCandidate[];
  providerMetadata: ProviderMetadata;
}

export interface FoodCandidate {
  label: string;
  canonicalFoodId?: string;
  confidence: number;
  portionValue?: number;
  portionUnit?: string;
  estimatedNutrients?: NutrientProfile;
}

export interface PortionEstimate {
  value: number;
  unit: string;
  confidence: number;
}

export interface NutrientProfile {
  energyKcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fibreG?: number;
}

export interface ProviderMetadata {
  providerName: string;
  modelName: string;
  modelVersion: string;
  pricingVersion: string;
  requestId: string;
  latencyMs: number;
  estimatedCostMicrounits: number;
}

export interface ProviderHealth {
  status: 'healthy' | 'degraded' | 'unavailable';
  latencyMs: number;
  lastChecked: string;
}
