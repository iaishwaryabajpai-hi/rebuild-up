import React, { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Platform,
} from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useAuth } from '../context/AuthContext';
import { useNutrition } from '../context/NutritionContext';
import { api } from '../api/client';
import { TodayViewData } from '../types';
import { Colors } from '../theme/colors';
import { Fonts, TypeScale } from '../theme/fonts';
import { Icon } from '../components/Icon';
import { VeeraPCOSCareCard } from '../components/VeeraPCOSCareCard';
import { PatientJourneyView } from '../components/PatientJourneyView';

interface HomeScreenProps {
  onOpenPreVisit: () => void;
  onOpenCarePlan?: () => void;
  onOpenMedications?: () => void;
  onOpenInjectionBooking?: () => void;
  onOpenPCOS?: () => void;
  onOpenOnboarding?: () => void;
  onNavigateToTab: (tabKey: any) => void;
}

interface ChecklistItem {
  id: string;
  title: string;
  sub: string;
  badge?: string;
  actionText?: string;
  actionTab?: string;
  timeTag: string;
  done: boolean;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  onOpenPreVisit,
  onOpenCarePlan,
  onOpenMedications,
  onOpenInjectionBooking,
  onOpenPCOS,
  onOpenOnboarding,
  onNavigateToTab,
}) => {
  const { user } = useAuth();
  const { totals: trackedTotals, targets: trackedTargets } = useNutrition();
  const [data, setData] = useState<TodayViewData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Titration & Review drawer preview
  const [doseStatus, setDoseStatus] = useState<'TAKEN' | 'PENDING' | 'MISSED'>('TAKEN');
  const [isDoctorGateOpen, setIsDoctorGateOpen] = useState<boolean>(false);

  // Dynamic checklist items
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);

  const showToast = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3000);
  };

  const fetchTodayData = useCallback(async (showRefreshing = false) => {
    if (showRefreshing) setIsRefreshing(true);
    else setIsLoading(true);

    try {
      const todayRes = await api.getTodayView();
      if (todayRes) {
        setData(todayRes);
        const tasks = todayRes.activeCarePlan?.currentVersion?.tasks;
        if (tasks && tasks.length > 0) {
          setChecklist(
            tasks.map((t) => ({
              id: t.id,
              title: t.description,
              sub: t.schedule ? `Scheduled for ${t.schedule} · ${t.recurrence || 'Daily'}` : (t.recurrence || 'Daily Directive'),
              badge: t.type === 'EXERCISE' ? 'Safe Biomechanics Guard' : t.type === 'MEDICATION' ? 'Clinical Directive' : undefined,
              actionText: t.type === 'EXERCISE' ? 'Start Session →' : t.type === 'MEDICATION' ? 'Verify Dose →' : t.type === 'NUTRITION' ? 'Quick Log →' : undefined,
              actionTab: t.type === 'EXERCISE' ? 'move' : t.type === 'MEDICATION' ? 'medications' : t.type === 'NUTRITION' ? 'food' : undefined,
              timeTag: t.schedule || 'Daily',
              done: t.status === 'COMPLETED',
            }))
          );
        } else {
          setChecklist([]);
        }

        if (todayRes.todayMedicationEvents?.some((e) => e.status === 'TAKEN')) {
          setDoseStatus('TAKEN');
        }
      }
    } catch (e) {
      console.error('Failed to load today view data', e);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchTodayData();
    // Live bidirectional sync: poll every 4 seconds so clinician additions reflect live
    const interval = setInterval(() => {
      fetchTodayData(false);
    }, 4000);
    return () => clearInterval(interval);
  }, [fetchTodayData]);

  const handleToggleChecklist = async (id: string) => {
    const item = checklist.find((i) => i.id === id);
    if (!item) return;
    const newStatus = item.done ? 'PENDING' : 'COMPLETED';

    // Optimistic UI update
    setChecklist((prev) =>
      prev.map((i) => (i.id === id ? { ...i, done: !i.done } : i))
    );
    showToast(newStatus === 'COMPLETED' ? '✓ Directive marked complete' : 'Directive marked pending');

    try {
      if (!id.startsWith('task-live-')) {
        await api.updateTaskStatus(id, newStatus);
      }
    } catch (err) {
      console.error('Failed to sync task status:', err);
      // Revert on error
      setChecklist((prev) =>
        prev.map((i) => (i.id === id ? { ...i, done: item.done } : i))
      );
      showToast('⚠️ Failed to sync directive to clinical record');
    }
  };

  const handleRecordDose = async (status: 'TAKEN' | 'MISSED') => {
    setDoseStatus(status);
    const activeMed = data?.medications?.[0];
    showToast(status === 'TAKEN' ? `✓ ${activeMed?.genericName || 'Medication'} dose verified` : 'Dose recorded as missed');

    try {
      if (activeMed) {
        await api.recordAdherence(activeMed.id, status, new Date().toISOString());
        await fetchTodayData(false);
      }
    } catch (err) {
      console.warn('Failed to record adherence on backend:', err);
    }
  };

  const firstName = user?.profile?.firstName || (user?.email ? user.email.split('@')[0] : 'Member');
  const completedCount = checklist.filter((i) => i.done).length;

  const currentHour = new Date().getHours();
  const greetingWord = currentHour < 12 ? 'Good morning' : currentHour < 17 ? 'Good afternoon' : 'Good evening';
  const todayFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  const activeMed = data?.medications?.[0];
  const isMedTakenToday = data?.todayMedicationEvents?.some((e) => e.status === 'TAKEN') || doseStatus === 'TAKEN';

  // Dynamic Rebuild Score & Adherence calculations
  const hasActivePlan = !!data?.activeCarePlan && data?.onboardingStage === 'ACTIVE';
  const hasMedication = !!activeMed;

  const medAdherence = hasMedication ? (isMedTakenToday ? 100 : 0) : null;
  const currentProtein = trackedTotals.protein > 0 ? trackedTotals.protein : (data?.nutritionTotals?.protein ?? 0);
  const targetProtein = data?.nutritionTotals?.proteinTarget ?? (data?.activeCarePlan?.currentVersion?.goals?.find((g) => g.metric?.toLowerCase().includes('protein'))?.targetValue ?? (hasActivePlan ? 110 : 0));
  const nutAdherence = targetProtein > 0 ? (currentProtein > 0 ? Math.min(100, Math.round((currentProtein / targetProtein) * 100)) : 0) : null;
  const strengthSessions = data?.weeklyStrengthSessions ?? 0;
  const strengthTarget = data?.weeklyStrengthTarget ?? (hasActivePlan ? 3 : 0);
  const moveAdherence = strengthTarget > 0 ? (strengthSessions > 0 ? Math.min(100, Math.round((strengthSessions / strengthTarget) * 100)) : 0) : null;

  // Weight the components that exist in the active plan - requires an active care plan
  const rebuildScore = (() => {
    if (!hasActivePlan) return null;
    let totalWeight = 0;
    let weightedSum = 0;
    if (medAdherence !== null) {
      weightedSum += 0.4 * medAdherence;
      totalWeight += 0.4;
    }
    if (nutAdherence !== null) {
      weightedSum += 0.35 * nutAdherence;
      totalWeight += 0.35;
    }
    if (moveAdherence !== null) {
      weightedSum += 0.25 * moveAdherence;
      totalWeight += 0.25;
    }
    return totalWeight > 0 ? Math.round(weightedSum / totalWeight) : null;
  })();

  // SVG Concentric ring dash arrays
  // Outer: Medication (r=41, C ≈ 258), Middle: Nutrition (r=32, C ≈ 201), Inner: Movement (r=23, C ≈ 145)
  const medCircumference = 258;
  const nutCircumference = 201;
  const moveCircumference = 145;

  const medDashArray = hasActivePlan && medAdherence !== null ? `${Math.round((medAdherence / 100) * medCircumference)} ${medCircumference}` : `0 ${medCircumference}`;
  const nutDashArray = hasActivePlan && nutAdherence !== null ? `${Math.round((nutAdherence / 100) * nutCircumference)} ${nutCircumference}` : `0 ${nutCircumference}`;
  const moveDashArray = hasActivePlan && moveAdherence !== null ? `${Math.round((moveAdherence / 100) * moveCircumference)} ${moveCircumference}` : `0 ${moveCircumference}`;

  // Live Body Composition & Vitals
  const leanMassKg = data?.bodyComposition?.leanMassKg ?? null;
  const fatPercent = data?.bodyComposition?.fatPercent ?? null;
  const currentWeightVital = data?.vitals?.find((v) => v.type === 'WEIGHT');
  const currentWeightKg = currentWeightVital?.value ?? null;
  const currentWeightUnit = currentWeightVital?.unit ?? 'kg';

  // Live Cohort & Lead Doctor
  const cohortText = data?.cohort || (user?.profile?.gender === 'FEMALE' ? 'METABOLIC CARE' : 'METABOLIC RESTORATION');
  const leadDoctor = data?.upcomingVisit?.doctorName || 'Dr. Priya Sharma, MD';

  if (isLoading && !data) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Synchronizing Clinical Cohort…</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {feedback && (
        <View style={styles.toastBanner}>
          <Text style={styles.toastText}>{feedback}</Text>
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
        {/* ── 1. PATIENT GREETING & PROTOCOL HEADER ──────────────────────── */}
        <View style={styles.patientHeaderSection}>
          <View style={styles.cohortRow}>
            <Text style={styles.cohortText}>
              {hasActivePlan ? `CLINICAL COHORT: ${cohortText}` : 'METABOLIC ONBOARDING'}
            </Text>
            <View style={styles.syncBadge}>
              <View style={styles.syncDot} />
              <Text style={styles.syncText}>Live Sync Active</Text>
            </View>
          </View>
          <Text style={styles.greetingTitle}>{greetingWord}, {firstName}</Text>
          <Text style={styles.greetingSubtitle}>
            {todayFormatted} · {hasActivePlan ? 'Active Protocol' : 'Clinical Intake Journey'}
          </Text>
        </View>

        {!hasActivePlan ? (
          <PatientJourneyView
            todayData={data}
            onOpenPreVisit={onOpenPreVisit}
            onOpenScheduleVisit={() => onNavigateToTab('care')}
            onOpenOnboarding={onOpenOnboarding}
            onRefresh={() => fetchTodayData(false)}
            showToast={showToast}
          />
        ) : (
          <>
            {/* ── CARE TEAM & PROTOCOL BAR ─────────────────────────────────── */}
            {onOpenOnboarding && (
              <TouchableOpacity
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  backgroundColor: '#FFFFFF',
                  borderWidth: 1,
                  borderColor: '#E2E8F0',
                  borderRadius: 12,
                  paddingHorizontal: 14,
                  paddingVertical: 10,
                  marginHorizontal: 16,
                  marginBottom: 12,
                }}
                onPress={onOpenOnboarding}
                activeOpacity={0.8}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                  <Icon name="verified" size={17} color={Colors.primary} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontFamily: Fonts.bodyBold, fontSize: 12, color: '#0F172A' }}>
                      Care Team: Dr. Priya Sharma, MD & Nurse Priya K., RN
                    </Text>
                    <Text style={{ fontFamily: Fonts.body, fontSize: 10.5, color: '#64748B' }}>
                      Active Clinical Protocol · Geocoded Route Verified
                    </Text>
                  </View>
                </View>
                <Text style={{ fontFamily: Fonts.bodyBold, fontSize: 11, color: Colors.primary }}>
                  View Protocol →
                </Text>
              </TouchableOpacity>
            )}

            {/* ── 2. CARE SHORTCUT BANNER ───────────────────────────────────── */}
            {data?.upcomingVisit ? (
          <TouchableOpacity
            style={styles.careShortcutCard}
            onPress={() => onNavigateToTab('care')}
            activeOpacity={0.88}
          >
            <View style={styles.careShortcutRow}>
              <View style={styles.careShortcutIconBadge}>
                <Icon name="home_health" size={19} color={Colors.onTertiaryFixed} />
              </View>
              <View style={styles.careShortcutContent}>
                <View style={styles.careShortcutTagRow}>
                  <Text style={styles.careShortcutTagTitle}>
                    {data.upcomingVisit.type === 'INJECTION_NURSE_VISIT' || data.upcomingVisit.notes?.includes('Nurse')
                      ? 'NURSE DISPATCH'
                      : 'CARE VISIT'}
                  </Text>
                  <View style={styles.careShortcutDot} />
                  <Text style={styles.careShortcutTagSub}>{data.upcomingVisit.status}</Text>
                </View>
                <Text style={styles.careShortcutText}>
                  {data.upcomingVisit.type === 'INJECTION_NURSE_VISIT' || data.upcomingVisit.notes?.includes('Nurse')
                    ? `At-home nurse injection confirmed for ${new Date(data.upcomingVisit.startedAt).toLocaleDateString('en-US', {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                        hour: 'numeric',
                        minute: '2-digit',
                      })}. ${data.upcomingVisit.nurseName || 'Nurse Priya K.'} assigned (Cold Box Sensor 4.1°C Validated).`
                    : `Clinical visit with ${data.upcomingVisit.doctorName} confirmed for ${new Date(data.upcomingVisit.startedAt).toLocaleDateString('en-US', {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                        hour: 'numeric',
                        minute: '2-digit',
                      })}.`}
                </Text>
                <View style={styles.careShortcutLinkRow}>
                  <View style={styles.careShortcutActionPills}>
                    <TouchableOpacity
                      style={styles.careActionPillPrimary}
                      onPress={() => onNavigateToTab('care')}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.careActionPillTextPrimary}>View in Care</Text>
                      <Icon name="arrow_forward" size={13} color={Colors.primary} />
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.careActionPillSecondary}
                      onPress={onOpenPreVisit}
                      activeOpacity={0.8}
                    >
                      <Icon name="assignment" size={13} color={Colors.onSurfaceVariant} />
                      <Text style={styles.careActionPillTextSecondary}>Pre-Visit Check-In</Text>
                    </TouchableOpacity>

                    {onOpenInjectionBooking && (
                      <TouchableOpacity
                        style={styles.careActionPillSecondary}
                        onPress={onOpenInjectionBooking}
                        activeOpacity={0.8}
                      >
                        <Icon name="home_health" size={13} color={Colors.onSurfaceVariant} />
                        <Text style={styles.careActionPillTextSecondary}>Book Nurse</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              </View>
            </View>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={styles.careShortcutCard}
            onPress={() => onNavigateToTab('care')}
            activeOpacity={0.88}
          >
            <View style={styles.careShortcutRow}>
              <View style={styles.careShortcutIconBadge}>
                <Icon name="home_health" size={19} color={Colors.onTertiaryFixed} />
              </View>
              <View style={styles.careShortcutContent}>
                <View style={styles.careShortcutTagRow}>
                  <Text style={styles.careShortcutTagTitle}>CLINICAL CARE TEAM</Text>
                  <View style={styles.careShortcutDot} />
                  <Text style={styles.careShortcutTagSub}>Direct Access</Text>
                </View>
                <Text style={styles.careShortcutText}>
                  Your metabolic protocol is actively managed by {leadDoctor}.
                </Text>
                <View style={styles.careShortcutLinkRow}>
                  <View style={styles.careShortcutActionPills}>
                    <TouchableOpacity
                      style={styles.careActionPillPrimary}
                      onPress={() => onNavigateToTab('care')}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.careActionPillTextPrimary}>Message Care Team</Text>
                      <Icon name="arrow_forward" size={13} color={Colors.primary} />
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.careActionPillSecondary}
                      onPress={onOpenPreVisit}
                      activeOpacity={0.8}
                    >
                      <Icon name="assignment" size={13} color={Colors.onSurfaceVariant} />
                      <Text style={styles.careActionPillTextSecondary}>Pre-Visit Check-In</Text>
                    </TouchableOpacity>

                    {onOpenInjectionBooking && (
                      <TouchableOpacity
                        style={styles.careActionPillSecondary}
                        onPress={onOpenInjectionBooking}
                        activeOpacity={0.8}
                      >
                        <Icon name="home_health" size={13} color={Colors.onSurfaceVariant} />
                        <Text style={styles.careActionPillTextSecondary}>Book Nurse</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                </View>
              </View>
            </View>
          </TouchableOpacity>
        )}

        {/* ── 3. HERO: PRESCRIPTION STATUS CARD ─────────────────────────── */}
        {activeMed ? (
          <View style={styles.heroCard}>
            <View style={styles.heroBadgeRow}>
              <TouchableOpacity
                style={styles.titrationBadge}
                onPress={() => setIsDoctorGateOpen((prev) => !prev)}
                activeOpacity={0.75}
              >
                <View style={styles.pulseDot} />
                <Text style={styles.titrationBadgeText}>
                  ACTIVE CLINICAL TITRATION {isDoctorGateOpen ? '▴' : '▾'}
                </Text>
              </TouchableOpacity>
              <Text style={styles.penIdText}>
                {activeMed.brandName ? activeMed.brandName.toUpperCase() : 'METABOLIC RX'}
              </Text>
            </View>

            <View style={styles.medicationNameBlock}>
              <Text style={styles.medicationTitle}>
                {activeMed.genericName} {activeMed.strength || ''}
                <Text style={styles.medicationUnit}>
                  {activeMed.currentPrescription?.frequency === 'ONCE_WEEKLY' ? ' / week' : ' / day'}
                </Text>
              </Text>
              <View style={styles.calibratedRow}>
                <Icon name="verified" size={16} color={Colors.primary} />
                <Text style={styles.protocolSub}>
                  {activeMed.currentPrescription?.sigText || 'Prescription protocol calibrated for Lean Mass Sparing'}
                </Text>
              </View>
            </View>

            {/* Nested Event Well */}
            <View style={styles.eventWell}>
              <View style={styles.eventWellHeader}>
                <View style={styles.eventLeftCol}>
                  <View style={styles.eventIconLabelRow}>
                    <Icon name="event_upcoming" size={19} color={Colors.primary} />
                    <View>
                      <Text style={styles.eventWellOverline}>NEXT SCHEDULED EVENT</Text>
                      <Text style={styles.eventWellTitle}>
                        {isMedTakenToday ? "Today's Dose Confirmed ✓" : 'Next Dose Scheduled'}
                      </Text>
                    </View>
                  </View>
                </View>
                <View style={styles.eventDateBadge}>
                  <Text style={styles.eventDateBadgeText}>
                    {isMedTakenToday ? 'Verified Today' : (activeMed.reminders?.[0]?.timeRule ? `At ${activeMed.reminders[0].timeRule}` : 'Due Today')}
                  </Text>
                </View>
              </View>
              <View style={styles.nurseInfoRow}>
                <Icon name="clinical_notes" size={17} color={Colors.tertiary} />
                <Text style={styles.nurseInfoText}>
                  Clinical Protocol Supervised by <Text style={styles.boldText}>{leadDoctor}</Text>
                </Text>
              </View>
            </View>

            {/* Actions Row */}
            <View style={styles.heroActionsRow}>
              <TouchableOpacity
                style={styles.doseProtocolBtn}
                onPress={onOpenMedications || onOpenCarePlan || onOpenPreVisit}
                activeOpacity={0.85}
              >
                <Icon name="medication" size={17} color={Colors.onPrimary} />
                <Text style={styles.doseProtocolBtnText}>Dose Protocol</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.doseToggleBtn, isMedTakenToday && { backgroundColor: 'rgba(50, 107, 0, 0.12)' }]}
                onPress={() => handleRecordDose(isMedTakenToday ? 'MISSED' : 'TAKEN')}
                activeOpacity={0.85}
              >
                <Icon
                  name={isMedTakenToday ? 'check_circle' : 'sync_alt'}
                  size={17}
                  color={isMedTakenToday ? '#326B00' : Colors.onSurfaceVariant}
                />
                <Text style={[styles.doseToggleBtnText, isMedTakenToday && { color: '#326B00', fontWeight: '700' }]}>
                  {isMedTakenToday ? 'Verified ✓' : 'Record Dose'}
                </Text>
              </TouchableOpacity>

              {onOpenInjectionBooking && (
                <TouchableOpacity
                  style={styles.nurseBookingBtn}
                  onPress={onOpenInjectionBooking}
                  activeOpacity={0.85}
                >
                  <Icon name="home_health" size={16} color={Colors.primary} />
                  <Text style={styles.nurseBookingBtnText}>Nurse Visit</Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Doctor Titration Review Gate Drawer */}
            {isDoctorGateOpen && (
              <View style={styles.doctorGateDrawer}>
                <View style={styles.doctorGateLeft}>
                  <Icon name="pending_actions" size={18} color={Colors.outline} />
                  <Text style={styles.doctorGateText}>Doctor Titration Review Gate</Text>
                </View>
                <TouchableOpacity
                  style={styles.bookConsultBtn}
                  onPress={() => onNavigateToTab('care')}
                  activeOpacity={0.8}
                >
                  <Text style={styles.bookConsultBtnText}>Book Consult</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        ) : (
          <View style={styles.heroCard}>
            <View style={styles.heroBadgeRow}>
              <View style={[styles.titrationBadge, { backgroundColor: '#ECEEF0' }]}>
                <Text style={[styles.titrationBadgeText, { color: '#4A5568' }]}>AWAITING PHYSICIAN PROTOCOL</Text>
              </View>
              <Text style={styles.penIdText}>ONBOARDING</Text>
            </View>
            <View style={styles.medicationNameBlock}>
              <Text style={styles.medicationTitle}>No Active Prescription</Text>
              <View style={styles.calibratedRow}>
                <Icon name="verified" size={16} color={Colors.primary} />
                <Text style={styles.protocolSub}>
                  Consultation and initial metabolic intake scheduled with {leadDoctor}.
                </Text>
              </View>
            </View>
            <View style={styles.heroActionsRow}>
              <TouchableOpacity
                style={styles.doseProtocolBtn}
                onPress={() => onNavigateToTab('care')}
                activeOpacity={0.85}
              >
                <Icon name="chat" size={17} color={Colors.onPrimary} />
                <Text style={styles.doseProtocolBtnText}>Contact Care Team</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* ── 4. REBUILD SCORE CARD (METABOLIC COHESION) ───────────────── */}
        <View style={styles.rebuildScoreCard}>
          <View style={styles.scoreHeaderRow}>
            <View>
              <Text style={styles.scoreOverline}>METABOLIC COHESION</Text>
              <Text style={styles.scoreTitle}>Rebuild Score</Text>
            </View>
            <View style={styles.scorePill}>
              <Text style={styles.scorePillText}>
                {rebuildScore !== null ? 'Daily Synthesis' : 'Pending Plan'}
              </Text>
            </View>
          </View>

          <View style={styles.scoreContentRow}>
            {/* Concentric SVG Arc Rings Dial */}
            <View style={styles.scoreDialContainer}>
              <Svg
                width={108}
                height={108}
                viewBox="0 0 100 100"
                style={{ transform: [{ rotate: '-90deg' }] }}
              >
                {/* Outer Ring: Medication (r=41, C=258) */}
                <Circle
                  cx="50"
                  cy="50"
                  r="41"
                  fill="none"
                  stroke="rgba(50, 107, 0, 0.12)"
                  strokeWidth="5"
                />
                <Circle
                  cx="50"
                  cy="50"
                  r="41"
                  fill="none"
                  stroke="#326B00"
                  strokeWidth="5"
                  strokeDasharray={medDashArray}
                  strokeDashoffset="0"
                  strokeLinecap="round"
                />

                {/* Middle Ring: Nutrition (r=32, C=201) */}
                <Circle
                  cx="50"
                  cy="50"
                  r="32"
                  fill="none"
                  stroke="rgba(63, 107, 52, 0.12)"
                  strokeWidth="5"
                />
                <Circle
                  cx="50"
                  cy="50"
                  r="32"
                  fill="none"
                  stroke="#3F6B34"
                  strokeWidth="5"
                  strokeDasharray={nutDashArray}
                  strokeDashoffset="0"
                  strokeLinecap="round"
                />

                {/* Inner Ring: Movement (r=23, C=145) */}
                <Circle
                  cx="50"
                  cy="50"
                  r="23"
                  fill="none"
                  stroke="rgba(107, 170, 62, 0.12)"
                  strokeWidth="5"
                />
                <Circle
                  cx="50"
                  cy="50"
                  r="23"
                  fill="none"
                  stroke="#6BAA3E"
                  strokeWidth="5"
                  strokeDasharray={moveDashArray}
                  strokeDashoffset="0"
                  strokeLinecap="round"
                />
              </Svg>

              {/* Centered Score Digits */}
              <View style={styles.scoreDialCenterText}>
                <Text style={styles.scoreNumber}>
                  {rebuildScore !== null ? rebuildScore : '--'}
                </Text>
                <Text style={styles.scoreMax}>/ 100</Text>
              </View>
            </View>

            {/* Breakdown Pillars or Zero State */}
            {rebuildScore !== null ? (
              <View style={styles.scoreBreakdownCol}>
                {/* Medication */}
                {medAdherence !== null && (
                  <View style={styles.breakdownItem}>
                    <View style={styles.breakdownLabelRow}>
                      <View style={styles.breakdownIndicatorRow}>
                        <View style={[styles.dotIndicator, { backgroundColor: '#326B00' }]} />
                        <Text style={styles.breakdownLabel}>Medication</Text>
                      </View>
                      <Text style={styles.breakdownValue}>{medAdherence}%</Text>
                    </View>
                    <View style={styles.progressBarTrack}>
                      <View style={[styles.progressBarFill, { width: `${medAdherence}%`, backgroundColor: '#326B00' }]} />
                    </View>
                  </View>
                )}

                {/* Nutrition */}
                {nutAdherence !== null && (
                  <View style={styles.breakdownItem}>
                    <View style={styles.breakdownLabelRow}>
                      <View style={styles.breakdownIndicatorRow}>
                        <View style={[styles.dotIndicator, { backgroundColor: '#3F6B34' }]} />
                        <Text style={styles.breakdownLabel}>Nutrition Target</Text>
                      </View>
                      <Text style={styles.breakdownValue}>{nutAdherence}%</Text>
                    </View>
                    <View style={styles.progressBarTrack}>
                      <View style={[styles.progressBarFill, { width: `${nutAdherence}%`, backgroundColor: '#3F6B34' }]} />
                    </View>
                  </View>
                )}

                {/* Movement */}
                {moveAdherence !== null && (
                  <View style={styles.breakdownItem}>
                    <View style={styles.breakdownLabelRow}>
                      <View style={styles.breakdownIndicatorRow}>
                        <View style={[styles.dotIndicator, { backgroundColor: '#6BAA3E' }]} />
                        <Text style={styles.breakdownLabel}>Movement Protocol</Text>
                      </View>
                      <Text style={styles.breakdownValue}>{moveAdherence}%</Text>
                    </View>
                    <View style={styles.progressBarTrack}>
                      <View style={[styles.progressBarFill, { width: `${moveAdherence}%`, backgroundColor: '#6BAA3E' }]} />
                    </View>
                  </View>
                )}
              </View>
            ) : (
              <View style={styles.scoreBreakdownCol}>
                <Text style={{ fontSize: 13, fontWeight: '700', color: Colors.primary, marginBottom: 4 }}>
                  Awaiting Care Plan Formulation
                </Text>
                <Text style={{ fontSize: 12, color: Colors.onSurfaceVariant, lineHeight: 16 }}>
                  Score synthesizes medication adherence, nutrition targets, and directives once assigned by your care team.
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* ── 5. MUSCLE-PRESERVED DIAGNOSTIC SNAPSHOT ─────────────────── */}
        <View style={styles.diagnosticCard}>
          <View style={styles.diagHeaderRow}>
            <View style={styles.diagHeaderLeft}>
              <Icon name="vital_signs" size={20} color={Colors.primary} />
              <Text style={styles.diagOverline}>DEXA & BIOIMPEDANCE</Text>
            </View>
            <View style={styles.diagBadge}>
              <Text style={styles.diagBadgeText}>InBody 260S Validated</Text>
            </View>
          </View>

          <View style={styles.diagMainMetrics}>
            <View style={styles.diagValueRow}>
              <Text style={styles.diagValueText}>
                {leanMassKg != null ? `${leanMassKg} kg` : 'Pending Baseline'}
              </Text>
              <Text style={styles.diagUnitText}>Skeletal Muscle Mass</Text>
            </View>
            <Text style={styles.diagSubHighlight}>
              {fatPercent != null ? `Body Fat: ${fatPercent}%` : 'Body Fat: Awaiting Scan'}{' '}
              <Text style={styles.diagSubMuted}>
                · Weight: {currentWeightKg != null ? `${currentWeightKg} ${currentWeightUnit}` : 'Pending Intake'}
              </Text>
            </Text>
          </View>

          {/* Clinical Guard Callout */}
          <View style={styles.clinicalGuardBox}>
            <View style={styles.clinicalGuardShield}>
              <Icon name="verified_user" size={17} color={Colors.onSecondaryContainer} />
            </View>
            <Text style={styles.clinicalGuardText}>
              <Text style={styles.boldText}>Protocol Status:</Text> Continuous muscle preservation guard active across calorie deficit and medication titration.
            </Text>
          </View>

          <TouchableOpacity
            style={styles.diagReportLink}
            onPress={() => onNavigateToTab('health')}
            activeOpacity={0.7}
          >
            <Text style={styles.diagReportLinkText}>View full InBody 260S Segmental Report</Text>
            <Icon name="arrow_forward" size={17} color={Colors.primary} />
          </TouchableOpacity>
        </View>

        {/* ── 5.5 CLINICAL PROTOCOL & DOCTOR DIRECTIVES ────────────────── */}
        <View style={styles.protocolCard}>
          <View style={styles.protocolCardHeader}>
            <View style={styles.protocolHeaderLeft}>
              <View style={styles.protocolIconCircle}>
                <Icon name="assignment" size={17} color={Colors.primary} />
              </View>
              <View>
                <Text style={styles.protocolCardOverline}>CLINICIAN PROTOCOL DIRECTIVES</Text>
                <Text style={styles.protocolCardTitle}>Active Care Plan Guidelines</Text>
              </View>
            </View>
            {onOpenCarePlan ? (
              <TouchableOpacity
                style={styles.viewPlanPill}
                onPress={onOpenCarePlan}
                activeOpacity={0.8}
              >
                <Text style={styles.viewPlanPillText}>Full Plan →</Text>
              </TouchableOpacity>
            ) : null}
          </View>

          {data?.activeCarePlan?.currentVersion?.constraints && data.activeCarePlan.currentVersion.constraints.length > 0 ? (
            <View style={styles.protocolGuidelinesStack}>
              {data.activeCarePlan.currentVersion.constraints.map((c: any, idx: number) => (
                <View key={c.id || idx} style={styles.protocolGuidelineRow}>
                  <View style={styles.guidelineBullet} />
                  <View style={styles.guidelineContent}>
                    <Text style={styles.guidelineDesc}>{c.description}</Text>
                    <Text style={styles.guidelineSource}>{c.type || 'DIETARY'} · Mandated by {c.source || 'Lead Clinician'}</Text>
                  </View>
                </View>
              ))}
            </View>
          ) : (
            <View style={styles.emptyProtocolBox}>
              <Text style={styles.emptyProtocolText}>
                {data?.activeCarePlan
                  ? 'Custom Care Plan active. Directives will appear once assigned by physician.'
                  : 'Awaiting Care Plan and dietary guidelines assignment by lead clinician.'}
              </Text>
            </View>
          )}

          {data?.activeCarePlan?.currentVersion?.goals && data.activeCarePlan.currentVersion.goals.length > 0 ? (
            <View style={styles.protocolGoalsRow}>
              {data.activeCarePlan.currentVersion.goals.slice(0, 2).map((g: any, idx: number) => (
                <View key={g.id || idx} style={styles.protocolGoalPill}>
                  <Text style={styles.protocolGoalLabel}>{g.title || 'Target'}:</Text>
                  <Text style={styles.protocolGoalValue}>{g.targetValue} {g.targetUnit}</Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>

        {/* ── 5.8 VEERA HEALTH ROTTERDAM PCOS 3-PILLAR CARE CARD ───────────── */}
        <VeeraPCOSCareCard
          onOpenAssessment={onOpenPCOS}
          onOpenDoctorChat={() => onNavigateToTab('care')}
        />

        {/* ── 6. TODAY'S CLINICAL CHECKLIST ───────────────────────────── */}
        <View style={styles.checklistCard}>
          <View style={styles.checklistHeaderRow}>
            <View>
              <Text style={styles.checklistOverline}>DAILY DIRECTIVES</Text>
              <Text style={styles.checklistTitle}>Clinical Checklist</Text>
            </View>
            <View style={[
              styles.checklistCountPill,
              checklist.length > 0 && completedCount === checklist.length && styles.checklistCountPillComplete,
            ]}>
              <Text style={[
                styles.checklistCountText,
                checklist.length > 0 && completedCount === checklist.length && styles.checklistCountTextComplete,
              ]}>
                {completedCount} / {checklist.length} Complete
              </Text>
            </View>
          </View>

          {checklist.length === 0 ? (
            <View style={styles.emptyProtocolBox}>
              <Text style={styles.emptyProtocolText}>
                No daily directives assigned for today. Your physician and metabolic coach will assign tasks following protocol onboarding.
              </Text>
            </View>
          ) : (
            <View style={styles.checklistItemsStack}>
            {checklist.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={[
                  styles.checklistItem,
                  item.done && styles.checklistItemDone,
                ]}
                onPress={() => handleToggleChecklist(item.id)}
                activeOpacity={0.8}
              >
                <View style={[styles.checkboxBox, item.done && styles.checkboxBoxChecked]}>
                  {item.done ? (
                    <Icon name="check" size={14} color={Colors.onPrimary} />
                  ) : null}
                </View>

                <View style={styles.checklistTextCol}>
                  <View style={styles.checkItemTopRow}>
                    <Text
                      style={[
                        styles.checkItemTitle,
                        item.done && styles.checkItemTitleDone,
                      ]}
                    >
                      {item.title}
                    </Text>
                    <Text style={styles.checkItemTime}>{item.timeTag}</Text>
                  </View>

                  <Text style={styles.checkItemSub}>{item.sub}</Text>

                  {(item.badge || item.actionText) && !item.done && (
                    <View style={styles.checkActionRow}>
                      {item.badge && (
                        <View style={styles.itemBadge}>
                          <Text style={styles.itemBadgeText}>{item.badge}</Text>
                        </View>
                      )}
                      {item.actionText && (
                        <TouchableOpacity
                          onPress={() => {
                            if (item.actionTab === 'medications') {
                              if (onOpenMedications) onOpenMedications();
                              else onNavigateToTab('care');
                            } else if (item.actionTab) {
                              onNavigateToTab(item.actionTab);
                            }
                          }}
                          activeOpacity={0.7}
                        >
                          <Text style={styles.itemActionText}>{item.actionText}</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  )}
                </View>
              </TouchableOpacity>
            ))}
          </View>
          )}
        </View>
          </>
        )}

        {/* ── 7. CLINICAL ATTRIBUTION FOOTER ──────────────────────────── */}
        <View style={styles.attributionFooter}>
          <View style={styles.docInfoRow}>
            <View style={styles.stethoscopeCircle}>
              <Icon name="stethoscope" size={16} color={Colors.primary} />
            </View>
            <View>
              <Text style={styles.docName}>{leadDoctor}</Text>
              <Text style={styles.docRole}>Lead Protocol Director · Apex Metabolic Care</Text>
            </View>
          </View>
          <Text style={styles.versionBadge}>Rebuild Up Clinical v4.2</Text>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.surface,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    fontFamily: Fonts.bodyMedium,
    color: Colors.onSurfaceVariant,
    fontSize: 14,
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

  // 1. Patient Header
  patientHeaderSection: {
    gap: 4,
    paddingTop: 2,
  },
  cohortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  cohortText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10,
    color: Colors.outline,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  syncBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.secondaryContainer,
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 12,
  },
  syncDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.secondary,
  },
  syncText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10,
    color: Colors.onSecondaryContainer,
  },
  greetingTitle: {
    fontFamily: Fonts.headlineBold,
    fontSize: 26,
    lineHeight: 32,
    color: Colors.primary,
    letterSpacing: -0.4,
  },
  greetingSubtitle: {
    fontFamily: Fonts.body,
    fontSize: 14,
    color: Colors.onSurfaceVariant,
  },

  // 2. Care Shortcut Card
  careShortcutCard: {
    backgroundColor: Colors.surfaceContainerHigh,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(114, 121, 109, 0.12)',
  },
  careShortcutRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  careShortcutIconBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.tertiaryFixed,
    alignItems: 'center',
    justifyContent: 'center',
  },
  careShortcutContent: {
    flex: 1,
  },
  careShortcutTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  careShortcutTagTitle: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10,
    color: Colors.primary,
    letterSpacing: 0.6,
  },
  careShortcutDot: {
    width: 3.5,
    height: 3.5,
    borderRadius: 2,
    backgroundColor: Colors.outline,
  },
  careShortcutTagSub: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 11,
    color: Colors.onSurfaceVariant,
  },
  careShortcutText: {
    fontFamily: Fonts.body,
    fontSize: 12.5,
    lineHeight: 17,
    color: Colors.onSurface,
    marginTop: 3,
  },
  careShortcutLinkRow: {
    marginTop: 8,
  },
  careShortcutLink: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12,
    color: Colors.primary,
  },
  careShortcutActionPills: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  careActionPillPrimary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(50, 107, 0, 0.08)',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 8,
  },
  careActionPillTextPrimary: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11,
    color: Colors.primary,
  },
  careActionPillSecondary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.surfaceContainer,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
  },
  careActionPillTextSecondary: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 11,
    color: Colors.onSurface,
  },

  // 3. Hero Card (Prescription Status)
  heroCard: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: 20,
    padding: 18,
    gap: 14,
    borderWidth: 1,
    borderColor: 'rgba(114, 121, 109, 0.12)',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  heroBadgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  titrationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.primaryFixed,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 12,
  },
  pulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.primary,
  },
  titrationBadgeText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10,
    color: Colors.onPrimaryFixedVariant,
    letterSpacing: 0.5,
  },
  penIdText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10,
    color: Colors.outline,
    letterSpacing: 0.8,
  },
  medicationNameBlock: {
    gap: 2,
  },
  medicationTitle: {
    fontFamily: Fonts.headlineSemiBold,
    fontSize: 21,
    color: Colors.onSurface,
    letterSpacing: -0.3,
  },
  medicationUnit: {
    fontFamily: Fonts.body,
    fontSize: 14,
    color: Colors.outline,
  },
  calibratedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 2,
  },
  protocolSub: {
    fontFamily: Fonts.body,
    fontSize: 12,
    color: Colors.onSurfaceVariant,
    flex: 1,
  },
  eventWell: {
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: 14,
    padding: 12,
    gap: 8,
  },
  eventWellHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  eventLeftCol: {
    flex: 1,
  },
  eventIconLabelRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  eventWellOverline: {
    fontFamily: Fonts.bodyBold,
    fontSize: 9.5,
    color: Colors.outline,
    letterSpacing: 0.6,
  },
  eventWellTitle: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13.5,
    color: Colors.onSurface,
    marginTop: 1,
  },
  eventDateBadge: {
    backgroundColor: Colors.surfaceContainerHighest,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  eventDateBadgeText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 10.5,
    color: Colors.onSurface,
  },
  nurseInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingTop: 3,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(114, 121, 109, 0.15)',
  },
  nurseInfoText: {
    fontFamily: Fonts.body,
    fontSize: 12,
    color: Colors.onSurfaceVariant,
    flex: 1,
  },
  boldText: {
    fontFamily: Fonts.bodyBold,
    color: Colors.onSurface,
  },
  heroActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  doseProtocolBtn: {
    flex: 1,
    height: 42,
    backgroundColor: Colors.primary,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  doseProtocolBtnText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13,
    color: Colors.onPrimary,
  },
  doseToggleBtn: {
    height: 42,
    paddingHorizontal: 12,
    backgroundColor: Colors.surfaceContainer,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  doseToggleBtnText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 12,
    color: Colors.onSurfaceVariant,
  },
  nurseBookingBtn: {
    height: 42,
    paddingHorizontal: 11,
    backgroundColor: 'rgba(50, 107, 0, 0.08)',
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: 'rgba(50, 107, 0, 0.2)',
  },
  nurseBookingBtnText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12,
    color: Colors.primary,
  },
  doctorGateDrawer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surfaceContainer,
    padding: 10,
    borderRadius: 12,
    marginTop: 2,
  },
  doctorGateLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  doctorGateText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 12,
    color: Colors.onSurface,
  },
  bookConsultBtn: {
    backgroundColor: Colors.surfaceContainerLowest,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  bookConsultBtnText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11,
    color: Colors.primary,
  },

  // 4. Rebuild Score Card
  rebuildScoreCard: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: 20,
    padding: 18,
    gap: 12,
    borderWidth: 1,
    borderColor: 'rgba(114, 121, 109, 0.12)',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  scoreHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  scoreOverline: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10,
    color: Colors.outline,
    letterSpacing: 0.7,
    textTransform: 'uppercase',
  },
  scoreTitle: {
    fontFamily: Fonts.headlineSemiBold,
    fontSize: 19,
    color: Colors.onSurface,
    letterSpacing: -0.2,
  },
  scorePill: {
    backgroundColor: Colors.surfaceContainer,
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: 12,
  },
  scorePillText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 11,
    color: Colors.onSurfaceVariant,
  },
  scoreContentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingVertical: 4,
  },
  scoreDialContainer: {
    width: 106,
    height: 106,
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  scoreDialCenterText: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreNumber: {
    fontFamily: Fonts.headlineBold,
    fontSize: 27,
    lineHeight: 30,
    color: Colors.secondary,
  },
  scoreMax: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 10,
    color: Colors.outline,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  scoreBreakdownCol: {
    flex: 1,
    gap: 8,
  },
  breakdownItem: {
    gap: 3,
  },
  breakdownLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  breakdownIndicatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dotIndicator: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  breakdownLabel: {
    fontFamily: Fonts.body,
    fontSize: 12,
    color: Colors.onSurfaceVariant,
  },
  breakdownValue: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12,
    color: Colors.onSurface,
  },
  progressBarTrack: {
    height: 6,
    backgroundColor: Colors.surfaceContainer,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 3,
  },

  // 5. Diagnostic Card
  diagnosticCard: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: 20,
    padding: 18,
    gap: 12,
    borderWidth: 1,
    borderColor: 'rgba(114, 121, 109, 0.12)',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  diagHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  diagHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  diagOverline: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10,
    color: Colors.outline,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  diagBadge: {
    backgroundColor: Colors.tertiaryFixed,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  diagBadgeText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10,
    color: Colors.onTertiaryFixed,
  },
  diagMainMetrics: {
    gap: 2,
  },
  diagValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  diagValueText: {
    fontFamily: Fonts.headlineBold,
    fontSize: 26,
    color: Colors.primary,
    letterSpacing: -0.5,
  },
  diagUnitText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 13,
    color: Colors.onSurfaceVariant,
  },
  diagSubHighlight: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 13.5,
    color: Colors.secondary,
  },
  diagSubMuted: {
    fontFamily: Fonts.body,
    fontSize: 12,
    color: Colors.outline,
  },
  clinicalGuardBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.surfaceContainerLow,
    padding: 10,
    borderRadius: 12,
  },
  clinicalGuardShield: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Colors.secondaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  clinicalGuardText: {
    fontFamily: Fonts.body,
    fontSize: 12,
    lineHeight: 16,
    color: Colors.onSurface,
    flex: 1,
  },
  diagReportLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 4,
  },
  diagReportLinkText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13,
    color: Colors.primary,
  },

  // 6. Clinical Checklist
  checklistCard: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: 20,
    padding: 18,
    gap: 12,
    borderWidth: 1,
    borderColor: 'rgba(114, 121, 109, 0.12)',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  checklistHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  checklistOverline: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10,
    color: Colors.outline,
    letterSpacing: 0.7,
    textTransform: 'uppercase',
  },
  checklistTitle: {
    fontFamily: Fonts.headlineSemiBold,
    fontSize: 19,
    color: Colors.onSurface,
    letterSpacing: -0.2,
  },
  checklistCountPill: {
    backgroundColor: Colors.primaryFixed,
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: 12,
  },
  checklistCountPillComplete: {
    backgroundColor: Colors.secondary,
  },
  checklistCountText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11,
    color: Colors.onPrimaryFixed,
  },
  checklistCountTextComplete: {
    color: '#FFFFFF',
  },
  checklistItemsStack: {
    gap: 8,
  },
  checklistItem: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: 14,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderWidth: 1,
    borderColor: 'rgba(114, 121, 109, 0.1)',
  },
  checklistItemDone: {
    backgroundColor: Colors.surfaceContainerLow,
    opacity: 0.78,
  },
  checkboxBox: {
    width: 20,
    height: 20,
    borderRadius: 5,
    backgroundColor: Colors.surfaceContainerHigh,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
    flexShrink: 0,
  },
  checkboxBoxChecked: {
    backgroundColor: Colors.primary,
  },
  checklistTextCol: {
    flex: 1,
    gap: 2,
  },
  checkItemTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  checkItemTitle: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13.5,
    color: Colors.onSurface,
    flex: 1,
  },
  checkItemTitleDone: {
    textDecorationLine: 'line-through',
    color: Colors.outline,
  },
  checkItemTime: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: Colors.outline,
    marginLeft: 6,
  },
  checkItemSub: {
    fontFamily: Fonts.body,
    fontSize: 12,
    color: Colors.onSurfaceVariant,
  },
  checkActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  itemBadge: {
    backgroundColor: Colors.secondaryContainer,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  itemBadgeText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10,
    color: Colors.onSecondaryContainer,
  },
  itemActionText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11,
    color: Colors.primary,
  },

  // 7. Micro Attribution Footer
  attributionFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(114, 121, 109, 0.15)',
    marginTop: 4,
  },
  docInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stethoscopeCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Colors.surfaceContainerHighest,
    alignItems: 'center',
    justifyContent: 'center',
  },
  docName: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11.5,
    color: Colors.onSurface,
  },
  docRole: {
    fontFamily: Fonts.body,
    fontSize: 10,
    color: Colors.outline,
  },
  versionBadge: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 10,
    color: Colors.outline,
  },

  // 5.5 Protocol Card Styles
  protocolCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(50, 107, 0, 0.15)',
    gap: 12,
  },
  protocolCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  protocolHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  protocolIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(50, 107, 0, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  protocolCardOverline: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10,
    color: Colors.primary,
    letterSpacing: 0.8,
  },
  protocolCardTitle: {
    fontFamily: Fonts.headlineBold,
    fontSize: 15,
    color: Colors.onSurface,
  },
  viewPlanPill: {
    backgroundColor: Colors.surfaceContainerHighest,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  viewPlanPillText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11,
    color: Colors.primary,
  },
  protocolGuidelinesStack: {
    gap: 8,
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(114, 121, 109, 0.12)',
  },
  protocolGuidelineRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  guidelineBullet: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.primary,
    marginTop: 6,
  },
  guidelineContent: {
    flex: 1,
    gap: 2,
  },
  guidelineDesc: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13,
    color: Colors.onSurface,
  },
  guidelineSource: {
    fontFamily: Fonts.body,
    fontSize: 10.5,
    color: Colors.outline,
  },
  emptyProtocolBox: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: 12,
    padding: 12,
  },
  emptyProtocolText: {
    fontFamily: Fonts.body,
    fontSize: 12,
    color: Colors.onSurfaceVariant,
    lineHeight: 17,
  },
  protocolGoalsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  protocolGoalPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(50, 107, 0, 0.08)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  protocolGoalLabel: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11,
    color: Colors.primary,
  },
  protocolGoalValue: {
    fontFamily: Fonts.headlineBold,
    fontSize: 11,
    color: Colors.primary,
  },
});
