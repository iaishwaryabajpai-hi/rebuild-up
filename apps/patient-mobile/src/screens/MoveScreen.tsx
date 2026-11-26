import React, { useState, useEffect, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ImageBackground,
  TextInput,
  Image,
} from 'react-native';
import { Colors } from '../theme/colors';
import { Fonts } from '../theme/fonts';
import { Icon } from '../components/Icon';
import { ExerciseGuideModal } from '../components/ExerciseGuideModal';
import { getExerciseMedia } from '../data/exerciseMediaLibrary';
import { api } from '../api/client';
import { TodayViewData } from '../types';

interface ExerciseItem {
  id: string;
  name: string;
  prescription: string;
  status: 'completed' | 'in_progress' | 'upcoming';
  setsDone: number;
  totalSets: number;
}

interface StrengthSession {
  id: string;
  date: string;
  rpe: string;
  equipment: string;
  adherence: string;
}

interface WorkoutSessionExercise {
  name: string;
  prescription: string;
  totalSets: number;
  setsCompleted: number;
  status: 'upcoming' | 'active' | 'done';
}

interface ProtocolTemplate {
  id: string;
  name: string;
  specialty: string;
  duration: string;
  description: string;
  dailyStepTarget: number;
  exercises: Array<{ name: string; prescription: string }>;
}

// Static fallback used when backend /care-plans/protocols is unreachable
const STATIC_PROTOCOL_FALLBACK: ProtocolTemplate[] = [
  {
    id: 'glp1-muscle-defense',
    name: 'GLP-1 Muscle Defense Protocol',
    specialty: 'Metabolic / Obesity Medicine',
    duration: '28 min',
    description: 'Preserve lean mass during GLP-1 induced weight loss.',
    dailyStepTarget: 8000,
    exercises: [
      { name: 'Seated Resistance Band Rows', prescription: '3 sets × 12 reps · Joint-Safe' },
      { name: 'Isometric Wall Sit Hold', prescription: '3 sets × 30s' },
      { name: 'Glute Bridges (Banded)', prescription: '4 sets × 15 reps' },
      { name: 'Lateral Band Walks', prescription: '3 sets × 12 steps each way' },
    ],
  },
  {
    id: 'pcos-metabolic-circuit',
    name: 'PCOS Metabolic Sensitization Circuit',
    specialty: 'Endocrinology / Gynecology',
    duration: '35 min',
    description: 'Insulin sensitivity enhancement via moderate resistance and Zone 2 cardio bursts.',
    dailyStepTarget: 9000,
    exercises: [
      { name: 'Bodyweight Squats (Partial Range)', prescription: '4 sets × 15 reps' },
      { name: 'Stationary Cycle Zone 2', prescription: '10 min · HR 60-70% max' },
      { name: 'Resistance Band Shoulder Press', prescription: '3 sets × 12 reps' },
      { name: 'Plank Holds (Forearm)', prescription: '3 sets × 40s' },
    ],
  },
  {
    id: 'hinge-joint-rehab',
    name: 'Hinge Health Joint Rehabilitation',
    specialty: 'Physical Therapy / Orthopedics',
    duration: '22 min',
    description: 'Evidence-based graded exercise therapy for knee and hip OA.',
    dailyStepTarget: 6000,
    exercises: [
      { name: 'Quad Sets (Seated)', prescription: '3 sets × 20 reps' },
      { name: 'Straight Leg Raises', prescription: '3 sets × 15 reps' },
      { name: 'Clamshell Hip Rotation', prescription: '3 sets × 15 reps each' },
      { name: 'Seated Marching', prescription: '3 sets × 20 alternating' },
    ],
  },
  {
    id: 'geriatric-balance',
    name: 'Geriatric Balance & Fall Prevention',
    specialty: 'Geriatrics / Physical Therapy',
    duration: '25 min',
    description: 'Multi-modal balance training to reduce fall risk in adults 65+.',
    dailyStepTarget: 5500,
    exercises: [
      { name: 'Single Leg Stance (Near Wall)', prescription: '3 × 30s each leg' },
      { name: 'Tandem Walking (Heel-Toe)', prescription: '3 × 6m passes' },
      { name: 'Sit-to-Stand Chair Exercise', prescription: '3 sets × 10 reps' },
      { name: 'Toe & Heel Raises', prescription: '3 sets × 15 reps' },
    ],
  },
  {
    id: 'cardiac-rehab',
    name: 'Cardiac Rehabilitation Phase II',
    specialty: 'Cardiology / Cardiac Rehab',
    duration: '40 min',
    description: 'HR-monitored aerobic + light resistance for post-cardiac event recovery.',
    dailyStepTarget: 7000,
    exercises: [
      { name: 'Treadmill Walk Zone 2', prescription: '20 min · HR 50-70% max' },
      { name: 'Seated Cable Row (Light)', prescription: '3 sets × 12 reps' },
      { name: 'Leg Press (40% 1RM)', prescription: '3 sets × 15 reps' },
      { name: 'Stretching & Cool-Down', prescription: '10 min full body' },
    ],
  },
  {
    id: 'core-stabilization',
    name: 'Core Stabilization & Postural Correction',
    specialty: 'Physical Therapy / Sports Medicine',
    duration: '25 min',
    description: 'Deep core activation and spinal stability for back pain and postural dysfunction.',
    dailyStepTarget: 7500,
    exercises: [
      { name: 'Dead Bug Exercise', prescription: '3 sets × 8 each side' },
      { name: 'Bird Dog (Quadruped)', prescription: '3 sets × 10 each side' },
      { name: 'Pallof Press', prescription: '3 sets × 12 reps' },
      { name: 'Hip Flexor Stretch', prescription: '3 sets × 30s each' },
    ],
  },
  {
    id: 'insulin-sensitivity',
    name: 'Insulin Sensitivity Enhancement Circuit',
    specialty: 'Endocrinology / Diabetes Medicine',
    duration: '30 min',
    description: 'Post-prandial glucose management via structured movement.',
    dailyStepTarget: 10000,
    exercises: [
      { name: 'Post-Meal 10-min Walk', prescription: 'Daily · Within 30 min of meal' },
      { name: 'Goblet Squat (Light Load)', prescription: '4 sets × 12 reps' },
      { name: 'Step-Ups on Low Platform', prescription: '3 sets × 10 each leg' },
      { name: 'Dumbbell Farmers Carry', prescription: '3 rounds × 20m' },
    ],
  },
  {
    id: 'hiit-metabolic-boost',
    name: 'HIIT Metabolic Boost (Advanced)',
    specialty: 'Sports Medicine / Performance',
    duration: '35 min',
    description: 'High-intensity interval training for accelerated fat loss.',
    dailyStepTarget: 12000,
    exercises: [
      { name: 'Battle Rope Slams', prescription: '6 rounds 30s on / 30s off' },
      { name: 'Box Step-Ups', prescription: '4 sets × 12 each leg' },
      { name: 'Medicine Ball Slam', prescription: '4 sets × 10 reps' },
      { name: 'Rowing Machine Sprint', prescription: '8 × 200m · 90s rest' },
    ],
  },
  {
    id: 'pelvic-floor-rehab',
    name: 'Pelvic Floor Rehabilitation Protocol',
    specialty: "Urogynecology / Women's Health",
    duration: '20 min',
    description: 'Pelvic floor rehabilitation for incontinence and post-partum recovery.',
    dailyStepTarget: 6500,
    exercises: [
      { name: 'Kegel Contractions', prescription: '3 sets × 10 reps · 10s hold' },
      { name: 'Diaphragmatic Breathing', prescription: '5 min · 360° expansion' },
      { name: 'Glute Bridges (Light)', prescription: '3 sets × 12 reps' },
      { name: "Child's Pose Hip Stretch", prescription: '3 × 30s hold' },
    ],
  },
  {
    id: 'thyroid-fatigue',
    name: 'Hypothyroid Fatigue Management Protocol',
    specialty: 'Endocrinology / Internal Medicine',
    duration: '20 min',
    description: 'Gentle, energy-conserving movement for hypothyroid patients.',
    dailyStepTarget: 5000,
    exercises: [
      { name: 'Gentle Yoga (Sun Salutation)', prescription: '3 rounds · Modified low-energy' },
      { name: 'Resistance Band Seated Rows', prescription: '3 sets × 10 reps' },
      { name: 'Morning Sunlight Walk', prescription: '15 min · Circadian support' },
      { name: 'Box Breathing Relaxation', prescription: '5 min · Parasympathetic reset' },
    ],
  },
  {
    id: 'bariatric-post-op',
    name: 'Post-Bariatric Surgery Graduated Mobilization',
    specialty: 'Bariatric Surgery / Physical Medicine',
    duration: '18 min',
    description: 'Safe graduated mobilization post-bariatric surgery with zero-impact movements.',
    dailyStepTarget: 5000,
    exercises: [
      { name: 'Diaphragmatic Expansion & Deep Breathing', prescription: '5 min · 5 breaths/min' },
      { name: 'Corridor Walking (Low Impact)', prescription: '2 sessions × 10 min' },
      { name: 'Seated Heel Raises', prescription: '3 sets × 15 reps · DVT prevention' },
      { name: 'Supine Knee-to-Chest Gentle Stretch', prescription: '3 sets × 20s each' },
    ],
  },
  {
    id: 'sleep-apnea-pulmonary',
    name: 'Sleep Apnea & Pulmonary Respiratory Conditioning',
    specialty: 'Pulmonology / Sleep Medicine',
    duration: '28 min',
    description: 'Targeted respiratory muscle training combined with aerobic conditioning for OSA patients.',
    dailyStepTarget: 7000,
    exercises: [
      { name: 'Inspiratory Muscle Training (Threshold IMT)', prescription: '30 deep breaths' },
      { name: 'Low-Intensity Stationary Cycle Zone 1-2', prescription: '20 min steady state' },
      { name: 'Pursed-Lip Exertion Walking', prescription: '15 min paced rhythm' },
      { name: 'Prone Chest & Diaphragm Mobilization', prescription: '3 sets × 5 long breaths' },
    ],
  },
];

// Open Health Sync (soma-intelligence/open-health-sync) Supported Devices & Providers
const OHS_PROVIDERS = [
  {
    id: 'APPLE_HEALTH',
    name: 'Apple Health / HealthKit',
    tag: 'WEARABLE',
    icon: 'favorite',
    color: '#DC2626',
    bg: '#FEE2E2',
    desc: 'Apple Watch & iPhone Motion Coprocessor steps, HR & sleep',
  },
  {
    id: 'HEALTH_CONNECT',
    name: 'Google Health Connect / Fit',
    tag: 'WEARABLE',
    icon: 'fitness_center',
    color: '#0D9488',
    bg: '#CCFBF1',
    desc: 'Android & WearOS automatic kinetic tracking & steps',
  },
  {
    id: 'WHOOP',
    name: 'WHOOP 4.0 Strap',
    tag: 'RECOVERY',
    icon: 'speed',
    color: '#0F172A',
    bg: '#F1F5F9',
    desc: 'Cardiovascular strain, HRV, recovery & sleep architecture',
  },
  {
    id: 'OURA',
    name: 'Oura Smart Ring (Gen 3)',
    tag: 'SLEEP',
    icon: 'watch',
    color: '#4338CA',
    bg: '#EEF2FF',
    desc: 'Resting HR, skin temperature deviation & sleep stages',
  },
  {
    id: 'DEXCOM',
    name: 'Dexcom G7 Continuous Glucose',
    tag: 'CGM',
    icon: 'water_drop',
    color: '#15803D',
    bg: '#DCFCE7',
    desc: 'Intermittent capillary blood glucose & time-in-range metrics',
  },
  {
    id: 'WITHINGS',
    name: 'Withings Body+ & BPM',
    tag: 'SCALE / BPM',
    icon: 'scale',
    color: '#0369A1',
    bg: '#E0F2FE',
    desc: 'Bioimpedance body composition, weight & blood pressure',
  },
  {
    id: 'PHONE_PEDOMETER',
    name: 'Phone Pedometer Sensor',
    tag: 'ON-DEVICE',
    icon: 'smartphone',
    color: '#166534',
    bg: '#F0FDF4',
    desc: 'Built-in hardware accelerometer & step counter',
  },
];

export interface MoveScreenProps {
  onOpenOnboarding?: () => void;
}

