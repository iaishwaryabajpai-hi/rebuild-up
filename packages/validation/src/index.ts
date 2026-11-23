import { z } from 'zod';

// ============================================================================
// AUTH & USER SCHEMAS
// ============================================================================

export const RegisterSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Must contain at least one uppercase letter')
    .regex(/[0-9]/, 'Must contain at least one number'),
  role: z.enum([
    'PATIENT',
    'DOCTOR',
    'NURSE',
    'DIETITIAN',
    'FITNESS_COACH',
    'CARE_COORDINATOR',
    'RESEARCHER',
    'ADMIN',
    'BILLING',
  ]),
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  phone: z.string().optional(),
  timezone: z.string().default('Asia/Kolkata'),
});

export const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  mfaCode: z.string().length(6).optional(),
});

export const RefreshTokenSchema = z.object({
  refreshToken: z.string().min(1),
});

// ============================================================================
// CONSENT SCHEMAS
// ============================================================================

export const GrantConsentSchema = z.object({
  purpose: z.enum([
    'TERMS_OF_SERVICE',
    'PRIVACY_POLICY',
    'DATA_PROCESSING',
    'HEALTH_DATA_STORAGE',
    'CLINICAL_COMMUNICATION',
    'TELEHEALTH_CONSENT',
    'RESEARCH_DATA_SHARING',
  ]),
  version: z.string().default('1.0'),
});

// ============================================================================
// CARE PLAN SCHEMAS
// ============================================================================

export const GoalSchema = z.object({
  metric: z.string().min(1),
  targetValue: z.number().positive(),
  targetUnit: z.string().min(1),
  frequency: z.string().min(1),
  source: z.enum([
    'MEASURED',
    'IMPORTED',
    'ESTIMATED',
    'SELF_REPORTED',
    'CLINICIAN_ENTERED',
  ]),
});

export const TaskSchema = z.object({
  type: z.string().min(1),
  description: z.string().min(1),
  schedule: z.string().optional(),
  recurrence: z.string().optional(),
  ownerId: z.string().uuid(),
  dueAt: z.string().datetime().optional(),
});

export const CreateCarePlanSchema = z.object({
  patientId: z.string().uuid(),
  nextVisitAt: z.string().datetime().optional(),
  goals: z.array(GoalSchema).min(1),
  tasks: z.array(TaskSchema).min(1),
  constraints: z
    .array(
      z.object({
        type: z.string(),
        description: z.string(),
        source: z.string(),
      }),
    )
    .optional(),
  instructions: z
    .array(
      z.object({
        text: z.string(),
        source: z.string(),
        version: z.string().optional(),
      }),
    )
    .optional(),
});

// ============================================================================
// MEDICATION SCHEMAS
// ============================================================================

export const PrescribeMedicationSchema = z.object({
  patientId: z.string().uuid(),
  genericName: z.string().min(1),
  brandName: z.string().optional(),
  formulation: z.string().min(1),
  route: z.string().min(1),
  strength: z.string().min(1),
  sigText: z.string().min(1),
  doseValue: z.number().positive(),
  doseUnit: z.string().min(1),
  frequency: z.string().min(1),
  startDate: z.string(),
  endDate: z.string().optional(),
  instructionsSource: z.string().min(1),
  reminderTimes: z.array(z.string()).optional(),
  initialDosesCount: z.number().int().positive().optional(),
  refillThreshold: z.number().int().positive().optional(),
});

export const RecordAdherenceSchema = z.object({
  scheduledTime: z.string(),
  action: z.enum(['TAKEN', 'SKIPPED', 'SNOOZED']),
  actualDose: z.number().positive().optional(),
  actualUnit: z.string().optional(),
  takenAt: z.string().datetime().optional(),
  skipReason: z.string().optional(),
  idempotencyKey: z.string().optional(),
});

// ============================================================================
// DOCTOR VISIT & QUESTION SCHEMAS
// ============================================================================

export const RecordVisitAnswerSchema = z.object({
  questionId: z.string().uuid(),
  selectedOptionIds: z.array(z.string()).optional(),
  freeText: z.string().optional(),
  numericValue: z.number().optional(),
  scaleValue: z.number().int().min(0).max(10).optional(),
  source: z.enum([
    'PATIENT_PREVISIT',
    'PATIENT_IN_VISIT',
    'CLINICIAN_OBSERVED',
    'CLINICIAN_EDITED',
    'SYSTEM_IMPORTED',
  ]),
  idempotencyKey: z.string().optional(),
});

export const EditVisitAnswerSchema = z.object({
  originalAnswerId: z.string().uuid(),
  selectedOptionIds: z.array(z.string()).optional(),
  freeText: z.string().optional(),
  numericValue: z.number().optional(),
  scaleValue: z.number().int().min(0).max(10).optional(),
  idempotencyKey: z.string().optional(),
});

export type RegisterInput = z.infer<typeof RegisterSchema>;
export type LoginInput = z.infer<typeof LoginSchema>;
export type GrantConsentInput = z.infer<typeof GrantConsentSchema>;
export type CreateCarePlanInput = z.infer<typeof CreateCarePlanSchema>;
export type PrescribeMedicationInput = z.infer<typeof PrescribeMedicationSchema>;
export type RecordAdherenceInput = z.infer<typeof RecordAdherenceSchema>;
export type RecordVisitAnswerInput = z.infer<typeof RecordVisitAnswerSchema>;
export type EditVisitAnswerInput = z.infer<typeof EditVisitAnswerSchema>;
