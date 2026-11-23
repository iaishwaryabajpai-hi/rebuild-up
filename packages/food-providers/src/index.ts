// ============================================================================
// Rebuild Up — Food Provider Abstraction & Modular Nutrition Engine
// Architecture:
// FoodInput -> FoodIdentification -> FoodNormalization -> NutritionResolution
// -> PortionCalculation -> UserConfirmation -> MealLog -> DailyAggregation
// ============================================================================

import type {
  FoodRecognitionResult,
  ProviderMetadata,
  ProviderHealth,
  NutrientProfile,
  PortionEstimate,
} from '@rebuild-up/types';

// ── Vision Provider ─────────────────────────────────────────────────────────

export interface FoodVisionProvider {
  recognize(imageRef: string, locale: string): Promise<FoodRecognitionResult>;
  estimatePortions(detectionId: string, imageRef: string): Promise<PortionEstimate[]>;
  health(): Promise<ProviderHealth>;
  estimateCost(operation: VisionOperation): Promise<CostEstimate>;
}

// ── Nutrition Provider ──────────────────────────────────────────────────────

export interface NutritionProvider {
  lookup(foodId: string): Promise<NutrientProfile | null>;
  search(query: string, locale: string, limit?: number): Promise<FoodSearchResult[]>;
}

// ── Barcode Provider ────────────────────────────────────────────────────────

export interface BarcodeProvider {
  lookup(barcode: string, region: string): Promise<ProductInfo | null>;
}

// ── Portion Estimator ───────────────────────────────────────────────────────

export interface PortionEstimator {
  estimate(detectionId: string, imageMetadata: ImageMeta): Promise<PortionEstimate>;
}

// ── Supporting Types ────────────────────────────────────────────────────────

export interface VisionOperation {
  type: 'recognize' | 'portion_estimate';
  imageSize?: number;
  locale?: string;
}

export interface CostEstimate {
  estimatedCostMicrounits: number;
  currency: string;
  provider: string;
}

export interface FoodSearchResult {
  canonicalFoodId: string;
  name: string;
  aliases: string[];
  category: string;
  region?: string;
  nutrients: NutrientProfile;
  confidence: 'high' | 'medium' | 'low';
}

export interface ProductInfo {
  barcode: string;
  name: string;
  brand?: string;
  canonicalFoodId?: string;
  nutrients: NutrientProfile;
  servingSize: string;
  servingUnit: string;
}

export interface ImageMeta {
  width: number;
  height: number;
  format: string;
  sizeBytes: number;
}

// ============================================================================
// MODULAR NUTRITION ENGINE (8-STAGE PIPELINE)
// ============================================================================

// 1. FoodInput: Unifies barcode, photo vision, voice transcript, or manual text
export type FoodInput =
  | { modality: 'BARCODE'; barcode: string; region?: string }
  | { modality: 'VISION'; imageRef: string; hint?: string; locale?: string }
  | { modality: 'VOICE'; transcript: string; locale?: string }
  | { modality: 'MANUAL'; text: string; locale?: string };

// 2. FoodIdentification: Candidate foods identified by provider or local DB
export interface IdentifiedCandidate {
  name: string;
  brand?: string;
  confidence: number;
  rawQuantity?: number;
  rawUnit?: string;
  source: 'OPEN_FOOD_FACTS' | 'VISION_MODEL' | 'VOICE_LLM' | 'LOCAL_DB';
  sourceId?: string;
}

export interface FoodIdentificationResult {
  modality: FoodInput['modality'];
  candidates: IdentifiedCandidate[];
}

// 3. FoodNormalization: Standardizes units and canonical references
export interface NormalizedFoodItem {
  canonicalName: string;
  brand?: string;
  quantity: number;
  unit: 'grams' | 'pieces' | 'glass' | 'bowl' | 'slice' | 'portion';
  gramWeightEquivalent: number;
  source: string;
}

export interface FoodNormalizationResult {
  items: NormalizedFoodItem[];
}

// 4. NutritionResolution: Macros mapped to base 100g or standard servings
export interface ResolvedNutritionItem {
  name: string;
  brand?: string;
  caloriesPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  servingGrams: number;
  imageUrl?: string;
}

export interface NutritionResolutionResult {
  items: ResolvedNutritionItem[];
}

// 5. PortionCalculation: Creates estimation brackets (e.g. 200g, 300g, 400g)
export interface PortionBracket {
  label: string;
  grams: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  isDefault?: boolean;
}

export interface PortionCalculationItem {
  name: string;
  brand?: string;
  imageUrl?: string;
  brackets: PortionBracket[];
}

export interface PortionCalculationResult {
  items: PortionCalculationItem[];
  requiresUserConfirmation: true;
}

// 6. UserConfirmation: The validated choice made by the patient
export interface UserConfirmedItem {
  foodId?: string;
  name: string;
  chosenGrams: number;
  unit: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  imageUrl?: string;
}

export interface UserConfirmationPayload {
  userId: string;
  mealType: 'BREAKFAST' | 'LUNCH' | 'DINNER' | 'SNACK';
  mealTime?: string;
  items: UserConfirmedItem[];
}

// 7. MealLog: Frozen snapshot stored into D1 / database
export interface ImmutableMealItemSnapshot {
  id: string;
  mealId: string;
  foodId?: string;
  name: string;
  quantity: number;
  unit: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  imageUrl?: string;
}

