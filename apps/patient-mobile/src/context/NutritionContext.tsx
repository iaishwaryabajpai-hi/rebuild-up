import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { storage } from '../storage/storage';
import { api } from '../api/client';

export interface LoggedMealItem {
  id: string;
  name: string;
  quantity?: number;
  unit?: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber?: number;
  imageUrl?: string;
}

export interface LoggedMeal {
  id: string;
  mealType: 'Breakfast' | 'Lunch' | 'Dinner' | 'Snack';
  name: string;
  calories: number;
  proteinGrams: number;
  carbsGrams: number;
  fatGrams: number;
  fiberGrams?: number;
  glycemicIndex?: 'Low' | 'Moderate' | 'High';
  portionGrams?: number;
  photoUri?: string | null;
  emoji?: string;
  loggedAt: string;
  provenance: string;
  items?: LoggedMealItem[];
  dietaryInsights?: string[];
}

export interface MacroTotals {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
}

export interface MacroTargets {
  calorieTarget: number;
  proteinTarget: number;
  carbTarget: number;
  fatTarget: number;
}

interface NutritionContextType {
  meals: LoggedMeal[];
  totals: MacroTotals;
  targets: MacroTargets;
  isLoading: boolean;
  addMeal: (meal: Omit<LoggedMeal, 'id' | 'loggedAt'>) => Promise<LoggedMeal>;
  deleteMeal: (id: string) => Promise<void>;
  refreshMeals: () => Promise<void>;
  updateTargets: (newTargets: Partial<MacroTargets>) => void;
}

const DEFAULT_TARGETS: MacroTargets = {
  calorieTarget: 0,
  proteinTarget: 0,
  carbTarget: 0,
  fatTarget: 0,
};

const INITIAL_MEALS: LoggedMeal[] = [];

const STORAGE_KEY_MEALS = 'rebuild_user_meals_v1';

const NutritionContext = createContext<NutritionContextType | undefined>(undefined);

export const NutritionProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [meals, setMeals] = useState<LoggedMeal[]>(INITIAL_MEALS);
  const [targets, setTargets] = useState<MacroTargets>(DEFAULT_TARGETS);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Recompute macro totals whenever meals list updates
  const computeTotals = useCallback((mealList: LoggedMeal[]): MacroTotals => {
    return mealList.reduce(
      (acc, m) => ({
        calories: acc.calories + (m.calories || 0),
        protein: Math.round((acc.protein + (m.proteinGrams || 0)) * 10) / 10,
        carbs: Math.round((acc.carbs + (m.carbsGrams || 0)) * 10) / 10,
        fat: Math.round((acc.fat + (m.fatGrams || 0)) * 10) / 10,
        fiber: Math.round((acc.fiber + (m.fiberGrams || 0)) * 10) / 10,
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 }
    );
  }, []);

  const [totals, setTotals] = useState<MacroTotals>({ calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 });

  const updateTargets = useCallback((newTargets: Partial<MacroTargets>) => {
    setTargets((prev) => ({ ...prev, ...newTargets }));
  }, []);

  // Load persistent meals on launch
  useEffect(() => {
    const loadStoredMeals = async () => {
      try {
        const stored = await storage.getItem(STORAGE_KEY_MEALS);
        if (stored) {
          const parsed: LoggedMeal[] = JSON.parse(stored);
          if (Array.isArray(parsed)) {
            // Purge any legacy dummy seed meals
            const valid = parsed.filter(
              (m) => m.id !== 'seed-meal-1' && !m.name?.includes('Greek Yogurt')
            );
            if (valid.length > 0) {
              setMeals(valid);
              setTotals(computeTotals(valid));
              setIsLoading(false);
              return;
            }
          }
        }
      } catch (err) {
        console.warn('Could not load stored meals:', err);
      }
      setMeals([]);
      setTotals({ calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 });
      setIsLoading(false);
    };

    loadStoredMeals();
  }, [computeTotals]);

  // Persist meals whenever they change
  const persistMeals = async (updatedMeals: LoggedMeal[]) => {
    try {
      await storage.setItem(STORAGE_KEY_MEALS, JSON.stringify(updatedMeals));
    } catch (err) {
      console.warn('Failed to persist meals to storage:', err);
    }
  };

  const addMeal = async (newMealData: Omit<LoggedMeal, 'id' | 'loggedAt'>): Promise<LoggedMeal> => {
    const now = new Date();
    const timeString = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const newMeal: LoggedMeal = {
      ...newMealData,
      id: `meal-${Date.now()}`,
      loggedAt: timeString,
    };

    const updated = [newMeal, ...meals];
    setMeals(updated);
    setTotals(computeTotals(updated));
    await persistMeals(updated);

    // Sync to backend API in the background (fire-and-forget, non-blocking)
    try {
      await api.confirmMeal({
        mealType: newMeal.mealType.toUpperCase() as any,
        items: [
          {
            name: newMeal.name,
            quantity: newMeal.portionGrams || 250,
            unit: 'g',
            calories: newMeal.calories,
            protein: newMeal.proteinGrams,
            carbs: newMeal.carbsGrams,
            fat: newMeal.fatGrams,
            imageUrl: newMeal.photoUri || undefined,
          },
        ],
      });
    } catch {
      // Offline fallback: already saved in local storage!
    }

    return newMeal;
  };

  const deleteMeal = async (id: string): Promise<void> => {
    const updated = meals.filter((m) => m.id !== id);
    setMeals(updated);
    setTotals(computeTotals(updated));
    await persistMeals(updated);
  };

  const refreshMeals = async (): Promise<void> => {
    const stored = await storage.getItem(STORAGE_KEY_MEALS);
    if (stored) {
      try {
        const parsed: LoggedMeal[] = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          setMeals(parsed);
          setTotals(computeTotals(parsed));
        }
      } catch {
        // ignore
      }
    }
  };

  return (
    <NutritionContext.Provider
      value={{
        meals,
        totals,
        targets,
        isLoading,
        addMeal,
        deleteMeal,
        refreshMeals,
        updateTargets,
      }}
    >
      {children}
    </NutritionContext.Provider>
  );
};

export const useNutrition = (): NutritionContextType => {
  const context = useContext(NutritionContext);
  if (!context) {
    throw new Error('useNutrition must be used within a NutritionProvider');
  }
  return context;
};
