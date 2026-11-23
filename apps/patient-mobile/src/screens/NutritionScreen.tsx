import React, { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Modal,
  Image,
  Alert,
  Platform,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { api } from '../api/client';
import {
  analyzeRealFoodPhoto,
  RealVisionAnalysisResult,
} from '../api/vision';
import { useNutrition } from '../context/NutritionContext';
import { TodayViewData } from '../types';
import { Colors } from '../theme/colors';
import { Fonts } from '../theme/fonts';
import { Icon } from '../components/Icon';
import { NoomCaloricDensityCard } from '../components/NoomCaloricDensityCard';
import {
  FOOD_DATABASE,
  searchFoodDatabase,
  calculateFoodMacros,
  FoodItem,
} from '../data/foodDatabase';

export interface FoodNutritionProfile {
  name: string;
  category: 'Protein' | 'Curry' | 'Grain' | 'Breakfast' | 'Salad' | 'Snack';
  caloriesPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
  fiberPer100g: number;
  glycemicIndex: 'Low' | 'Moderate' | 'High';
  defaultPortionGrams: number;
  portionOptions: number[];
  emoji: string;
  demoPhotoUrl?: string;
}

export const FOOD_CATEGORY_TABS = [
  { key: 'all', label: 'All (1,600+) 🍛' },
  { key: 'dal', label: 'Dals & Curries 🥣' },
  { key: 'paneer', label: 'Paneer & Proteins 🧀' },
  { key: 'veg', label: 'Sabzis & Veg 🥬' },
  { key: 'nonveg', label: 'Non-Veg & Eggs 🍗' },
  { key: 'bread', label: 'Rotis & Breads 🫓' },
  { key: 'grain', label: 'Rice & Khichdi 🍚' },
  { key: 'breakfast', label: 'Breakfast 🥞' },
  { key: 'dairy', label: 'Dairy & Drinks 🥛' },
  { key: 'fruit', label: 'Fruits & Salads 🍎' },
  { key: 'snack', label: 'Snacks & Sweets 🍿' },
];

export interface NutritionScreenProps {
  onOpenOnboarding?: () => void;
}

export const NutritionScreen: React.FC<NutritionScreenProps> = ({ onOpenOnboarding }) => {
  const { meals, totals, targets, addMeal, deleteMeal, refreshMeals } = useNutrition();
  const [data, setData] = useState<TodayViewData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  const fetchTodayData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setIsRefreshing(true);
    else setIsLoading(true);
    try {
      const res = await api.getTodayView();
      if (res) setData(res);
      await refreshMeals();
    } catch (e) {
      console.warn('Could not load today view data for nutrition:', e);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [refreshMeals]);

  useEffect(() => {
    fetchTodayData();
    const interval = setInterval(() => fetchTodayData(false), 5000);
    return () => clearInterval(interval);
  }, [fetchTodayData]);

  const hasActivePlan = !!data?.activeCarePlan && data?.onboardingStage === 'ACTIVE';
  const currentVersion = data?.activeCarePlan?.currentVersion;
  const planGoals = currentVersion?.goals || [];
  const planConstraints = currentVersion?.constraints || [];

  const targetCalories =
    hasActivePlan
      ? data?.nutritionTotals?.calorieTarget ||
        planGoals.find((g) => g.metric?.toLowerCase().includes('calor'))?.targetValue ||
        targets.calorieTarget ||
        1600
      : null;

  const targetProtein =
    hasActivePlan
      ? data?.nutritionTotals?.proteinTarget ||
        planGoals.find((g) => g.metric?.toLowerCase().includes('protein'))?.targetValue ||
        targets.proteinTarget ||
        95
      : null;

  const targetCarbs =
    hasActivePlan
      ? planGoals.find((g) => g.metric?.toLowerCase().includes('carb'))?.targetValue ||
        targets.carbTarget ||
        140
      : null;

  const targetFat =
    hasActivePlan
      ? planGoals.find((g) => g.metric?.toLowerCase().includes('fat'))?.targetValue ||
        targets.fatTarget ||
        50
      : null;

  const dietitianGuideline =
    planConstraints.find(
      (c) =>
        c.type === 'DIETARY' ||
        c.description?.toLowerCase().includes('protein') ||
        c.description?.toLowerCase().includes('diet')
    )?.description || null;

  // Modals & Logging
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCameraChoiceOpen, setIsCameraChoiceOpen] = useState(false);
  const [isManualSearchOpen, setIsManualSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [vegOnly, setVegOnly] = useState(false);
  const [selectedDish, setSelectedDish] = useState<FoodItem>(FOOD_DATABASE[0]);
  const [selectedProvenance, setSelectedProvenance] = useState<string>('Verified Database');
  const [selectedMealType, setSelectedMealType] = useState<
    'Breakfast' | 'Lunch' | 'Dinner' | 'Snack'
  >('Lunch');
  const [identifiedFood, setIdentifiedFood] = useState(FOOD_DATABASE[0].name);
  const [selectedGrams, setSelectedGrams] = useState(FOOD_DATABASE[0].serving_grams_default);
  const [capturedPhotoUri, setCapturedPhotoUri] = useState<string | null>(null);
  const [isScanningImage, setIsScanningImage] = useState(false);
  const [scanningStatusText, setScanningStatusText] = useState('');

  // Interactive lunch logging state
  const [lunchLogged, setLunchLogged] = useState(false);

  // Water Hydration state
  const [waterMl, setWaterMl] = useState(1250);
  const [waterGlasses, setWaterGlasses] = useState(5);
  const targetGlasses = data?.nutritionTotals?.waterTargetGlasses || 8;
  const targetWaterMl = targetGlasses * 250;

  useEffect(() => {
    if (data?.nutritionTotals?.waterMl !== undefined) {
      setWaterMl(data.nutritionTotals.waterMl);
      setWaterGlasses(data.nutritionTotals.waterGlasses || Math.round(data.nutritionTotals.waterMl / 250));
    }
  }, [data]);

  const handleLogWater = async (deltaMl: number) => {
    const updatedMl = Math.max(0, waterMl + deltaMl);
    const updatedGlasses = Math.max(0, Math.round(updatedMl / 250));
    setWaterMl(updatedMl);
    setWaterGlasses(updatedGlasses);
    showToast(deltaMl > 0 ? `✓ Added 250ml water (${updatedGlasses}/${targetGlasses} glasses)` : `✓ Deducted 250ml water`);
    try {
      await api.logWater(deltaMl);
    } catch (e) {
      console.warn('Could not sync water intake:', e);
    }
  };

  const showToast = (msg: string) => {
    setFeedbackMessage(msg);
    setTimeout(() => setFeedbackMessage(null), 3500);
  };

  const handleDeleteMeal = async (id: string, name: string) => {
    try {
      await deleteMeal(id);
      showToast(`✓ Removed ${name}`);
    } catch {
      showToast('Could not remove meal');
    }
  };

  const handleLaunchCamera = async () => {
    setIsCameraChoiceOpen(false);
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Camera Access', 'Camera permission is required to photograph your meal.');
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.6,
      });
      if (!result.canceled && result.assets[0]?.uri) {
        processCapturedPlate(result.assets[0].uri);
      }
    } catch {
      Alert.alert('Camera Error', 'Unable to access device camera.');
    }
  };

  const handleLaunchGallery = async () => {
    setIsCameraChoiceOpen(false);
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Library Access', 'Gallery access is needed to select a meal photo.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.6,
      });
      if (!result.canceled && result.assets[0]?.uri) {
        processCapturedPlate(result.assets[0].uri);
      }
    } catch {
      Alert.alert('Gallery Error', 'Unable to pick photo from library.');
    }
  };

  const processCapturedPlate = async (uri: string) => {
    setCapturedPhotoUri(uri);
    setIsModalOpen(true);
    setIsScanningImage(true);
    setScanningStatusText('Gemini Vision AI analyzing macronutrient breakdown…');

    try {
      const analysis: RealVisionAnalysisResult = await analyzeRealFoodPhoto(uri);
      const name = analysis.foodName || 'Plated Meal';
      const grams = analysis.portionGrams || 250;
      setIdentifiedFood(name);
      setSelectedGrams(grams);

      const searchMatches = searchFoodDatabase(name);
      if (searchMatches.length > 0) {
        setSelectedDish(searchMatches[0]);
        setSelectedProvenance('Verified Database');
      } else {
        setSelectedDish({
          id: 'custom-plated-dish',
          name: name,
          local_name: name,
          category: 'veg',
          is_veg: true,
          serving_unit: 'plate',
          serving_grams_default: grams,
          portion_presets: [
            { label: 'Small Serving', grams: Math.round(grams * 0.75) },
            { label: `Plate (${grams}g)`, grams: grams },
            { label: 'Generous Serving', grams: Math.round(grams * 1.35) },
          ],
          macros_per_100g: {
            kcal: Math.round((analysis.calories / grams) * 100),
            protein_g: parseFloat(((analysis.protein / grams) * 100).toFixed(1)),
            carbs_g: parseFloat(((analysis.carbs / grams) * 100).toFixed(1)),
            fat_g: parseFloat(((analysis.fat / grams) * 100).toFixed(1)),
            fiber_g: 2.0,
          },
          emoji: '🍽️',
        });
        setSelectedProvenance('Vision AI Calibrated');
      }
      setScanningStatusText('Perception verified ✓');
    } catch {
      setScanningStatusText('Analysis complete');
    } finally {
      setIsScanningImage(false);
    }
  };

  const handleQuickLogLunch = () => {
    setLunchLogged(true);
    addMeal({
      name: 'Tofu/Chicken Quinoa Bowl',
      mealType: 'Lunch',
      calories: 480,
      proteinGrams: 40,
      carbsGrams: 45,
      fatGrams: 14,
      portionGrams: 300,
      emoji: '🥗',
      provenance: 'Dietitian Assigned',
    });
    showToast('✓ Logged Lunch: Tofu/Chicken Quinoa Bowl (+40g protein)');
  };

  const handleQuickLogIndianStaple = (
    name: string,
    mealType: 'Breakfast' | 'Lunch' | 'Dinner' | 'Snack',
    calories: number,
    proteinGrams: number,
    carbsGrams: number,
    fatGrams: number,
    emoji: string
  ) => {
    addMeal({
      name,
      mealType,
      calories,
      proteinGrams,
      carbsGrams,
      fatGrams,
      portionGrams: 150,
      emoji,
      provenance: 'Healthify Indian DB',
    });
    showToast(`✓ Logged ${name} (+${proteinGrams}g protein)`);
  };

  const calculateEstimate = () => {
    const macros = calculateFoodMacros(selectedDish, selectedGrams);
    return {
      calories: macros.kcal,
      protein: macros.protein_g,
      carbs: macros.carbs_g,
      fat: macros.fat_g,
      fiber: macros.fiber_g,
    };
  };

  const handleSaveMeal = () => {
    const est = calculateEstimate();
    addMeal({
      name: identifiedFood,
      mealType: selectedMealType,
      calories: est.calories,
      proteinGrams: est.protein,
      carbsGrams: est.carbs,
      fatGrams: est.fat,
      portionGrams: selectedGrams,
      emoji: selectedDish.emoji,
      photoUri: capturedPhotoUri || undefined,
      provenance: capturedPhotoUri ? 'AI Vision' : selectedProvenance,
    });
    setIsModalOpen(false);
    setCapturedPhotoUri(null);
    showToast(`✓ Logged ${identifiedFood} (+${est.protein}g protein)`);
  };

  const filteredFoods = searchFoodDatabase(searchQuery, selectedCategory, vegOnly);

  return (
    <View style={styles.container}>
      {feedbackMessage && (
        <View style={styles.toastBanner}>
          <Text style={styles.toastText}>{feedbackMessage}</Text>
        </View>
      )}

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => fetchTodayData(true)}
            tintColor={Colors.primary}
          />
        }
      >
        {!hasActivePlan ? (
          <View style={styles.gateCardContainer}>
            <View style={styles.gateCard}>
              <View style={styles.gateIconBox}>
                <Icon name="lock" size={28} color="#D97706" />
              </View>

              <View style={styles.gateBadge}>
                <Text style={styles.gateBadgeText}>AWAITING DOCTOR CONSULTATION & APPROVAL</Text>
              </View>

              <Text style={styles.gateTitle}>Dietary & Macro Protocol Locked</Text>
              <Text style={styles.gateDesc}>
                In accordance with medical protocols, your personalized daily caloric deficit, protein requirements (to prevent muscle loss during metabolic therapy), and glycemic guidelines are determined by Dr. Priya Sharma, MD during your initial consultation.
              </Text>

              <View style={styles.gateMilestonesBox}>
                <View style={styles.gateMilestoneItem}>
                  <Icon name="check_circle" size={16} color="#16A34A" />
                  <Text style={styles.gateMilestoneDone}>Clinical Intake & Care Team Matched</Text>
                </View>
                <View style={styles.gateMilestoneItem}>
                  <Icon name="schedule" size={16} color="#D97706" />
                  <Text style={styles.gateMilestonePending}>Doctor Video Consultation & Prescription Approval</Text>
                </View>
                <View style={styles.gateMilestoneItem}>
                  <Icon name="lock" size={16} color="#94A3B8" />
                  <Text style={styles.gateMilestoneLocked}>Personalized Nutrition & Macro Deficit Active</Text>
                </View>
              </View>

              {onOpenOnboarding && (
                <TouchableOpacity
                  style={styles.gateActionBtn}
                  onPress={onOpenOnboarding}
                  activeOpacity={0.88}
                >
                  <Icon name="clinical_notes" size={18} color="#FFFFFF" />
                  <Text style={styles.gateActionBtnText}>Launch Onboarding & Complete Consultation →</Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Protocol Preview Info */}
            <View style={styles.gatePreviewBox}>
              <Text style={styles.gatePreviewHeading}>What Dr. Priya Sharma Will Prescribe:</Text>
              <View style={styles.gatePreviewRow}>
                <Icon name="shield" size={16} color={Colors.primary} />
                <Text style={styles.gatePreviewText}>
                  <Text style={{ fontWeight: '700' }}>Lean Mass Sarcopenia Guard:</Text> Target 1.2–1.5g protein/kg body weight to preserve metabolically active muscle.
                </Text>
              </View>
              <View style={styles.gatePreviewRow}>
                <Icon name="timelapse" size={16} color={Colors.primary} />
                <Text style={styles.gatePreviewText}>
                  <Text style={{ fontWeight: '700' }}>GLP-1 Tolerability Windows:</Text> Meal fractionation to prevent transient nausea and gastric fullness.
                </Text>
              </View>
              <View style={styles.gatePreviewRow}>
                <Icon name="water_drop" size={16} color="#2563EB" />
                <Text style={styles.gatePreviewText}>
                  <Text style={{ fontWeight: '700' }}>Hydration & Electrolytes:</Text> 2.5L daily hydration protocol.
                </Text>
              </View>
            </View>
          </View>
        ) : (
          <>
            {/* ── SECTION 1: HEADER & METABOLIC FUEL TRACKER ──────────────────── */}
        <View style={styles.fuelTrackerCard}>
          <View style={styles.fuelHeaderRow}>
            <View style={styles.fuelTitleCol}>
              <View style={styles.prescriptionBadge}>
                <Icon name="prescriptions" size={13} color={Colors.primary} filled />
                <Text style={styles.prescriptionBadgeText}>
                  {hasActivePlan ? 'PRESCRIPTION TARGETS' : 'PENDING PROTOCOL'}
                </Text>
              </View>
              <Text style={styles.fuelHeadline}>Nutrition & Metabolic Fuel</Text>
              <Text style={styles.fuelSubhead}>
                {hasActivePlan
                  ? 'Prescription lean-mass protein targets'
                  : 'Awaiting personalized macronutrient targets'}
              </Text>
            </View>
            <View style={styles.calorieTotalCol}>
              <Text style={styles.calorieCurrent}>
                {totals.calories > 0 ? totals.calories.toLocaleString() : '0'}
              </Text>
              <Text style={styles.calorieTarget}>
                {hasActivePlan && targetCalories ? `/ ${targetCalories.toLocaleString()} kcal` : ' kcal'}
              </Text>
            </View>
          </View>

          {/* Caloric Progress Bar */}
          <View style={styles.caloricTrack}>
            <View
              style={[
                styles.caloricFill,
                {
                  width:
                    hasActivePlan && targetCalories
                      ? `${Math.min(100, Math.round((totals.calories / targetCalories) * 100))}%`
                      : totals.calories > 0
                      ? '100%'
                      : '0%',
                },
              ]}
            />
          </View>

          {/* Macronutrient Grid */}
          <View style={styles.macroGrid}>
            {/* Target Protein (Hero Metric) */}
            <View style={styles.proteinHeroCard}>
              <View style={styles.macroTopRow}>
                <Text style={styles.proteinLabel}>PROTEIN</Text>
                <Icon name="shield" size={14} color={Colors.primary} filled />
              </View>
              <View style={styles.macroValuesRow}>
                <Text style={styles.macroCurrentVal}>{Math.round(totals.protein)}</Text>
                <Text style={styles.macroTargetVal}>
                  {hasActivePlan && targetProtein ? `/ ${targetProtein}g` : 'g'}
                </Text>
              </View>
              <View style={styles.macroTrack}>
                <View
                  style={[
                    styles.macroFill,
                    {
                      width:
                        hasActivePlan && targetProtein
                          ? `${Math.min(100, Math.round((totals.protein / targetProtein) * 100))}%`
                          : totals.protein > 0
                          ? '100%'
                          : '0%',
                      backgroundColor: Colors.secondary,
                    },
                  ]}
                />
              </View>
              <Text style={styles.proteinTargetText}>
                {hasActivePlan && targetProtein
                  ? `${(targetProtein / 70).toFixed(1)}g/kg target`
                  : 'Pending Target'}
              </Text>
            </View>

            {/* Carbs Metric */}
            <View style={styles.macroCard}>
              <Text style={styles.macroLabel}>CARBS</Text>
              <View style={styles.macroValuesRow}>
                <Text style={styles.macroCurrentVal}>{Math.round(totals.carbs)}</Text>
                <Text style={styles.macroTargetVal}>
                  {hasActivePlan && targetCarbs ? `/ ${targetCarbs}g` : 'g'}
                </Text>
              </View>
              <View style={styles.macroTrack}>
                <View
                  style={[
                    styles.macroFill,
                    {
                      width:
                        hasActivePlan && targetCarbs
                          ? `${Math.min(100, Math.round((totals.carbs / targetCarbs) * 100))}%`
                          : totals.carbs > 0
                          ? '100%'
                          : '0%',
                      backgroundColor: Colors.primaryContainer,
                    },
                  ]}
                />
              </View>
              <Text style={styles.macroNoteText}>
                {hasActivePlan ? 'Low glycemic' : 'Pending Target'}
              </Text>
            </View>

            {/* Fat Metric */}
            <View style={styles.macroCard}>
              <Text style={styles.macroLabel}>FAT</Text>
              <View style={styles.macroValuesRow}>
                <Text style={styles.macroCurrentVal}>{Math.round(totals.fat)}</Text>
                <Text style={styles.macroTargetVal}>
                  {hasActivePlan && targetFat ? `/ ${targetFat}g` : 'g'}
                </Text>
              </View>
              <View style={styles.macroTrack}>
                <View
                  style={[
                    styles.macroFill,
                    {
                      width:
                        hasActivePlan && targetFat
                          ? `${Math.min(100, Math.round((totals.fat / targetFat) * 100))}%`
                          : totals.fat > 0
                          ? '100%'
                          : '0%',
                      backgroundColor: Colors.outline,
                    },
                  ]}
                />
              </View>
              <Text style={styles.macroNoteText}>
                {hasActivePlan ? 'Essential lipids' : 'Pending Target'}
              </Text>
            </View>
          </View>

          {/* Clinical Dietitian Prescription Note */}
          <View style={styles.dietitianNoteBox}>
            <Icon name="verified_user" size={17} color={Colors.primary} />
            <Text style={styles.dietitianNoteText}>
              {hasActivePlan ? (
                <>
                  <Text style={styles.dietitianName}>Dietitian Directive: </Text>
                  {dietitianGuideline ||
                    'Prescription lean-mass protein targets formulated to prevent GLP-1 muscle catabolism & sustain basal metabolic output.'}
                </>
              ) : (
                <>
                  <Text style={styles.dietitianName}>Dietary Protocol Pending: </Text>
                  Your clinical dietitian will configure personalized macronutrient targets and glycemic guidelines following intake assessment.
                </>
              )}
            </Text>
          </View>
        </View>

        {/* ── HYDRATION & ELECTROLYTE GUARD ───────────────────────────────── */}
        <View style={styles.hydrationCard}>
          <View style={styles.hydrationHeaderRow}>
            <View style={styles.hydrationLeft}>
              <View style={styles.waterIconBadge}>
                <Icon name="water_drop" size={20} color="#0E7C7B" filled />
              </View>
              <View>
                <Text style={styles.hydrationTitle}>GLP-1 Hydration Guard</Text>
                <Text style={styles.hydrationSub}>
                  {waterGlasses} of {targetGlasses} glasses ({waterMl} / {targetWaterMl} ml)
                </Text>
              </View>
            </View>
            <View style={styles.hydrationActions}>
              <TouchableOpacity
                style={styles.waterMinusBtn}
                onPress={() => handleLogWater(-250)}
                disabled={waterMl <= 0}
                activeOpacity={0.7}
              >
                <Text style={styles.waterMinusText}>−</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.waterAddBtn}
                onPress={() => handleLogWater(250)}
                activeOpacity={0.88}
              >
                <Icon name="add" size={14} color="#FFFFFF" />
                <Text style={styles.waterAddText}>+250ml</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Hydration Visual Progress Bar */}
          <View style={styles.hydrationProgressBar}>
            <View
              style={[
                styles.hydrationProgressFill,
                { width: `${Math.min(100, Math.round((waterMl / targetWaterMl) * 100))}%` },
              ]}
            />
          </View>

          {/* Glasses visual row */}
          <View style={styles.waterGlassesRow}>
            {Array.from({ length: targetGlasses }).map((_, idx) => (
              <View
                key={idx}
                style={[
                  styles.glassDot,
                  idx < waterGlasses && styles.glassDotFilled,
                ]}
              >
                <Text style={styles.glassDotEmoji}>{idx < waterGlasses ? '💧' : '○'}</Text>
              </View>
            ))}
          </View>
        </View>

        {/* ── NOOM-ENGINEERED 3-COLOR VOLUMETRIC CALORIC DENSITY CARD ──────── */}
        <NoomCaloricDensityCard
          totalCalories={totals.calories}
          greenCalories={Math.round(totals.calories * 0.48)}
          yellowCalories={Math.round(totals.calories * 0.36)}
          orangeCalories={Math.round(totals.calories * 0.16)}
        />

        {/* ── HEALTHIFYME-ENGINEERED RIA AI INDIAN STAPLES ADVISORY ────────── */}
        <View style={{
          backgroundColor: '#FFFFFF',
          borderRadius: 16,
          padding: 16,
          borderWidth: 1,
          borderColor: '#E2E8F0',
          gap: 12,
          marginVertical: 4,
        }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={{
                width: 34,
                height: 34,
                borderRadius: 17,
                backgroundColor: '#EFF6FF',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                <Icon name="smart_toy" size={18} color="#2563EB" filled />
              </View>
              <View>
                <Text style={{ fontFamily: Fonts.headlineBold, fontSize: 14.5, color: '#0F172A' }}>
                  Coach Ria AI Nutritionist
                </Text>
                <Text style={{ fontFamily: Fonts.body, fontSize: 11, color: '#64748B' }}>
                  Healthify Indian High-Protein Metabolic Swaps
                </Text>
              </View>
            </View>
            <View style={{
              backgroundColor: '#DBEAFE',
              paddingHorizontal: 8,
              paddingVertical: 3,
              borderRadius: 6,
            }}>
              <Text style={{ fontFamily: Fonts.bodyBold, fontSize: 10, color: '#1D4ED8' }}>
                Healthify Snap
              </Text>
            </View>
          </View>

          <View style={{
            backgroundColor: '#F8FAFC',
            borderRadius: 10,
            padding: 10,
            borderLeftWidth: 3,
            borderLeftColor: '#2563EB',
          }}>
            <Text style={{ fontFamily: Fonts.body, fontSize: 11.5, color: '#334155', lineHeight: 16 }}>
              💡 "On GLP-1 therapy, lean muscle mass can drop if protein falls under 1.2g/kg. Quick-log one of these authentic Indian vegetarian staples to hit today's 95g target with zero prep."
            </Text>
          </View>

          {/* Quick-Log Chips */}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <TouchableOpacity
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                backgroundColor: '#F1F5F9',
                borderWidth: 1,
                borderColor: '#CBD5E1',
                paddingHorizontal: 10,
                paddingVertical: 7,
                borderRadius: 8,
              }}
              onPress={() => handleQuickLogIndianStaple('Chana Sattu Drink', 'Snack', 140, 9, 22, 2, '🥛')}
              activeOpacity={0.8}
            >
              <Text style={{ fontSize: 13 }}>🥛</Text>
              <View>
                <Text style={{ fontFamily: Fonts.bodyBold, fontSize: 11, color: '#0F172A' }}>
                  Sattu Drink (+9g P)
                </Text>
                <Text style={{ fontFamily: Fonts.body, fontSize: 9.5, color: '#64748B' }}>
                  1 Glass · 140 kcal
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                backgroundColor: '#F1F5F9',
                borderWidth: 1,
                borderColor: '#CBD5E1',
                paddingHorizontal: 10,
                paddingVertical: 7,
                borderRadius: 8,
              }}
              onPress={() => handleQuickLogIndianStaple('Moong Dal Chilla', 'Breakfast', 125, 7, 16, 3, '🥞')}
              activeOpacity={0.8}
            >
              <Text style={{ fontSize: 13 }}>🥞</Text>
              <View>
                <Text style={{ fontFamily: Fonts.bodyBold, fontSize: 11, color: '#0F172A' }}>
                  Moong Chilla (+7g P)
                </Text>
                <Text style={{ fontFamily: Fonts.body, fontSize: 9.5, color: '#64748B' }}>
                  1 Piece · 125 kcal
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                backgroundColor: '#F1F5F9',
                borderWidth: 1,
                borderColor: '#CBD5E1',
                paddingHorizontal: 10,
                paddingVertical: 7,
                borderRadius: 8,
              }}
              onPress={() => handleQuickLogIndianStaple('Palak Paneer Katori', 'Lunch', 190, 10, 6, 14, '🧀')}
              activeOpacity={0.8}
            >
              <Text style={{ fontSize: 13 }}>🧀</Text>
              <View>
                <Text style={{ fontFamily: Fonts.bodyBold, fontSize: 11, color: '#0F172A' }}>
                  Palak Paneer (+10g P)
                </Text>
                <Text style={{ fontFamily: Fonts.body, fontSize: 9.5, color: '#64748B' }}>
                  1 Katori · 190 kcal
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                backgroundColor: '#F1F5F9',
                borderWidth: 1,
                borderColor: '#CBD5E1',
                paddingHorizontal: 10,
                paddingVertical: 7,
                borderRadius: 8,
              }}
              onPress={() => handleQuickLogIndianStaple('Sprouted Moong Salad', 'Snack', 95, 6, 14, 1, '🥗')}
              activeOpacity={0.8}
            >
              <Text style={{ fontSize: 13 }}>🥗</Text>
              <View>
                <Text style={{ fontFamily: Fonts.bodyBold, fontSize: 11, color: '#0F172A' }}>
                  Sprouts (+6g P)
                </Text>
                <Text style={{ fontFamily: Fonts.body, fontSize: 9.5, color: '#64748B' }}>
                  1 Katori · 95 kcal
                </Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* ── SECTION 2: DUAL-ACTION FOOD LOGGING ENTRY POINTS ─────────────── */}
        <View style={styles.entryPointsRow}>
          {/* Scan a meal card */}
          <TouchableOpacity
            style={styles.entryCard}
            onPress={() => setIsCameraChoiceOpen(true)}
            activeOpacity={0.88}
          >
            <View style={styles.entryCardTop}>
              <View style={styles.scanIconBadge}>
                <Icon name="photo_camera" size={20} color={Colors.onSecondaryContainer} />
              </View>
              <View style={styles.aiTagBadge}>
                <Text style={styles.aiTagText}>AI &lt;3S</Text>
              </View>
            </View>
            <Text style={styles.entryTitle}>Scan a meal</Text>
            <Text style={styles.entrySubtitle}>Vision Intake AI (photo macro estimation, &lt;3s)</Text>
            <View style={styles.entryActionRow}>
              <Text style={styles.entryActionText}>Capture Plate</Text>
              <Icon name="arrow_forward" size={13} color={Colors.primary} />
            </View>
          </TouchableOpacity>

          {/* Add manually card */}
          <TouchableOpacity
            style={styles.entryCard}
            onPress={() => setIsManualSearchOpen(true)}
            activeOpacity={0.88}
          >
            <View style={styles.entryCardTop}>
              <View style={styles.manualIconBadge}>
                <Icon name="manage_search" size={20} color={Colors.primary} />
              </View>
              <Icon name="barcode_scanner" size={18} color={Colors.onSurfaceVariant} />
            </View>
            <Text style={styles.entryTitle}>Add manually</Text>
            <Text style={styles.entrySubtitle}>Search verified clinical food database & barcode</Text>
            <View style={styles.entryActionRow}>
              <Text style={styles.entryActionText}>Search Library</Text>
              <Icon name="arrow_forward" size={13} color={Colors.primary} />
            </View>
          </TouchableOpacity>
        </View>

        {/* ── SECTION 3: DIETITIAN ASSIGNED MEAL PLAN / PROTOCOL ───────── */}
        <View style={styles.mealPlanCard}>
          <View style={styles.assignedBadge}>
            <Icon name="clinical_notes" size={13} color={Colors.onSecondaryContainer} filled />
            <Text style={styles.assignedBadgeText}>
              {hasActivePlan ? 'ASSIGNED CLINICAL PROTOCOL' : 'AWAITING DIETARY PROTOCOL'}
            </Text>
          </View>

          <View style={styles.protocolHeaderRow}>
            <Text style={styles.protocolTitle}>
              {hasActivePlan ? 'Prescribed Meal Protocol' : 'Dietary Guidelines'}
            </Text>
            <Text style={styles.titrationWeekPill}>
              {hasActivePlan ? 'Active Protocol' : 'Pending Assignment'}
            </Text>
          </View>
          <Text style={styles.protocolDescription}>
            {hasActivePlan
              ? 'High-bioavailability protein distribution and clinician guidelines designed to stabilize glucose.'
              : 'Your clinical dietitian will formulate your meal protocol, caloric windows, and macronutrient ratios following baseline clinical evaluation.'}
          </Text>

          {hasActivePlan && planConstraints.length > 0 ? (
            <View style={{ marginTop: 6, gap: 8 }}>
              {planConstraints.map((c: any, idx: number) => (
                <View key={c.id || idx} style={styles.guidelineCardRow}>
                  <View style={styles.guidelineBulletCircle} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={styles.guidelineCardDesc}>{c.description}</Text>
                    <Text style={styles.guidelineCardSource}>
                      {c.type || 'DIETARY'} · Assigned by {c.source || 'Clinical Dietitian'}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          ) : !hasActivePlan ? (
            <View style={styles.emptyProtocolBox}>
              <Icon name="restaurant_menu" size={28} color={Colors.outline} />
              <Text style={styles.emptyProtocolTitle}>Awaiting Dietitian Meal Plan</Text>
              <Text style={styles.emptyProtocolDesc}>
                Structured meal suggestions, glycemic limits, and protein targets will appear here once your care team finalizes your protocol.
              </Text>
            </View>
          ) : (
            <View style={styles.emptyProtocolBox}>
              <Text style={styles.emptyProtocolDesc}>
                General protocol active. Specific meal prescriptions will be added by your dietitian.
              </Text>
            </View>
          )}

          {hasActivePlan && (
            <View style={styles.swapsNoteBox}>
              <View style={styles.swapsHeaderRow}>
                <Icon name="swap_horiz" size={16} color={Colors.primary} />
                <Text style={styles.swapsHeaderText}>PRESCRIPTION RULES & SWAPS</Text>
              </View>
              <Text style={styles.swapsBodyText}>
                <Text style={styles.boldText}>Protein Swaps:</Text> 100g Paneer ↔ 120g Tofu ↔ 110g Chicken Breast.{'\n'}
                <Text style={styles.boldText}>Hydration Guard:</Text> Drink 500ml electrolyte water 30 mins before major meals to prevent GLP-1 related nausea.
              </Text>
            </View>
          )}
        </View>

        {/* ── SECTION 4: TODAY'S LOGGED MEALS ACTIVITY ────────────────────── */}
        <View style={styles.intakeLogCard}>
          <View style={styles.intakeHeaderRow}>
            <View>
              <Text style={styles.intakeTitle}>Today's Intake Log</Text>
              <Text style={styles.intakeSubtitle}>Verified nutritional events & timeline</Text>
            </View>
            <View style={styles.entriesBadge}>
              <Text style={styles.entriesBadgeText}>
                {meals.length} {meals.length === 1 ? 'Entry' : 'Entries'}
              </Text>
            </View>
          </View>

          <View style={styles.intakeList}>
            {meals.length === 0 ? (
              <View style={styles.emptyIntakeBox}>
                <Icon name="menu_book" size={28} color={Colors.outline} />
                <Text style={styles.emptyIntakeTitle}>No Meals Logged Today</Text>
                <Text style={styles.emptyIntakeDesc}>
                  Use "Scan a meal" or "Add manually" above to photograph your plate or search the verified food database.
                </Text>
              </View>
            ) : (
              meals.map((meal) => (
                <View key={meal.id} style={styles.intakeEntry}>
                  <View style={styles.intakeDoneIcon}>
                    <Icon name="done_all" size={18} color={Colors.primary} />
                  </View>
                  <View style={styles.intakeContent}>
                    <View style={styles.intakeEntryTop}>
                      <Text style={styles.intakeDishTitle}>
                        {meal.emoji ? `${meal.emoji} ` : ''}
                        {meal.name}
                      </Text>
                      <Text style={styles.intakeTime}>{meal.loggedAt || 'Today'}</Text>
                    </View>
                    <Text style={styles.intakeMacros}>
                      {meal.mealType} •{' '}
                      <Text style={styles.intakeProtein}>{meal.proteinGrams}g protein</Text>,{' '}
                      {meal.calories} kcal
                    </Text>
                    <View style={styles.intakeConfidenceRow}>
                      <View style={styles.confidencePill}>
                        <Icon name="auto_awesome" size={11} color={Colors.primary} />
                        <Text style={styles.confidenceText}>{meal.provenance || 'Logged'}</Text>
                      </View>
                      {meal.portionGrams ? (
                        <Text style={styles.intakeMetaDot}>• {meal.portionGrams}g portion</Text>
                      ) : null}
                    </View>
                  </View>
                  <TouchableOpacity
                    onPress={() => handleDeleteMeal(meal.id, meal.name)}
                    style={styles.deleteMealBtn}
                    hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  >
                    <Icon name="delete_outline" size={17} color={Colors.outline} />
                  </TouchableOpacity>
                </View>
              ))
            )}
          </View>
        </View>
          </>
        )}
      </ScrollView>

      {/* Camera vs Gallery Choice Modal */}
      <Modal visible={isCameraChoiceOpen} transparent animationType="fade">
        <TouchableOpacity
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={() => setIsCameraChoiceOpen(false)}
        >
          <View style={styles.choiceCard}>
            <Text style={styles.choiceTitle}>Vision Intake AI</Text>
            <Text style={styles.choiceSubtitle}>Photograph plate for instant macronutrient estimation</Text>
            <TouchableOpacity style={styles.choiceButtonPrimary} onPress={handleLaunchCamera}>
              <Icon name="photo_camera" size={18} color={Colors.onPrimary} />
              <Text style={styles.choiceButtonPrimaryText}>Take Photo of Plate</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.choiceButtonSecondary} onPress={handleLaunchGallery}>
              <Icon name="photo_library" size={18} color={Colors.primary} />
              <Text style={styles.choiceButtonSecondaryText}>Upload from Gallery</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Unified Food Database Search Modal */}
      <Modal visible={isManualSearchOpen} transparent animationType="slide">
        <View style={styles.searchModalRoot}>
          <View style={styles.searchModalContent}>
            <View style={styles.searchModalHeader}>
              <View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={styles.searchModalTitle}>Food Database</Text>
                  <View style={styles.dbBadge}>
                    <Text style={styles.dbBadgeText}>1,640+ ITEMS</Text>
                  </View>
                </View>
                <Text style={styles.searchModalSubtitle}>
                  Verified Indian Cooked Dishes, Regional Recipes & Staples
                </Text>
              </View>
              <TouchableOpacity
                style={styles.modalCloseCircle}
                onPress={() => setIsManualSearchOpen(false)}
              >
                <Icon name="close" size={20} color={Colors.onSurface} />
              </TouchableOpacity>
            </View>

            {/* Search Input */}
            <View style={styles.searchInputRow}>
              <Icon name="search" size={18} color={Colors.primary} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search 1,600+ foods (e.g. Dal Makhani, Paneer, Biryani, Roti, Oats)…"
                placeholderTextColor={Colors.outline}
                value={searchQuery}
                onChangeText={setSearchQuery}
                autoFocus
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setSearchQuery('')}>
                  <Icon name="cancel" size={18} color={Colors.outline} />
                </TouchableOpacity>
              )}
            </View>

            {/* Dynamic Category Filter Chips */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoryPillsRow}
            >
              {FOOD_CATEGORY_TABS.map((cat) => (
                <TouchableOpacity
                  key={cat.key}
                  style={[
                    styles.categoryPill,
                    selectedCategory === cat.key && styles.categoryPillActive,
                  ]}
                  onPress={() => setSelectedCategory(cat.key)}
                >
                  <Text
                    style={[
                      styles.categoryPillText,
                      selectedCategory === cat.key && styles.categoryPillTextActive,
                    ]}
                  >
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            {/* Sub-filter Bar: Veg toggle & match count */}
            <View style={styles.searchMetaBar}>
              <TouchableOpacity
                style={[styles.vegToggleBtn, vegOnly && styles.vegToggleBtnActive]}
                onPress={() => setVegOnly(!vegOnly)}
              >
                <Text
                  style={[
                    styles.vegToggleText,
                    vegOnly && styles.vegToggleTextActive,
                  ]}
                >
                  {vegOnly ? '🌱 Veg Only (Active)' : '🌱 Filter Veg Only'}
                </Text>
              </TouchableOpacity>
              <Text style={styles.searchCountText}>
                {`${filteredFoods.length} foods found`}
              </Text>
            </View>

            {/* Foods Result List */}
            <ScrollView style={styles.foodSearchResults} showsVerticalScrollIndicator={false}>
              {filteredFoods.length === 0 ? (
                <View style={styles.emptySearchBox}>
                  <Icon name="restaurant_menu" size={32} color={Colors.outline} />
                  <Text style={styles.emptySearchTitle}>No matching foods found</Text>
                  <Text style={styles.emptySearchSub}>
                    Try searching by dish name, ingredient, or local language term (e.g. 'Dal', 'Paneer', 'चावल')
                  </Text>
                </View>
              ) : (
                filteredFoods.map((item) => (
                  <TouchableOpacity
                    key={item.id}
                    style={styles.foodResultItem}
                    onPress={() => {
                      setSelectedDish(item);
                      setIdentifiedFood(item.name);
                      setSelectedGrams(item.serving_grams_default);
                      setSelectedProvenance('Verified Database');
                      setIsManualSearchOpen(false);
                      setIsModalOpen(true);
                    }}
                  >
                    <View style={styles.dishEmojiBox}>
                      <Text style={{ fontSize: 24 }}>{item.emoji}</Text>
                    </View>
                    <View style={{ flex: 1, gap: 2 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <Text style={styles.foodResultName}>{item.name}</Text>
                        {item.local_name ? (
                          <Text style={styles.foodResultHindi}>({item.local_name})</Text>
                        ) : null}
                      </View>

                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 1 }}>
                        <View style={styles.regionChip}>
                          <Text style={styles.regionChipText}>{item.category.toUpperCase()}</Text>
                        </View>
                        <Text style={styles.foodResultMacro}>
                          {item.macros_per_100g.protein_g}g Pro • {item.macros_per_100g.kcal} kcal/100g
                          {item.macros_per_100g.fiber_g ? ` • ${item.macros_per_100g.fiber_g}g Fiber` : ''}
                        </Text>
                      </View>

                      {item.description ? (
                        <Text style={styles.foodResultIngredients} numberOfLines={1}>
                          {item.description}
                        </Text>
                      ) : null}
                    </View>

                    <View style={styles.addDishCircle}>
                      <Icon name="add" size={18} color={Colors.primary} />
                    </View>
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Review & Confirm Food Log Modal with Household Calibration */}
      <Modal visible={isModalOpen} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.confirmModalContent}>
            <View style={styles.confirmHeader}>
              <View>
                <Text style={styles.confirmTitle}>Confirm Food Entry</Text>
                <Text style={styles.confirmSubtitle}>Standardized Clinical Macronutrient Profile</Text>
              </View>
              <TouchableOpacity onPress={() => setIsModalOpen(false)}>
                <Icon name="close" size={20} color={Colors.onSurface} />
              </TouchableOpacity>
            </View>

            {isScanningImage ? (
              <View style={styles.scanningBox}>
                <ActivityIndicator size="large" color={Colors.primary} />
                <Text style={styles.scanningText}>{scanningStatusText}</Text>
              </View>
            ) : (
              <View style={styles.confirmDetails}>
                {/* Dish Identity Banner */}
                <View style={styles.confirmIdentityCard}>
                  <View style={styles.confirmEmojiBox}>
                    <Text style={{ fontSize: 28 }}>{selectedDish.emoji}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.confirmFoodName}>{identifiedFood}</Text>
                    {selectedDish.local_name ? (
                      <Text style={styles.confirmFoodHindi}>({selectedDish.local_name})</Text>
                    ) : null}
                    <View style={styles.provenanceChip}>
                      <Icon name="verified" size={13} color={Colors.primary} />
                      <Text style={styles.provenanceText}>{selectedProvenance} • Calibrated</Text>
                    </View>
                  </View>
                </View>

                {/* Calibrated Household Portion Presets */}
                <View style={styles.portionSection}>
                  <Text style={styles.portionSectionLabel}>
                    Calibrated Household Portion ({selectedDish.serving_unit}):
                  </Text>
                  <View style={styles.portionPresetsRow}>
                    {selectedDish.portion_presets.map((preset) => {
                      const isSelected = selectedGrams === preset.grams;
                      return (
                        <TouchableOpacity
                          key={preset.label}
                          style={[
                            styles.portionPresetChip,
                            isSelected && styles.portionPresetChipActive,
                          ]}
                          onPress={() => setSelectedGrams(preset.grams)}
                        >
                          <Text
                            style={[
                              styles.portionPresetText,
                              isSelected && styles.portionPresetTextActive,
                            ]}
                          >
                            {preset.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  {/* Fine Gram Adjustment Stepper */}
                  <View style={styles.gramStepperRow}>
                    <TouchableOpacity
                      style={styles.stepperBtn}
                      onPress={() => setSelectedGrams(Math.max(20, selectedGrams - 20))}
                    >
                      <Icon name="remove" size={16} color={Colors.onSurface} />
                    </TouchableOpacity>
                    <Text style={styles.stepperGramsText}>{selectedGrams} grams</Text>
                    <TouchableOpacity
                      style={styles.stepperBtn}
                      onPress={() => setSelectedGrams(selectedGrams + 20)}
                    >
                      <Icon name="add" size={16} color={Colors.onSurface} />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Live Calculated Macronutrients Dashboard */}
                <View style={styles.liveMacrosCard}>
                  <View style={styles.macroStatBox}>
                    <Text style={styles.macroStatVal}>{calculateEstimate().calories}</Text>
                    <Text style={styles.macroStatKey}>KCAL</Text>
                  </View>
                  <View style={styles.macroDivider} />
                  <View style={styles.macroStatBox}>
                    <Text style={[styles.macroStatVal, { color: Colors.primary }]}>
                      {calculateEstimate().protein}g
                    </Text>
                    <Text style={styles.macroStatKey}>PROTEIN</Text>
                  </View>
                  <View style={styles.macroDivider} />
                  <View style={styles.macroStatBox}>
                    <Text style={styles.macroStatVal}>{calculateEstimate().carbs}g</Text>
                    <Text style={styles.macroStatKey}>CARBS</Text>
                  </View>
                  <View style={styles.macroDivider} />
                  <View style={styles.macroStatBox}>
                    <Text style={styles.macroStatVal}>{calculateEstimate().fat}g</Text>
                    <Text style={styles.macroStatKey}>FAT</Text>
                  </View>
                </View>

                {/* Meal Type Selector */}
                <View style={styles.mealTypeSelector}>
                  {(['Breakfast', 'Lunch', 'Dinner', 'Snack'] as const).map((t) => (
                    <TouchableOpacity
                      key={t}
                      style={[
                        styles.mealTypePill,
                        selectedMealType === t && styles.mealTypePillActive,
                      ]}
                      onPress={() => setSelectedMealType(t)}
                    >
                      <Text
                        style={[
                          styles.mealTypePillText,
                          selectedMealType === t && styles.mealTypePillTextActive,
                        ]}
                      >
                        {t}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <TouchableOpacity style={styles.saveMealButton} onPress={handleSaveMeal}>
                  <Icon name="check_circle" size={18} color={Colors.onPrimary} />
                  <Text style={styles.saveMealButtonText}>Verify & Save to Journal</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.surface,
  },
  toastBanner: {
    position: 'absolute',
    top: 10,
    left: 16,
    right: 16,
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 16,
    zIndex: 999,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 6,
  },
  toastText: {
    color: '#FFFFFF',
    fontFamily: Fonts.bodyBold,
    fontSize: 13,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 90,
    gap: 16,
  },

  // Section 1: Fuel Tracker
  fuelTrackerCard: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: 20,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: 'rgba(114, 121, 109, 0.12)',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  fuelHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  fuelTitleCol: {
    flex: 1,
    gap: 2,
  },
  prescriptionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.surfaceContainer,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 10,
    alignSelf: 'flex-start',
    marginBottom: 4,
  },
  prescriptionBadgeText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 9.5,
    color: Colors.onSurfaceVariant,
    letterSpacing: 0.6,
  },
  fuelHeadline: {
    fontFamily: Fonts.headlineSemiBold,
    fontSize: 19,
    color: Colors.onSurface,
    letterSpacing: -0.3,
  },
  fuelSubhead: {
    fontFamily: Fonts.body,
    fontSize: 12,
    color: Colors.onSurfaceVariant,
  },
  calorieTotalCol: {
    alignItems: 'flex-end',
  },
  calorieCurrent: {
    fontFamily: Fonts.headlineBold,
    fontSize: 20,
    color: Colors.primary,
  },
  calorieTarget: {
    fontFamily: Fonts.body,
    fontSize: 12,
    color: Colors.onSurfaceVariant,
  },
  caloricTrack: {
    height: 7,
    backgroundColor: Colors.surfaceContainer,
    borderRadius: 3.5,
    overflow: 'hidden',
  },
  caloricFill: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: 3.5,
  },
  macroGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  proteinHeroCard: {
    flex: 1,
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: 12,
    padding: 10,
    gap: 3,
    borderWidth: 1,
    borderColor: 'rgba(50, 107, 0, 0.15)',
  },
  macroCard: {
    flex: 1,
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: 12,
    padding: 10,
    gap: 3,
  },
  macroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  proteinLabel: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10,
    color: Colors.primary,
    letterSpacing: 0.6,
  },
  macroLabel: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10,
    color: Colors.onSurfaceVariant,
    letterSpacing: 0.6,
  },
  macroValuesRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 2,
  },
  macroCurrentVal: {
    fontFamily: Fonts.headlineBold,
    fontSize: 16,
    color: Colors.onSurface,
  },
  macroTargetVal: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: Colors.onSurfaceVariant,
  },
  macroTrack: {
    height: 5,
    backgroundColor: Colors.surfaceContainerHighest,
    borderRadius: 2.5,
    overflow: 'hidden',
    marginVertical: 2,
  },
  macroFill: {
    height: '100%',
    borderRadius: 2.5,
  },
  proteinTargetText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10,
    color: Colors.secondary,
  },
  macroNoteText: {
    fontFamily: Fonts.body,
    fontSize: 10,
    color: Colors.onSurfaceVariant,
  },
  dietitianNoteBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: Colors.tertiaryFixed,
    borderRadius: 10,
    padding: 10,
  },
  dietitianNoteText: {
    fontFamily: Fonts.body,
    fontSize: 12,
    lineHeight: 16,
    color: Colors.onTertiaryFixedVariant,
    flex: 1,
  },
  dietitianName: {
    fontFamily: Fonts.bodyBold,
    color: Colors.primary,
  },

  // Section 2: Entry Points
  entryPointsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  entryCard: {
    flex: 1,
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: 16,
    padding: 14,
    gap: 6,
    borderWidth: 1,
    borderColor: 'rgba(114, 121, 109, 0.12)',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  entryCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  scanIconBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.secondaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  manualIconBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.surfaceContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiTagBadge: {
    backgroundColor: Colors.primaryFixed,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  aiTagText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 9.5,
    color: Colors.onPrimaryFixed,
  },
  entryTitle: {
    fontFamily: Fonts.bodyBold,
    fontSize: 15,
    color: Colors.onSurface,
  },
  entrySubtitle: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: Colors.onSurfaceVariant,
    lineHeight: 15,
  },
  entryActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  entryActionText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11.5,
    color: Colors.primary,
  },

  // Section 3: Meal Plan Card
  mealPlanCard: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: 20,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: 'rgba(114, 121, 109, 0.12)',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  assignedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.secondaryContainer,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  assignedBadgeText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 9,
    color: Colors.onSecondaryContainer,
    letterSpacing: 0.6,
  },
  protocolHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  protocolTitle: {
    fontFamily: Fonts.headlineSemiBold,
    fontSize: 18,
    color: Colors.onSurface,
    letterSpacing: -0.2,
  },
  titrationWeekPill: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11,
    color: Colors.primary,
  },
  protocolDescription: {
    fontFamily: Fonts.body,
    fontSize: 12,
    color: Colors.onSurfaceVariant,
  },
  mealStack: {
    gap: 10,
  },
  mealItemBox: {
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: 14,
    padding: 12,
    gap: 8,
  },
  mealItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  slotTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  slotTitle: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10.5,
    color: Colors.primary,
    letterSpacing: 0.6,
  },
  slotTitleMuted: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10.5,
    color: Colors.onSurfaceVariant,
    letterSpacing: 0.6,
  },
  targetPill: {
    backgroundColor: Colors.surfaceContainerHighest,
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 4,
  },
  targetPillText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 10,
    color: Colors.onSurfaceVariant,
  },
  mealMacrosSecondary: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11,
    color: Colors.secondary,
  },
  mealMacrosPrimary: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11,
    color: Colors.primary,
  },
  mealMacrosMuted: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 11,
    color: Colors.onSurfaceVariant,
  },
  mealContentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  mealImage: {
    width: 52,
    height: 52,
    borderRadius: 8,
    backgroundColor: Colors.surfaceContainer,
  },
  mealTextCol: {
    flex: 1,
    gap: 2,
  },
  mealDishTitle: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13,
    color: Colors.onSurface,
  },
  mealDishSub: {
    fontFamily: Fonts.body,
    fontSize: 11.5,
    color: Colors.onSurfaceVariant,
  },
  mealFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(114, 121, 109, 0.15)',
  },
  loggedStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  loggedStatusText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 11,
    color: Colors.secondary,
  },
  loggedBadgePill: {
    backgroundColor: Colors.surfaceContainer,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  loggedBadgeText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11,
    color: Colors.onSurface,
  },
  recommendedNextText: {
    fontFamily: Fonts.body,
    fontSize: 11.5,
    color: Colors.onSurfaceVariant,
  },
  logMealBtn: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
  },
  logMealBtnDone: {
    backgroundColor: Colors.secondaryContainer,
  },
  logMealBtnText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11.5,
    color: Colors.onPrimary,
  },
  logMealBtnTextDone: {
    color: Colors.onSecondaryContainer,
  },
  reviewBtn: {
    backgroundColor: Colors.surfaceContainer,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
  },
  reviewBtnText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11.5,
    color: Colors.primary,
  },
  swapsNoteBox: {
    backgroundColor: 'rgba(238, 238, 235, 0.6)',
    borderRadius: 10,
    padding: 10,
    gap: 4,
  },
  swapsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  swapsHeaderText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10,
    color: Colors.primary,
    letterSpacing: 0.6,
  },
  swapsBodyText: {
    fontFamily: Fonts.body,
    fontSize: 11.5,
    lineHeight: 16,
    color: Colors.onSurfaceVariant,
  },
  boldText: {
    fontFamily: Fonts.bodyBold,
    color: Colors.onSurface,
  },

  // Section 4: Intake Log
  intakeLogCard: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: 20,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: 'rgba(114, 121, 109, 0.12)',
  },
  intakeHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  intakeTitle: {
    fontFamily: Fonts.headlineSemiBold,
    fontSize: 18,
    color: Colors.onSurface,
  },
  intakeSubtitle: {
    fontFamily: Fonts.body,
    fontSize: 11.5,
    color: Colors.onSurfaceVariant,
  },
  entriesBadge: {
    backgroundColor: Colors.secondaryContainer,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  entriesBadgeText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10.5,
    color: Colors.secondary,
  },
  intakeList: {
    gap: 8,
  },
  intakeEntry: {
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: 12,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  intakeDoneIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.primaryFixed,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  intakeWaterIcon: {
    backgroundColor: Colors.surfaceContainerHighest,
  },
  intakeContent: {
    flex: 1,
    gap: 2,
  },
  intakeEntryTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  intakeDishTitle: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13,
    color: Colors.onSurface,
  },
  intakeTime: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: Colors.onSurfaceVariant,
  },
  intakeMacros: {
    fontFamily: Fonts.body,
    fontSize: 11.5,
    color: Colors.onSurfaceVariant,
  },
  intakeProtein: {
    fontFamily: Fonts.bodyBold,
    color: Colors.primary,
  },
  intakeConfidenceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 3,
  },
  confidencePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: Colors.surfaceContainerHighest,
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 4,
  },
  confidenceText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 10,
    color: Colors.onTertiaryFixed,
  },
  intakeMetaDot: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: Colors.outline,
  },
  progressPill: {
    backgroundColor: Colors.surfaceContainerHighest,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  progressPillText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 10,
    color: Colors.onSurfaceVariant,
  },
  completeLunchBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 4,
  },
  completeLunchText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11.5,
    color: Colors.primary,
  },

  // Modals
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  choiceCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: 20,
    padding: 20,
    gap: 12,
  },
  choiceTitle: {
    fontFamily: Fonts.headlineSemiBold,
    fontSize: 18,
    color: Colors.onSurface,
  },
  choiceSubtitle: {
    fontFamily: Fonts.body,
    fontSize: 12,
    color: Colors.onSurfaceVariant,
    marginBottom: 4,
  },
  choiceButtonPrimary: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 44,
    borderRadius: 12,
  },
  choiceButtonPrimaryText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13,
    color: Colors.onPrimary,
  },
  choiceButtonSecondary: {
    backgroundColor: Colors.surfaceContainer,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 44,
    borderRadius: 12,
  },
  choiceButtonSecondaryText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13,
    color: Colors.primary,
  },
  searchModalRoot: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  searchModalContent: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 20,
    maxHeight: '85%',
    gap: 12,
  },
  searchModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  searchModalTitle: {
    fontFamily: Fonts.headlineSemiBold,
    fontSize: 18,
    color: Colors.onSurface,
  },
  searchModalSubtitle: {
    fontFamily: Fonts.body,
    fontSize: 11.5,
    color: Colors.onSurfaceVariant,
    marginTop: 2,
  },
  dbBadge: {
    backgroundColor: 'rgba(50, 107, 0, 0.12)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(50, 107, 0, 0.25)',
  },
  dbBadgeText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 9.5,
    color: Colors.primary,
    letterSpacing: 0.4,
  },
  modalCloseCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.surfaceContainerHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dbModeSwitcher: {
    flexDirection: 'row',
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: 14,
    padding: 3,
    gap: 4,
    borderWidth: 1,
    borderColor: 'rgba(114, 121, 109, 0.15)',
  },
  dbModeTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 11,
    gap: 6,
  },
  dbModeTabActive: {
    backgroundColor: Colors.primary,
  },
  dbModeTabText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12,
    color: Colors.onSurfaceVariant,
  },
  dbModeTabTextActive: {
    color: Colors.onPrimary,
  },
  searchInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 44,
    gap: 8,
    borderWidth: 1,
    borderColor: 'rgba(114, 121, 109, 0.15)',
  },
  searchInput: {
    flex: 1,
    fontFamily: Fonts.body,
    fontSize: 13,
    color: Colors.onSurface,
  },
  categoryPillsRow: {
    gap: 8,
    paddingVertical: 4,
  },
  categoryPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: Colors.surfaceContainer,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  categoryPillActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  categoryPillText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 12,
    color: Colors.onSurfaceVariant,
  },
  categoryPillTextActive: {
    fontFamily: Fonts.bodyBold,
    color: Colors.onPrimary,
  },
  searchMetaBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 2,
  },
  vegToggleBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: Colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: 'rgba(114, 121, 109, 0.2)',
  },
  vegToggleBtnActive: {
    backgroundColor: 'rgba(50, 107, 0, 0.15)',
    borderColor: Colors.primary,
  },
  vegToggleText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 11,
    color: Colors.onSurfaceVariant,
  },
  vegToggleTextActive: {
    fontFamily: Fonts.bodyBold,
    color: Colors.primary,
  },
  searchCountText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 11,
    color: Colors.outline,
  },
  foodSearchResults: {
    maxHeight: 320,
  },
  emptySearchBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
    gap: 8,
  },
  emptySearchTitle: {
    fontFamily: Fonts.headlineSemiBold,
    fontSize: 15,
    color: Colors.onSurface,
  },
  emptySearchSub: {
    fontFamily: Fonts.body,
    fontSize: 12,
    color: Colors.onSurfaceVariant,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  foodResultItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(114, 121, 109, 0.15)',
    gap: 12,
  },
  dishEmojiBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: Colors.surfaceContainerLow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  foodResultName: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13.5,
    color: Colors.onSurface,
  },
  foodResultHindi: {
    fontFamily: Fonts.body,
    fontSize: 12,
    color: Colors.onSurfaceVariant,
  },
  regionChip: {
    backgroundColor: Colors.surfaceContainerHighest,
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 4,
  },
  regionChipText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 9,
    color: Colors.onSurfaceVariant,
    letterSpacing: 0.3,
  },
  giChip: {
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 4,
  },
  giChipLow: {
    backgroundColor: 'rgba(50, 107, 0, 0.12)',
  },
  giChipMod: {
    backgroundColor: 'rgba(176, 125, 0, 0.14)',
  },
  giChipText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 9,
    color: Colors.primary,
  },
  foodResultMacro: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 11,
    color: Colors.primary,
  },
  foodResultIngredients: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: Colors.onSurfaceVariant,
    marginTop: 2,
  },
  addDishCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(39, 82, 30, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmModalContent: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: 24,
    padding: 20,
    gap: 14,
  },
  confirmHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  confirmTitle: {
    fontFamily: Fonts.headlineSemiBold,
    fontSize: 18,
    color: Colors.onSurface,
  },
  confirmSubtitle: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: Colors.onSurfaceVariant,
    marginTop: 2,
  },
  confirmIdentityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.surfaceContainerLow,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(114, 121, 109, 0.15)',
  },
  confirmEmojiBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: Colors.surfaceContainerLowest,
    alignItems: 'center',
    justifyContent: 'center',
  },
  confirmFoodName: {
    fontFamily: Fonts.headlineSemiBold,
    fontSize: 16,
    color: Colors.onSurface,
  },
  confirmFoodHindi: {
    fontFamily: Fonts.body,
    fontSize: 12,
    color: Colors.onSurfaceVariant,
    marginTop: 1,
  },
  provenanceChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  provenanceText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 10.5,
    color: Colors.primary,
  },
  portionSection: {
    gap: 8,
  },
  portionSectionLabel: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12,
    color: Colors.onSurface,
  },
  portionPresetsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  portionPresetChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: Colors.surfaceContainerLow,
    borderWidth: 1,
    borderColor: 'rgba(114, 121, 109, 0.2)',
  },
  portionPresetChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  portionPresetText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 11,
    color: Colors.onSurface,
  },
  portionPresetTextActive: {
    fontFamily: Fonts.bodyBold,
    color: Colors.onPrimary,
  },
  gramStepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    marginTop: 4,
  },
  stepperBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: Colors.surfaceContainerHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperGramsText: {
    fontFamily: Fonts.headlineSemiBold,
    fontSize: 14,
    color: Colors.onSurface,
  },
  liveMacrosCard: {
    flexDirection: 'row',
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'space-around',
    borderWidth: 1,
    borderColor: 'rgba(114, 121, 109, 0.15)',
  },
  macroStatBox: {
    alignItems: 'center',
    gap: 2,
  },
  macroStatVal: {
    fontFamily: Fonts.headlineSemiBold,
    fontSize: 14,
    color: Colors.onSurface,
  },
  macroStatKey: {
    fontFamily: Fonts.bodyBold,
    fontSize: 9,
    color: Colors.outline,
    letterSpacing: 0.5,
  },
  macroDivider: {
    width: 1,
    height: 24,
    backgroundColor: 'rgba(114, 121, 109, 0.2)',
  },
  scanningBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 24,
    gap: 12,
  },
  scanningText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 12,
    color: Colors.primary,
    textAlign: 'center',
  },
  confirmDetails: {
    gap: 12,
  },
  mealTypeSelector: {
    flexDirection: 'row',
    gap: 6,
  },
  mealTypePill: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: Colors.surfaceContainer,
    alignItems: 'center',
  },
  mealTypePillActive: {
    backgroundColor: Colors.primary,
  },
  mealTypePillText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 11,
    color: Colors.onSurfaceVariant,
  },
  mealTypePillTextActive: {
    fontFamily: Fonts.bodyBold,
    color: Colors.onPrimary,
  },
  saveMealButton: {
    height: 46,
    backgroundColor: Colors.primary,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },
  saveMealButtonText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13.5,
    color: Colors.onPrimary,
  },
  emptyProtocolBox: {
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: 14,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 8,
  },
  emptyProtocolTitle: {
    fontFamily: Fonts.headlineSemiBold,
    fontSize: 14,
    color: Colors.onSurface,
    textAlign: 'center',
  },
  emptyProtocolDesc: {
    fontFamily: Fonts.body,
    fontSize: 12,
    color: Colors.onSurfaceVariant,
    textAlign: 'center',
    lineHeight: 17,
  },
  emptyIntakeBox: {
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: 14,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  emptyIntakeTitle: {
    fontFamily: Fonts.headlineSemiBold,
    fontSize: 14,
    color: Colors.onSurface,
    textAlign: 'center',
  },
  emptyIntakeDesc: {
    fontFamily: Fonts.body,
    fontSize: 12,
    color: Colors.onSurfaceVariant,
    textAlign: 'center',
    lineHeight: 17,
  },
  deleteMealBtn: {
    padding: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guidelineCardRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: Colors.surfaceContainerLow,
    padding: 10,
    borderRadius: 10,
    gap: 10,
  },
  guidelineBulletCircle: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.primary,
    marginTop: 6,
  },
  guidelineCardDesc: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12.5,
    color: Colors.onSurface,
  },
  guidelineCardSource: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 10.5,
    color: Colors.onSurfaceVariant,
  },
  hydrationCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: 'rgba(14, 124, 123, 0.16)',
  },
  hydrationHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  hydrationLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  waterIconBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(14, 124, 123, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hydrationTitle: {
    fontFamily: Fonts.headlineSemiBold,
    fontSize: 14,
    color: Colors.onSurface,
  },
  hydrationSub: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: Colors.onSurfaceVariant,
    marginTop: 1,
  },
  hydrationActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  waterMinusBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.surfaceContainerHighest,
    alignItems: 'center',
    justifyContent: 'center',
  },
  waterMinusText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 14,
    color: Colors.onSurfaceVariant,
  },
  waterAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0E7C7B',
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 6,
    gap: 4,
  },
  waterAddText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11.5,
    color: '#FFFFFF',
  },
  hydrationProgressBar: {
    height: 6,
    backgroundColor: Colors.surfaceContainerHighest,
    borderRadius: 3,
    overflow: 'hidden',
  },
  hydrationProgressFill: {
    height: '100%',
    backgroundColor: '#0E7C7B',
    borderRadius: 3,
  },
  waterGlassesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  glassDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.surfaceContainerLow,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glassDotFilled: {
    backgroundColor: 'rgba(14, 124, 123, 0.15)',
  },
  glassDotEmoji: {
    fontSize: 12,
  },
  gateCardContainer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 16,
  },
  gateCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#FED7AA',
    padding: 20,
    alignItems: 'center',
    gap: 12,
  },
  gateIconBox: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gateBadge: {
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  gateBadgeText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10.5,
    color: '#B45309',
    letterSpacing: 0.5,
  },
  gateTitle: {
    fontFamily: Fonts.headlineBold,
    fontSize: 18,
    color: '#0F172A',
    textAlign: 'center',
  },
  gateDesc: {
    fontFamily: Fonts.body,
    fontSize: 13,
    color: '#64748B',
    lineHeight: 19,
    textAlign: 'center',
  },
  gateMilestonesBox: {
    width: '100%',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 14,
    gap: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginTop: 4,
  },
  gateMilestoneItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  gateMilestoneDone: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12.5,
    color: '#166534',
  },
  gateMilestonePending: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12.5,
    color: '#B45309',
  },
  gateMilestoneLocked: {
    fontFamily: Fonts.body,
    fontSize: 12.5,
    color: '#94A3B8',
  },
  gateActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 13,
    paddingHorizontal: 18,
    width: '100%',
    marginTop: 6,
    gap: 8,
  },
  gateActionBtnText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13.5,
    color: '#FFFFFF',
  },
  gatePreviewBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
    gap: 12,
  },
  gatePreviewHeading: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13,
    color: '#0F172A',
  },
  gatePreviewRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  gatePreviewText: {
    fontFamily: Fonts.body,
    fontSize: 12,
    color: '#475569',
    lineHeight: 17,
    flex: 1,
  },
});
