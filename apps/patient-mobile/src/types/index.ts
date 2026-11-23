export interface UserProfile {
  id: string;
  userId: string;
  firstName: string;
  lastName: string;
  dateOfBirth?: string | null;
  gender?: string | null;
  phone?: string | null;
  timezone: string;
  locale: string;
  onboardingStage: string;
  heightCm?: number | null;
  allergiesFood: string[];
  allergiesMed: string[];
  cuisinePrefs: string[];
  dietType?: string | null;
  budgetLevel?: string | null;
  activityLevel?: string | null;
  equipmentAccess: string[];
  createdAt: string;
  updatedAt: string;
  user?: {
    id: string;
    email: string;
    role: User['role'];
    isActive?: boolean;
    mfaEnabled?: boolean;
    createdAt?: string;
  };
}

export interface User {
  id: string;
  email: string;
  role: 'PATIENT' | 'CLINICIAN' | 'COACH' | 'COORDINATOR' | 'MEDICAL_ADMIN' | 'ORG_ADMIN' | 'SUPER_ADMIN';
  isActive?: boolean;
  profile?: UserProfile;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn?: number;
}

export interface AuthResponse extends AuthTokens {
  user: User;
}

export interface CarePlanGoal {
  id: string;
  carePlanVersionId: string;
  metric: string;
  targetValue: number;
  targetUnit: string;
  frequency: string;
  source: string;
}

export interface CarePlanTask {
  id: string;
  carePlanVersionId: string;
  type: string;
  description: string;
  schedule?: string | null;
  recurrence?: string | null;
  ownerId: string;
  dueAt?: string | null;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED' | 'OVERDUE';
  completedAt?: string | null;
  createdAt: string;
}

export interface CarePlanConstraint {
  id: string;
  carePlanVersionId: string;
  type: string;
  description: string;
  source: string;
}

export interface CarePlanVersion {
  id: string;
  carePlanId: string;
  versionNumber: number;
  status: string;
  nextVisitAt?: string | null;
  reviewerId?: string | null;
  createdBy: string;
  createdAt: string;
  goals: CarePlanGoal[];
  tasks: CarePlanTask[];
  constraints: CarePlanConstraint[];
  instructions: any[];
}

export interface ActiveCarePlan {
  id: string;
  currentVersion: CarePlanVersion | null;
}

export interface Prescription {
  id: string;
  medicationId: string;
  version: number;
  sigText: string;
  doseValue: number;
  doseUnit: string;
  frequency: string;
  startDate: string;
  endDate?: string | null;
  instructionsSource: string;
  prescribedBy: string;
  changeReason?: string | null;
  createdAt: string;
}

export interface MedicationReminder {
  id: string;
  medicationId: string;
  timeRule: string;
  channel: string;
  enabled: boolean;
  timezone: string;
}

export interface Medication {
  id: string;
  genericName: string;
  brandName?: string | null;
  formulation: string;
  route: string;
  strength: string;
  currentPrescription?: Prescription | null;
  reminders?: MedicationReminder[];
}

export interface MedicationEvent {
  id: string;
  prescriptionId: string;
  scheduledAt: string;
  occurredAt?: string | null;
  status: 'TAKEN' | 'MISSED' | 'DELAYED' | 'UNSURE';
  reportedDoseValue?: number | null;
  reportedDoseUnit?: string | null;
  source: string;
  idempotencyKey: string;
}

export interface Vital {
  id: string;
  patientId: string;
  type: 'WEIGHT' | 'WAIST_CIRCUMFERENCE' | 'BLOOD_PRESSURE_SYSTOLIC' | 'BLOOD_PRESSURE_DIASTOLIC' | 'HEART_RATE' | 'HEIGHT' | 'STEPS';
  value: number;
  unit: string;
  source: string;
  measuredAt: string;
}

export interface StepDailyItem {
  day: string;
  date: string;
  steps: number;
  target: number;
  isToday: boolean;
  isFuture: boolean;
}

export interface StepMetrics {
  todaySteps: number;
  targetSteps: number;
  weeklyAvg: number;
  trendPercent: number | null;
  dailyHistory: StepDailyItem[];
}

export interface TodayViewData {
  date: string;
  cohort?: string;
  onboardingStage?: string;
  hasCareConsent?: boolean;
  profile?: Partial<UserProfile> | null;
  activeCarePlan: ActiveCarePlan | null;
  medications: Medication[];
  todayMedicationEvents: MedicationEvent[];
  vitals: Vital[];
  bodyComposition?: {
    leanMassKg?: number | null;
    fatMassKg?: number | null;
    fatPercent?: number | null;
    method?: string;
  } | null;
  todayMeals: any[];
  nutritionTotals?: {
    calories: number;
    protein: number;
    carbs: number;
    waterMl: number;
    waterGlasses: number;
    calorieTarget: number;
    proteinTarget: number;
    waterTargetGlasses: number;
  };
  stepMetrics?: StepMetrics;
  weeklyStrengthSessions?: number;
  weeklyStrengthTarget?: number;
  upcomingVisit?: {
    id: string;
    startedAt: string;
    status: string;
    doctorName: string;
    nurseName?: string;
    nurseRole?: string;
    nurseAvatar?: string;
    timeSlot?: string;
    targetSite?: string;
    coldChain?: {
      carrierId: string;
      tempC: number;
      status: string;
    };
    notes?: string;
    type?: string;
    dispatchStatus?: string;
    patientConfirmedDone?: boolean;
    nurseConfirmedDone?: boolean;
  } | null;
}

export interface Alert {
  id: string;
  patientId: string;
  severity: 'INFORMATIONAL' | 'ATTENTION' | 'CLINICAL_REVIEW' | 'URGENT';
  status: 'OPEN' | 'ACKNOWLEDGED' | 'IN_REVIEW' | 'RESOLVED' | 'DISMISSED';
  title: string;
  description: string;
  patientActionText?: string | null;
  triggeredAt: string;
}

export interface PortionBracket {
  label: string;
  grams: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  isDefault?: boolean;
}

export interface FoodVisionRecognitionResult {
  identifiedFood: string;
  confidence: number;
  imageUrl?: string;
  defaultPortionGrams: number;
  portionBrackets: PortionBracket[];
  alternatives?: string[];
  requiresUserConfirmation: boolean;
}

export interface VoiceParsedFoodItem {
  name: string;
  quantity: number;
  unit: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  imageUrl?: string;
}

export interface VoiceParseResponse {
  transcript: string;
  extractedItems: VoiceParsedFoodItem[];
  totals: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  };
  requiresUserConfirmation: boolean;
}

export interface TodayMealSummaryItem {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  imageUrl?: string;
}

export interface TodayMealGroup {
  id: string;
  mealType: 'BREAKFAST' | 'LUNCH' | 'DINNER' | 'SNACK';
  mealTime: string;
  totalCalories: number;
  totalProtein: number;
  totalCarbs: number;
  totalFat: number;
  items: TodayMealSummaryItem[];
}

export interface TodayMacroDashboard {
  date: string;
  totals: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  };
  targets: {
    calorieTarget: number;
    proteinTarget: number;
    carbTarget: number;
    fatTarget: number;
  };
  meals: {
    breakfast: TodayMealGroup[];
    lunch: TodayMealGroup[];
    dinner: TodayMealGroup[];
    snacks: TodayMealGroup[];
  };
}