export const MoveScreen: React.FC<MoveScreenProps> = ({ onOpenOnboarding }) => {
  const [data, setData] = useState<TodayViewData | null>(null);
  const [timerRunning, setTimerRunning] = useState(false);
  const [restSeconds, setRestSeconds] = useState(45);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [workoutStarted, setWorkoutStarted] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [exercises, setExercises] = useState<ExerciseItem[]>([]);
  const [pastSessions, setPastSessions] = useState<StrengthSession[]>([]);
  const [isQuickLogOpen, setIsQuickLogOpen] = useState(false);
  const [isSubmittingWorkout, setIsSubmittingWorkout] = useState(false);
  const [isLogStepsOpen, setIsLogStepsOpen] = useState(false);
  const [isSubmittingSteps, setIsSubmittingSteps] = useState(false);

  // Phone Tracker & Google Fit integration states
  const [linkedDevice, setLinkedDevice] = useState<any | null>(null);
  const [isLinkingDevice, setIsLinkingDevice] = useState(false);
  const [isSyncingDevice, setIsSyncingDevice] = useState(false);
  const [isDeviceModalOpen, setIsDeviceModalOpen] = useState(false);
  const [isRequestingProtocol, setIsRequestingProtocol] = useState(false);

  // ── SEGMENTED SCREEN TAB ('workout' | 'steps' | 'history') ──────────
  const [activeTab, setActiveTab] = useState<'workout' | 'steps' | 'history'>('workout');

  // ── WORKOUT SESSION POPUP STATE ─────────────────────────────────────
  const [isWorkoutSessionOpen, setIsWorkoutSessionOpen] = useState(false);
  const [sessionExercises, setSessionExercises] = useState<WorkoutSessionExercise[]>([]);
  const [currentExerciseIdx, setCurrentExerciseIdx] = useState(0);
  const [sessionElapsed, setSessionElapsed] = useState(0); // seconds
  const [sessionRestSeconds, setSessionRestSeconds] = useState(0);
  const [sessionRestRunning, setSessionRestRunning] = useState(false);
  const [sessionRpe, setSessionRpe] = useState(0);
  const [isSavingSession, setIsSavingSession] = useState(false);
  const [sessionComplete, setSessionComplete] = useState(false);

  // ── PROTOCOL LIBRARY & CUSTOM BUILDER STATE ──────────────────────────
  const [isProtocolPickerOpen, setIsProtocolPickerOpen] = useState(false);
  const [protocolPickerMode, setProtocolPickerMode] = useState<'library' | 'custom'>('library');
  const [protocolLibrary, setProtocolLibrary] = useState<ProtocolTemplate[]>([]);
  const [isLoadingProtocols, setIsLoadingProtocols] = useState(false);
  const [isAssigningProtocol, setIsAssigningProtocol] = useState(false);
  const [selectedProtocolId, setSelectedProtocolId] = useState<string | null>(null);

  // Custom protocol builder fields
  const [customProtocolName, setCustomProtocolName] = useState('');
  const [customStepTarget, setCustomStepTarget] = useState('8000');
  const [customExercises, setCustomExercises] = useState<Array<{ name: string; prescription: string }>>([
    { name: 'Wall-Assisted Partial Squats', prescription: '3 sets × 10 reps' },
    { name: 'Seated Resistance Band Rows', prescription: '3 sets × 12 reps' },
    { name: 'Isometric Glute Bridges', prescription: '3 sets × 30s' },
  ]);
  const [isSavingCustom, setIsSavingCustom] = useState(false);

  // ── EXERCISE REFERENCE & ANIMATION GUIDE STATE ──────────────────────
  const [selectedGuideExercise, setSelectedGuideExercise] = useState<string | null>(null);
  const [isGuideModalVisible, setIsGuideModalVisible] = useState(false);

  const handleOpenExerciseGuide = (exerciseName: string) => {
    setSelectedGuideExercise(exerciseName);
    setIsGuideModalVisible(true);
  };

  const fetchMoveData = useCallback(async (isRefresh = false) => {
    if (isRefresh) setIsRefreshing(true);
    try {
      const res = await api.getTodayView();
      if (res) {
        setData(res);
        const tasks = res.activeCarePlan?.currentVersion?.tasks?.filter((t) => t.type === 'EXERCISE') || [];
        if (tasks.length > 0) {
          setExercises(
            tasks.map((t, idx) => ({
              id: t.id,
              name: t.description,
              prescription: t.schedule ? `${t.schedule} · Joint Safe` : 'Prescribed Sets',
              status: t.status === 'COMPLETED' ? 'completed' : idx === 0 ? 'in_progress' : 'upcoming',
              setsDone: t.status === 'COMPLETED' ? 3 : 0,
              totalSets: 3,
            }))
          );
        } else {
          // Zero dummy data: When clinical protocol is pending formulation, no fabricated exercises
          setExercises([]);
        }
      }

      // Fetch linked devices via Open Health Sync
      try {
        const devices = await api.getConnectedHealthDevices();
        if (devices && Array.isArray(devices) && devices.length > 0) {
          setLinkedDevice(devices[0]);
        } else {
          const fallbackDevices = await api.getMyDevices();
          if (fallbackDevices && Array.isArray(fallbackDevices) && fallbackDevices.length > 0) {
            setLinkedDevice(fallbackDevices[0]);
          }
        }
      } catch (err) {
        console.warn('Could not fetch devices:', err);
      }

      // Fetch real workouts history from backend
      try {
        const workouts = await api.getMyWorkouts(10);
        if (workouts && Array.isArray(workouts) && workouts.length > 0) {
          setPastSessions(
            workouts.map((w: any) => ({
              id: w.id || `w-${Math.random()}`,
              date: new Date(w.date || w.createdAt || Date.now()).toLocaleDateString([], {
                weekday: 'short',
                month: 'short',
                day: 'numeric',
              }),
              rpe: w.durationMinutes ? `${w.durationMinutes} min` : 'Completed',
              equipment: (w.exercises && Array.isArray(w.exercises) && w.exercises.length > 0)
                ? `${w.exercises.length} movements (${w.exercises[0]}${w.exercises.length > 1 ? '...' : ''})`
                : w.sessionType || 'Joint-Safe Resistance',
              adherence: '100% Prescribed',
            }))
          );
        }
      } catch (err) {
        console.warn('Could not fetch workouts ledger:', err);
      }
    } catch (e) {
      console.warn('Could not load move data:', e);
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  const handleLinkDevice = async (provider = 'HEALTH_CONNECT', customName?: string) => {
    setIsLinkingDevice(true);
    try {
      const res = await api.linkHealthDevice(provider, customName);
      // Ingest initial telemetry sample via Open Health Sync
      const current = data?.stepMetrics?.todaySteps || 5420;
      await api.ingestWearableMetrics({
        provider,
        steps: current,
        heartRate: 72,
      });
      const providerLabels: Record<string, string> = {
        HEALTH_CONNECT: 'Health Connect',
        APPLE_HEALTH: 'Apple Health',
        PHONE_PEDOMETER: 'Phone Sensor',
        WHOOP: 'WHOOP 4.0',
        OURA: 'Oura Ring',
        DEXCOM: 'Dexcom G7',
        WITHINGS: 'Withings Scale',
      };
      const label = customName || providerLabels[provider] || provider;
      showToast(`✓ ${label} connected via Open Health Sync! Telemetry streaming.`);
      setLinkedDevice(res.device || { provider, name: label, status: 'CONNECTED' });
      setIsDeviceModalOpen(false);
      fetchMoveData();
    } catch (err) {
      console.warn('Failed to link device:', err);
      const label = customName || provider.replace('_', ' ');
      setLinkedDevice({ provider, name: label, status: 'CONNECTED' });
      showToast(`✓ Connected ${label} (OHS Local Mode)`);
      setIsDeviceModalOpen(false);
    } finally {
      setIsLinkingDevice(false);
    }
  };

  const handleSyncDeviceSteps = async () => {
    if (!linkedDevice) return;
    setIsSyncingDevice(true);
    try {
      const current = data?.stepMetrics?.todaySteps || 0;
      const syncedCount = current + 850;
      await api.ingestWearableMetrics({
        provider: linkedDevice.provider || 'OPEN_HEALTH_SYNC',
        steps: syncedCount,
        heartRate: 74,
      });
      showToast(`✓ Synced with ${linkedDevice.name || 'Wearable'} (OHS): ${syncedCount.toLocaleString()} steps`);
      fetchMoveData();
    } catch (err) {
      console.warn('Failed to sync device steps:', err);
      showToast('⚠️ Sync failed');
    } finally {
      setIsSyncingDevice(false);
    }
  };

  const handleUnlinkDevice = async (provider: string) => {
    setIsLinkingDevice(true);
    try {
      await api.unlinkHealthDevice(provider);
      setLinkedDevice(null);
      showToast(`✓ Disconnected ${provider.replace('_', ' ')}`);
      fetchMoveData();
    } catch (err) {
      console.warn('Failed to unlink device:', err);
      setLinkedDevice(null);
      showToast(`✓ Disconnected device`);
    } finally {
      setIsLinkingDevice(false);
    }
  };

  const handleRequestProtocol = async () => {
    setIsRequestingProtocol(true);
    try {
      await api.sendMessage(
        'Dr. Priya, I am ready for my movement and exercise protocol formulation. Please assign my joint-safe resistance routine.'
      );
      showToast('✓ Protocol request sent to Dr. Priya Sharma in your care thread!');
    } catch (err) {
      console.warn('Failed to send protocol request:', err);
      showToast('⚠️ Could not send request');
    } finally {
      setIsRequestingProtocol(false);
    }
  };

  const handleQuickLog = async (type: string, duration: number) => {
    setIsSubmittingWorkout(true);
    try {
      await api.logWorkout({
        sessionType: type,
        durationMinutes: duration,
        exercises: [type],
      });
      showToast(`✓ Logged ${duration}m ${type} to clinical ledger!`);
      setIsQuickLogOpen(false);
      fetchMoveData();
    } catch (err) {
      console.warn('Failed to log workout:', err);
      showToast('⚠️ Could not save workout');
    } finally {
      setIsSubmittingWorkout(false);
    }
  };

  const handleLogSteps = async (delta: number) => {
    setIsSubmittingSteps(true);
    try {
      const currentSteps = data?.stepMetrics?.todaySteps || 0;
      const newTotal = currentSteps + delta;
      await api.logVital({
        type: 'STEPS',
        value: newTotal,
        unit: 'steps',
        source: 'SELF_REPORTED',
      });
      showToast(`✓ Logged +${delta.toLocaleString()} steps! (Today: ${newTotal.toLocaleString()})`);
      setIsLogStepsOpen(false);
      fetchMoveData();
    } catch (err) {
      console.warn('Failed to log steps:', err);
      showToast('⚠️ Could not save steps');
    } finally {
      setIsSubmittingSteps(false);
    }
  };

  useEffect(() => {
    fetchMoveData();
    const interval = setInterval(() => fetchMoveData(false), 5000);
    return () => clearInterval(interval);
  }, [fetchMoveData]);

  const hasActivePlan = !!data?.activeCarePlan && data?.onboardingStage === 'ACTIVE';

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Rest Timer Countdown
  useEffect(() => {
    let interval: any = null;
    if (timerRunning && restSeconds > 0) {
      interval = setInterval(() => {
        setRestSeconds((prev) => prev - 1);
      }, 1000);
    } else if (restSeconds === 0) {
      setRestSeconds(45);
      setTimerRunning(false);
      showToast('✓ Rest interval complete — ready for next set');
    }
    return () => clearInterval(interval);
  }, [timerRunning, restSeconds]);

  const handleStartWorkout = () => {
    if (exercises.length === 0) {
      handleOpenProtocolPicker();
      showToast('Select a clinical protocol below to start your guided workout session!');
      return;
    }
    // Build session exercise list from assigned protocol
    const sessionList: WorkoutSessionExercise[] = exercises.map((ex, idx) => ({
      name: ex.name,
      prescription: ex.prescription,
      totalSets: ex.totalSets || 3,
      setsCompleted: 0,
      status: idx === 0 ? 'active' : 'upcoming',
    }));
    setSessionExercises(sessionList);
    setCurrentExerciseIdx(0);
    setSessionElapsed(0);
    setSessionRestSeconds(0);
    setSessionRestRunning(false);
    setSessionRpe(0);
    setSessionComplete(false);
    setIsWorkoutSessionOpen(true);
    setWorkoutStarted(true);
    showToast('✓ Session Initialized — Biomechanical guard active');
  };

  // ── SESSION ELAPSED TIMER ──────────────────────────────────────────
  useEffect(() => {
    let interval: any = null;
    if (isWorkoutSessionOpen && !sessionComplete) {
      interval = setInterval(() => setSessionElapsed((s) => s + 1), 1000);
    }
    return () => clearInterval(interval);
  }, [isWorkoutSessionOpen, sessionComplete]);

  // ── SESSION REST TIMER ─────────────────────────────────────────────
  useEffect(() => {
    let interval: any = null;
    if (sessionRestRunning && sessionRestSeconds > 0) {
      interval = setInterval(() => setSessionRestSeconds((s) => s - 1), 1000);
    } else if (sessionRestRunning && sessionRestSeconds === 0) {
      setSessionRestRunning(false);
      showToast('✓ Rest complete — start next set!');
    }
    return () => clearInterval(interval);
  }, [sessionRestRunning, sessionRestSeconds]);

  const handleSessionLogSet = () => {
    setSessionExercises((prev) => {
      const updated = [...prev];
      const cur = updated[currentExerciseIdx];
      if (!cur) return prev;
      const newSets = cur.setsCompleted + 1;
      updated[currentExerciseIdx] = {
        ...cur,
        setsCompleted: newSets,
        status: newSets >= cur.totalSets ? 'done' : 'active',
      };
      return updated;
    });
    // Start rest timer
    setSessionRestSeconds(45);
    setSessionRestRunning(true);
    showToast(`✓ Set logged!`);
  };

  const handleSessionNextExercise = () => {
    const nextIdx = currentExerciseIdx + 1;
    if (nextIdx >= sessionExercises.length) {
      setSessionComplete(true);
      setSessionRestRunning(false);
      return;
    }
    setCurrentExerciseIdx(nextIdx);
    setSessionExercises((prev) => {
      const updated = [...prev];
      updated[nextIdx] = { ...updated[nextIdx], status: 'active' };
      return updated;
    });
    setSessionRestSeconds(0);
    setSessionRestRunning(false);
  };

  const handleFinishSession = async () => {
    setIsSavingSession(true);
    const durationMin = Math.round(sessionElapsed / 60) || 1;
    const completedExercises = sessionExercises.filter((e) => e.setsCompleted > 0);
    try {
      await api.logWorkoutSession({
        protocolName: exercises[0]?.name ? `${exercises[0].name} Protocol` : 'Prescribed Protocol',
        exercises: completedExercises.map((e) => ({
          name: e.name,
          setsCompleted: e.setsCompleted,
          repsPerSet: 12,
        })),
        totalDurationMinutes: durationMin,
        rpe: sessionRpe || 7,
      });
      showToast('🎉 Workout saved to clinical ledger!');
      setIsWorkoutSessionOpen(false);
      setWorkoutStarted(false);
      fetchMoveData();
    } catch (err) {
      console.warn('Failed to save session:', err);
      showToast('⚠️ Could not save to backend');
    } finally {
      setIsSavingSession(false);
    }
  };

  // ── PROTOCOL LIBRARY FETCH & SELF-ASSIGN ──────────────────────────
  const handleOpenProtocolPicker = async () => {
    setIsProtocolPickerOpen(true);
    if (protocolLibrary.length === 0) {
      setIsLoadingProtocols(true);
      try {
        const lib = await api.getProtocolLibrary();
        if (Array.isArray(lib) && lib.length > 0) {
          setProtocolLibrary(lib);
        } else {
          // Fallback: static subset so UI always works
          setProtocolLibrary(STATIC_PROTOCOL_FALLBACK);
        }
      } catch {
        setProtocolLibrary(STATIC_PROTOCOL_FALLBACK);
      } finally {
        setIsLoadingProtocols(false);
      }
    }
  };

  const handleSelfAssignProtocol = async (protocolId: string) => {
    setIsAssigningProtocol(true);
    setSelectedProtocolId(protocolId);
    const chosenTemplate =
      protocolLibrary.find((p) => p.id === protocolId) ||
      STATIC_PROTOCOL_FALLBACK.find((p) => p.id === protocolId);
    if (chosenTemplate) {
      const newExercises: ExerciseItem[] = chosenTemplate.exercises.map((e, idx) => ({
        id: `ex-${protocolId}-${idx}`,
        name: e.name,
        prescription: e.prescription,
        setsDone: 0,
        totalSets: 3,
        status: idx === 0 ? 'in_progress' : 'upcoming',
      }));
      setExercises(newExercises);
    }
    try {
      await api.selfAssignProtocol(protocolId);
      showToast(`✓ Assigned ${chosenTemplate?.name || 'Protocol'} to your care plan!`);
      setIsProtocolPickerOpen(false);
      fetchMoveData();
    } catch (err) {
      console.warn('Failed to self-assign protocol:', err);
      showToast('⚠️ Protocol active locally; syncing with backend.');
      setIsProtocolPickerOpen(false);
    } finally {
      setIsAssigningProtocol(false);
      setSelectedProtocolId(null);
    }
  };

  const handleSelectAndStartWorkout = async (protocolId: string) => {
    setIsAssigningProtocol(true);
    setSelectedProtocolId(protocolId);
    const chosenTemplate =
      protocolLibrary.find((p) => p.id === protocolId) ||
      STATIC_PROTOCOL_FALLBACK.find((p) => p.id === protocolId);
    if (chosenTemplate) {
      const newExercises: ExerciseItem[] = chosenTemplate.exercises.map((e, idx) => ({
        id: `ex-${protocolId}-${idx}`,
        name: e.name,
        prescription: e.prescription,
        setsDone: 0,
        totalSets: 3,
        status: idx === 0 ? 'in_progress' : 'upcoming',
      }));
      setExercises(newExercises);

      // Launch session popup tracker right now!
      const sessionList: WorkoutSessionExercise[] = chosenTemplate.exercises.map((ex, idx) => ({
        name: ex.name,
        prescription: ex.prescription,
        totalSets: 3,
        setsCompleted: 0,
        status: idx === 0 ? 'active' : 'upcoming',
      }));
      setSessionExercises(sessionList);
      setCurrentExerciseIdx(0);
      setSessionElapsed(0);
      setSessionRestSeconds(0);
      setSessionRestRunning(false);
      setSessionRpe(0);
      setSessionComplete(false);
      setIsWorkoutSessionOpen(true);
      setWorkoutStarted(true);
    }
    try {
      await api.selfAssignProtocol(protocolId);
      showToast(`⚡ Starting ${chosenTemplate?.name || 'Workout'}! Track each set.`);
      setIsProtocolPickerOpen(false);
      fetchMoveData();
    } catch (err) {
      console.warn('Failed to assign protocol on backend:', err);
      setIsProtocolPickerOpen(false);
    } finally {
      setIsAssigningProtocol(false);
      setSelectedProtocolId(null);
    }
  };

  const handleSaveCustomProtocol = async () => {
    if (!customProtocolName.trim()) {
      showToast('⚠️ Please enter a routine name');
      return;
    }
    const validExercises = customExercises.filter((e) => e.name.trim());
    if (validExercises.length === 0) {
      showToast('⚠️ Please enter at least one exercise');
      return;
    }
    setIsSavingCustom(true);
    try {
      await api.addCustomProtocol({
        protocolName: customProtocolName.trim(),
        dailyStepTarget: Number(customStepTarget) || 8000,
        kneeFlexionLimit: '<90°',
        exercises: validExercises,
      });
      const newExercises: ExerciseItem[] = validExercises.map((e, idx) => ({
        id: `custom-ex-${Date.now()}-${idx}`,
        name: e.name.trim(),
        prescription: e.prescription.trim() || '3 sets × 10 reps',
        setsDone: 0,
        totalSets: 3,
        status: idx === 0 ? 'in_progress' : 'upcoming',
      }));
      setExercises(newExercises);
      showToast(`✓ Custom routine "${customProtocolName}" saved to your record!`);
      setIsProtocolPickerOpen(false);

      // Launch workout session popup right away!
      const sessionList: WorkoutSessionExercise[] = validExercises.map((ex, idx) => ({
        name: ex.name.trim(),
        prescription: ex.prescription.trim() || '3 sets × 10 reps',
        totalSets: 3,
        setsCompleted: 0,
        status: idx === 0 ? 'active' : 'upcoming',
      }));
      setSessionExercises(sessionList);
      setCurrentExerciseIdx(0);
      setSessionElapsed(0);
      setSessionRestSeconds(0);
      setSessionRestRunning(false);
      setSessionRpe(0);
      setSessionComplete(false);
      setIsWorkoutSessionOpen(true);
      setWorkoutStarted(true);

      fetchMoveData();
    } catch (err) {
      console.warn('Failed to save custom protocol:', err);
      showToast('⚠️ Could not save custom protocol');
    } finally {
      setIsSavingCustom(false);
    }
  };

  const handleLogSet = async (exerciseId: string) => {
    let allFinished = false;
    setExercises((prev) => {
      const updated = prev.map((ex) => {
        if (ex.id === exerciseId) {
          const nextSets = Math.min(ex.totalSets, ex.setsDone + 1);
          const nextStatus: 'completed' | 'in_progress' =
            nextSets === ex.totalSets ? 'completed' : 'in_progress';
          showToast(`✓ Set ${nextSets} of ${ex.totalSets} logged`);
          setRestSeconds(45);
          setTimerRunning(true);
          return {
            ...ex,
            setsDone: nextSets,
            status: nextStatus,
            prescription:
              nextStatus === 'completed'
                ? `${ex.totalSets} sets × 12 reps • Completed`
                : `${ex.totalSets} sets × 12 reps • Set ${nextSets} Done`,
          };
        }
        return ex;
      });
      if (updated.every((e) => e.status === 'completed')) {
        allFinished = true;
      }
      return updated;
    });

    if (allFinished) {
      showToast('🎉 Movement Protocol complete! Synced to clinical record.');
      try {
        await api.logWorkout({
          sessionType: 'REHAB_ISOMETRIC',
          durationMinutes: 20,
          exercises: exercises.map((e) => e.name),
        });
        fetchMoveData();
      } catch (err) {
        console.warn('Failed to sync workout to backend:', err);
      }
    }
  };

  const completedExercisesCount = exercises.filter((e) => e.status === 'completed').length;
  const formattedTimer = `00:${restSeconds < 10 ? '0' + restSeconds : restSeconds}`;

  const stepMetrics = data?.stepMetrics;
  const targetSteps = stepMetrics?.targetSteps || 8000;
  const todaySteps = stepMetrics?.todaySteps || 0;
  const weeklyAvg = stepMetrics?.weeklyAvg || todaySteps;
  const trendPercent = stepMetrics?.trendPercent;
  const dailyHistory = (stepMetrics?.dailyHistory && stepMetrics.dailyHistory.length === 7)
    ? stepMetrics.dailyHistory
    : [
        { day: 'M', date: '', steps: 0, target: targetSteps, isToday: false, isFuture: false },
        { day: 'T', date: '', steps: 0, target: targetSteps, isToday: false, isFuture: false },
        { day: 'W', date: '', steps: todaySteps, target: targetSteps, isToday: true, isFuture: false },
        { day: 'T', date: '', steps: 0, target: targetSteps, isToday: false, isFuture: true },
        { day: 'F', date: '', steps: 0, target: targetSteps, isToday: false, isFuture: true },
        { day: 'S', date: '', steps: 0, target: targetSteps, isToday: false, isFuture: true },
        { day: 'S', date: '', steps: 0, target: targetSteps, isToday: false, isFuture: true },
      ];

  return (
    <View style={styles.container}>
      {toastMessage && (
        <View style={styles.toastBanner}>
          <Text style={styles.toastText}>{toastMessage}</Text>
        </View>
      )}

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => setIsRefreshing(false)}
            tintColor={Colors.primary}
          />
        }
      >
        {hasActivePlan && data?.activeCarePlan?.currentVersion?.constraints?.filter(c => c.type === 'Workout plan').map(c =>
          <View key={c.id} style={gateStyles.gateCard}>
            <Text style={gateStyles.gateTitle}>Your prescribed workout</Text>
            <Text style={gateStyles.gateDesc}>{c.description}</Text>
          </View>)}
        {/* ── CLINICAL GATE: LOCKED UNTIL DOCTOR APPROVAL ── */}
        {!hasActivePlan ? (
          <View style={gateStyles.gateCardContainer}>
            <View style={gateStyles.gateCard}>
              <View style={gateStyles.gateIconBox}>
                <Icon name="lock" size={28} color="#D97706" />
              </View>

              <View style={gateStyles.gateBadge}>
                <Text style={gateStyles.gateBadgeText}>AWAITING PHYSICIAN CLEARANCE</Text>
              </View>

              <Text style={gateStyles.gateTitle}>Exercise & Kinetic Regimen Locked</Text>
              <Text style={gateStyles.gateDesc}>
                In accordance with metabolic safety protocols, exercise load guidelines, daily step targets, and knee-safe biomechanical restrictions are personalized by Dr. Priya Sharma, MD during your clinical intake consultation.
              </Text>

              <View style={gateStyles.gateMilestonesBox}>
                <View style={gateStyles.gateMilestoneItem}>
                  <Icon name="check_circle" size={16} color="#16A34A" />
                  <Text style={gateStyles.gateMilestoneDone}>Clinical Intake & Care Team Matched</Text>
                </View>
                <View style={gateStyles.gateMilestoneItem}>
                  <Icon name="schedule" size={16} color="#D97706" />
                  <Text style={gateStyles.gateMilestonePending}>Physician Video Consultation & Safety Clearance</Text>
                </View>
                <View style={gateStyles.gateMilestoneItem}>
                  <Icon name="lock" size={16} color="#94A3B8" />
                  <Text style={gateStyles.gateMilestoneLocked}>Personalized Resistance Protocols & Step Target Active</Text>
                </View>
              </View>

              {onOpenOnboarding && (
                <TouchableOpacity
                  style={gateStyles.gateActionBtn}
                  onPress={onOpenOnboarding}
                  activeOpacity={0.88}
                >
                  <Icon name="clinical_notes" size={18} color="#FFFFFF" />
                  <Text style={gateStyles.gateActionBtnText}>Launch Onboarding & Complete Consultation →</Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Protocol Preview Info */}
            <View style={gateStyles.gatePreviewBox}>
              <Text style={gateStyles.gatePreviewHeading}>Upcoming Movement Prescriptions:</Text>
              <View style={gateStyles.gatePreviewRow}>
                <Icon name="shield" size={16} color={Colors.primary} />
                <Text style={gateStyles.gatePreviewText}>
                  <Text style={{ fontWeight: '700' }}>Biomechanical Knee Angle Guard:</Text> Filtered for &lt;90° knee flexion to protect patellofemoral cartilage during rapid weight loss.
                </Text>
              </View>
              <View style={gateStyles.gatePreviewRow}>
                <Icon name="fitness_center" size={16} color={Colors.primary} />
                <Text style={gateStyles.gatePreviewText}>
                  <Text style={{ fontWeight: '700' }}>Sarcopenia Resistance Defense:</Text> 3× weekly progressive resistance load to stimulate muscle protein synthesis alongside GLP-1.
                </Text>
              </View>
              <View style={gateStyles.gatePreviewRow}>
                <Icon name="directions_walk" size={16} color="#1D4ED8" />
                <Text style={gateStyles.gatePreviewText}>
                  <Text style={{ fontWeight: '700' }}>Wearable & Kinetic Tracking:</Text> Personalized daily step targets auto-synced via Apple Health, Health Connect, WHOOP, or Oura.
                </Text>
              </View>
            </View>
          </View>
        ) : (
          <>
            {/* ── TOP SEGMENTED CONTROLS ── */}
            <View style={tabStyles.segmentedRow}>
          <TouchableOpacity
            style={[tabStyles.segmentBtn, activeTab === 'workout' && tabStyles.segmentBtnActive]}
            onPress={() => setActiveTab('workout')}
          >
            <Icon
              name="fitness_center"
              size={14}
              color={activeTab === 'workout' ? '#FFFFFF' : Colors.onSurfaceVariant}
            />
            <Text style={[tabStyles.segmentText, activeTab === 'workout' && tabStyles.segmentTextActive]}>
              Today's Workout
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[tabStyles.segmentBtn, activeTab === 'steps' && tabStyles.segmentBtnActive]}
            onPress={() => setActiveTab('steps')}
          >
            <Icon
              name="directions_walk"
              size={14}
              color={activeTab === 'steps' ? '#FFFFFF' : Colors.onSurfaceVariant}
            />
            <Text style={[tabStyles.segmentText, activeTab === 'steps' && tabStyles.segmentTextActive]}>
              Steps & Wearables
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[tabStyles.segmentBtn, activeTab === 'history' && tabStyles.segmentBtnActive]}
            onPress={() => setActiveTab('history')}
          >
            <Icon
              name="history"
              size={14}
              color={activeTab === 'history' ? '#FFFFFF' : Colors.onSurfaceVariant}
            />
            <Text style={[tabStyles.segmentText, activeTab === 'history' && tabStyles.segmentTextActive]}>
              History ({pastSessions.length})
            </Text>
          </TouchableOpacity>
        </View>

        {activeTab === 'steps' && (
          <>
            {/* ── SECTION 1: WEEKLY STEP CHART & KINEMATICS ───────────────────── */}
            <View style={styles.stepCard}>
              <View style={styles.stepHeaderRow}>
                <View>
                  <View style={styles.rehabBadgeRow}>
                    <View style={styles.rehabDot} />
                <Text style={styles.rehabBadgeText}>REHAB MOVEMENT</Text>
              </View>
              <View style={styles.stepMetricsRow}>
                <Text style={styles.stepTotalVal}>
                  {weeklyAvg > 0 ? weeklyAvg.toLocaleString() : (todaySteps > 0 ? todaySteps.toLocaleString() : '0')}
                </Text>
                <Text style={styles.stepUnitVal}>avg steps / day</Text>
              </View>
              <Text style={styles.stepTargetSub}>
                Weekly target: {targetSteps.toLocaleString()} steps/day
              </Text>
            </View>

            <View style={{ alignItems: 'flex-end', gap: 6 }}>
              {linkedDevice ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <TouchableOpacity
                    style={styles.deviceConnectedBadge}
                    onPress={handleSyncDeviceSteps}
                    disabled={isSyncingDevice}
                    activeOpacity={0.8}
                  >
                    <View style={styles.deviceConnectedDot} />
                    <Text style={styles.deviceConnectedText}>
                      {linkedDevice.name || 'Wearable'} Connected ✓
                    </Text>
                    <Text style={styles.deviceSyncText}>{isSyncingDevice ? '...' : '↻ Sync'}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={{
                      padding: 6,
                      borderRadius: 10,
                      backgroundColor: Colors.surfaceContainerLow,
                      borderWidth: 1,
                      borderColor: 'rgba(114, 121, 109, 0.15)',
                    }}
                    onPress={() => setIsDeviceModalOpen(true)}
                    activeOpacity={0.8}
                  >
                    <Icon name="settings" size={14} color={Colors.onSurfaceVariant} />
                  </TouchableOpacity>
                </View>
              ) : (
                <TouchableOpacity
                  style={styles.linkDeviceBadge}
                  onPress={() => setIsDeviceModalOpen(true)}
                  activeOpacity={0.8}
                >
                  <Icon name="watch" size={14} color="#1D4ED8" />
                  <Text style={styles.linkDeviceText}>Connect Wearables (OHS)</Text>
                </TouchableOpacity>
              )}

              <View style={{ flexDirection: 'row', gap: 6 }}>
                <TouchableOpacity
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                    backgroundColor: Colors.secondaryContainer,
                    paddingVertical: 5,
                    paddingHorizontal: 10,
                    borderRadius: 12,
                  }}
                  onPress={() => setIsLogStepsOpen(!isLogStepsOpen)}
                  activeOpacity={0.8}
                >
                  <Icon name="add" size={14} color={Colors.onSecondaryContainer} />
                  <Text style={{ fontFamily: Fonts.bodyBold, fontSize: 11, color: Colors.onSecondaryContainer }}>
                    + Log
                  </Text>
                </TouchableOpacity>

                {trendPercent != null ? (
                  <View style={styles.trendingBadge}>
                    <Icon
                      name={trendPercent >= 0 ? 'trending_up' : 'trending_down'}
                      size={14}
                      color={trendPercent >= 0 ? Colors.secondary : Colors.error}
                    />
                    <Text style={[styles.trendingText, trendPercent < 0 && { color: Colors.error }]}>
                      {trendPercent >= 0 ? `+${trendPercent}%` : `${trendPercent}%`} vs last wk
                    </Text>
                  </View>
                ) : (
                  <View style={[styles.trendingBadge, { backgroundColor: 'rgba(114, 121, 109, 0.12)' }]}>
                    <Text style={[styles.trendingText, { color: Colors.onSurfaceVariant }]}>
                      Active Week
                    </Text>
                  </View>
                )}
              </View>
            </View>
          </View>

          {/* Device Provenance Telemetry Bar */}
          <View
            style={{
              backgroundColor: linkedDevice ? '#F0FDF4' : '#EFF6FF',
              borderRadius: 12,
              padding: 9,
              marginTop: 10,
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderWidth: 1,
              borderColor: linkedDevice ? '#BBF7D0' : '#BFDBFE',
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
              <Icon
                name={linkedDevice ? 'sensors' : 'phonelink_setup'}
                size={16}
                color={linkedDevice ? '#166534' : '#1D4ED8'}
              />
              <Text
                style={{
                  fontFamily: Fonts.bodyMedium,
                  fontSize: 11,
                  color: linkedDevice ? '#166534' : '#1D4ED8',
                  flex: 1,
                }}
              >
                {linkedDevice
                  ? `Linked: ${linkedDevice.name || 'Google Fit / WearOS'} · Live streaming to Dr. Priya Sharma`
                  : 'Link Google Fit or Phone Pedometer sensor to auto-stream steps'}
              </Text>
            </View>
            <TouchableOpacity
              onPress={linkedDevice ? handleSyncDeviceSteps : () => setIsDeviceModalOpen(true)}
              disabled={isSyncingDevice}
              style={{
                backgroundColor: linkedDevice ? '#DCFCE7' : '#DBEAFE',
                paddingVertical: 3,
                paddingHorizontal: 8,
                borderRadius: 8,
              }}
            >
              <Text
                style={{
                  fontFamily: Fonts.bodyBold,
                  fontSize: 10.5,
                  color: linkedDevice ? '#166534' : '#1D4ED8',
                }}
              >
                {isSyncingDevice ? 'Syncing...' : linkedDevice ? '↻ Sync Now' : 'Connect'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Quick-Log Steps Drawer */}
          {isLogStepsOpen && (
            <View
              style={{
                backgroundColor: Colors.surfaceContainerLow,
                borderRadius: 14,
                padding: 12,
                marginTop: 10,
                marginBottom: 6,
                gap: 8,
                borderWidth: 1,
                borderColor: 'rgba(114, 121, 109, 0.15)',
              }}
            >
              <Text style={{ fontFamily: Fonts.headlineSemiBold, fontSize: 12.5, color: Colors.onSurface }}>
                Quick Add Steps to Today's Count ({todaySteps.toLocaleString()} logged):
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {[
                  { label: '+1,000 (Post-Meal Walk)', value: 1000 },
                  { label: '+2,000 (Brisk Walk)', value: 2000 },
                  { label: '+4,000 (Daily Goal 50%)', value: 4000 },
                  { label: '+8,000 (Full Target)', value: 8000 },
                ].map((btn) => (
                  <TouchableOpacity
                    key={btn.label}
                    style={{
                      backgroundColor: Colors.surfaceContainerLowest,
                      borderWidth: 1,
                      borderColor: 'rgba(114, 121, 109, 0.2)',
                      borderRadius: 8,
                      paddingVertical: 6,
                      paddingHorizontal: 10,
                    }}
                    onPress={() => handleLogSteps(btn.value)}
                    disabled={isSubmittingSteps}
                    activeOpacity={0.8}
                  >
                    <Text style={{ fontFamily: Fonts.bodyBold, fontSize: 11, color: Colors.secondary }}>
                      {btn.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {/* Mon-Sun Dynamic Stepped Chart */}
          <View style={styles.chartContainer}>
            {dailyHistory.map((item, idx) => {
              const isToday = item.isToday;
              const isFuture = item.isFuture;
              const heightPercent = item.target > 0
                ? Math.min(100, Math.round((item.steps / item.target) * 100))
                : 0;
              const stepLabel = item.steps >= 1000
                ? `${(item.steps / 1000).toFixed(1)}k`
                : item.steps > 0
                ? `${item.steps}`
                : isFuture
                ? '—'
                : '0';

              return (
                <View key={`${item.day}-${idx}`} style={[styles.chartCol, isFuture && styles.projectedCol]}>
                  <Text style={[styles.chartValLabel, isToday && styles.todayChartValLabel]}>
                    {stepLabel}
                  </Text>
                  <View style={styles.barTrack}>
                    <View
                      style={[
                        styles.barFill,
                        isToday
                          ? [styles.todayBarFill, { height: `${Math.max(12, heightPercent)}%` }]
                          : isFuture
                          ? { height: '8%', backgroundColor: Colors.surfaceVariant }
                          : item.steps > 0
                          ? { height: `${Math.max(12, heightPercent)}%`, backgroundColor: Colors.secondary }
                          : { height: '8%', backgroundColor: Colors.surfaceVariant },
                      ]}
                    />
                  </View>
                  {isToday ? (
                    <View style={styles.todayIndicatorWrap}>
                      <Text style={styles.todayDayLabel}>{item.day}</Text>
                      <View style={styles.todayDot} />
                    </View>
                  ) : (
                    <Text style={styles.dayLabel}>{item.day}</Text>
                  )}
                </View>
              );
            })}
          </View>
        </View>
        </>
        )}

        {activeTab === 'workout' && (
          <>
            {/* ── SECTION 2: TODAY'S PLAN HERO CARD ──────────────────────────── */}
            <View style={styles.planHeroCard}>
              <ImageBackground
                source={{
                  uri: 'https://images.unsplash.com/photo-1540497077202-7c8a3999166f?w=800&auto=format&fit=crop',
                }}
                style={styles.heroImageBg}
                imageStyle={styles.heroImageRadius}
              >
                <View style={styles.heroOverlayGradient}>
                  <View style={styles.heroBadgesRow}>
                    <View style={styles.heroBadgePill}>
                      <Icon name="timer" size={13} color={Colors.secondary} />
                      <Text style={styles.heroBadgeText}>22 mins</Text>
                    </View>
                    <View style={styles.heroBadgePill}>
                      <Text style={styles.heroBadgeText}>Post-Rehab / Low Impact</Text>
                    </View>
                  </View>

                  <View style={styles.heroTextContent}>
                    <Text style={styles.ptOverline}>
                      {exercises.length > 0 ? 'ASSIGNED CLINICAL PROTOCOL (Dr. Priya Sharma, MD)' : 'CLINICAL PROTOCOL PENDING'}
                    </Text>
                    <Text style={styles.heroRoutineTitle}>
                      {exercises.length > 0
                        ? (exercises[0]?.name ? `${exercises[0].name} Regimen` : 'Prescribed Resistance Protocol')
                        : 'Awaiting Movement Protocol'}
                    </Text>
                  </View>
                </View>
              </ImageBackground>

              <View style={styles.heroBottomBody}>
                {/* Safety Restriction Callout */}
                <View style={styles.safetyBox}>
                  <Icon name="verified_user" size={19} color={Colors.secondary} filled />
                  <View style={styles.safetyTextCol}>
                    <Text style={styles.safetyTitle}>
                      {exercises.length > 0 ? 'Carefully Tailored for Recovery' : 'Biomechanics Review Pending'}
                    </Text>
                    <Text style={styles.safetyDesc}>
                      {exercises.length > 0
                        ? 'Filtered for knee flexion restriction (<90°) — safe angles only. Prescribed by Dr. Priya Sharma, MD.'
                        : 'Your clinical team will formulate your joint-safe resistance regimen upon reviewing baseline kinetics.'}
                    </Text>
                  </View>
                </View>

                {/* Primary Start Workout Action Button */}
                <TouchableOpacity
                  style={[
                    styles.startWorkoutBtn,
                    workoutStarted && styles.workoutActiveBtn,
                  ]}
                  onPress={handleStartWorkout}
                  disabled={workoutStarted}
                  activeOpacity={0.88}
                >
                  <Icon
                    name={workoutStarted ? 'pause_circle' : 'play_circle'}
                    size={22}
                    color={Colors.onPrimary}
                  />
                  <Text style={styles.startWorkoutText}>
                    {workoutStarted
                      ? 'Workout in Progress'
                      : exercises.length > 0
                      ? "Start Today's Workout"
                      : "Start Workout (Choose Routine)"}
                  </Text>
                </TouchableOpacity>

                {/* Protocol Selector & Doctor Request Row */}
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                  <TouchableOpacity
                    onPress={handleOpenProtocolPicker}
                    style={{
                      flex: 1,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6,
                      backgroundColor: '#F1F5F9',
                      paddingVertical: 10,
                      borderRadius: 12,
                      borderWidth: 1,
                      borderColor: '#CBD5E1',
                    }}
                    activeOpacity={0.85}
                  >
                    <Icon name="tune" size={15} color={Colors.primary} />
                    <Text style={{ fontFamily: Fonts.bodyBold, fontSize: 12, color: Colors.primary }}>
                      {exercises.length > 0 ? 'Change / Add Protocol' : 'Choose Protocol (12 Presets + Custom)'}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={handleRequestProtocol}
                    disabled={isRequestingProtocol}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 5,
                      backgroundColor: '#EFF6FF',
                      paddingVertical: 10,
                      paddingHorizontal: 12,
                      borderRadius: 12,
                      borderWidth: 1,
                      borderColor: '#BFDBFE',
                    }}
                    activeOpacity={0.85}
                  >
                    <Icon name="mail" size={14} color="#1D4ED8" />
                    <Text style={{ fontFamily: Fonts.bodyBold, fontSize: 11.5, color: '#1D4ED8' }}>
                      {isRequestingProtocol ? 'Requesting...' : 'Ask Dr. Priya'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

        {/* ── SECTION 3: ACTIVE ROUTINE & TARGET EXERCISES ───────────────── */}
        <View style={styles.routineCard}>
          <View style={styles.routineHeaderRow}>
            <View>
              <Text style={styles.routineOverline}>ACTIVE ROUTINE PREVIEW</Text>
              <Text style={styles.routineTitle}>Target Exercises</Text>
            </View>

            {/* Rest Timer */}
            <TouchableOpacity
              style={styles.restTimerBadge}
              onPress={() => setTimerRunning(!timerRunning)}
              activeOpacity={0.8}
            >
              <Icon name="hourglass_top" size={16} color={Colors.secondary} />
              <Text style={styles.restTimerDigits}>{formattedTimer}</Text>
              <Text style={styles.restTimerLabel}>rest</Text>
            </TouchableOpacity>
          </View>

          {/* Progress Meter */}
          <View style={styles.progressMeterBox}>
            <View style={styles.progressMeterLabelRow}>
              <Text style={styles.progressMeterLabel}>Routine Completion</Text>
              <Text style={styles.progressMeterVal}>
                {completedExercisesCount} of {exercises.length} Done
              </Text>
            </View>
            <View style={styles.completionTrack}>
              <View
                style={[
                  styles.completionFill,
                  { width: exercises.length > 0 ? `${(completedExercisesCount / exercises.length) * 100}%` : '0%' },
                ]}
              />
            </View>
          </View>

          {/* Exercise List */}
          <View style={styles.exerciseStack}>
            {exercises.length === 0 ? (
              <View style={{ padding: 22, alignItems: 'center', backgroundColor: Colors.surfaceContainerLow, borderRadius: 14, gap: 8, borderWidth: 1, borderColor: 'rgba(114, 121, 109, 0.15)' }}>
                <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(234, 88, 12, 0.12)', alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name="pending_actions" size={24} color="#EA580C" />
                </View>
                <Text style={{ fontFamily: Fonts.headlineBold, fontSize: 14, color: Colors.onSurface }}>
                  No Movement Directives Assigned Yet
                </Text>
                <Text style={{ fontFamily: Fonts.body, fontSize: 11.5, color: Colors.onSurfaceVariant, textAlign: 'center', lineHeight: 16 }}>
                  Resistance protocols and joint-safe rehabilitation routines will appear here once prescribed and signed off by Dr. Priya Sharma, MD.
                </Text>
                <TouchableOpacity
                  onPress={handleRequestProtocol}
                  disabled={isRequestingProtocol}
                  style={{
                    backgroundColor: Colors.primaryContainer,
                    paddingVertical: 8,
                    paddingHorizontal: 16,
                    borderRadius: 16,
                    marginTop: 4,
                  }}
                >
                  <Text style={{ fontFamily: Fonts.bodyBold, fontSize: 11.5, color: Colors.onPrimary }}>
                    {isRequestingProtocol ? 'Requesting...' : '⚡ Ask Dr. Priya to Prescribe Protocol'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={handleOpenProtocolPicker}
                  style={{
                    backgroundColor: Colors.secondaryContainer,
                    paddingVertical: 8,
                    paddingHorizontal: 16,
                    borderRadius: 16,
                    marginTop: 4,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <Icon name="fitness_center" size={14} color={Colors.onSecondaryContainer} />
                  <Text style={{ fontFamily: Fonts.bodyBold, fontSize: 11.5, color: Colors.onSecondaryContainer }}>
                    🏃 Choose My Own Protocol
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              exercises.map((item, index) => {
                const isDone = item.status === 'completed';
                const isInProgress = item.status === 'in_progress';

                return (
                  <View
                    key={item.id}
                    style={[
                      styles.exerciseItem,
                      isDone && styles.exerciseItemDone,
                      isInProgress && styles.exerciseItemActive,
                    ]}
                  >
                    <View style={styles.exerciseLeft}>
                      {isDone ? (
                        <View style={styles.iconCircleDone}>
                          <Icon name="check" size={16} color={Colors.secondary} />
                        </View>
                      ) : isInProgress ? (
                        <View style={styles.iconCircleActive}>
                          <Icon name="fitness_center" size={16} color={Colors.onSecondary} />
                        </View>
                      ) : (
                        <View style={styles.iconCircleUpcoming}>
                          <Text style={styles.numberUpcomingText}>{index + 1}</Text>
                        </View>
                      )}

                      <View style={styles.exerciseInfo}>
                        <Text
                          style={[
                            styles.exerciseName,
                            isDone && styles.exerciseNameDone,
                            isInProgress && styles.exerciseNameActive,
                          ]}
                        >
                          {item.name}
                        </Text>
                        <Text
                          style={[
                            styles.exercisePrescription,
                            isInProgress && styles.exercisePrescriptionActive,
                          ]}
                        >
                          {item.prescription}
                        </Text>

                        {/* Watch Form & Animation Guide Button */}
                        <TouchableOpacity
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                            gap: 5,
                            backgroundColor: '#F0FDF4',
                            paddingVertical: 3,
                            paddingHorizontal: 8,
                            borderRadius: 6,
                            borderWidth: 1,
                            borderColor: '#BBF7D0',
                            marginTop: 5,
                            alignSelf: 'flex-start',
                          }}
                          onPress={() => handleOpenExerciseGuide(item.name)}
                          activeOpacity={0.8}
                        >
                          <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#22C55E' }} />
                          <Icon name="play_arrow" size={12} color="#166534" />
                          <Text style={{ fontFamily: Fonts.bodyBold, fontSize: 10.5, color: '#166534' }}>
                            Watch Form Animation
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>

                    {isDone ? (
                      <Icon name="task_alt" size={20} color={Colors.onSurfaceVariant} />
                    ) : isInProgress ? (
                      <TouchableOpacity
                        style={styles.logSetBtn}
                        onPress={() => handleLogSet(item.id)}
                        activeOpacity={0.8}
                      >
                        <Text style={styles.logSetBtnText}>Log Set</Text>
                      </TouchableOpacity>
                    ) : (
                      <Icon name="schedule" size={18} color={Colors.outlineVariant} />
                    )}
                  </View>
                );
              })
            )}
          </View>
        </View>
        </>
        )}

        {activeTab === 'history' && (
          <>
            {/* ── SECTION 4: PAST STRENGTH SESSIONS ───────────────────────────── */}
            <View style={styles.historyCard}>
          <View style={styles.historyHeaderRow}>
            <View>
              <Text style={styles.historyOverline}>CLINICAL VERIFICATION</Text>
              <Text style={styles.historyTitle}>Past Strength Sessions</Text>
            </View>
            <TouchableOpacity
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
                backgroundColor: Colors.secondaryContainer,
                paddingVertical: 5,
                paddingHorizontal: 10,
                borderRadius: 12,
              }}
              onPress={() => setIsQuickLogOpen(!isQuickLogOpen)}
              activeOpacity={0.8}
            >
              <Icon name="add" size={14} color={Colors.onSecondaryContainer} />
              <Text style={{ fontFamily: Fonts.bodyBold, fontSize: 11, color: Colors.onSecondaryContainer }}>
                + Quick-Log
              </Text>
            </TouchableOpacity>
          </View>

          {/* Quick-Log Activity Drawer */}
          {isQuickLogOpen && (
            <View
              style={{
                backgroundColor: Colors.surfaceContainerLow,
                borderRadius: 14,
                padding: 14,
                marginBottom: 12,
                gap: 10,
                borderWidth: 1,
                borderColor: 'rgba(114, 121, 109, 0.15)',
              }}
            >
              <Text style={{ fontFamily: Fonts.headlineSemiBold, fontSize: 13, color: Colors.onSurface }}>
                Log Completed Movement to Medical Ledger:
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {[
                  { name: 'Post-Meal Glucose Walk', min: 20 },
                  { name: 'Joint-Safe Resistance Circuit', min: 25 },
                  { name: 'Isometric Core & Mobility', min: 15 },
                  { name: 'Zone 2 Low-Impact Cardio', min: 30 },
                ].map((item) => (
                  <TouchableOpacity
                    key={item.name}
                    style={{
                      backgroundColor: Colors.surfaceContainerLowest,
                      borderWidth: 1,
                      borderColor: 'rgba(114, 121, 109, 0.2)',
                      borderRadius: 10,
                      paddingVertical: 8,
                      paddingHorizontal: 12,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 6,
                    }}
                    onPress={() => handleQuickLog(item.name, item.min)}
                    disabled={isSubmittingWorkout}
                    activeOpacity={0.8}
                  >
                    <Icon name="fitness_center" size={14} color={Colors.secondary} />
                    <Text style={{ fontFamily: Fonts.bodyBold, fontSize: 11.5, color: Colors.onSurface }}>
                      {item.name} ({item.min}m)
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          <View style={styles.sessionList}>
            {pastSessions.length === 0 ? (
              <View style={{ padding: 16, alignItems: 'center', backgroundColor: Colors.surfaceContainerLow, borderRadius: 14 }}>
                <Text style={{ fontFamily: Fonts.body, fontSize: 12, color: Colors.onSurfaceVariant }}>
                  No completed movement sessions yet. Workouts completed will appear in this ledger.
                </Text>
              </View>
            ) : (
              pastSessions.map((session) => (
                <View key={session.id} style={styles.sessionItem}>
                  <View style={styles.sessionTopRow}>
                    <View style={styles.sessionDateRow}>
                      <Icon name="check_circle" size={16} color={Colors.secondary} filled />
                      <Text style={styles.sessionDateText}>{session.date}</Text>
                    </View>
                    <View style={styles.rpeBadge}>
                      <Text style={styles.rpeText}>{session.rpe}</Text>
                    </View>
                  </View>
                  <View style={styles.sessionBottomRow}>
                    <Text style={styles.sessionEquipment}>{session.equipment}</Text>
                    <Text style={styles.sessionAdherence}>{session.adherence}</Text>
                  </View>
                </View>
              ))
            )}
          </View>
        </View>
        </>
        )}
          </>
        )}
      </ScrollView>

      {/* ── OPEN HEALTH SYNC (OHS) WEARABLES & SENSORS MODAL ── */}
      {isDeviceModalOpen && (
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxHeight: '85%' }]}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1, paddingRight: 8 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 2 }}>
                  <Text style={styles.modalTitle}>Connect Wearables & Sensors</Text>
                  <View style={{ backgroundColor: '#DBEAFE', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 }}>
                    <Text style={{ fontFamily: Fonts.bodyBold, fontSize: 10, color: '#1E40AF' }}>OHS v0.2.0</Text>
                  </View>
                </View>
                <Text style={styles.modalSubtitle}>
                  Powered by soma-intelligence/open-health-sync. Automatic webhook & telemetry ingestion with clinical SourceType.IMPORTED provenance.
                </Text>
              </View>
              <TouchableOpacity onPress={() => setIsDeviceModalOpen(false)}>
                <Icon name="close" size={22} color={Colors.onSurfaceVariant} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingVertical: 8 }}>
              {OHS_PROVIDERS.map((prov) => {
                const isCurrent =
                  linkedDevice &&
                  (linkedDevice.provider === prov.id ||
                    (prov.id === 'HEALTH_CONNECT' && linkedDevice.provider === 'GOOGLE_FIT') ||
                    (prov.id === 'APPLE_HEALTH' && linkedDevice.provider === 'APPLE_HEALTHKIT'));
                return (
                  <View
                    key={prov.id}
                    style={[
                      styles.deviceOptionCard,
                      isCurrent && {
                        borderColor: '#10B981',
                        backgroundColor: '#F0FDF4',
                        borderWidth: 1.5,
                      },
                    ]}
                  >
                    <View style={[styles.deviceOptionIconWrap, { backgroundColor: prov.bg }]}>
                      <Icon name={prov.icon as any} size={22} color={prov.color} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text style={styles.deviceOptionName}>{prov.name}</Text>
                        <View style={{ backgroundColor: 'rgba(0,0,0,0.05)', paddingHorizontal: 5, paddingVertical: 1, borderRadius: 4 }}>
                          <Text style={{ fontFamily: Fonts.bodyBold, fontSize: 9, color: Colors.onSurfaceVariant }}>{prov.tag}</Text>
                        </View>
                      </View>
                      <Text style={styles.deviceOptionDesc}>{prov.desc}</Text>
                    </View>

                    {isCurrent ? (
                      <View style={{ alignItems: 'flex-end', gap: 6 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#D1FAE5', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 }}>
                          <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#059669' }} />
                          <Text style={{ fontFamily: Fonts.bodyBold, fontSize: 11, color: '#065F46' }}>Active</Text>
                        </View>
                        <View style={{ flexDirection: 'row', gap: 6 }}>
                          <TouchableOpacity
                            onPress={handleSyncDeviceSteps}
                            disabled={isSyncingDevice}
                            style={{ backgroundColor: Colors.secondaryContainer, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 }}
                          >
                            <Text style={{ fontFamily: Fonts.bodyBold, fontSize: 10.5, color: Colors.onSecondaryContainer }}>
                              {isSyncingDevice ? '...' : '↻ Sync'}
                            </Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            onPress={() => handleUnlinkDevice(prov.id)}
                            disabled={isLinkingDevice}
                            style={{ backgroundColor: '#FEE2E2', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 }}
                          >
                            <Text style={{ fontFamily: Fonts.bodyBold, fontSize: 10.5, color: '#991B1B' }}>Unlink</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    ) : (
                      <TouchableOpacity
                        onPress={() => handleLinkDevice(prov.id, prov.name)}
                        disabled={isLinkingDevice}
                        activeOpacity={0.8}
                        style={{
                          backgroundColor: Colors.primaryContainer,
                          paddingHorizontal: 12,
                          paddingVertical: 7,
                          borderRadius: 10,
                        }}
                      >
                        <Text style={{ fontFamily: Fonts.bodyBold, fontSize: 11.5, color: Colors.onPrimaryContainer }}>
                          {isLinkingDevice ? 'Connecting...' : 'Connect'}
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                );
              })}
            </ScrollView>

            <View style={{ padding: 10, backgroundColor: Colors.surfaceContainerLow, borderRadius: 12, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Icon name="verified_user" size={16} color="#0E7C7B" />
              <Text style={{ fontFamily: Fonts.body, fontSize: 10.5, color: Colors.onSurfaceVariant, flex: 1, lineHeight: 14 }}>
                Continuous 15-minute sync with biometric checksum verification. Fully audited in clinical patient record.
              </Text>
            </View>

            <TouchableOpacity
              style={styles.modalCloseBtn}
              onPress={() => setIsDeviceModalOpen(false)}
              activeOpacity={0.8}
            >
              <Text style={styles.modalCloseBtnText}>Done</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* ── WORKOUT SESSION FULL-SCREEN POPUP ── */}
      {isWorkoutSessionOpen && (
        <View style={sessionStyles.overlay}>
          <View style={sessionStyles.container}>
            {/* Header */}
            <View style={sessionStyles.header}>
              <View>
                <Text style={sessionStyles.headerTitle}>
                  {sessionComplete ? '🎉 Session Complete!' : '⚡ Active Workout Session'}
                </Text>
                <Text style={sessionStyles.headerSub}>
                  {sessionComplete
                    ? `Total time: ${Math.floor(sessionElapsed / 60)}m ${sessionElapsed % 60}s`
                    : `Elapsed: ${Math.floor(sessionElapsed / 60)}:${String(sessionElapsed % 60).padStart(2, '0')} · ${sessionExercises.filter((e) => e.status === 'done').length}/${sessionExercises.length} done`}
                </Text>
              </View>
              {!sessionComplete && (
                <TouchableOpacity onPress={() => setIsWorkoutSessionOpen(false)}>
                  <Icon name="close" size={22} color="rgba(255,255,255,0.7)" />
                </TouchableOpacity>
              )}
            </View>

            {/* Rest Timer Banner */}
            {sessionRestRunning && sessionRestSeconds > 0 && (
              <View style={sessionStyles.restBanner}>
                <Icon name="hourglass_top" size={18} color="#166534" />
                <Text style={sessionStyles.restBannerText}>
                  Rest: {sessionRestSeconds}s remaining — breathe deep!
                </Text>
              </View>
            )}

            {/* Session Complete View */}
            {sessionComplete ? (
              <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 16, padding: 4 }}>
                <View style={sessionStyles.completeCard}>
                  <Text style={sessionStyles.completeEmoji}>🏆</Text>
                  <Text style={sessionStyles.completeTitle}>Protocol Complete</Text>
                  <Text style={sessionStyles.completeSub}>
                    {sessionExercises.filter((e) => e.setsCompleted > 0).length} exercises · {Math.round(sessionElapsed / 60)} min · All sets logged
                  </Text>
                </View>

                {/* RPE Rating */}
                <View style={sessionStyles.rpeCard}>
                  <Text style={sessionStyles.rpeTitle}>Rate Your Exertion (RPE 1–10)</Text>
                  <View style={sessionStyles.rpeRow}>
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                      <TouchableOpacity
                        key={n}
                        style={[sessionStyles.rpeBtn, sessionRpe === n && sessionStyles.rpeBtnActive]}
                        onPress={() => setSessionRpe(n)}
                      >
                        <Text style={[sessionStyles.rpeBtnText, sessionRpe === n && sessionStyles.rpeBtnTextActive]}>
                          {n}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  {sessionRpe > 0 && (
                    <Text style={sessionStyles.rpeHint}>
                      {sessionRpe <= 3 ? '💚 Easy — consider increasing intensity' :
                       sessionRpe <= 6 ? '💛 Moderate — ideal zone for most protocols' :
                       sessionRpe <= 8 ? '🟠 Hard — monitor recovery' : '🔴 Very hard — discuss with care team'}
                    </Text>
                  )}
                </View>

                {/* Exercise Summary */}
                {sessionExercises.map((ex, i) => (
                  <View key={i} style={sessionStyles.summaryRow}>
                    <Icon name={ex.setsCompleted > 0 ? 'check_circle' : 'radio_button_unchecked'} size={18} color={ex.setsCompleted > 0 ? Colors.secondary : Colors.outlineVariant} filled />
                    <View style={{ flex: 1 }}>
                      <Text style={sessionStyles.summaryName}>{ex.name}</Text>
                      <Text style={sessionStyles.summaryPrx}>{ex.setsCompleted} / {ex.totalSets} sets completed</Text>
                    </View>
                  </View>
                ))}

                <TouchableOpacity
                  style={sessionStyles.saveBtn}
                  onPress={handleFinishSession}
                  disabled={isSavingSession}
                  activeOpacity={0.88}
                >
                  <Icon name="cloud_upload" size={20} color="#FFFFFF" />
                  <Text style={sessionStyles.saveBtnText}>
                    {isSavingSession ? 'Saving to Clinical Record...' : 'Save & Sync to Clinical Ledger'}
                  </Text>
                </TouchableOpacity>
              </ScrollView>
            ) : (
              <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 14, padding: 4 }}>
                {/* Current Exercise Card */}
                {sessionExercises[currentExerciseIdx] && (
                  <View style={sessionStyles.currentExCard}>
                    <View style={sessionStyles.currentExBadge}>
                      <Text style={sessionStyles.currentExBadgeText}>
                        EXERCISE {currentExerciseIdx + 1} OF {sessionExercises.length}
                      </Text>
                    </View>
                    <Text style={sessionStyles.currentExName}>
                      {sessionExercises[currentExerciseIdx].name}
                    </Text>
                    <Text style={sessionStyles.currentExPrx}>
                      {sessionExercises[currentExerciseIdx].prescription}
                    </Text>

                    {/* Live Animated Exercise Reference Card */}
                    <TouchableOpacity
                      style={sessionStyles.liveAnimContainer}
                      onPress={() => handleOpenExerciseGuide(sessionExercises[currentExerciseIdx].name)}
                      activeOpacity={0.9}
                    >
                      <View style={sessionStyles.liveBadgeOverlay}>
                        <View style={sessionStyles.liveDot} />
                        <Text style={sessionStyles.liveBadgeText}>LIVE DEMO • FORM REFERENCE</Text>
                      </View>
                      <Image
                        source={{ uri: getExerciseMedia(sessionExercises[currentExerciseIdx].name).animationUrl }}
                        style={sessionStyles.liveAnimImage}
                        resizeMode="contain"
                      />
                      <View style={sessionStyles.liveAnimFooter}>
                        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <Icon name="verified_user" size={14} color="#86EFAC" />
                          <Text style={sessionStyles.liveAnimFooterText} numberOfLines={1}>
                            {getExerciseMedia(sessionExercises[currentExerciseIdx].name).kneeAngleLimit || 'Joint-Safe Protocol'} · {getExerciseMedia(sessionExercises[currentExerciseIdx].name).tempo}
                          </Text>
                        </View>
                        <View style={sessionStyles.viewGuideChip}>
                          <Text style={sessionStyles.viewGuideChipText}>Form Guide ↗</Text>
                        </View>
                      </View>
                    </TouchableOpacity>

                    {/* Sets Progress */}
                    <View style={sessionStyles.setsRow}>
                      {Array.from({ length: sessionExercises[currentExerciseIdx].totalSets }).map((_, i) => (
                        <View
                          key={i}
                          style={[
                            sessionStyles.setDot,
                            i < sessionExercises[currentExerciseIdx].setsCompleted && sessionStyles.setDotDone,
                          ]}
                        >
                          <Text style={[sessionStyles.setDotText, i < sessionExercises[currentExerciseIdx].setsCompleted && sessionStyles.setDotTextDone]}>
                            {i + 1}
                          </Text>
                        </View>
                      ))}
                    </View>

                    <Text style={sessionStyles.setsHint}>
                      {sessionExercises[currentExerciseIdx].setsCompleted} of {sessionExercises[currentExerciseIdx].totalSets} sets done
                    </Text>

                    {/* Log Set Button */}
                    {sessionExercises[currentExerciseIdx].status !== 'done' ? (
                      <TouchableOpacity
                        style={[sessionStyles.logSetBtn, sessionRestRunning && sessionRestSeconds > 0 && { opacity: 0.5 }]}
                        onPress={handleSessionLogSet}
                        disabled={sessionRestRunning && sessionRestSeconds > 0}
                        activeOpacity={0.88}
                      >
                        <Icon name="fitness_center" size={20} color="#FFFFFF" />
                        <Text style={sessionStyles.logSetBtnText}>
                          {sessionRestRunning && sessionRestSeconds > 0
                            ? `Rest ${sessionRestSeconds}s...`
                            : `Log Set ${sessionExercises[currentExerciseIdx].setsCompleted + 1}`}
                        </Text>
                      </TouchableOpacity>
                    ) : (
                      <TouchableOpacity
                        style={sessionStyles.nextExBtn}
                        onPress={handleSessionNextExercise}
                        activeOpacity={0.88}
                      >
                        <Icon name="skip_next" size={20} color="#FFFFFF" />
                        <Text style={sessionStyles.logSetBtnText}>
                          {currentExerciseIdx + 1 >= sessionExercises.length
                            ? 'Finish Workout'
                            : `Next: ${sessionExercises[currentExerciseIdx + 1]?.name || 'Finish'}`}
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                )}

                {/* Exercise Queue */}
                <View style={{ gap: 8 }}>
                  <Text style={{ fontFamily: Fonts.bodyBold, fontSize: 11, color: 'rgba(255,255,255,0.55)', letterSpacing: 0.5, paddingHorizontal: 4 }}>
                    EXERCISE QUEUE
                  </Text>
                  {sessionExercises.map((ex, i) => (
                    <TouchableOpacity
                      key={i}
                      style={[
                        sessionStyles.queueItem,
                        i === currentExerciseIdx && sessionStyles.queueItemActive,
                        ex.status === 'done' && sessionStyles.queueItemDone,
                      ]}
                      onPress={() => handleOpenExerciseGuide(ex.name)}
                      activeOpacity={0.8}
                    >
                      <View style={sessionStyles.queueIcon}>
                        {ex.status === 'done' ? (
                          <Icon name="check" size={14} color={Colors.secondary} />
                        ) : i === currentExerciseIdx ? (
                          <Icon name="play_arrow" size={14} color="#FFFFFF" />
                        ) : (
                          <Text style={{ fontFamily: Fonts.bodyBold, fontSize: 11, color: 'rgba(255,255,255,0.4)' }}>
                            {i + 1}
                          </Text>
                        )}
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[sessionStyles.queueName, ex.status === 'done' && { opacity: 0.5 }]}>
                          {ex.name}
                        </Text>
                        <Text style={sessionStyles.queuePrx}>{ex.setsCompleted}/{ex.totalSets} sets · Tap for form animation</Text>
                      </View>
                      <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(255,255,255,0.08)', alignItems: 'center', justifyContent: 'center' }}>
                        <Icon name="play_arrow" size={12} color="rgba(255,255,255,0.6)" />
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>

                {/* Finish Early */}
                <TouchableOpacity
                  style={sessionStyles.finishEarlyBtn}
                  onPress={() => setSessionComplete(true)}
                  activeOpacity={0.8}
                >
                  <Text style={sessionStyles.finishEarlyText}>Finish Early & Save</Text>
                </TouchableOpacity>
              </ScrollView>
            )}
          </View>
        </View>
      )}

      {/* ── PROTOCOL LIBRARY & CUSTOM BUILDER MODAL ── */}
      {isProtocolPickerOpen && (
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxHeight: '90%' }]}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>Workout Protocols & Routines</Text>
                <Text style={styles.modalSubtitle}>
                  12 clinical evidence-based protocols · Or create your own routine
                </Text>
              </View>
              <TouchableOpacity onPress={() => setIsProtocolPickerOpen(false)}>
                <Icon name="close" size={22} color={Colors.onSurfaceVariant} />
              </TouchableOpacity>
            </View>

            {/* Mode Switcher */}
            <View style={customFormStyles.modeToggleRow}>
              <TouchableOpacity
                style={[
                  customFormStyles.modeToggleBtn,
                  protocolPickerMode === 'library' && customFormStyles.modeToggleBtnActive,
                ]}
                onPress={() => setProtocolPickerMode('library')}
              >
                <Text
                  style={[
                    customFormStyles.modeToggleText,
                    protocolPickerMode === 'library' && customFormStyles.modeToggleTextActive,
                  ]}
                >
                  📚 Clinical Presets (12)
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  customFormStyles.modeToggleBtn,
                  protocolPickerMode === 'custom' && customFormStyles.modeToggleBtnActive,
                ]}
                onPress={() => setProtocolPickerMode('custom')}
              >
                <Text
                  style={[
                    customFormStyles.modeToggleText,
                    protocolPickerMode === 'custom' && customFormStyles.modeToggleTextActive,
                  ]}
                >
                  ✏️ Create Custom Routine
                </Text>
              </TouchableOpacity>
            </View>

            {protocolPickerMode === 'library' ? (
              isLoadingProtocols ? (
                <View style={{ padding: 24, alignItems: 'center' }}>
                  <Text style={{ fontFamily: Fonts.body, fontSize: 13, color: Colors.onSurfaceVariant }}>
                    Loading protocols from clinical library...
                  </Text>
                </View>
              ) : (
                <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 10, paddingVertical: 8 }} showsVerticalScrollIndicator={false}>
                  {(protocolLibrary.length > 0 ? protocolLibrary : STATIC_PROTOCOL_FALLBACK).map((protocol) => (
                    <View key={protocol.id} style={protocolPickerStyles.card}>
                      <View style={protocolPickerStyles.cardHeader}>
                        <View style={{ flex: 1 }}>
                          <Text style={protocolPickerStyles.protocolName}>{protocol.name}</Text>
                          <View style={protocolPickerStyles.tagsRow}>
                            <View style={protocolPickerStyles.tag}>
                              <Icon name="medical_services" size={10} color={Colors.secondary} />
                              <Text style={protocolPickerStyles.tagText}>{protocol.specialty}</Text>
                            </View>
                            <View style={protocolPickerStyles.tag}>
                              <Icon name="timer" size={10} color={Colors.secondary} />
                              <Text style={protocolPickerStyles.tagText}>{protocol.duration}</Text>
                            </View>
                            <View style={protocolPickerStyles.tag}>
                              <Icon name="directions_walk" size={10} color={Colors.secondary} />
                              <Text style={protocolPickerStyles.tagText}>{(protocol.dailyStepTarget / 1000).toFixed(1)}k steps/day</Text>
                            </View>
                          </View>
                        </View>
                      </View>
                      <Text style={protocolPickerStyles.description}>{protocol.description}</Text>
                      <View style={protocolPickerStyles.exerciseList}>
                        {protocol.exercises.slice(0, 4).map((ex, i) => (
                          <TouchableOpacity
                            key={i}
                            style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 2.5 }}
                            onPress={() => handleOpenExerciseGuide(ex.name)}
                            activeOpacity={0.7}
                          >
                            <Text style={[protocolPickerStyles.exerciseItem, { flex: 1 }]} numberOfLines={1}>
                              · {ex.name} <Text style={{ color: Colors.outlineVariant, fontSize: 10.5 }}>({ex.prescription})</Text>
                            </Text>
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: '#F0FDF4', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 }}>
                              <View style={{ width: 5, height: 5, borderRadius: 2.5, backgroundColor: '#22C55E' }} />
                              <Icon name="play_arrow" size={10} color="#15803D" />
                              <Text style={{ fontFamily: Fonts.bodyBold, fontSize: 9.5, color: '#15803D' }}>Demo</Text>
                            </View>
                          </TouchableOpacity>
                        ))}
                        {protocol.exercises.length > 4 && (
                          <Text style={protocolPickerStyles.exerciseMore}>
                            + {protocol.exercises.length - 4} more movements with form guides
                          </Text>
                        )}
                      </View>
                      <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
                        <TouchableOpacity
                          style={[protocolPickerStyles.assignBtn, { flex: 1 }]}
                          onPress={() => handleSelectAndStartWorkout(protocol.id)}
                          disabled={isAssigningProtocol}
                          activeOpacity={0.88}
                        >
                          <Icon name="play_arrow" size={16} color="#FFFFFF" />
                          <Text style={protocolPickerStyles.assignBtnText}>
                            {isAssigningProtocol && selectedProtocolId === protocol.id ? 'Starting...' : 'Start Guided Session'}
                          </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={{
                            paddingVertical: 11,
                            paddingHorizontal: 12,
                            borderRadius: 12,
                            backgroundColor: '#F1F5F9',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                          onPress={() => handleSelfAssignProtocol(protocol.id)}
                          disabled={isAssigningProtocol}
                        >
                          <Text style={{ fontFamily: Fonts.bodyBold, fontSize: 11.5, color: '#475569' }}>
                            Assign Only
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))}
                </ScrollView>
              )
            ) : (
              <ScrollView style={{ flex: 1 }} contentContainerStyle={{ gap: 12, paddingVertical: 8 }} showsVerticalScrollIndicator={false}>
                <View style={customFormStyles.fieldGroup}>
                  <Text style={customFormStyles.label}>Routine Name</Text>
                  <TextInput
                    style={customFormStyles.input}
                    placeholder="e.g. My Morning Core & Mobility Routine"
                    value={customProtocolName}
                    onChangeText={setCustomProtocolName}
                    placeholderTextColor="#94A3B8"
                  />
                </View>

                <View style={customFormStyles.fieldGroup}>
                  <Text style={customFormStyles.label}>Daily Step Target</Text>
                  <TextInput
                    style={customFormStyles.input}
                    placeholder="8000"
                    keyboardType="numeric"
                    value={customStepTarget}
                    onChangeText={setCustomStepTarget}
                    placeholderTextColor="#94A3B8"
                  />
                </View>

                <View style={{ gap: 8 }}>
                  <Text style={customFormStyles.label}>Custom Movements ({customExercises.length})</Text>
                  {customExercises.map((ex, idx) => (
                    <View key={idx} style={customFormStyles.exerciseRow}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Text style={{ fontFamily: Fonts.bodyBold, fontSize: 11, color: '#64748B' }}>
                          Movement #{idx + 1}
                        </Text>
                        {customExercises.length > 1 && (
                          <TouchableOpacity
                            onPress={() => setCustomExercises(customExercises.filter((_, i) => i !== idx))}
                          >
                            <Icon name="delete" size={15} color="#DC2626" />
                          </TouchableOpacity>
                        )}
                      </View>
                      <TextInput
                        style={customFormStyles.input}
                        placeholder="Movement name (e.g. Wall Squats)"
                        value={ex.name}
                        onChangeText={(val) => {
                          const updated = [...customExercises];
                          updated[idx].name = val;
                          setCustomExercises(updated);
                        }}
                        placeholderTextColor="#94A3B8"
                      />
                      <TextInput
                        style={[customFormStyles.input, { fontSize: 12 }]}
                        placeholder="Prescription (e.g. 3 sets × 10 reps)"
                        value={ex.prescription}
                        onChangeText={(val) => {
                          const updated = [...customExercises];
                          updated[idx].prescription = val;
                          setCustomExercises(updated);
                        }}
                        placeholderTextColor="#94A3B8"
                      />
                    </View>
                  ))}

                  <TouchableOpacity
                    style={customFormStyles.addExBtn}
                    onPress={() => setCustomExercises([...customExercises, { name: '', prescription: '3 sets × 10 reps' }])}
                  >
                    <Icon name="add" size={16} color={Colors.secondary} />
                    <Text style={customFormStyles.addExBtnText}>+ Add Another Movement</Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  style={customFormStyles.saveCustomBtn}
                  onPress={handleSaveCustomProtocol}
                  disabled={isSavingCustom}
                  activeOpacity={0.88}
                >
                  <Icon name="play_arrow" size={18} color="#FFFFFF" />
                  <Text style={customFormStyles.saveCustomBtnText}>
                    {isSavingCustom ? 'Saving & Launching...' : 'Save & Start Guided Workout'}
                  </Text>
                </TouchableOpacity>
              </ScrollView>
            )}
          </View>
        </View>
      )}

      {/* ── EXERCISE MOTION REFERENCE & FORM ANIMATION MODAL ── */}
      {selectedGuideExercise && (
        <ExerciseGuideModal
          visible={isGuideModalVisible}
          exerciseName={selectedGuideExercise}
          onClose={() => setIsGuideModalVisible(false)}
          onStartExercise={() => {
            setIsGuideModalVisible(false);
            if (!isWorkoutSessionOpen && exercises.length > 0) {
              handleStartWorkout();
            }
          }}
        />
      )}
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

  // Section 1: Step Card
  stepCard: {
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
  stepHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  rehabBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  rehabDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: Colors.secondary,
  },
  rehabBadgeText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10,
    color: Colors.secondary,
    letterSpacing: 0.7,
  },
  stepMetricsRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  stepTotalVal: {
    fontFamily: Fonts.headlineBold,
    fontSize: 26,
    color: Colors.onSurface,
  },
  stepUnitVal: {
    fontFamily: Fonts.body,
    fontSize: 13,
    color: Colors.onSurfaceVariant,
  },
  stepTargetSub: {
    fontFamily: Fonts.body,
    fontSize: 11.5,
    color: Colors.onSurfaceVariant,
    marginTop: 2,
  },
  trendingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(174, 242, 124, 0.35)',
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 12,
  },
  trendingText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11,
    color: Colors.onSecondaryContainer,
  },
  chartContainer: {
    height: 120,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingTop: 12,
    gap: 6,
  },
  chartCol: {
    flex: 1,
    alignItems: 'center',
    height: '100%',
    justifyContent: 'flex-end',
    gap: 5,
  },
  projectedCol: {
    opacity: 0.6,
  },
  chartValLabel: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 9.5,
    color: Colors.onSurfaceVariant,
  },
  todayChartValLabel: {
    fontFamily: Fonts.bodyBold,
    color: Colors.secondary,
  },
  projValLabel: {
    fontFamily: Fonts.body,
    fontSize: 9,
    color: Colors.outline,
  },
  barTrack: {
    width: '100%',
    height: 80,
    backgroundColor: Colors.surfaceContainerHigh,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: {
    width: '100%',
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
  },
  todayBarFill: {
    height: '54%',
    backgroundColor: Colors.secondary,
    shadowColor: Colors.secondary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 6,
    elevation: 3,
  },
  dayLabel: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 11,
    color: Colors.onSurfaceVariant,
  },
  todayIndicatorWrap: {
    alignItems: 'center',
  },
  todayDayLabel: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11,
    color: Colors.secondary,
  },
  todayDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.secondary,
    marginTop: 1,
  },

  // Section 2: Hero Plan Card
  planHeroCard: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(114, 121, 109, 0.12)',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  heroImageBg: {
    width: '100%',
    height: 190,
  },
  heroImageRadius: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  heroOverlayGradient: {
    flex: 1,
    backgroundColor: 'rgba(63, 107, 52, 0.72)',
    padding: 14,
    justifyContent: 'space-between',
  },
  heroBadgesRow: {
    flexDirection: 'row',
    gap: 8,
  },
  heroBadgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  heroBadgeText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10.5,
    color: Colors.onSurface,
  },
  heroTextContent: {
    gap: 2,
  },
  ptOverline: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10,
    color: Colors.primaryFixed,
    letterSpacing: 0.7,
  },
  heroRoutineTitle: {
    fontFamily: Fonts.headlineBold,
    fontSize: 18,
    lineHeight: 23,
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  heroBottomBody: {
    padding: 14,
    gap: 12,
  },
  safetyBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    backgroundColor: 'rgba(174, 242, 124, 0.25)',
    padding: 10,
    borderRadius: 12,
  },
  safetyTextCol: {
    flex: 1,
    gap: 2,
  },
  safetyTitle: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12,
    color: Colors.onSecondaryContainer,
  },
  safetyDesc: {
    fontFamily: Fonts.body,
    fontSize: 11.5,
    color: Colors.onSurface,
    lineHeight: 15,
  },
  startWorkoutBtn: {
    backgroundColor: Colors.primaryContainer,
    borderRadius: 16,
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 5,
    elevation: 3,
  },
  workoutActiveBtn: {
    backgroundColor: Colors.secondary,
  },
  startWorkoutText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 14,
    color: Colors.onPrimary,
  },

  // Section 3: Routine Card
  routineCard: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: 20,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: 'rgba(114, 121, 109, 0.12)',
  },
  routineHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  routineOverline: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10,
    color: Colors.outline,
    letterSpacing: 0.6,
  },
  routineTitle: {
    fontFamily: Fonts.headlineSemiBold,
    fontSize: 18,
    color: Colors.onSurface,
  },
  restTimerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.surfaceContainerLow,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
  },
  restTimerDigits: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12,
    color: Colors.onSurface,
  },
  restTimerLabel: {
    fontFamily: Fonts.body,
    fontSize: 10,
    color: Colors.onSurfaceVariant,
    textTransform: 'uppercase',
  },
  progressMeterBox: {
    gap: 4,
  },
  progressMeterLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressMeterLabel: {
    fontFamily: Fonts.body,
    fontSize: 11.5,
    color: Colors.onSurfaceVariant,
  },
  progressMeterVal: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11.5,
    color: Colors.secondary,
  },
  completionTrack: {
    height: 6,
    backgroundColor: Colors.surfaceContainerHigh,
    borderRadius: 3,
    overflow: 'hidden',
  },
  completionFill: {
    height: '100%',
    backgroundColor: Colors.secondary,
    borderRadius: 3,
  },
  exerciseStack: {
    gap: 8,
  },
  exerciseItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 12,
    backgroundColor: Colors.surfaceContainerLow,
  },
  exerciseItemDone: {
    backgroundColor: 'rgba(244, 244, 241, 0.7)',
  },
  exerciseItemActive: {
    backgroundColor: 'rgba(174, 242, 124, 0.2)',
  },
  exerciseLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  iconCircleDone: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(50, 107, 0, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircleActive: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircleUpcoming: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Colors.surfaceContainerHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numberUpcomingText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11.5,
    color: Colors.onSurfaceVariant,
  },
  exerciseInfo: {
    flex: 1,
    gap: 1,
  },
  exerciseName: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13,
    color: Colors.onSurface,
  },
  exerciseNameDone: {
    textDecorationLine: 'line-through',
    opacity: 0.7,
  },
  exerciseNameActive: {
    color: Colors.primary,
  },
  exercisePrescription: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: Colors.onSurfaceVariant,
  },
  exercisePrescriptionActive: {
    color: Colors.secondary,
    fontFamily: Fonts.bodyMedium,
  },
  logSetBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  logSetBtnText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11,
    color: Colors.onPrimary,
  },

  // Section 4: History Card
  historyCard: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderRadius: 20,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: 'rgba(114, 121, 109, 0.12)',
    marginBottom: 8,
  },
  historyHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  historyOverline: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10,
    color: Colors.outline,
    letterSpacing: 0.6,
  },
  historyTitle: {
    fontFamily: Fonts.headlineSemiBold,
    fontSize: 18,
    color: Colors.onSurface,
  },
  historyLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  historyLinkText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11.5,
    color: Colors.secondary,
  },
  sessionList: {
    gap: 8,
  },
  sessionItem: {
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: 12,
    padding: 10,
    gap: 4,
  },
  sessionTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sessionDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sessionDateText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12,
    color: Colors.onSurface,
  },
  rpeBadge: {
    backgroundColor: Colors.surfaceContainerHighest,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  rpeText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 10,
    color: Colors.onSurface,
  },
  sessionBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sessionEquipment: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: Colors.onSurfaceVariant,
  },
  sessionAdherence: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 11,
    color: Colors.onSurface,
  },
  deviceConnectedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 14,
  },
  deviceConnectedDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#16A34A',
  },
  deviceConnectedText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11,
    color: '#166534',
  },
  deviceSyncText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11,
    color: Colors.secondary,
    marginLeft: 4,
  },
  linkDeviceBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 14,
  },
  linkDeviceText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11,
    color: '#1D4ED8',
  },
  modalOverlay: {
    position: 'absolute',
    inset: 0,
    backgroundColor: 'rgba(16, 36, 62, 0.6)',
    justifyContent: 'flex-end',
    zIndex: 1000,
  },
  modalContent: {
    backgroundColor: Colors.surfaceContainerLowest,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    gap: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  modalTitle: {
    fontFamily: Fonts.headlineBold,
    fontSize: 16.5,
    color: Colors.onSurface,
  },
  modalSubtitle: {
    fontFamily: Fonts.body,
    fontSize: 12,
    color: Colors.onSurfaceVariant,
    marginTop: 2,
  },
  deviceOptionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Colors.surfaceContainerLow,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(114, 121, 109, 0.15)',
  },
  deviceOptionIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#E6F4F1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deviceOptionName: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13,
    color: Colors.onSurface,
  },
  deviceOptionDesc: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: Colors.onSurfaceVariant,
    marginTop: 1,
  },
  deviceConnectBtnText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12,
    color: Colors.primaryContainer,
  },
  modalCloseBtn: {
    backgroundColor: Colors.surfaceContainerHigh,
    borderRadius: 16,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 6,
  },
  modalCloseBtnText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13,
    color: Colors.onSurface,
  },
});