export interface ImmutableMealLog {
  id: string;
  userId: string;
  mealType: 'BREAKFAST' | 'LUNCH' | 'DINNER' | 'SNACK';
  mealTime: string;
  totalCalories: number;
  totalProtein: number;
  totalCarbs: number;
  totalFat: number;
  items: ImmutableMealItemSnapshot[];
}

// 8. DailyAggregation: Daily totals vs. target thresholds
export interface DailyNutritionTargets {
  dailyCalorieTarget: number;
  proteinTarget: number;
  carbTarget: number;
  fatTarget: number;
}

export interface DailyAggregationResult {
  date: string;
  totals: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  };
  targets: DailyNutritionTargets;
  adherencePercentage: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  };
  meals: {
    breakfast: ImmutableMealLog[];
    lunch: ImmutableMealLog[];
    dinner: ImmutableMealLog[];
    snacks: ImmutableMealLog[];
  };
}

// ============================================================================
// PIPELINE EXECUTION HELPERS
// ============================================================================

/**
 * Calculates 3 portion brackets (Small, Regular, Large) for a resolved food item.
 * Core rule: AI -> estimate -> user confirmation -> save
 */
export function calculatePortionBrackets(
  name: string,
  caloriesPer100g: number,
  proteinPer100g: number,
  carbsPer100g: number,
  fatPer100g: number,
  basePortions = [200, 300, 400],
  imageUrl?: string
): PortionCalculationItem {
  const brackets: PortionBracket[] = basePortions.map((grams, idx) => {
    const factor = grams / 100;
    return {
      label: `${grams} g`,
      grams,
      calories: Math.round(caloriesPer100g * factor),
      protein: Math.round(proteinPer100g * factor * 10) / 10,
      carbs: Math.round(carbsPer100g * factor * 10) / 10,
      fat: Math.round(fatPer100g * factor * 10) / 10,
      isDefault: idx === 1, // Regular portion is default
    };
  });

  return {
    name,
    imageUrl,
    brackets,
  };
}

/**
 * Creates an immutable meal log with frozen nutrient snapshots on each meal item.
 * Guarantees that future catalog edits never drift historical medical logs.
 */
export function createImmutableMealLog(
  confirmation: UserConfirmationPayload
): ImmutableMealLog {
  const mealId = `meal_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
  const mealTime = confirmation.mealTime || new Date().toISOString();

  const items: ImmutableMealItemSnapshot[] = confirmation.items.map((item) => ({
    id: `item_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    mealId,
    foodId: item.foodId,
    name: item.name,
    quantity: item.chosenGrams,
    unit: item.unit || 'g',
    calories: item.calories,
    protein: item.protein,
    carbs: item.carbs,
    fat: item.fat,
    imageUrl: item.imageUrl,
  }));

  const totalCalories = items.reduce((acc, i) => acc + i.calories, 0);
  const totalProtein = Math.round(items.reduce((acc, i) => acc + i.protein, 0) * 10) / 10;
  const totalCarbs = Math.round(items.reduce((acc, i) => acc + i.carbs, 0) * 10) / 10;
  const totalFat = Math.round(items.reduce((acc, i) => acc + i.fat, 0) * 10) / 10;

  return {
    id: mealId,
    userId: confirmation.userId,
    mealType: confirmation.mealType,
    mealTime,
    totalCalories,
    totalProtein,
    totalCarbs,
    totalFat,
    items,
  };
}

/**
 * Aggregates all logged meals for a given day and compares against user's targets.
 */
export function aggregateDailyMeals(
  meals: ImmutableMealLog[],
  targets: DailyNutritionTargets
): DailyAggregationResult {
  const totalCalories = meals.reduce((acc, m) => acc + m.totalCalories, 0);
  const totalProtein = Math.round(meals.reduce((acc, m) => acc + m.totalProtein, 0) * 10) / 10;
  const totalCarbs = Math.round(meals.reduce((acc, m) => acc + m.totalCarbs, 0) * 10) / 10;
  const totalFat = Math.round(meals.reduce((acc, m) => acc + m.totalFat, 0) * 10) / 10;

  const adherence = {
    calories: Math.min(100, Math.round((totalCalories / (targets.dailyCalorieTarget || 2000)) * 100)),
    protein: Math.min(100, Math.round((totalProtein / (targets.proteinTarget || 120)) * 100)),
    carbs: Math.min(100, Math.round((totalCarbs / (targets.carbTarget || 220)) * 100)),
    fat: Math.min(100, Math.round((totalFat / (targets.fatTarget || 70)) * 100)),
  };

  return {
    date: new Date().toISOString().split('T')[0] ?? new Date().toDateString(),
    totals: {
      calories: totalCalories,
      protein: totalProtein,
      carbs: totalCarbs,
      fat: totalFat,
    },
    targets,
    adherencePercentage: adherence,
    meals: {
      breakfast: meals.filter((m) => m.mealType === 'BREAKFAST'),
      lunch: meals.filter((m) => m.mealType === 'LUNCH'),
      dinner: meals.filter((m) => m.mealType === 'DINNER'),
      snacks: meals.filter((m) => m.mealType === 'SNACK'),
    },
  };
}
