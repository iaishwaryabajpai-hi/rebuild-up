import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Modal,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { Colors } from '../theme/colors';
import { Fonts } from '../theme/fonts';
import { Icon } from './Icon';
import { api } from '../api/client';
import { TodayViewData } from '../types';
import { PaymentGatewayModal, PlanDetails } from './PaymentGatewayModal';

interface PatientJourneyViewProps {
  todayData: TodayViewData | null;
  onOpenPreVisit: () => void;
  onOpenScheduleVisit: () => void;
  onOpenOnboarding?: () => void;
  onRefresh: () => void;
  showToast: (msg: string) => void;
}

export const PatientJourneyView: React.FC<PatientJourneyViewProps> = ({
  todayData,
  onOpenPreVisit,
  onOpenScheduleVisit,
  onOpenOnboarding,
  onRefresh,
  showToast,
}) => {
  // Modal states for interactive onboarding steps
  const [isConsentModalOpen, setIsConsentModalOpen] = useState(false);
  const [isBaselineModalOpen, setIsBaselineModalOpen] = useState(false);
  const [isPreferencesModalOpen, setIsPreferencesModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Plan Checkout states
  const [selectedPlanForCheckout, setSelectedPlanForCheckout] = useState<PlanDetails | null>(null);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [paidTier, setPaidTier] = useState<'Core' | 'Premium' | 'Max' | null>(
    (todayData?.profile?.budgetLevel as any) || null
  );

  const PLANS_CATALOG: Record<'Core' | 'Premium' | 'Max', PlanDetails> = {
    Core: {
      tier: 'Core',
      title: 'Core Metabolic Care Protocol',
      price: '₹11,499',
      amountInr: 11499,
      description: 'Monthly InBody scans, generic GLP-1 cold chain delivery & doctor visit.',
      perks: ['InBody 260S scan', 'Doctor visit', 'GLP-1 delivery', 'Home exercise plan'],
    },
    Premium: {
      tier: 'Premium',
      title: 'Premium Sarcopenia Prevention Protocol',
      price: '₹15,999',
      amountInr: 15999,
      description: 'Comprehensive lifestyle, partner gym network access & 1-on-1 video coach.',
      perks: ['Everything in Core', 'Gym network pass', 'Video coach (2x/mo)', 'CGM discount'],
    },
    Max: {
      tier: 'Max',
      title: 'Max Concierge Doctor Protocol',
      price: '₹24,999',
      amountInr: 24999,
      description: 'Full weekly nurse home visits & unlimited direct endocrinologist messaging.',
      perks: ['Everything in Premium', 'Weekly nurse home visits', 'Unlimited doctor chat'],
    },
  };

  const handleOpenPlanCheckout = (tier: 'Core' | 'Premium' | 'Max') => {
    setSelectedPlanForCheckout(PLANS_CATALOG[tier]);
    setIsCheckoutOpen(true);
  };

  const handlePaymentSuccess = (tier: 'Core' | 'Premium' | 'Max', txRef: string) => {
    setPaidTier(tier);
    showToast(`✓ Clinical protocol ${tier} activated! Reference: ${txRef}`);
    onRefresh();
  };

  // Form states for Baseline
  const [gender, setGender] = useState<'MALE' | 'FEMALE'>('FEMALE');
  const [heightCm, setHeightCm] = useState('165');
  const [weightKg, setWeightKg] = useState('68');
  const [selectedConditions, setSelectedConditions] = useState<string[]>(['PCOS / Insulin Resistance']);
  const [allergiesText, setAllergiesText] = useState('None');

  // Form states for Preferences
  const [dietType, setDietType] = useState('VEGETARIAN');
  const [activityLevel, setActivityLevel] = useState('MODERATE');
  const [equipmentAccess, setEquipmentAccess] = useState<string[]>(['RESISTANCE_BANDS', 'YOGA_MAT']);

  const profile = todayData?.profile;

  // Determine completion of each step
  const isConsentDone = !!todayData?.hasCareConsent;
  const isBaselineDone = !!(profile?.heightCm && profile?.gender);
  const isPreferencesDone = !!(profile?.dietType && profile?.activityLevel);
  const isPlanDone = !!(paidTier || profile?.budgetLevel);
  const [isPreVisitSubmitted, setIsPreVisitSubmitted] = useState(false);
  const isPreVisitDone = isPreVisitSubmitted || todayData?.onboardingStage === 'ACTIVE';

  // Calculate progress
  const completedSteps =
    (isConsentDone ? 1 : 0) +
    (isBaselineDone ? 1 : 0) +
    (isPreferencesDone ? 1 : 0) +
    (isPlanDone ? 1 : 0) +
    (isPreVisitDone ? 1 : 0);
  const totalSteps = 5;
  const progressPercent = Math.round((completedSteps / totalSteps) * 100);

  // 1. Submit Consent
  const handleSignConsent = async () => {
    setIsSubmitting(true);
    try {
      await api.grantConsent('CARE');
      await api.grantConsent('COMMUNICATIONS');
      setIsConsentModalOpen(false);
      showToast('✓ Clinical Telehealth & Program Consent signed');
      onRefresh();
    } catch (e: any) {
      showToast('⚠️ Could not record consent: ' + (e.message || 'Error'));
    } finally {
      setIsSubmitting(false);
    }
  };

  // 2. Submit Baseline
  const handleSubmitBaseline = async () => {
    setIsSubmitting(true);
    try {
      await api.updateMyProfile({
        gender,
        heightCm: parseFloat(heightCm) || 165,
        allergiesMed: allergiesText !== 'None' ? [allergiesText] : [],
      });
      // Also log baseline weight vital
      if (parseFloat(weightKg) > 0) {
        await api.logVital({ type: 'WEIGHT', value: parseFloat(weightKg), unit: 'kg' });
      }
      setIsBaselineModalOpen(false);
      showToast('✓ Baseline biometrics & health background saved');
      onRefresh();
    } catch (e: any) {
      showToast('⚠️ Failed to save baseline: ' + (e.message || 'Error'));
    } finally {
      setIsSubmitting(false);
    }
  };

  // 3. Submit Preferences
  const handleSubmitPreferences = async () => {
    setIsSubmitting(true);
    try {
      await api.updateMyProfile({
        dietType,
        activityLevel,
        equipmentAccess,
      });
      setIsPreferencesModalOpen(false);
      showToast('✓ Lifestyle, diet & movement preferences saved');
      onRefresh();
    } catch (e: any) {
      showToast('⚠️ Failed to save preferences: ' + (e.message || 'Error'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleCondition = (cond: string) => {
    setSelectedConditions((prev) =>
      prev.includes(cond) ? prev.filter((c) => c !== cond) : [...prev, cond]
    );
  };

  const toggleEquipment = (eq: string) => {
    setEquipmentAccess((prev) =>
      prev.includes(eq) ? prev.filter((e) => e !== eq) : [...prev, eq]
    );
  };

  return (
    <View style={styles.container}>
      {/* ── Journey Progress Card ─────────────────────────────────────── */}
      <View style={styles.heroCard}>
        <View style={styles.heroTopRow}>
          <View style={styles.badgePill}>
            <Icon name="verified_user" size={14} color={Colors.primary} />
            <Text style={styles.badgePillText}>CLINICAL ONBOARDING JOURNEY</Text>
          </View>
          <Text style={styles.heroPercentText}>{progressPercent}% Done</Text>
        </View>

        <Text style={styles.heroTitle}>Welcome to Rebuild Up</Text>
        <Text style={styles.heroSubtitle}>
          Complete your clinical intake below. Once reviewed, Dr. Priya Sharma and your care team will formulate and prescribe your personalized Care Plan.
        </Text>

        <View style={styles.progressBarTrack}>
          <View style={[styles.progressBarFill, { width: `${progressPercent}%` }]} />
        </View>

        <View style={styles.progressStatsRow}>
          <Text style={styles.progressStatsText}>
            {completedSteps} of {totalSteps} clinical milestones completed
          </Text>
          {completedSteps === totalSteps && (
            <Text style={styles.progressStatusTextReady}>✓ Ready for Doctor Review</Text>
          )}
        </View>

        {onOpenOnboarding && (
          <TouchableOpacity
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: Colors.primary,
              borderRadius: 14,
              paddingVertical: 13,
              paddingHorizontal: 16,
              marginTop: 14,
              gap: 8,
            }}
            onPress={onOpenOnboarding}
            activeOpacity={0.88}
          >
            <Icon name="clinical_notes" size={18} color="#FFFFFF" />
            <Text style={{ fontFamily: Fonts.bodyBold, fontSize: 14, color: '#FFFFFF' }}>
              Launch Onboarding: Care Team Match & Plan →
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* ── Awaiting Care Plan Banner (When all 4 steps completed) ──── */}
      {completedSteps === totalSteps && (
        <View style={styles.awaitingDoctorCard}>
          <View style={styles.awaitingDoctorHeader}>
            <View style={styles.doctorAvatarBox}>
              <Icon name="stethoscope" size={24} color={Colors.onPrimary} />
            </View>
            <View style={styles.doctorHeaderTextCol}>
              <Text style={styles.awaitingTitle}>Intake Submitted · Under Review</Text>
              <Text style={styles.awaitingDoctorSub}>Assigned Lead: Dr. Priya Sharma, MD</Text>
            </View>
          </View>
          <Text style={styles.awaitingDoctorBody}>
            Your health baseline, clinical questionnaires, and dietary preferences are securely queued for Dr. Priya Sharma. Your personalized Care Plan, joint-safe movement directives, and medical checklist will be prescribed during your initial visit.
          </Text>

          <View style={styles.doctorActionsRow}>
            <TouchableOpacity
              style={styles.doctorActionBtnPrimary}
              onPress={onOpenScheduleVisit}
              activeOpacity={0.8}
            >
              <Icon name="calendar" size={16} color={Colors.onPrimary} />
              <Text style={styles.doctorActionBtnTextPrimary}>Schedule / View Consultation</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* ── Step-by-Step Interactive Cards ────────────────────────────── */}
      <View style={styles.stepsContainer}>
        {/* Step 1: Consent */}
        <View style={[styles.stepCard, isConsentDone && styles.stepCardDone]}>
          <View style={styles.stepLeftCol}>
            <View style={[styles.stepNumberBadge, isConsentDone && styles.stepNumberBadgeDone]}>
              {isConsentDone ? (
                <Icon name="check" size={16} color={Colors.onPrimary} />
              ) : (
                <Text style={styles.stepNumberText}>1</Text>
              )}
            </View>
          </View>
          <View style={styles.stepCenterCol}>
            <View style={styles.stepHeaderRow}>
              <Text style={styles.stepTitle}>Clinical Consent & Telehealth Agreement</Text>
              {isConsentDone && <Text style={styles.doneBadge}>Signed</Text>}
            </View>
            <Text style={styles.stepDesc}>
              Digital consent for metabolic medical management, laboratory syncing, and telehealth consultations.
            </Text>
            {!isConsentDone && (
              <TouchableOpacity
                style={styles.stepActionBtn}
                onPress={() => setIsConsentModalOpen(true)}
                activeOpacity={0.8}
              >
                <Text style={styles.stepActionBtnText}>Review & Sign Consent</Text>
                <Icon name="arrow_forward" size={14} color={Colors.onPrimary} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Step 2: Baseline Biometrics */}
        <View style={[styles.stepCard, isBaselineDone && styles.stepCardDone]}>
          <View style={styles.stepLeftCol}>
            <View style={[styles.stepNumberBadge, isBaselineDone && styles.stepNumberBadgeDone]}>
              {isBaselineDone ? (
                <Icon name="check" size={16} color={Colors.onPrimary} />
              ) : (
                <Text style={styles.stepNumberText}>2</Text>
              )}
            </View>
          </View>
          <View style={styles.stepCenterCol}>
            <View style={styles.stepHeaderRow}>
              <Text style={styles.stepTitle}>Baseline Biometrics & Medical Intake</Text>
              {isBaselineDone && <Text style={styles.doneBadge}>Recorded</Text>}
            </View>
            <Text style={styles.stepDesc}>
              Biological sex, height, weight, prior conditions (e.g. PCOS, Prediabetes) and allergies.
            </Text>
            {!isBaselineDone && (
              <TouchableOpacity
                style={styles.stepActionBtn}
                onPress={() => setIsBaselineModalOpen(true)}
                activeOpacity={0.8}
              >
                <Text style={styles.stepActionBtnText}>Complete Baseline Intake</Text>
                <Icon name="arrow_forward" size={14} color={Colors.onPrimary} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Step 3: Dietary & Movement Preferences */}
        <View style={[styles.stepCard, isPreferencesDone && styles.stepCardDone]}>
          <View style={styles.stepLeftCol}>
            <View style={[styles.stepNumberBadge, isPreferencesDone && styles.stepNumberBadgeDone]}>
              {isPreferencesDone ? (
                <Icon name="check" size={16} color={Colors.onPrimary} />
              ) : (
                <Text style={styles.stepNumberText}>3</Text>
              )}
            </View>
          </View>
          <View style={styles.stepCenterCol}>
            <View style={styles.stepHeaderRow}>
              <Text style={styles.stepTitle}>Lifestyle, Diet & Movement Preferences</Text>
              {isPreferencesDone && <Text style={styles.doneBadge}>Configured</Text>}
            </View>
            <Text style={styles.stepDesc}>
              Cuisine style (Vegetarian, Non-Veg), daily activity baseline, and home equipment access.
            </Text>
            {!isPreferencesDone && (
              <TouchableOpacity
                style={styles.stepActionBtn}
                onPress={() => setIsPreferencesModalOpen(true)}
                activeOpacity={0.8}
              >
                <Text style={styles.stepActionBtnText}>Set Preferences</Text>
                <Icon name="arrow_forward" size={14} color={Colors.onPrimary} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Step 4: Choose Clinical Protocol Plan & Payment Gateway */}
        <View style={[styles.stepCard, isPlanDone && styles.stepCardDone]}>
          <View style={styles.stepLeftCol}>
            <View style={[styles.stepNumberBadge, isPlanDone && styles.stepNumberBadgeDone]}>
              {isPlanDone ? (
                <Icon name="check" size={16} color={Colors.onPrimary} />
              ) : (
                <Text style={styles.stepNumberText}>4</Text>
              )}
            </View>
          </View>
          <View style={styles.stepCenterCol}>
            <View style={styles.stepHeaderRow}>
              <Text style={styles.stepTitle}>Clinical Membership & Payment Gateway</Text>
              {isPlanDone && <Text style={styles.doneBadge}>{paidTier || profile?.budgetLevel || 'Active'}</Text>}
            </View>
            <Text style={styles.stepDesc}>
              Select your doctor-supervised care plan tier (Core ₹11,499, Premium ₹15,999, or Max Concierge ₹24,999) with secure UPI/Card checkout.
            </Text>
            {!isPlanDone ? (
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
                <TouchableOpacity
                  style={styles.stepActionBtn}
                  onPress={() => handleOpenPlanCheckout('Premium')}
                  activeOpacity={0.8}
                >
                  <Text style={styles.stepActionBtnText}>Choose Premium (₹15,999) →</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.stepActionBtn, { backgroundColor: '#EEF2F6' }]}
                  onPress={() => handleOpenPlanCheckout('Core')}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.stepActionBtnText, { color: '#0F172A' }]}>Core (₹11,499)</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                style={[styles.stepActionBtn, { backgroundColor: '#EBF4EA' }]}
                onPress={() => handleOpenPlanCheckout('Premium')}
                activeOpacity={0.8}
              >
                <Text style={[styles.stepActionBtnText, { color: Colors.primary }]}>Change Plan / Payment Method</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Step 5: 10-Domain Pre-Visit Clinical Assessment */}
        <View style={[styles.stepCard, isPreVisitDone && styles.stepCardDone]}>
          <View style={styles.stepLeftCol}>
            <View style={[styles.stepNumberBadge, isPreVisitDone && styles.stepNumberBadgeDone]}>
              {isPreVisitDone ? (
                <Icon name="check" size={16} color={Colors.onPrimary} />
              ) : (
                <Text style={styles.stepNumberText}>5</Text>
              )}
            </View>
          </View>
          <View style={styles.stepCenterCol}>
            <View style={styles.stepHeaderRow}>
              <Text style={styles.stepTitle}>10-Domain Pre-Visit Clinical Assessment</Text>
              {isPreVisitDone && <Text style={styles.doneBadge}>Submitted</Text>}
            </View>
            <Text style={styles.stepDesc}>
              Digestive symptoms, energy levels, appetite patterns, and joint mobility restrictions.
            </Text>
            {!isPreVisitDone && (
              <TouchableOpacity
                style={styles.stepActionBtn}
                onPress={() => {
                  onOpenPreVisit();
                  setIsPreVisitSubmitted(true);
                }}
                activeOpacity={0.8}
              >
                <Text style={styles.stepActionBtnText}>Start Pre-Visit Check-In</Text>
                <Icon name="arrow_forward" size={14} color={Colors.onPrimary} />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Step 6: Physician Consultation & Care Plan */}
        <View style={[styles.stepCard, styles.stepCardLocked]}>
          <View style={styles.stepLeftCol}>
            <View style={styles.stepNumberBadgeLocked}>
              <Icon name="stethoscope" size={16} color={Colors.onSurfaceVariant} />
            </View>
          </View>
          <View style={styles.stepCenterCol}>
            <View style={styles.stepHeaderRow}>
              <Text style={styles.stepTitle}>Doctor Consultation & Care Plan Prescription</Text>
              <Text style={styles.lockedBadge}>Physician Step</Text>
            </View>
            <Text style={styles.stepDesc}>
              Dr. Priya Sharma, MD formulates and authorizes your Care Plan, daily checklist, and exercise directives.
            </Text>
          </View>
        </View>
      </View>

      {/* ── MODAL 1: Digital Consent ─────────────────────────────────── */}
      <Modal visible={isConsentModalOpen} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Clinical Care & Telehealth Consent</Text>
              <TouchableOpacity onPress={() => setIsConsentModalOpen(false)}>
                <Icon name="close" size={20} color={Colors.onSurfaceVariant} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalScroll}>
              <Text style={styles.modalBodyText}>
                By signing this clinical agreement, you consent to participate in the Rebuild Up Metabolic Care Program under the clinical supervision of Dr. Priya Sharma, MD and Apex Metabolic Care.
              </Text>
              <View style={styles.consentTermsBox}>
                <Text style={styles.consentTermTitle}>1. Telehealth & Medical Directives</Text>
                <Text style={styles.consentTermText}>
                  Care plans, medication regimens (including GLP-1/GIP receptor agonists), and exercise directives are prescribed following physician evaluation and intake.
                </Text>

                <Text style={styles.consentTermTitle}>2. Health Telemetry & Wearable Data</Text>
                <Text style={styles.consentTermText}>
                  Ingested vital signs (heart rate, blood pressure, weight, daily steps) are analyzed by our automated clinical safety engine for adverse events and compliance.
                </Text>

                <Text style={styles.consentTermTitle}>3. Confidentiality & Security</Text>
                <Text style={styles.consentTermText}>
                  Your records are safeguarded under HIPAA and DPDP standards. You can view or revoke consent at any time.
                </Text>
              </View>
            </ScrollView>
            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setIsConsentModalOpen(false)}
              >
                <Text style={styles.modalCancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalSubmitBtn}
                onPress={handleSignConsent}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <ActivityIndicator size="small" color={Colors.onPrimary} />
                ) : (
                  <Text style={styles.modalSubmitBtnText}>I Agree & Sign</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ── MODAL 2: Baseline Biometrics ─────────────────────────────── */}
      <Modal visible={isBaselineModalOpen} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Baseline Health Intake</Text>
              <TouchableOpacity onPress={() => setIsBaselineModalOpen(false)}>
                <Icon name="close" size={20} color={Colors.onSurfaceVariant} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalScroll}>
              <Text style={styles.inputLabel}>Biological Sex</Text>
              <View style={styles.pillRow}>
                <TouchableOpacity
                  style={[styles.pillOption, gender === 'FEMALE' && styles.pillOptionActive]}
                  onPress={() => setGender('FEMALE')}
                >
                  <Text style={[styles.pillOptionText, gender === 'FEMALE' && styles.pillOptionTextActive]}>
                    Female
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.pillOption, gender === 'MALE' && styles.pillOptionActive]}
                  onPress={() => setGender('MALE')}
                >
                  <Text style={[styles.pillOptionText, gender === 'MALE' && styles.pillOptionTextActive]}>
                    Male
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={styles.twoColRow}>
                <View style={styles.colHalf}>
                  <Text style={styles.inputLabel}>Height (cm)</Text>
                  <TextInput
                    style={styles.textInput}
                    value={heightCm}
                    onChangeText={setHeightCm}
                    keyboardType="numeric"
                    placeholder="165"
                  />
                </View>
                <View style={styles.colHalf}>
                  <Text style={styles.inputLabel}>Current Weight (kg)</Text>
                  <TextInput
                    style={styles.textInput}
                    value={weightKg}
                    onChangeText={setWeightKg}
                    keyboardType="numeric"
                    placeholder="68"
                  />
                </View>
              </View>

              <Text style={styles.inputLabel}>Primary Metabolic Focus / History</Text>
              <View style={styles.wrapPillRow}>
                {['PCOS / Insulin Resistance', 'Prediabetes', 'Type 2 Diabetes', 'Hypertension', 'Weight Management'].map(
                  (cond) => (
                    <TouchableOpacity
                      key={cond}
                      style={[
                        styles.chipOption,
                        selectedConditions.includes(cond) && styles.chipOptionActive,
                      ]}
                      onPress={() => toggleCondition(cond)}
                    >
                      <Text
                        style={[
                          styles.chipOptionText,
                          selectedConditions.includes(cond) && styles.chipOptionTextActive,
                        ]}
                      >
                        {cond}
                      </Text>
                    </TouchableOpacity>
                  )
                )}
              </View>

              <Text style={styles.inputLabel}>Known Drug / Food Allergies</Text>
              <TextInput
                style={styles.textInput}
                value={allergiesText}
                onChangeText={setAllergiesText}
                placeholder="e.g. Penicillin, Peanuts, None"
              />
            </ScrollView>
            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setIsBaselineModalOpen(false)}
              >
                <Text style={styles.modalCancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalSubmitBtn}
                onPress={handleSubmitBaseline}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <ActivityIndicator size="small" color={Colors.onPrimary} />
                ) : (
                  <Text style={styles.modalSubmitBtnText}>Save Baseline</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ── MODAL 3: Preferences ─────────────────────────────────────── */}
      <Modal visible={isPreferencesModalOpen} animationType="slide" transparent>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Diet & Movement Preferences</Text>
              <TouchableOpacity onPress={() => setIsPreferencesModalOpen(false)}>
                <Icon name="close" size={20} color={Colors.onSurfaceVariant} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.modalScroll}>
              <Text style={styles.inputLabel}>Dietary Style</Text>
              <View style={styles.wrapPillRow}>
                {['VEGETARIAN', 'EGGETARIAN', 'VEGAN', 'NON_VEGETARIAN', 'JAIN'].map((diet) => (
                  <TouchableOpacity
                    key={diet}
                    style={[styles.chipOption, dietType === diet && styles.chipOptionActive]}
                    onPress={() => setDietType(diet)}
                  >
                    <Text
                      style={[
                        styles.chipOptionText,
                        dietType === diet && styles.chipOptionTextActive,
                      ]}
                    >
                      {diet.replace('_', ' ')}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.inputLabel}>Current Physical Activity Baseline</Text>
              <View style={styles.wrapPillRow}>
                {['SEDENTARY', 'LIGHT', 'MODERATE', 'VERY_ACTIVE'].map((act) => (
                  <TouchableOpacity
                    key={act}
                    style={[styles.chipOption, activityLevel === act && styles.chipOptionActive]}
                    onPress={() => setActivityLevel(act)}
                  >
                    <Text
                      style={[
                        styles.chipOptionText,
                        activityLevel === act && styles.chipOptionTextActive,
                      ]}
                    >
                      {act.replace('_', ' ')}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.inputLabel}>Equipment Available at Home</Text>
              <View style={styles.wrapPillRow}>
                {[
                  { id: 'BODYWEIGHT', label: 'Bodyweight Only' },
                  { id: 'RESISTANCE_BANDS', label: 'Resistance Bands' },
                  { id: 'YOGA_MAT', label: 'Yoga Mat' },
                  { id: 'DUMBBELLS', label: 'Light Dumbbells' },
                  { id: 'GYM_ACCESS', label: 'Full Gym Access' },
                ].map((eq) => (
                  <TouchableOpacity
                    key={eq.id}
                    style={[
                      styles.chipOption,
                      equipmentAccess.includes(eq.id) && styles.chipOptionActive,
                    ]}
                    onPress={() => toggleEquipment(eq.id)}
                  >
                    <Text
                      style={[
                        styles.chipOptionText,
                        equipmentAccess.includes(eq.id) && styles.chipOptionTextActive,
                      ]}
                    >
                      {eq.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
            <View style={styles.modalFooter}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setIsPreferencesModalOpen(false)}
              >
                <Text style={styles.modalCancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalSubmitBtn}
                onPress={handleSubmitPreferences}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <ActivityIndicator size="small" color={Colors.onPrimary} />
                ) : (
                  <Text style={styles.modalSubmitBtnText}>Save Preferences</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ── CLINICAL PAYMENT GATEWAY MODAL ────────────────────────────── */}
      <PaymentGatewayModal
        visible={isCheckoutOpen}
        plan={selectedPlanForCheckout}
        onClose={() => setIsCheckoutOpen(false)}
        onPaymentSuccess={handlePaymentSuccess}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 40,
    gap: 16,
  },
  heroCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#EBF4EA',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgePillText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.primary,
    letterSpacing: 0.5,
  },
  heroPercentText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.primary,
  },
  heroTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 6,
  },
  heroSubtitle: {
    fontSize: 13,
    color: '#64748B',
    lineHeight: 18,
    marginBottom: 14,
  },
  progressBarTrack: {
    height: 8,
    backgroundColor: '#EEF2F6',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: 4,
  },
  progressStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressStatsText: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  progressStatusTextReady: {
    fontSize: 12,
    color: '#16A34A',
    fontWeight: '700',
  },
  awaitingDoctorCard: {
    backgroundColor: '#F0F9FF',
    borderRadius: 16,
    padding: 18,
    borderWidth: 1.5,
    borderColor: '#BAE6FD',
  },
  awaitingDoctorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 10,
  },
  doctorAvatarBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#0284C7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  doctorHeaderTextCol: {
    flex: 1,
  },
  awaitingTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0369A1',
  },
  awaitingDoctorSub: {
    fontSize: 12,
    color: '#0284C7',
    fontWeight: '500',
  },
  awaitingDoctorBody: {
    fontSize: 13,
    color: '#334155',
    lineHeight: 19,
    marginBottom: 14,
  },
  doctorActionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  doctorActionBtnPrimary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0284C7',
    paddingVertical: 12,
    borderRadius: 10,
  },
  doctorActionBtnTextPrimary: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  stepsContainer: {
    gap: 12,
  },
  stepCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 14,
  },
  stepCardDone: {
    borderColor: '#BBF7D0',
    backgroundColor: '#F8FCF8',
  },
  stepCardLocked: {
    opacity: 0.7,
    backgroundColor: '#F8FAFC',
    borderColor: '#E2E8F0',
  },
  stepLeftCol: {
    alignItems: 'center',
    paddingTop: 2,
  },
  stepNumberBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#EEF2F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumberBadgeDone: {
    backgroundColor: '#16A34A',
  },
  stepNumberBadgeLocked: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumberText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#475569',
  },
  stepCenterCol: {
    flex: 1,
  },
  stepHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  stepTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    flex: 1,
    marginRight: 6,
  },
  doneBadge: {
    fontSize: 11,
    fontWeight: '700',
    color: '#16A34A',
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  lockedBadge: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  stepDesc: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 17,
    marginBottom: 10,
  },
  stepActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: Colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  stepActionBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.onPrimary,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '85%',
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
  },
  modalScroll: {
    marginBottom: 14,
  },
  modalBodyText: {
    fontSize: 13,
    color: '#475569',
    lineHeight: 19,
    marginBottom: 14,
  },
  consentTermsBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 10,
  },
  consentTermTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
  },
  consentTermText: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 16,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 6,
    marginTop: 10,
  },
  pillRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 6,
  },
  pillOption: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
  },
  pillOptionActive: {
    borderColor: Colors.primary,
    backgroundColor: '#EBF4EA',
  },
  pillOptionText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  pillOptionTextActive: {
    color: Colors.primary,
    fontWeight: '700',
  },
  twoColRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 6,
  },
  colHalf: {
    flex: 1,
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    color: '#0F172A',
    backgroundColor: '#FFFFFF',
  },
  wrapPillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 6,
  },
  chipOption: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
  },
  chipOptionActive: {
    borderColor: Colors.primary,
    backgroundColor: '#EBF4EA',
  },
  chipOptionText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  chipOptionTextActive: {
    color: Colors.primary,
    fontWeight: '700',
  },
  modalFooter: {
    flexDirection: 'row',
    gap: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#EEF2F6',
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
  },
  modalCancelBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  modalSubmitBtn: {
    flex: 2,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: Colors.primary,
    alignItems: 'center',
  },
  modalSubmitBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.onPrimary,
  },
});