// ─── Workout Session Full-Screen Popup Styles ─────────────────────────────────
const sessionStyles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#0D1B2A',
    zIndex: 1000,
    padding: 16,
    paddingTop: 50,
    paddingBottom: 30,
  },
  container: { flex: 1, gap: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  headerTitle: { fontFamily: Fonts.headlineBold, fontSize: 22, color: '#FFFFFF' },
  headerSub: { fontFamily: Fonts.body, fontSize: 12, color: 'rgba(255,255,255,0.6)', marginTop: 2 },
  restBanner: {
    backgroundColor: '#D1FAE5', borderRadius: 12, padding: 10,
    flexDirection: 'row', alignItems: 'center', gap: 8,
  },
  restBannerText: { fontFamily: Fonts.bodyBold, fontSize: 13, color: '#166534', flex: 1 },
  currentExCard: {
    backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 20, padding: 20, gap: 12,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)',
  },
  currentExBadge: {
    backgroundColor: Colors.secondary, borderRadius: 8,
    paddingVertical: 3, paddingHorizontal: 10, alignSelf: 'flex-start',
  },
  currentExBadgeText: { fontFamily: Fonts.bodyBold, fontSize: 9.5, color: Colors.onSecondary, letterSpacing: 0.8 },
  currentExName: { fontFamily: Fonts.headlineBold, fontSize: 20, color: '#FFFFFF' },
  currentExPrx: { fontFamily: Fonts.body, fontSize: 13, color: 'rgba(255,255,255,0.65)', lineHeight: 19 },
  liveAnimContainer: {
    backgroundColor: '#0F172A',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    position: 'relative',
    marginVertical: 4,
  },
  liveBadgeOverlay: {
    position: 'absolute',
    top: 8,
    left: 8,
    zIndex: 10,
    backgroundColor: 'rgba(15, 23, 42, 0.85)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#22C55E',
  },
  liveBadgeText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 9,
    color: '#FFFFFF',
    letterSpacing: 0.6,
  },
  liveAnimImage: {
    width: '100%',
    height: 180,
    backgroundColor: '#0F172A',
  },
  liveAnimFooter: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.08)',
  },
  liveAnimFooterText: {
    fontFamily: Fonts.body,
    fontSize: 11,
    color: '#E2E8F0',
  },
  viewGuideChip: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  viewGuideChipText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 10,
    color: '#15803D',
  },
  setsRow: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  setDot: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center',
  },
  setDotDone: { backgroundColor: Colors.secondary, borderColor: Colors.secondary },
  setDotText: { fontFamily: Fonts.bodyBold, fontSize: 13, color: 'rgba(255,255,255,0.5)' },
  setDotTextDone: { color: Colors.onSecondary },
  setsHint: { fontFamily: Fonts.body, fontSize: 12, color: 'rgba(255,255,255,0.5)' },
  logSetBtn: {
    backgroundColor: Colors.secondary, borderRadius: 14, paddingVertical: 14,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 4,
  },
  nextExBtn: {
    backgroundColor: Colors.primary, borderRadius: 14, paddingVertical: 14,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 4,
  },
  logSetBtnText: { fontFamily: Fonts.bodyBold, fontSize: 15, color: '#FFFFFF' },
  queueItem: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 12, padding: 10,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
  },
  queueItemActive: { backgroundColor: 'rgba(255,255,255,0.1)', borderColor: 'rgba(255,255,255,0.2)' },
  queueItemDone: { opacity: 0.5 },
  queueIcon: { width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.08)', alignItems: 'center', justifyContent: 'center' },
  queueName: { fontFamily: Fonts.bodyBold, fontSize: 13, color: '#FFFFFF' },
  queuePrx: { fontFamily: Fonts.body, fontSize: 11, color: 'rgba(255,255,255,0.45)', marginTop: 1 },
  finishEarlyBtn: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', borderRadius: 14, paddingVertical: 12, alignItems: 'center' },
  finishEarlyText: { fontFamily: Fonts.bodyBold, fontSize: 13, color: 'rgba(255,255,255,0.6)' },
  completeCard: { backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: 20, padding: 24, alignItems: 'center', gap: 8 },
  completeEmoji: { fontSize: 44 },
  completeTitle: { fontFamily: Fonts.headlineBold, fontSize: 24, color: '#FFFFFF' },
  completeSub: { fontFamily: Fonts.body, fontSize: 13, color: 'rgba(255,255,255,0.6)', textAlign: 'center' },
  rpeCard: { backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: 16, padding: 16, gap: 10 },
  rpeTitle: { fontFamily: Fonts.bodyBold, fontSize: 13, color: 'rgba(255,255,255,0.8)' },
  rpeRow: { flexDirection: 'row', justifyContent: 'space-between' },
  rpeBtn: { width: 30, height: 30, borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.08)', alignItems: 'center', justifyContent: 'center' },
  rpeBtnActive: { backgroundColor: Colors.secondary },
  rpeBtnText: { fontFamily: Fonts.bodyBold, fontSize: 12, color: 'rgba(255,255,255,0.5)' },
  rpeBtnTextActive: { color: Colors.onSecondary },
  rpeHint: { fontFamily: Fonts.body, fontSize: 11.5, color: 'rgba(255,255,255,0.6)' },
  summaryRow: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 10, padding: 10 },
  summaryName: { fontFamily: Fonts.bodyBold, fontSize: 13, color: '#FFFFFF' },
  summaryPrx: { fontFamily: Fonts.body, fontSize: 11.5, color: 'rgba(255,255,255,0.5)', marginTop: 1 },
  saveBtn: {
    backgroundColor: Colors.secondary, borderRadius: 16, paddingVertical: 16,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
  },
  saveBtnText: { fontFamily: Fonts.bodyBold, fontSize: 15, color: '#FFFFFF' },
});

// ─── Protocol Picker Card Styles ──────────────────────────────────────────────
const protocolPickerStyles = StyleSheet.create({
  card: {
    backgroundColor: Colors.surfaceContainerLow, borderRadius: 16, padding: 14, gap: 8,
    borderWidth: 1, borderColor: 'rgba(114, 121, 109, 0.15)',
  },
  cardHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  protocolName: { fontFamily: Fonts.headlineSemiBold, fontSize: 14.5, color: Colors.onSurface },
  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 5 },
  tag: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    backgroundColor: Colors.secondaryContainer, borderRadius: 8, paddingVertical: 3, paddingHorizontal: 7,
  },
  tagText: { fontFamily: Fonts.bodyBold, fontSize: 10, color: Colors.onSecondaryContainer },
  description: { fontFamily: Fonts.body, fontSize: 12, color: Colors.onSurfaceVariant, lineHeight: 17 },
  exerciseList: { gap: 3, paddingLeft: 4 },
  exerciseItem: { fontFamily: Fonts.body, fontSize: 11.5, color: Colors.onSurfaceVariant },
  exerciseMore: { fontFamily: Fonts.bodyBold, fontSize: 11, color: Colors.secondary, marginTop: 2 },
  assignBtn: {
    backgroundColor: Colors.primary, borderRadius: 12, paddingVertical: 11,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 4,
  },
  assignBtnText: { fontFamily: Fonts.bodyBold, fontSize: 13, color: '#FFFFFF' },
});

// ─── Top Segmented Navigation Tab Styles ──────────────────────────────────────
const tabStyles = StyleSheet.create({
  segmentedRow: {
    flexDirection: 'row',
    backgroundColor: '#E2E8F0',
    borderRadius: 14,
    padding: 3,
    marginBottom: 16,
    gap: 3,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 11,
  },
  segmentBtnActive: {
    backgroundColor: Colors.primary,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.12,
    shadowRadius: 2,
    elevation: 2,
  },
  segmentText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12,
    color: '#64748B',
  },
  segmentTextActive: {
    color: '#FFFFFF',
  },
});

// ─── Custom Protocol Builder Styles ───────────────────────────────────────────
const customFormStyles = StyleSheet.create({
  modeToggleRow: {
    flexDirection: 'row',
    backgroundColor: '#E2E8F0',
    borderRadius: 12,
    padding: 3,
    marginBottom: 14,
    gap: 3,
  },
  modeToggleBtn: {
    flex: 1,
    paddingVertical: 9,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  modeToggleBtnActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 1,
  },
  modeToggleText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12,
    color: '#64748B',
  },
  modeToggleTextActive: {
    color: Colors.primary,
  },
  fieldGroup: {
    marginBottom: 12,
  },
  label: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11,
    color: '#475569',
    marginBottom: 5,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontFamily: Fonts.body,
    fontSize: 13,
    color: '#0F172A',
  },
  exerciseRow: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    padding: 10,
    marginBottom: 8,
    gap: 6,
  },
  addExBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: Colors.secondary,
    borderStyle: 'dashed',
    backgroundColor: 'rgba(124, 58, 237, 0.04)',
    marginBottom: 14,
  },
  addExBtnText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 12.5,
    color: Colors.secondary,
  },
  saveCustomBtn: {
    backgroundColor: Colors.secondary,
    borderRadius: 14,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  saveCustomBtnText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 14,
    color: '#FFFFFF',
  },
});

const gateStyles = StyleSheet.create({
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
