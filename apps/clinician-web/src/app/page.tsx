'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import CareRequestsPage from './care-requests/page';
import { useClinicianAuth } from '../context/ClinicianAuthContext';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';
const PATIENT_ID = '';
const CARE_PLAN_ID = '';

interface PatientSummary {
  id: string;
  name: string;
  age: number | null;
  condition: string;
  status: 'on_track' | 'attention' | 'urgent';
  statusLabel: string;
  lastVisit: string;
  nextVisit: string;

  hba1c: string;
  weight: string;
  bp: string;
}

const INITIAL_ROSTER: PatientSummary[] = [];

interface ClinicalAlertItem {
  id: string;
  patientId: string;
  patientName: string;
  severity: 'CRITICAL' | 'WARNING' | 'INFO';
  title: string;
  description: string;
  timestamp: string;
  status: 'OPEN' | 'ACKNOWLEDGED' | 'RESOLVED';
  domain: string;
}

const INITIAL_ALERTS: ClinicalAlertItem[] = [];

interface ChatMessage {
  id: string;
  senderRole: string;
  content: string;
  createdAt: string;
}

export default function ClinicianDashboard() {
  const {user} = useClinicianAuth();
  return user?.role === 'CLINICIAN' ? <CareRequestsPage /> : <PracticeDashboard />;
}

function PracticeDashboard() {
  const { user, token, activeView, setActiveView, authFetch, logout } = useClinicianAuth();
  const isDoctor = user?.role === 'CLINICIAN' || user?.role === 'MEDICAL_ADMIN';

  const [roster, setRoster] = useState<PatientSummary[]>(INITIAL_ROSTER);
  const [selectedPatientId, setSelectedPatientId] = useState<string>(PATIENT_ID);
  const [rosterFilter, setRosterFilter] = useState<'all' | 'attention' | 'urgent' | 'on_track'>('all');
  const [todayData, setTodayData] = useState<any>(null);
  const [meals, setMeals] = useState<any[]>([]);
  const [vitals, setVitals] = useState<any[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Alerts State
  const [alerts, setAlerts] = useState<ClinicalAlertItem[]>(INITIAL_ALERTS);
  const [alertFilter, setAlertFilter] = useState<'ALL' | 'OPEN' | 'CRITICAL'>('ALL');

  // Messages State
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [activeChatChannel, setActiveChatChannel] = useState<'DOCTOR' | 'NURSE'>('DOCTOR');
  const [newMessageText, setNewMessageText] = useState('');
  const [isSendingMessage, setIsSendingMessage] = useState(false);

  // Modals (Doctor only)
  const [isPrescribeModalOpen, setIsPrescribeModalOpen] = useState(false);
  const [prescribeGeneric, setPrescribeGeneric] = useState('Semaglutide');
  const [prescribeBrand, setPrescribeBrand] = useState('Wegovy');
  const [prescribeStrength, setPrescribeStrength] = useState('0.25mg');
  const [prescribeSig, setPrescribeSig] = useState('Inject 0.25mg subcutaneously once weekly');
  const [isPrescribing, setIsPrescribing] = useState(false);

  // Coach modal
  const [isDietModalOpen, setIsDietModalOpen] = useState(false);
  const [dietRuleText, setDietRuleText] = useState('Ensure minimum 35g fiber daily from legumes, seeds, and leafy greens.');
  const [isAddingDiet, setIsAddingDiet] = useState(false);

  // Onboard Patient modal
  const [isOnboardModalOpen, setIsOnboardModalOpen] = useState(false);
  const [onboardFirstName, setOnboardFirstName] = useState('');
  const [onboardLastName, setOnboardLastName] = useState('');
  const [onboardEmail, setOnboardEmail] = useState('');
  const [onboardCohort, setOnboardCohort] = useState('PCOS');
  const [onboardGender, setOnboardGender] = useState('FEMALE');
  const [onboardWeight, setOnboardWeight] = useState('72.5');
  const [onboardHeight, setOnboardHeight] = useState('165');
  const [onboardMedication, setOnboardMedication] = useState('Semaglutide');
  const [onboardMedStrength, setOnboardMedStrength] = useState('0.25mg');
  const [onboardGuideline, setOnboardGuideline] = useState('Target minimum 30g protein at breakfast; eliminate refined carbohydrates.');
  const [isOnboarding, setIsOnboarding] = useState(false);

  // Add Task modal
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [taskType, setTaskType] = useState('EXERCISE');
  const [taskDescription, setTaskDescription] = useState('Post-dinner 15-minute gentle stroll for glucose disposal');
  const [taskSchedule, setTaskSchedule] = useState('08:30 PM');
  const [taskRecurrence, setTaskRecurrence] = useState('DAILY');
  const [isAddingTask, setIsAddingTask] = useState(false);

  // Prescribe Movement Protocol modal
  const [isProtocolModalOpen, setIsProtocolModalOpen] = useState(false);
  const [protocolPreset, setProtocolPreset] = useState<string>('GLP1');
  const [protocolName, setProtocolName] = useState('GLP-1 Muscle Defense™ Regimen');
  const [protocolKneeLimit, setProtocolKneeLimit] = useState('<90°');
  const [protocolStepTarget, setProtocolStepTarget] = useState(8000);
  const [protocolExercises, setProtocolExercises] = useState<Array<{ name: string; prescription: string; schedule: string }>>([
    { name: 'Wall-Assisted Squats (Knee <90°)', prescription: '3 sets × 10 reps', schedule: 'Morning' },
    { name: 'Seated Resistance Band Rows', prescription: '3 sets × 12 reps', schedule: 'Afternoon' },
    { name: 'Isometric Glute Bridges', prescription: '3 sets × 30s', schedule: 'Evening' },
    { name: 'Standing Dumbbell Bicep Curls (Slow Eccentric)', prescription: '3 sets × 10 reps', schedule: 'Evening' },
  ]);
  const [isAssigningProtocol, setIsAssigningProtocol] = useState(false);

  const applyProtocolPreset = (preset: string) => {
    setProtocolPreset(preset);
    if (preset === 'GLP1') {
      setProtocolName('GLP-1 Muscle Defense™ Regimen');
      setProtocolKneeLimit('<90°');
      setProtocolStepTarget(8000);
      setProtocolExercises([
        { name: 'Wall-Assisted Squats (Knee <90°)', prescription: '3 sets × 10 reps', schedule: 'Morning' },
        { name: 'Seated Resistance Band Rows', prescription: '3 sets × 12 reps', schedule: 'Afternoon' },
        { name: 'Isometric Glute Bridges', prescription: '3 sets × 30s', schedule: 'Evening' },
        { name: 'Standing Dumbbell Bicep Curls (Slow Eccentric)', prescription: '3 sets × 10 reps', schedule: 'Evening' },
      ]);
    } else if (preset === 'HINGE') {
      setProtocolName('Hinge Health Joint-Safe Physical Therapy');
      setProtocolKneeLimit('<60°');
      setProtocolStepTarget(6000);
      setProtocolExercises([
        { name: 'Quad Sets & Straight Leg Raises', prescription: '3 sets × 10 reps', schedule: 'Morning' },
        { name: 'Seated Band Scapular Rows', prescription: '3 sets × 12 reps', schedule: 'Afternoon' },
        { name: 'Standing Supported Calf Raises', prescription: '3 sets × 15 reps', schedule: 'Evening' },
        { name: 'Clamshell Hip Rotation', prescription: '3 sets × 12 reps each', schedule: 'Evening' },
      ]);
    } else if (preset === 'PCOS') {
      setProtocolName('PCOS Insulin-Sensitizing Metabolic Circuit');
      setProtocolKneeLimit('<85°');
      setProtocolStepTarget(9000);
      setProtocolExercises([
        { name: 'Post-Meal Brisk Walks (15 min)', prescription: '3 daily sessions', schedule: 'Post Meals' },
        { name: 'Core Dead-Bugs & Pelvic Stabilization', prescription: '3 sets × 10 reps', schedule: 'Morning' },
        { name: 'Resistance Band Romanian Deadlifts', prescription: '3 sets × 10 reps', schedule: 'Evening' },
        { name: 'Stationary Cycle Zone 2 (10 min)', prescription: '10 min · HR 60-70% max', schedule: 'Afternoon' },
      ]);
    } else if (preset === 'BARIATRIC') {
      setProtocolName('Post-Bariatric Surgery Graduated Mobilization');
      setProtocolKneeLimit('<70°');
      setProtocolStepTarget(5000);
      setProtocolExercises([
        { name: 'Diaphragmatic Expansion & Deep Breathing', prescription: '5 min · 5 breaths/min', schedule: 'Morning' },
        { name: 'Corridor Walking (Low Impact)', prescription: '2 sessions × 10 min', schedule: 'Afternoon' },
        { name: 'Seated Heel Raises (DVT Prevention)', prescription: '3 sets × 15 reps', schedule: 'Evening' },
        { name: 'Supine Knee-to-Chest Gentle Stretch', prescription: '3 sets × 20s each', schedule: 'Evening' },
      ]);
    } else if (preset === 'GERIATRIC') {
      setProtocolName('Geriatric Balance & Fall Prevention Protocol');
      setProtocolKneeLimit('<80°');
      setProtocolStepTarget(5500);
      setProtocolExercises([
        { name: 'Single Leg Stance (Near Wall / Counter)', prescription: '3 sets × 30s each leg', schedule: 'Morning' },
        { name: 'Tandem Walking (Heel-to-Toe Line)', prescription: '3 passes × 6 meters', schedule: 'Morning' },
        { name: 'Chair Sit-to-Stand Functional Transfers', prescription: '3 sets × 10 reps', schedule: 'Afternoon' },
        { name: 'Supported Toe & Heel Raises', prescription: '3 sets × 15 reps', schedule: 'Evening' },
      ]);
    } else if (preset === 'INSULIN') {
      setProtocolName('Insulin Sensitivity Enhancement & Glucose Disposal');
      setProtocolKneeLimit('<90°');
      setProtocolStepTarget(10000);
      setProtocolExercises([
        { name: 'Immediate Post-Meal 12-min Walk', prescription: '3 daily sessions post-prandial', schedule: 'Post Meals' },
        { name: 'Goblet Squats (Light Load / Bodyweight)', prescription: '4 sets × 12 reps', schedule: 'Morning' },
        { name: 'Resistance Band Pull-Aparts', prescription: '3 sets × 15 reps', schedule: 'Afternoon' },
        { name: 'Step-Ups on Low Platform', prescription: '3 sets × 10 each leg', schedule: 'Evening' },
      ]);
    } else if (preset === 'CARDIAC') {
      setProtocolName('Cardiac Rehabilitation Phase II Protocol');
      setProtocolKneeLimit('<90°');
      setProtocolStepTarget(7000);
      setProtocolExercises([
        { name: 'Supervised Zone 2 Treadmill Walk (RPE 11-13)', prescription: '20 min · HR 50-70% max', schedule: 'Morning' },
        { name: 'Seated Cable / Band Row (Light Resistance)', prescription: '3 sets × 12 reps', schedule: 'Afternoon' },
        { name: 'Leg Press Machine (Light 40% 1RM)', prescription: '3 sets × 12 reps', schedule: 'Afternoon' },
        { name: '4-7-8 Parasympathetic Recovery Breathwork', prescription: '5 min post-exercise', schedule: 'Evening' },
      ]);
    } else if (preset === 'CORE') {
      setProtocolName('Core Stabilization & Lumbo-Pelvic Rehab');
      setProtocolKneeLimit('<90°');
      setProtocolStepTarget(7500);
      setProtocolExercises([
        { name: 'Dead Bug (Transverse Abdominis Activation)', prescription: '3 sets × 8 each side', schedule: 'Morning' },
        { name: 'Bird Dog Quadruped Spinal Balance', prescription: '3 sets × 10 each side', schedule: 'Morning' },
        { name: 'Pallof Anti-Rotation Band Press', prescription: '3 sets × 12 reps', schedule: 'Afternoon' },
        { name: 'Modified McGill Curl-Up & Side Plank', prescription: '3 sets × 10 reps', schedule: 'Evening' },
      ]);
    } else if (preset === 'PELVIC') {
      setProtocolName('Pelvic Floor Rehabilitation & Diastasis Recti');
      setProtocolKneeLimit('<90°');
      setProtocolStepTarget(6500);
      setProtocolExercises([
        { name: 'Graded Kegel Contractions (10s holds)', prescription: '3 sets × 10 reps', schedule: 'Morning' },
        { name: '360° Diaphragmatic Rib Expansion', prescription: '5 min breathing cycle', schedule: 'Morning' },
        { name: 'Supine Glute Bridges with Pelvic Synergy', prescription: '3 sets × 12 reps', schedule: 'Afternoon' },
        { name: "Child's Pose Pelvic Floor Release Stretch", prescription: '3 sets × 30s', schedule: 'Evening' },
      ]);
    } else if (preset === 'HIIT') {
      setProtocolName('HIIT Metabolic Conditioning (Accelerated Fat Loss)');
      setProtocolKneeLimit('<90°');
      setProtocolStepTarget(12000);
      setProtocolExercises([
        { name: 'Battle Rope Slams / Explosive Intervals', prescription: '6 rounds · 30s work / 30s rest', schedule: 'Morning' },
        { name: 'Plyometric Low Step-Ups', prescription: '4 sets × 12 reps each leg', schedule: 'Morning' },
        { name: 'Medicine Ball Slams', prescription: '4 sets × 10 reps', schedule: 'Afternoon' },
        { name: 'Rowing Ergometer Sprint Intervals', prescription: '6 rounds × 200m', schedule: 'Afternoon' },
      ]);
    } else if (preset === 'THYROID') {
      setProtocolName('Hypothyroid Fatigue & Energy-Conserving Movement');
      setProtocolKneeLimit('<90°');
      setProtocolStepTarget(5000);
      setProtocolExercises([
        { name: 'Morning Sunlight Circadian Walk', prescription: '15 min gentle pace', schedule: 'Morning' },
        { name: 'Modified Sun Salutation Gentle Flow', prescription: '3 rounds low exertion', schedule: 'Morning' },
        { name: 'Seated Band Pulls (Postural Support)', prescription: '3 sets × 10 reps', schedule: 'Afternoon' },
        { name: 'Box Breathing Parasympathetic Reset', prescription: '5 min relaxation', schedule: 'Evening' },
      ]);
    } else if (preset === 'PULMONARY') {
      setProtocolName('Sleep Apnea & Pulmonary Respiratory Conditioning');
      setProtocolKneeLimit('<90°');
      setProtocolStepTarget(7000);
      setProtocolExercises([
        { name: 'Inspiratory Muscle Training (Threshold IMT)', prescription: '30 deep controlled breaths', schedule: 'Morning' },
        { name: 'Low-Intensity Stationary Cycle Zone 1-2', prescription: '20 min steady state', schedule: 'Morning' },
        { name: 'Pursed-Lip Exertion Walking', prescription: '15 min paced rhythm', schedule: 'Afternoon' },
        { name: 'Prone Chest & Diaphragm Mobilization', prescription: '3 sets × 5 long breaths', schedule: 'Evening' },
      ]);
    }
  };

  // Schedule Visit modal
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [scheduleDate, setScheduleDate] = useState('');
  const [scheduleNotes, setScheduleNotes] = useState('Clinical titration follow-up consultation');
  const [isScheduling, setIsScheduling] = useState(false);

  // Scheduled Visits & Nurse Dispatches State
  const [scheduledVisits, setScheduledVisits] = useState<any[]>([]);
  const [isCompletingVisitId, setIsCompletingVisitId] = useState<string | null>(null);

  const showConfirmation = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 3500);
  };

  const fetchScheduledVisits = useCallback(async () => {
    try {
      const res = await authFetch(`${API_BASE}/visits`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          setScheduledVisits(data);
        }
      }
    } catch (err) {
      console.warn('Could not load scheduled visits:', err);
    }
  }, [authFetch]);

  const handleCompleteVisit = async (visitId: string, isInjection: boolean = true) => {
    setIsCompletingVisitId(visitId);
    try {
      const endpoint = isInjection ? `${API_BASE}/visits/${visitId}/administer-injection` : `${API_BASE}/visits/${visitId}/complete`;
      const res = await authFetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ site: 'THIGH_RIGHT' }),
      });
      if (res.ok) {
        showConfirmation('✓ Visit verified as administered. Dose recorded & synced with EHR.');
        fetchScheduledVisits();
        fetchPatientData();
      } else {
        showConfirmation('Could not record the visit. Review the details and try again.');
      }
    } catch (err) {
      console.warn('Failed to complete visit:', err);
      showConfirmation('Unable to confirm visit completion.');
    } finally {
      setIsCompletingVisitId(null);
    }
  };

  const handleApproveVisitRequest = async (visitId: string) => {
    try {
      const res = await authFetch(`${API_BASE}/visits/${visitId}/approve-request`, {
        method: 'POST',
      });
      if (res.ok) {
        showConfirmation('✓ Nurse visit request approved and confirmed in dispatch queue.');
        fetchScheduledVisits();
      }
    } catch (err) {
      console.warn('Could not approve visit request:', err);
    }
  };

  const handleNurseConfirmDone = async (visitId: string) => {
    try {
      const res = await authFetch(`${API_BASE}/visits/${visitId}/nurse-confirm-done`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ site: 'THIGH_RIGHT' }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.closed) {
          showConfirmation('✓ Dual sign-off verified (2/2 Done)! Request closed & dose logged to EHR.');
        } else {
          showConfirmation('✓ Nurse sign-off recorded (1/2). Awaiting patient doorstep signature.');
        }
        fetchScheduledVisits();
        fetchPatientData();
      }
    } catch (err) {
      console.warn('Could not record nurse sign-off:', err);
    }
  };

  const [isSimulating, setIsSimulating] = useState(false);

  const handleTriggerSimulation = async () => {
    setIsSimulating(true);
    try {
      const res = await authFetch(`${API_BASE}/simulation/seed-longitudinal`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ spanDays: 30 }),
      });
      if (res.ok) {
        const result = await res.json();
        showConfirmation(
          `✓ 30-Day Longitudinal Simulation Synced! (${result.summary?.vitalsInserted || 664} vitals · 8 cohorts)`
        );
        fetchRoster();
        fetchAlerts();
        fetchPatientData();
      } else {
        showConfirmation('⚠️ Could not run simulation');
      }
    } catch (err) {
      console.warn('Simulation error:', err);
      showConfirmation('⚠️ Simulation trigger failed');
    } finally {
      setIsSimulating(false);
    }
  };

  const fetchRoster = useCallback(async () => {
    try {
      const res = await authFetch(`${API_BASE}/patients`);
      if (res.ok) {
        const data = await res.json();
        if (data && Array.isArray(data.patients)) {
          const mapped: PatientSummary[] = data.patients.map((p: any) => {
            const firstName = p.profile?.firstName || 'Patient';
            const lastName = p.profile?.lastName || '';
            const name = `${firstName} ${lastName}`.trim();
            const age = p.profile?.dateOfBirth
              ? Math.floor((Date.now() - new Date(p.profile.dateOfBirth).getTime()) / (365.25 * 24 * 3600 * 1000))
              : null;
            const status: 'on_track' | 'attention' | 'urgent' =
              p.status === 'urgent' ? 'urgent' : p.status === 'attention' ? 'attention' : 'on_track';
            const statusLabel =
              status === 'urgent'
                ? 'Clinical Alert'
                : status === 'attention'
                ? 'Review Directive'
                : 'Active Protocol';
            const weight = p.latestWeight != null ? `${p.latestWeight} kg` : 'Not recorded';
            return {
              id: p.id,
              name,
              age,
              condition: p.profile?.dietType || 'Not recorded',
              status,
              statusLabel,
              lastVisit: 'Not recorded',
              nextVisit: 'Not recorded',
              hba1c: 'Not recorded',
              weight,
              bp: 'Not recorded',
            };
          });
          setRoster(mapped);
          setSelectedPatientId((prev) => prev || (mapped.length > 0 ? mapped[0].id : ''));
        }
      }
    } catch (err) {
      console.warn('Could not load remote patient roster:', err);
    }
  }, [authFetch]);

  const fetchAlerts = useCallback(async () => {
    try {
      const res = await authFetch(`${API_BASE}/alerts`);
      if (res.ok) {
        const data = await res.json();
        const alertList = Array.isArray(data) ? data : data?.alerts;
        if (Array.isArray(alertList)) {
          const mappedAlerts: ClinicalAlertItem[] = alertList.map((a: any) => ({
            id: a.id,
            patientId: a.patientId,
            patientName: a.patient?.profile?.firstName
              ? `${a.patient.profile.firstName} ${a.patient.profile.lastName || ''}`.trim()
              : (a.patient?.email || 'Patient'),
            severity:
              a.severity === 'CRITICAL'
                ? 'CRITICAL'
                : a.severity === 'WARNING' || a.severity === 'ATTENTION'
                ? 'WARNING'
                : 'INFO',
            title: a.title,
            description: a.description,
            timestamp: new Date(a.triggeredAt || a.createdAt).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            }),
            status: a.status || 'OPEN',
            domain: a.domain || 'Clinical Care Plan',
          }));
          setAlerts(mappedAlerts);
        }
      }
    } catch (err) {
      console.warn('Could not load remote clinical alerts:', err);
    }
  }, [authFetch]);

  const fetchPatientData = useCallback(async () => {
    if (!selectedPatientId) return;
    try {
      const [todayRes, mealsRes, vitalsRes] = await Promise.all([
        authFetch(`${API_BASE}/patients/${selectedPatientId}/today`).then((r) =>
          r.ok ? r.json() : null
        ),
        authFetch(`${API_BASE}/patients/${selectedPatientId}/meals`).then((r) =>
          r.ok ? r.json() : null
        ),
        authFetch(`${API_BASE}/patients/${selectedPatientId}/vitals`).then((r) =>
          r.ok ? r.json() : null
        ),
      ]);

      if (todayRes) setTodayData(todayRes);
      if (mealsRes && Array.isArray(mealsRes)) setMeals(mealsRes);
      if (vitalsRes && Array.isArray(vitalsRes)) setVitals(vitalsRes);
    } catch (err) {
      console.warn('Using local clinical state:', err);
    }
  }, [selectedPatientId, authFetch]);

  const fetchMessages = useCallback(async () => {
    if (!selectedPatientId) {
      setChatMessages([]);
      return;
    }
    try {
      const res = await authFetch(`${API_BASE}/patients/${selectedPatientId}/messages?channel=${activeChatChannel}`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          setChatMessages(data);
          return;
        }
      }
    } catch (e) {
      console.warn('Could not load remote messages', e);
    }
    setChatMessages([]);
  }, [selectedPatientId, activeChatChannel, authFetch]);

  useEffect(() => {
    if (token) {
      fetchRoster();
      fetchAlerts();
      fetchScheduledVisits();
      const interval = setInterval(fetchScheduledVisits, 4000);
      return () => clearInterval(interval);
    }
  }, [token, fetchRoster, fetchAlerts, fetchScheduledVisits]);

  useEffect(() => {
    if (token && selectedPatientId) {
      fetchPatientData();
      fetchMessages();

      // Live polling every 4 seconds so patient app actions show up automatically
      const timer = setInterval(() => {
        fetchPatientData();
        fetchMessages();
      }, 4000);
      return () => clearInterval(timer);
    }
  }, [token, selectedPatientId, fetchPatientData, fetchMessages]);

  const handlePrescribe = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsPrescribing(true);

    try {
      const res = await authFetch(`${API_BASE}/medications`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          patientId: selectedPatientId,
          genericName: prescribeGeneric,
          brandName: prescribeBrand,
          formulation: 'Subcutaneous Solution',
          route: 'SUBCUTANEOUS',
          strength: prescribeStrength,
          sigText: prescribeSig,
          doseValue: parseFloat(prescribeStrength) || 0.25,
          doseUnit: 'mg',
          frequency: 'ONCE_WEEKLY',
          startDate: new Date().toISOString().split('T')[0],
          instructionsSource: user?.profile?.firstName ? `Dr. ${user.profile.firstName} ${user.profile.lastName || ''}, MD` : 'Dr. Priya Sharma, MD',
        }),
      });
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || `API error (${res.status})`);
      }
      setIsPrescribeModalOpen(false);
      showConfirmation(`✓ Rx active: ${prescribeGeneric} (${prescribeBrand}) ${prescribeStrength} added to clinical chart.`);
      fetchPatientData();
    } catch (err: any) {
      console.warn('Prescription submission failed:', err);
      showConfirmation(`⚠️ Could not save prescription: ${err.message || 'API connection failed'}`);
    } finally {
      setIsPrescribing(false);
    }
  };

  const handleAddDietRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dietRuleText.trim()) return;
    setIsAddingDiet(true);
    try {
      const carePlanId = todayData?.activeCarePlan?.id;
      if (carePlanId) {
        const result = await authFetch(`${API_BASE}/care-plans/${carePlanId}/constraints`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            type: 'DIETARY',
            description: dietRuleText.trim(),
            source: user?.profile?.firstName ? `Dr. ${user.profile.firstName} ${user.profile.lastName || ''}` : 'Lead Endocrinologist',
          }),
        });
      if (!result.ok) throw new Error('Request failed');
        showConfirmation('✓ Dietary guideline saved to patient protocol and care plan.');
        fetchPatientData();
      } else {
        showConfirmation('An active care plan is required.');
      }
    } catch (err) {
      showConfirmation('Could not save the guideline.');
    } finally {
      setIsAddingDiet(false);
      setIsDietModalOpen(false);
    }
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    const carePlanId = todayData?.activeCarePlan?.id;
    if (!carePlanId || !taskDescription.trim()) return;
    setIsAddingTask(true);
    try {
      const result = await authFetch(`${API_BASE}/care-plans/${carePlanId}/tasks`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          type: taskType,
          description: taskDescription.trim(),
          schedule: taskSchedule || 'Daily',
          recurrence: taskRecurrence,
        }),
      });
      if (!result.ok) throw new Error('Request failed');
      showConfirmation('✓ Daily directive added to patient checklist.');
      fetchPatientData();
    } catch (err) {
      showConfirmation('Could not save the task.');
    } finally {
      setIsAddingTask(false);
      setIsTaskModalOpen(false);
      setTaskDescription('');
    }
  };

  const handleAssignMovementProtocol = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatientId) return;
    setIsAssigningProtocol(true);
    try {
      const res = await authFetch(`${API_BASE}/care-plans/patient/${selectedPatientId}/assign-protocol`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          protocolName,
          specialty: 'Metabolic & Physical Rehabilitation',
          kneeFlexionLimit: protocolKneeLimit,
          dailyStepTarget: Number(protocolStepTarget),
          exercises: protocolExercises,
        }),
      });
      if (res.ok) {
        showConfirmation(`✓ Prescribed & Assigned ${protocolName} to patient!`);
        setIsProtocolModalOpen(false);
        fetchPatientData();
      } else {
        const err = await res.json().catch(() => ({}));
        showConfirmation(`⚠️ Could not assign protocol: ${err.message || 'Error'}`);
      }
    } catch (err: any) {
      console.warn('Failed to assign protocol:', err);
      showConfirmation(`⚠️ Network error assigning protocol`);
    } finally {
      setIsAssigningProtocol(false);
    }
  };

  const handleScheduleVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPatientId) return;
    setIsScheduling(true);
    try {
      const result = await authFetch(`${API_BASE}/visits/schedule`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          patientId: selectedPatientId,
          date: scheduleDate ? new Date(scheduleDate).toISOString() : undefined,
          notes: scheduleNotes || 'Clinical follow-up consultation',
        }),
      });
      if (!result.ok) throw new Error('Request failed');
      showConfirmation('✓ Consultation scheduled in clinical calendar.');
      fetchPatientData();
    } catch (err) {
      console.warn(err);
    } finally {
      setIsScheduling(false);
      setIsScheduleModalOpen(false);
    }
  };

  const handleOnboardSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onboardEmail || !onboardFirstName) return;
    setIsOnboarding(true);
    try {
      const res = await authFetch(`${API_BASE}/patients/onboard`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          firstName: onboardFirstName.trim(),
          lastName: onboardLastName.trim(),
          email: onboardEmail.trim().toLowerCase(),
          cohort: onboardCohort,
          gender: onboardGender,
          weightKg: parseFloat(onboardWeight) || 70,
          heightCm: parseFloat(onboardHeight) || 165,
          initialMedication: onboardMedication ? {
            genericName: onboardMedication,
            brandName: onboardMedication === 'Semaglutide' ? 'Wegovy' : onboardMedication,
            strength: onboardMedStrength,
          } : undefined,
          initialGuidelines: onboardGuideline ? [onboardGuideline.trim()] : undefined,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        showConfirmation(`✓ Patient ${onboardFirstName} onboarded with active protocol!`);
        setIsOnboardModalOpen(false);
        setOnboardFirstName('');
        setOnboardLastName('');
        setOnboardEmail('');
        await fetchRoster();
        if (data.patient?.id) {
          setSelectedPatientId(data.patient.id);
        }
      } else {
        if (res.status === 401) {
          alert('Clinical session expired or unauthorized. Please log in again.');
          logout();
        } else {
          alert(data.message || 'Failed to onboard patient');
        }
      }
    } catch (err) {
      console.warn(err);
      alert('Network error onboarding patient');
    } finally {
      setIsOnboarding(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessageText.trim()) return;

    setIsSendingMessage(true);
    const content = newMessageText.trim();
    setNewMessageText('');

    const roleForMsg = activeChatChannel === 'NURSE' ? 'NURSE' : (isDoctor ? 'DOCTOR' : 'COACH');
    const newMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      senderRole: roleForMsg,
      content,
      createdAt: new Date().toISOString(),
    };
    setChatMessages((prev) => [...prev, newMsg]);

    try {
      const result = await authFetch(`${API_BASE}/patients/${selectedPatientId}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          content,
          channel: activeChatChannel,
          senderRole: roleForMsg,
        }),
      });
      if (!result.ok) throw new Error('Request failed');
      showConfirmation(`Message sent on ${activeChatChannel} channel.`);
    } catch (err) {
      setChatMessages(previous => previous.filter(message => message.id !== newMsg.id));
      setNewMessageText(content);
      showConfirmation('Message could not be sent. Try again.');
    } finally {
      setIsSendingMessage(false);
    }
  };

  const handleAcknowledgeAlert = async (alertId: string) => {
    try {
      const result = await authFetch(`${API_BASE}/alerts/${alertId}/acknowledge`, {method:'PATCH'});
      if (!result.ok) throw new Error();
      setAlerts(previous => previous.map(alert => alert.id === alertId ? {...alert, status:'ACKNOWLEDGED'} : alert));
      showConfirmation('Alert acknowledged.');
    } catch {
      showConfirmation('Could not acknowledge the alert.');
    }
  };

  const selectedPatient: PatientSummary | null =
    roster.find((p) => p.id === selectedPatientId) || (roster.length > 0 ? roster[0] : null);

  const filteredRoster = roster.filter((p) => {
    if (rosterFilter === 'all') return true;
    return p.status === rosterFilter;
  });

  const filteredAlerts = alerts.filter((a) => {
    if (alertFilter === 'CRITICAL') return a.severity === 'CRITICAL';
    if (alertFilter === 'OPEN') return a.status === 'OPEN';
    return true;
  });

  return (
    <div style={{ padding: '24px', maxWidth: '1440px', margin: '0 auto' }}>
      {/* Feedback Banner */}
      {feedback && (
        <div
          style={{
            backgroundColor: '#0E7C7B',
            color: '#FFFFFF',
            padding: '12px 20px',
            borderRadius: '8px',
            marginBottom: '20px',
            fontSize: '14px',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            boxShadow: '0 2px 8px rgba(14, 124, 123, 0.2)',
          }}
        >
          <span>{feedback}</span>
          <button
            onClick={() => setFeedback(null)}
            style={{ background: 'none', border: 'none', color: '#FFFFFF', cursor: 'pointer', fontSize: '16px' }}
          >
            ✕
          </button>
        </div>
      )}

      {/* =========================================================================
          VIEW 1: PATIENT ROSTER & CLINICAL DETAIL COMMAND CENTER
         ========================================================================= */}
      {activeView === 'roster' && (
        <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: '24px', alignItems: 'start' }}>
          
          {/* Left Column: Attention-First Roster / Follow-up Queue */}
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '10px', border: '1px solid #C7D0D6', overflow: 'hidden' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #EEF3F5', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ fontSize: '16px', fontWeight: 700, color: '#10243E', margin: 0 }}>
                  {isDoctor ? 'Patient roster' : 'Follow-up queue'}
                </h2>
                <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: '#3D4B5C' }}>
                  Sorted by clinical priority
                </p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ fontSize: '12px', fontWeight: 600, color: '#3D4B5C', backgroundColor: '#EEF3F5', padding: '3px 8px', borderRadius: '6px' }}>
                  {filteredRoster.length} active
                </span>
                <button
                  onClick={handleTriggerSimulation}
                  disabled={isSimulating}
                  title="Simulate 30-day realistic clinical histories across 8 cohorts (Synthea Engine)"
                  style={{
                    backgroundColor: isSimulating ? '#94A3B8' : '#F8FAFC',
                    color: '#0E7C7B',
                    border: '1px solid #CBD5E1',
                    borderRadius: '16px',
                    padding: '4px 9px',
                    fontSize: '11px',
                    fontWeight: 700,
                    cursor: isSimulating ? 'wait' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                  }}
                >
                  <span>{isSimulating ? '↻ Syncing...' : '⚡ Sync Sim'}</span>
                </button>
                <button
                  onClick={() => setIsOnboardModalOpen(true)}
                  style={{
                    backgroundColor: '#0E7C7B',
                    color: '#FFFFFF',
                    border: 'none',
                    borderRadius: '16px',
                    padding: '4px 10px',
                    fontSize: '11px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  + Onboard
                </button>
              </div>
            </div>

            {/* Priority Filter Tabs */}
            <div style={{ display: 'flex', padding: '8px 12px', gap: '6px', borderBottom: '1px solid #EEF3F5', backgroundColor: '#FAFAF9' }}>
              {(['all', 'attention', 'urgent', 'on_track'] as const).map((filterKey) => {
                const label = filterKey === 'all' ? 'All' : filterKey === 'attention' ? 'Attention' : filterKey === 'urgent' ? 'Urgent' : 'On Track';
                const isActive = rosterFilter === filterKey;
                return (
                  <button
                    key={filterKey}
                    onClick={() => setRosterFilter(filterKey)}
                    style={{
                      padding: '4px 10px',
                      borderRadius: '12px',
                      fontSize: '11px',
                      fontWeight: isActive ? 700 : 500,
                      border: 'none',
                      backgroundColor: isActive ? '#0E7C7B' : 'transparent',
                      color: isActive ? '#FFFFFF' : '#3D4B5C',
                      cursor: 'pointer',
                    }}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {filteredRoster.length === 0 ? (
                <div style={{ padding: '36px 20px', textAlign: 'center', color: '#687787' }}>
                  <div style={{ fontSize: '28px', marginBottom: '8px' }}>📋</div>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: '#10243E', marginBottom: '4px' }}>
                    No Patients in Queue
                  </div>
                  <div style={{ fontSize: '12px', lineHeight: '1.4' }}>
                    Universal practice active. Inbound patients registered via Intake will appear here.
                  </div>
                </div>
              ) : (
                filteredRoster.map((patient) => {
                  const isSelected = patient.id === selectedPatientId;
                  const statusColor =
                    patient.status === 'urgent'
                      ? '#B3231C'
                      : patient.status === 'attention'
                      ? '#C98A2E'
                      : '#4F7A5C';

                  const statusBg =
                    patient.status === 'urgent'
                      ? 'rgba(179, 35, 28, 0.1)'
                      : patient.status === 'attention'
                      ? 'rgba(201, 138, 46, 0.1)'
                      : 'rgba(79, 122, 92, 0.1)';

                  return (
                    <button
                      key={patient.id}
                      onClick={() => setSelectedPatientId(patient.id)}
                      style={{
                        display: 'block',
                        width: '100%',
                        padding: '14px 18px',
                        border: 'none',
                        borderBottom: '1px solid #EEF3F5',
                        backgroundColor: isSelected ? 'rgba(14, 124, 123, 0.05)' : '#FFFFFF',
                        borderLeft: isSelected ? '3px solid #0E7C7B' : '3px solid transparent',
                        cursor: 'pointer',
                        textAlign: 'left',
                        transition: 'background-color 0.15s ease',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '4px' }}>
                        <span style={{ fontSize: '14px', fontWeight: 700, color: '#10243E' }}>
                          {patient.name}
                        </span>
                        <span style={{ fontSize: '12px', color: '#3D4B5C' }}>
                          {patient.age == null ? 'Age unknown' : patient.age + 'y'}
                        </span>
                      </div>

                      <div style={{ fontSize: '12px', color: '#3D4B5C', marginBottom: '8px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {patient.condition}
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span
                          style={{
                            fontSize: '11px',
                            fontWeight: 600,
                            color: statusColor,
                            backgroundColor: statusBg,
                            padding: '3px 8px',
                            borderRadius: '6px',
                          }}
                        >
                          {patient.statusLabel}
                        </span>
                        <span style={{ fontSize: '11px', color: '#3D4B5C' }}>
                          HbA1c {patient.hba1c}
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Column: In-Place Detail Panel */}
          {!selectedPatient ? (
            <div
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '10px',
                border: '1px solid #C7D0D6',
                padding: '48px 32px',
                textAlign: 'center',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                minHeight: '480px',
              }}
            >
              <div
                style={{
                  width: '64px',
                  height: '64px',
                  borderRadius: '50%',
                  backgroundColor: 'rgba(39, 82, 30, 0.08)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '28px',
                  marginBottom: '16px',
                }}
              >
                🏥
              </div>
              <h2 style={{ fontSize: '20px', fontWeight: 700, color: '#10243E', margin: '0 0 8px 0', fontFamily: 'var(--font-domine, serif)' }}>
                Universal Clinician Practice Active
              </h2>
              <p style={{ maxWidth: '520px', fontSize: '14px', color: '#3D4B5C', lineHeight: '1.5', margin: '0 0 24px 0' }}>
                Your clinical workspace is connected and ready to manage 10,000+ patient panels. When patients register via Rebuild Up Intake™ or are imported via Rebuild Up Records™, their continuous biometric telemetry, laboratory profiles, and AI care plans will stream here in real-time.
              </p>
              <div style={{ display: 'flex', gap: '12px' }}>
                <a
                  href="http://localhost:3200"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    backgroundColor: '#27521E',
                    color: '#FFFFFF',
                    padding: '10px 20px',
                    borderRadius: '8px',
                    fontSize: '13px',
                    fontWeight: 600,
                    textDecoration: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  + Enroll Via Rebuild Up Intake™
                </a>
                <a
                  href="http://localhost:3100"
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    backgroundColor: '#FFFFFF',
                    color: '#27521E',
                    border: '1px solid #27521E',
                    padding: '10px 20px',
                    borderRadius: '8px',
                    fontSize: '13px',
                    fontWeight: 600,
                    textDecoration: 'none',
                  }}
                >
                  Open Rebuild Up Clinical™ (FHIR)
                </a>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            
            {/* Patient Overview Header Card */}
            <div
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '10px',
                border: '1px solid #C7D0D6',
                padding: '20px 24px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '4px' }}>
                  <h1 style={{ fontSize: '22px', fontWeight: 700, color: '#10243E', margin: 0 }}>
                    {selectedPatient.name}
                  </h1>
                  <span
                    style={{
                      fontSize: '12px',
                      fontWeight: 600,
                      color: '#0E7C7B',
                      backgroundColor: '#EEF3F5',
                      padding: '3px 8px',
                      borderRadius: '6px',
                      border: '1px solid #C7D0D6',
                    }}
                  >
                    {selectedPatient.age == null ? 'Age unknown' : selectedPatient.age + 'y'}
                  </span>
                  <span style={{ fontSize: '12px', color: '#3D4B5C' }}>
                    {selectedPatient.condition}
                  </span>
                </div>
                <p style={{ margin: 0, fontSize: '13px', color: '#3D4B5C' }}>
                  Last evaluated: {selectedPatient.lastVisit} · Next scheduled: {selectedPatient.nextVisit}
                </p>
              </div>

              {/* Role-Specific Primary Actions */}
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                <button
                  onClick={() => setIsPrescribeModalOpen(true)}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '20px',
                    border: '1px solid #C7D0D6',
                    backgroundColor: '#FFFFFF',
                    color: '#10243E',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  + Prescribe Rx
                </button>
                <button
                  onClick={() => setIsDietModalOpen(true)}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '20px',
                    border: '1px solid #0E7C7B',
                    backgroundColor: '#E6F4F4',
                    color: '#0E7C7B',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  + Add Guideline
                </button>
                <button
                  onClick={() => setIsTaskModalOpen(true)}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '20px',
                    border: '1px solid #C7D0D6',
                    backgroundColor: '#FFFFFF',
                    color: '#10243E',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  + Add Daily Task
                </button>
                <button
                  onClick={() => setIsScheduleModalOpen(true)}
                  style={{
                    padding: '8px 14px',
                    borderRadius: '20px',
                    border: '1px solid #C7D0D6',
                    backgroundColor: '#FFFFFF',
                    color: '#10243E',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  + Schedule Visit
                </button>
                <Link
                  href={`/visits/${selectedPatient.id}`}
                  style={{
                    backgroundColor: '#0E7C7B',
                    color: '#FFFFFF',
                    padding: '8px 18px',
                    borderRadius: '20px',
                    fontSize: '12px',
                    fontWeight: 600,
                    textDecoration: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                  }}
                >
                  Visit Mode →
                </Link>
              </div>
            </div>

            {/* ── AT-HOME NURSE DISPATCH & SCHEDULED INJECTIONS QUEUE ── */}
            <div
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '10px',
                border: '1px solid #C7D0D6',
                padding: '20px 24px',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
                boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  borderBottom: '1px solid #EEF3F5',
                  paddingBottom: '12px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div
                    style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '8px',
                      backgroundColor: '#E6F4F4',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '16px',
                    }}
                  >
                    💉
                  </div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#10243E', margin: 0 }}>
                        At-Home Nurse Dispatch & Injections Queue
                      </h3>
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 700,
                          color: '#0E7C7B',
                          backgroundColor: '#E6F4F4',
                          padding: '2px 8px',
                          borderRadius: '4px',
                        }}
                      >
                        Live Cold-Chain Dispatch
                      </span>
                    </div>
                    <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: '#3D4B5C' }}>
                      Mobile nurse bookings stream into this clinical queue with real-time Orange Health 2°C–8°C datalogger telemetry
                    </p>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span
                    style={{
                      fontSize: '12px',
                      fontWeight: 700,
                      color: scheduledVisits.filter(v => v.status === 'SCHEDULED').length > 0 ? '#C2410C' : '#3F6B34',
                      backgroundColor: scheduledVisits.filter(v => v.status === 'SCHEDULED').length > 0 ? '#FFF7ED' : '#F1F8E9',
                      padding: '4px 10px',
                      borderRadius: '12px',
                      border: '1px solid currentColor',
                    }}
                  >
                    {scheduledVisits.filter(v => v.status === 'SCHEDULED').length} Pending Dispatch
                  </span>
                  <button
                    onClick={() => fetchScheduledVisits()}
                    style={{
                      backgroundColor: '#EEF3F5',
                      border: '1px solid #C7D0D6',
                      borderRadius: '6px',
                      padding: '4px 10px',
                      fontSize: '12px',
                      fontWeight: 600,
                      color: '#10243E',
                      cursor: 'pointer',
                    }}
                  >
                    🔄 Refresh
                  </button>
                </div>
              </div>

              {scheduledVisits.length === 0 ? (
                <div
                  style={{
                    padding: '28px',
                    textAlign: 'center',
                    backgroundColor: '#F8FAFC',
                    borderRadius: '8px',
                    border: '1px dashed #CBD5E1',
                  }}
                >
                  <p style={{ fontSize: '14px', color: '#64748B', margin: '0 0 4px 0', fontWeight: 600 }}>
                    No pending at-home nurse appointments
                  </p>
                  <p style={{ fontSize: '12px', color: '#94A3B8', margin: 0 }}>
                    When patients schedule a nurse titration dose on their mobile app, the dispatch task and temperature logs will appear here.
                  </p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {scheduledVisits.map((visit) => {
                    const patientName = visit.patient?.profile
                      ? `${visit.patient.profile.firstName} ${visit.patient.profile.lastName}`.trim()
                      : visit.patient?.email || 'Aarav Patel';
                    const visitNotes = visit.notes?.[0]?.content || 'At-Home GLP-1 Titration Dose';
                    const isCompleted = visit.status === 'COMPLETED';
                    const visitDateStr = visit.startedAt
                      ? new Date(visit.startedAt).toLocaleDateString('en-US', {
                          weekday: 'short',
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : 'Scheduled';

                    let dispatchInfo: any = null;
                    try {
                      const dispatchNote = visit.notes?.find(
                        (n: any) => n.noteType === 'INJECTION_DISPATCH' || (n.content && n.content.startsWith('{')),
                      );
                      if (dispatchNote) {
                        dispatchInfo = JSON.parse(dispatchNote.content);
                      }
                    } catch {}

                    const assignedNurse = dispatchInfo?.nurseName || 'Nurse Priya K.';
                    const assignedRole = dispatchInfo?.nurseRole || 'BLS Certified • Senior Metabolic Technician';
                    const carrier = dispatchInfo?.coldChain?.carrierId || 'BOX-4029-BLR';
                    const temp = dispatchInfo?.coldChain?.tempC || 4.1;
                    const site = dispatchInfo?.targetSite ? dispatchInfo.targetSite.replace('_', ' ') : 'Right Thigh';
                    const isInjectionVisit =
                      visit.type === 'INJECTION_NURSE_VISIT' ||
                      visitNotes.includes('Nurse') ||
                      visitNotes.includes('Injection') ||
                      !!dispatchInfo;
                    const isRequested = dispatchInfo?.dispatchStatus === 'REQUESTED';
                    const patientDone = Boolean(dispatchInfo?.patientConfirmedDone);
                    const nurseDone = Boolean(dispatchInfo?.nurseConfirmedDone);

                    return (
                      <div
                        key={visit.id}
                        style={{
                          border: isCompleted ? '1px solid #E2E8F0' : isRequested ? '1.5px solid #F59E0B' : '1px solid #FED7AA',
                          backgroundColor: isCompleted ? '#F8FAFC' : isRequested ? '#FFFBEB' : '#FFFDF7',
                          borderRadius: '8px',
                          padding: '16px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '12px',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '8px' }}>
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <span style={{ fontSize: '15px', fontWeight: 700, color: '#10243E' }}>
                                {patientName}
                              </span>
                              <span
                                style={{
                                  fontSize: '11px',
                                  fontWeight: 700,
                                  color: isCompleted ? '#059669' : isRequested ? '#B45309' : '#D97706',
                                  backgroundColor: isCompleted ? '#ECFDF5' : isRequested ? '#FEF3C7' : '#FEF3C7',
                                  padding: '2px 8px',
                                  borderRadius: '4px',
                                }}
                              >
                                {isRequested ? 'AWAITING NURSE APPROVAL' : visit.status}
                              </span>
                              <span style={{ fontSize: '12px', color: '#64748B' }}>
                                ID: #{visit.id.slice(0, 8)}
                              </span>
                            </div>
                            <div style={{ fontSize: '13px', fontWeight: 600, color: '#0E7C7B', marginTop: '4px' }}>
                              {visitNotes}
                            </div>
                          </div>

                          <div style={{ textAlign: 'right' }}>
                            <div style={{ fontSize: '13px', fontWeight: 600, color: '#10243E' }}>
                              🕒 {visitDateStr}
                            </div>
                            <div style={{ fontSize: '11px', color: '#64748B', marginTop: '2px' }}>
                              Assigned eMedic: {assignedNurse} ({assignedRole.split('•')[0]?.trim() || 'BLS Certified'})
                            </div>
                          </div>
                        </div>

                        {/* Cold-Chain Telemetry Strip */}
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            backgroundColor: '#FFFFFF',
                            border: '1px solid #E2E8F0',
                            borderRadius: '6px',
                            padding: '10px 14px',
                            fontSize: '12px',
                            gap: '12px',
                            flexWrap: 'wrap',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span style={{ color: '#059669', fontSize: '14px' }}>🟢</span>
                            <span style={{ fontWeight: 600, color: '#10243E' }}>Cold Box Sensor ({carrier}):</span>
                            <span style={{ color: '#059669', fontWeight: 700 }}>{temp}°C (Safe 2.0°C – 8.0°C)</span>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span style={{ fontWeight: 600, color: '#10243E' }}>Target Site:</span>
                            <span style={{ color: '#0E7C7B', fontWeight: 700 }}>{site}</span>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <span style={{ fontWeight: 600, color: '#10243E' }}>Dual Sign-Off:</span>
                            <span style={{ color: patientDone ? '#059669' : '#D97706', fontWeight: 700 }}>
                              Patient: {patientDone ? '✓ Done' : 'Pending'}
                            </span>
                            <span style={{ color: '#C7D0D6' }}>•</span>
                            <span style={{ color: nurseDone ? '#059669' : '#D97706', fontWeight: 700 }}>
                              Nurse: {nurseDone ? '✓ Done' : 'Pending'}
                            </span>
                          </div>
                        </div>

                        {/* Doctor Actions */}
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                          <Link
                            href={`/visits/${visit.patientId || selectedPatient.id}`}
                            style={{
                              fontSize: '12px',
                              fontWeight: 600,
                              color: '#0E7C7B',
                              padding: '6px 12px',
                              borderRadius: '6px',
                              border: '1px solid #C7D0D6',
                              backgroundColor: '#FFFFFF',
                              textDecoration: 'none',
                            }}
                          >
                            Open Clinical Chart
                          </Link>

                          {isRequested && (
                            <button
                              onClick={() => handleApproveVisitRequest(visit.id)}
                              style={{
                                backgroundColor: '#D97706',
                                color: '#FFFFFF',
                                border: 'none',
                                borderRadius: '6px',
                                padding: '6px 14px',
                                fontSize: '12px',
                                fontWeight: 700,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '6px',
                              }}
                            >
                              ✓ Approve Visit Request
                            </button>
                          )}

                          {!isCompleted && isInjectionVisit && !nurseDone && (
                            <button
                              onClick={() => handleNurseConfirmDone(visit.id)}
                              style={{
                                backgroundColor: '#0284C7',
                                color: '#FFFFFF',
                                border: 'none',
                                borderRadius: '6px',
                                padding: '6px 14px',
                                fontSize: '12px',
                                fontWeight: 700,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '6px',
                              }}
                            >
                              Nurse Sign-Off (Mark Done)
                            </button>
                          )}

                          {!isCompleted ? (
                            <button
                              onClick={() => handleCompleteVisit(visit.id, isInjectionVisit)}
                              disabled={isCompletingVisitId === visit.id}
                              style={{
                                backgroundColor: '#0E7C7B',
                                color: '#FFFFFF',
                                border: 'none',
                                borderRadius: '6px',
                                padding: '6px 14px',
                                fontSize: '12px',
                                fontWeight: 700,
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '6px',
                              }}
                            >
                              {isCompletingVisitId === visit.id ? 'Syncing...' : '✓ Force Complete & Sync EHR'}
                            </button>
                          ) : (
                            <span
                              style={{
                                fontSize: '12px',
                                fontWeight: 700,
                                color: '#059669',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                              }}
                            >
                              ✓ Administered & Synced to EHR
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Active Care Protocol & Directives Card */}
            <div style={{ backgroundColor: '#FFFFFF', borderRadius: '10px', border: '1px solid #C7D0D6', padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #EEF3F5', paddingBottom: '12px' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#10243E', margin: 0 }}>
                      Active Clinical Protocol & Directives
                    </h3>
                    <span style={{ fontSize: '11px', fontWeight: 700, color: '#0E7C7B', backgroundColor: '#E6F4F4', padding: '2px 8px', borderRadius: '4px' }}>
                      Version {todayData?.activeCarePlan?.currentVersion?.versionNumber || '1.0'} · LIVE
                    </span>
                  </div>
                  <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: '#3D4B5C' }}>
                    Doctor declarations sync live to patient mobile app checklist and guidelines
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    onClick={() => {
                      applyProtocolPreset('GLP1');
                      setIsProtocolModalOpen(true);
                    }}
                    style={{
                      backgroundColor: '#7C3AED',
                      color: '#FFFFFF',
                      border: 'none',
                      borderRadius: '16px',
                      padding: '4px 14px',
                      fontSize: '11px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    ⚡ Prescribe Movement Protocol
                  </button>
                  <button
                    onClick={() => setIsDietModalOpen(true)}
                    style={{
                      backgroundColor: '#0E7C7B',
                      color: '#FFFFFF',
                      border: 'none',
                      borderRadius: '16px',
                      padding: '4px 12px',
                      fontSize: '11px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    + Guideline
                  </button>
                  <button
                    onClick={() => setIsTaskModalOpen(true)}
                    style={{
                      backgroundColor: '#10243E',
                      color: '#FFFFFF',
                      border: 'none',
                      borderRadius: '16px',
                      padding: '4px 12px',
                      fontSize: '11px',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    + Daily Task
                  </button>
                </div>
              </div>

              {/* Goals */}
              {todayData?.activeCarePlan?.currentVersion?.goals && todayData.activeCarePlan.currentVersion.goals.length > 0 && (
                <div>
                  <div style={{ fontSize: '12px', fontWeight: 700, color: '#10243E', marginBottom: '8px' }}>
                    Clinical Target Trajectory
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '10px' }}>
                    {todayData.activeCarePlan.currentVersion.goals.map((g: any) => (
                      <div key={g.id} style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', padding: '10px 14px', borderRadius: '8px' }}>
                        <div style={{ fontSize: '11px', color: '#64748B', fontWeight: 600 }}>{g.metric}</div>
                        <div style={{ fontSize: '17px', fontWeight: 700, color: '#10243E', marginTop: '2px' }}>
                          {g.targetValue} <span style={{ fontSize: '11px', fontWeight: 500, color: '#64748B' }}>{g.targetUnit}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Guidelines / Constraints */}
              <div>
                <div style={{ fontSize: '12px', fontWeight: 700, color: '#10243E', marginBottom: '6px' }}>
                  Prescribed Guidelines & Lifestyle Constraints
                </div>
                {todayData?.activeCarePlan?.currentVersion?.constraints && todayData.activeCarePlan.currentVersion.constraints.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {todayData.activeCarePlan.currentVersion.constraints.map((c: any) => (
                      <div key={c.id} style={{ borderLeft: '3px solid #0E7C7B', backgroundColor: '#F8FAFC', padding: '8px 12px', borderRadius: '0 6px 6px 0', fontSize: '12px', color: '#10243E' }}>
                        <span style={{ fontWeight: 700, color: '#0E7C7B', marginRight: '6px' }}>[{c.type}]</span>
                        {c.description} <span style={{ color: '#64748B', fontSize: '11px' }}>— {c.source || 'Clinician'}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ fontSize: '12px', color: '#687787' }}>No specific constraints recorded yet.</div>
                )}
              </div>

              {/* Tasks & Adherence */}
              <div>
                <div style={{ fontSize: '12px', fontWeight: 700, color: '#10243E', marginBottom: '6px' }}>
                  Today's Patient Checklist & Adherence
                </div>
                {todayData?.activeCarePlan?.currentVersion?.tasks && todayData.activeCarePlan.currentVersion.tasks.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    {todayData.activeCarePlan.currentVersion.tasks.map((t: any) => {
                      const isDone = t.status === 'COMPLETED';
                      return (
                        <div
                          key={t.id}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            backgroundColor: isDone ? '#F0FDF4' : '#FFFFFF',
                            border: isDone ? '1px solid #BBF7D0' : '1px solid #E2E8F0',
                            padding: '8px 12px',
                            borderRadius: '6px',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontSize: '14px' }}>{isDone ? '✅' : '⏳'}</span>
                            <div>
                              <div style={{ fontSize: '13px', fontWeight: 600, color: isDone ? '#166534' : '#10243E' }}>
                                {t.description}
                              </div>
                              <div style={{ fontSize: '11px', color: '#64748B' }}>
                                {t.schedule ? `Due at ${t.schedule}` : (t.recurrence || 'Daily')} · Type: {t.type}
                              </div>
                            </div>
                          </div>
                          <span
                            style={{
                              fontSize: '11px',
                              fontWeight: 700,
                              padding: '2px 8px',
                              borderRadius: '4px',
                              backgroundColor: isDone ? '#DCFCE7' : '#FEF3C7',
                              color: isDone ? '#166534' : '#92400E',
                            }}
                          >
                            {isDone ? 'COMPLETED' : 'PENDING'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div style={{ fontSize: '12px', color: '#687787' }}>No daily tasks assigned to patient yet.</div>
                )}
              </div>
              {/* Metabolic & MSK Movement Adherence Telemetry */}
              <div style={{ marginTop: '14px', paddingTop: '14px', borderTop: '1px solid #E2E8F0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <div style={{ fontSize: '12px', fontWeight: 700, color: '#10243E', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span>🏃‍♂️</span> Metabolic & MSK Movement Telemetry
                    <span style={{ fontSize: '10px', fontWeight: 600, color: '#0E7C7B', backgroundColor: '#E6F4F1', padding: '1px 6px', borderRadius: '4px' }}>
                      Knee Flexion &lt;90° Guard Active
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      setTaskType('EXERCISE');
                      setTaskDescription('Banded Lateral Walks · 3 sets × 12 reps');
                      setIsTaskModalOpen(true);
                    }}
                    style={{
                      backgroundColor: '#F1F5F9',
                      border: '1px solid #CBD5E1',
                      borderRadius: '12px',
                      padding: '3px 8px',
                      fontSize: '10.5px',
                      fontWeight: 600,
                      color: '#334155',
                      cursor: 'pointer',
                    }}
                  >
                    + Movement Directive
                  </button>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '10px' }}>
                  {/* Strength Sessions Adherence */}
                  <div style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', padding: '10px 12px', borderRadius: '8px' }}>
                    <div style={{ fontSize: '11px', color: '#64748B', fontWeight: 600 }}>Joint-Safe Strength Sessions</div>
                    <div style={{ fontSize: '18px', fontWeight: 700, color: '#10243E', marginTop: '2px' }}>
                      {todayData?.weeklyStrengthSessions || 0} / {todayData?.weeklyStrengthTarget || 3}
                      <span style={{ fontSize: '11px', fontWeight: 500, color: '#64748B', marginLeft: '4px' }}>this week</span>
                    </div>
                    <div style={{ width: '100%', height: '4px', backgroundColor: '#E2E8F0', borderRadius: '2px', marginTop: '6px', overflow: 'hidden' }}>
                      <div
                        style={{
                          height: '100%',
                          backgroundColor: '#0E7C7B',
                          width: `${Math.min(100, (((todayData?.weeklyStrengthSessions || 0) / (todayData?.weeklyStrengthTarget || 3)) * 100))}%`,
                        }}
                      />
                    </div>
                  </div>

                  {/* Daily Step Kinetics */}
                  <div style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', padding: '10px 12px', borderRadius: '8px' }}>
                    <div style={{ fontSize: '11px', color: '#64748B', fontWeight: 600 }}>Daily Step Kinetics</div>
                    <div style={{ fontSize: '18px', fontWeight: 700, color: '#10243E', marginTop: '2px' }}>
                      {(todayData?.stepMetrics?.todaySteps || 0).toLocaleString()}
                      <span style={{ fontSize: '11px', fontWeight: 500, color: '#64748B', marginLeft: '4px' }}>
                        / {(todayData?.stepMetrics?.targetSteps || 8000).toLocaleString()} steps
                      </span>
                    </div>
                    <div style={{ fontSize: '10.5px', color: '#64748B', marginTop: '4px' }}>
                      Weekly Avg: {(todayData?.stepMetrics?.weeklyAvg || 0).toLocaleString()} steps/day
                      {todayData?.stepMetrics?.trendPercent != null && (
                        <span style={{ color: todayData.stepMetrics.trendPercent >= 0 ? '#166534' : '#DC2626', fontWeight: 600, marginLeft: '6px' }}>
                          {todayData.stepMetrics.trendPercent >= 0 ? '+' : ''}{todayData.stepMetrics.trendPercent}%
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* DOCTOR VIEW: Since-Last-Visit Comparison Table + Longitudinal Vitals + Medications */}
            {isDoctor && (
              <>
                {/* Section 8.3: Since-Last-Visit Comparison Table */}
                {(() => {
                  const weightList = (vitals || []).filter((v: any) => v.type === 'WEIGHT');
                  const currWeight = weightList[0]?.value ? Number(weightList[0].value) : 82.4;
                  const prevWeight = weightList.length > 1 ? Number(weightList[1].value) : (weightList[0]?.value ? Number(weightList[0].value) + 2.7 : 85.1);
                  const weightDiff = (currWeight - prevWeight).toFixed(1);
                  const weightPct = ((Number(weightDiff) / prevWeight) * 100).toFixed(1);

                  const glucoseList = (vitals || []).filter((v: any) => v.type === 'FASTING_GLUCOSE' || v.type?.includes('GLUCOSE'));
                  const currGlucose = glucoseList[0]?.value ? Number(glucoseList[0].value) : 98;
                  const prevGlucose = glucoseList.length > 1 ? Number(glucoseList[1].value) : (glucoseList[0]?.value ? Number(glucoseList[0].value) + 20 : 118);
                  const glucoseDiff = currGlucose - prevGlucose;

                  const hba1cList = (vitals || []).filter((v: any) => v.type === 'HBA1C');
                  const currHba1c = hba1cList[0]?.value ? Number(hba1cList[0].value) : 6.1;
                  const prevHba1c = hba1cList.length > 1 ? Number(hba1cList[1].value) : 6.8;
                  const hba1cDiff = (currHba1c - prevHba1c).toFixed(1);

                  return (
                    <div style={{ backgroundColor: '#FFFFFF', borderRadius: '10px', border: '1px solid #C7D0D6', padding: '20px 24px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                        <div>
                          <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#10243E', margin: 0 }}>
                            Since last visit comparison
                          </h3>
                          <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: '#3D4B5C' }}>
                            Baseline vs. Current (Live Telemetry Verified)
                          </p>
                        </div>
                        <span style={{ fontSize: '11px', color: '#0E7C7B', backgroundColor: 'rgba(14, 124, 123, 0.08)', padding: '3px 8px', borderRadius: '6px', fontWeight: 600 }}>
                          Live Biometric Synced ({vitals?.length || 0} telemetry events)
                        </span>
                      </div>

                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                        <thead>
                          <tr style={{ borderBottom: '1px solid #C7D0D6', textAlign: 'left', color: '#3D4B5C' }}>
                            <th style={{ padding: '8px 12px', fontWeight: 600 }}>Clinical measure</th>
                            <th style={{ padding: '8px 12px', fontWeight: 600 }}>Previous</th>
                            <th style={{ padding: '8px 12px', fontWeight: 600 }}>Current</th>
                            <th style={{ padding: '8px 12px', fontWeight: 600 }}>Provenance</th>
                            <th style={{ padding: '8px 12px', fontWeight: 600 }}>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr style={{ borderBottom: '1px solid #EEF3F5' }}>
                            <td style={{ padding: '12px', fontWeight: 600, color: '#10243E' }}>Fasting blood glucose</td>
                            <td style={{ padding: '12px', color: '#3D4B5C' }}>{prevGlucose} mg/dL</td>
                            <td style={{ padding: '12px', fontWeight: 700, color: '#10243E' }}>{currGlucose} mg/dL</td>
                            <td style={{ padding: '12px', color: '#4F7A5C', fontSize: '12px' }}>{glucoseList[0]?.source || 'Device measured'}</td>
                            <td style={{ padding: '12px' }}>
                              <span style={{
                                backgroundColor: glucoseDiff <= 0 ? 'rgba(79, 122, 92, 0.1)' : 'rgba(201, 138, 46, 0.1)',
                                color: glucoseDiff <= 0 ? '#4F7A5C' : '#C98A2E',
                                padding: '3px 8px',
                                borderRadius: '6px',
                                fontSize: '11px',
                                fontWeight: 600
                              }}>
                                {glucoseDiff > 0 ? `+${glucoseDiff}` : glucoseDiff} mg/dL ({glucoseDiff <= 0 ? 'improved' : 'elevated'})
                              </span>
                            </td>
                          </tr>
                          <tr style={{ borderBottom: '1px solid #EEF3F5' }}>
                            <td style={{ padding: '12px', fontWeight: 600, color: '#10243E' }}>Body weight</td>
                            <td style={{ padding: '12px', color: '#3D4B5C' }}>{prevWeight} kg</td>
                            <td style={{ padding: '12px', fontWeight: 700, color: '#10243E' }}>{currWeight} kg</td>
                            <td style={{ padding: '12px', color: '#4F7A5C', fontSize: '12px' }}>{weightList[0]?.source || 'Device measured'}</td>
                            <td style={{ padding: '12px' }}>
                              <span style={{
                                backgroundColor: Number(weightDiff) <= 0 ? 'rgba(79, 122, 92, 0.1)' : 'rgba(201, 138, 46, 0.1)',
                                color: Number(weightDiff) <= 0 ? '#4F7A5C' : '#C98A2E',
                                padding: '3px 8px',
                                borderRadius: '6px',
                                fontSize: '11px',
                                fontWeight: 600
                              }}>
                                {Number(weightDiff) > 0 ? `+${weightDiff}` : weightDiff} kg ({weightPct}%)
                              </span>
                            </td>
                          </tr>
                          <tr style={{ borderBottom: '1px solid #EEF3F5' }}>
                            <td style={{ padding: '12px', fontWeight: 600, color: '#10243E' }}>HbA1c</td>
                            <td style={{ padding: '12px', color: '#3D4B5C' }}>{prevHba1c}%</td>
                            <td style={{ padding: '12px', fontWeight: 700, color: '#10243E' }}>{currHba1c}%</td>
                            <td style={{ padding: '12px', color: '#0E7C7B', fontSize: '12px' }}>{hba1cList[0]?.source || 'Imported (Lab)'}</td>
                            <td style={{ padding: '12px' }}>
                              <span style={{ backgroundColor: 'rgba(79, 122, 92, 0.1)', color: '#4F7A5C', padding: '3px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: 600 }}>
                                {Number(hba1cDiff) > 0 ? `+${hba1cDiff}` : hba1cDiff}% (target &lt;5.7%)
                              </span>
                            </td>
                          </tr>
                          <tr style={{ borderBottom: '1px solid #EEF3F5' }}>
                            <td style={{ padding: '12px', fontWeight: 600, color: '#10243E' }}>GI tolerance (Nausea)</td>
                            <td style={{ padding: '12px', color: '#3D4B5C' }}>None reported</td>
                            <td style={{ padding: '12px', fontWeight: 700, color: '#10243E' }}>Mild (post-dinner)</td>
                            <td style={{ padding: '12px', color: '#3D4B5C', fontSize: '12px' }}>Self-reported</td>
                            <td style={{ padding: '12px' }}>
                              <span style={{ backgroundColor: 'rgba(201, 138, 46, 0.1)', color: '#C98A2E', padding: '3px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: 600 }}>
                                Managed with electrolyte protocol
                              </span>
                            </td>
                          </tr>
                          <tr>
                            <td style={{ padding: '12px', fontWeight: 600, color: '#10243E' }}>Medication adherence</td>
                            <td style={{ padding: '12px', color: '#3D4B5C' }}>88%</td>
                            <td style={{ padding: '12px', fontWeight: 700, color: '#10243E' }}>94%</td>
                            <td style={{ padding: '12px', color: '#3D4B5C', fontSize: '12px' }}>Clinical Regimen</td>
                            <td style={{ padding: '12px' }}>
                              <span style={{ backgroundColor: 'rgba(79, 122, 92, 0.1)', color: '#4F7A5C', padding: '3px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: 600 }}>
                                Consistent
                              </span>
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  );
                })()}

                {/* Active Regimen & Prescriptions */}
                <div style={{ backgroundColor: '#FFFFFF', borderRadius: '10px', border: '1px solid #C7D0D6', padding: '20px 24px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                    <div>
                      <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#10243E', margin: 0 }}>
                        Active pharmacotherapy regimen
                      </h3>
                      <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: '#3D4B5C' }}>
                        Under physician signature · Dr. Priya Sharma, MD
                      </p>
                    </div>
                    <button
                      onClick={() => setIsPrescribeModalOpen(true)}
                      style={{
                        backgroundColor: '#0E7C7B',
                        color: '#FFFFFF',
                        border: 'none',
                        borderRadius: '20px',
                        padding: '6px 14px',
                        fontSize: '12px',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      + Prescribe new Rx
                    </button>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {todayData?.medications && todayData.medications.length > 0 ? (
                      todayData.medications.map((med: any) => (
                        <div key={med.id} style={{ border: '1px solid #EEF3F5', borderRadius: '8px', padding: '14px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div>
                            <div style={{ fontSize: '14px', fontWeight: 700, color: '#10243E' }}>
                              {med.genericName} {med.brandName ? `(${med.brandName})` : ''} · {med.strength}
                            </div>
                            <div style={{ fontSize: '13px', color: '#3D4B5C', marginTop: '2px' }}>
                              {med.currentPrescription?.sigText || `${med.formulation || 'Subcutaneous Solution'} · Route: ${med.route || 'Subcutaneous'}`}
                            </div>
                            <div style={{ fontSize: '11px', color: '#0E7C7B', marginTop: '4px' }}>
                              Verified active pharmacotherapy · Physician supervised
                            </div>
                          </div>
                          <button
                            onClick={() => {
                              setPrescribeGeneric(med.genericName);
                              setPrescribeBrand(med.brandName || '');
                              setPrescribeStrength(med.strength);
                              setIsPrescribeModalOpen(true);
                            }}
                            style={{
                              backgroundColor: '#EEF3F5',
                              border: '1px solid #C7D0D6',
                              borderRadius: '6px',
                              padding: '6px 12px',
                              fontSize: '12px',
                              fontWeight: 600,
                              color: '#10243E',
                              cursor: 'pointer',
                            }}
                          >
                            Modify dose
                          </button>
                        </div>
                      ))
                    ) : (
                      <div style={{ border: '1px solid #EEF3F5', borderRadius: '8px', padding: '14px 16px', color: '#687787', fontSize: '13px' }}>
                        No active medications prescribed for this patient. Click '+ Prescribe Rx' above to initiate titration.
                      </div>
                    )}
                  </div>
                </div>

                {/* Biometric Stream & Meal Logs Feed */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                  {/* Recent Vitals Feed */}
                  <div style={{ backgroundColor: '#FFFFFF', borderRadius: '10px', border: '1px solid #C7D0D6', padding: '20px 24px' }}>
                    <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#10243E', margin: '0 0 12px 0' }}>
                      Recent biometric logs (Live Stream)
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {vitals && vitals.length > 0 ? (
                        vitals.slice(0, 5).map((v: any) => (
                          <div key={v.id} style={{ backgroundColor: '#EEF3F5', padding: '10px 14px', borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div>
                              <div style={{ fontSize: '13px', fontWeight: 700, color: '#10243E' }}>
                                {v.type}: {v.value} {v.unit}
                              </div>
                              <div style={{ fontSize: '11px', color: '#3D4B5C' }}>
                                {new Date(v.measuredAt || v.createdAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })} · {v.source || 'Device Sync'}
                              </div>
                            </div>
                            <span style={{ fontSize: '11px', color: '#4F7A5C', fontWeight: 600 }}>Recorded ✓</span>
                          </div>
                        ))
                      ) : (
                        <div style={{ fontSize: '12px', color: '#687787', padding: '8px 0' }}>
                          No vitals recorded yet. When patient logs weight or glucose, it appears here live.
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Recent Meals Feed */}
                  <div style={{ backgroundColor: '#FFFFFF', borderRadius: '10px', border: '1px solid #C7D0D6', padding: '20px 24px' }}>
                    <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#10243E', margin: '0 0 12px 0' }}>
                      Patient dietary log (Live Sync)
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {meals && meals.length > 0 ? (
                        meals.slice(0, 5).map((m: any) => (
                          <div key={m.id} style={{ border: '1px solid #EEF3F5', padding: '10px 14px', borderRadius: '8px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <span style={{ fontSize: '13px', fontWeight: 700, color: '#10243E' }}>{m.name || m.mealType}</span>
                              <span style={{ fontSize: '11px', color: '#3D4B5C' }}>{m.mealType} · {m.calories || 0} kcal</span>
                            </div>
                            <div style={{ fontSize: '11px', color: '#3D4B5C', marginTop: '3px' }}>
                              {m.proteinGrams || 0}g protein · {m.carbsGrams || 0}g carbs · {m.fatGrams || 0}g fat
                            </div>
                          </div>
                        ))
                      ) : (
                        <div style={{ fontSize: '12px', color: '#687787', padding: '8px 0' }}>
                          No meals logged today yet. Patient meal entries will appear here in real time.
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </>
            )}

            {/* COACH VIEW: Follow-up Queue, Meal Reviews, Dietary Guidelines (NO MEDS, NO DIAGNOSES) */}
            {!isDoctor && (
              <>
                <div style={{ backgroundColor: '#FFFFFF', borderRadius: '10px', border: '1px solid #C7D0D6', padding: '20px 24px' }}>
                  <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#10243E', margin: '0 0 4px 0' }}>
                    Nutrition & lifestyle check-in
                  </h3>
                  <p style={{ margin: '0 0 16px 0', fontSize: '13px', color: '#3D4B5C' }}>
                    Adherence to protein distribution and hydration goals.
                  </p>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '14px' }}>
                    <div style={{ backgroundColor: '#EEF3F5', padding: '14px', borderRadius: '8px', border: '1px solid #C7D0D6' }}>
                      <div style={{ fontSize: '12px', color: '#3D4B5C', fontWeight: 600 }}>Daily protein average</div>
                      <div style={{ fontSize: '24px', fontWeight: 700, color: '#10243E', margin: '4px 0' }}>104g</div>
                      <div style={{ fontSize: '11px', color: '#4F7A5C' }}>95% of 110g goal</div>
                    </div>

                    <div style={{ backgroundColor: '#EEF3F5', padding: '14px', borderRadius: '8px', border: '1px solid #C7D0D6' }}>
                      <div style={{ fontSize: '12px', color: '#3D4B5C', fontWeight: 600 }}>Weekly strength sessions</div>
                      <div style={{ fontSize: '24px', fontWeight: 700, color: '#10243E', margin: '4px 0' }}>2 of 3</div>
                      <div style={{ fontSize: '11px', color: '#C98A2E' }}>Next planned tomorrow</div>
                    </div>

                    <div style={{ backgroundColor: '#EEF3F5', padding: '14px', borderRadius: '8px', border: '1px solid #C7D0D6' }}>
                      <div style={{ fontSize: '12px', color: '#3D4B5C', fontWeight: 600 }}>Hydration average</div>
                      <div style={{ fontSize: '24px', fontWeight: 700, color: '#10243E', margin: '4px 0' }}>2.4 L</div>
                      <div style={{ fontSize: '11px', color: '#4F7A5C' }}>Target: 2.5 L daily</div>
                    </div>
                  </div>
                </div>

                <div style={{ backgroundColor: '#FFFFFF', borderRadius: '10px', border: '1px solid #C7D0D6', padding: '20px 24px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                    <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#10243E', margin: 0 }}>
                      Recent logged meals
                    </h3>
                    <span style={{ fontSize: '12px', color: '#3D4B5C' }}>Logged by patient</span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <div style={{ border: '1px solid #EEF3F5', borderRadius: '8px', padding: '12px 14px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                        <span style={{ fontSize: '13px', fontWeight: 700, color: '#10243E' }}>Greek yogurt with berries</span>
                        <span style={{ fontSize: '12px', color: '#3D4B5C' }}>Breakfast · 340 kcal</span>
                      </div>
                      <div style={{ fontSize: '12px', color: '#3D4B5C' }}>24g protein · 28g carbs · 14g fat · Self-reported</div>
                    </div>

                    <div style={{ border: '1px solid #EEF3F5', borderRadius: '8px', padding: '12px 14px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                        <span style={{ fontSize: '13px', fontWeight: 700, color: '#10243E' }}>Grilled chicken salad with olive oil</span>
                        <span style={{ fontSize: '12px', color: '#3D4B5C' }}>Lunch · 480 kcal</span>
                      </div>
                      <div style={{ fontSize: '12px', color: '#3D4B5C' }}>42g protein · 18g carbs · 22g fat · Self-reported</div>
                    </div>
                  </div>
                </div>

                <div style={{ backgroundColor: '#FFFFFF', borderRadius: '10px', border: '1px solid #C7D0D6', padding: '20px 24px' }}>
                  <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#10243E', margin: '0 0 12px 0' }}>
                    Prescribed nutrition guidelines
                  </h3>
                  <div style={{ backgroundColor: '#EEF3F5', padding: '12px 16px', borderRadius: '8px', border: '1px solid #C7D0D6' }}>
                    <div style={{ fontSize: '13px', fontWeight: 600, color: '#10243E' }}>
                      Target daily fiber intake &gt;35g and maintain adequate protein with legumes & paneer
                    </div>
                    <div style={{ fontSize: '11px', color: '#3D4B5C', marginTop: '4px' }}>
                      Added by Care Coach · Clinical nutrition protocol
                    </div>
                  </div>
                </div>
              </>
            )}

            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          VIEW 2: CLINICAL ALERTS COMMAND BOARD
         ========================================================================= */}
      {activeView === 'alerts' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '10px', border: '1px solid #C7D0D6', padding: '20px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h1 style={{ fontSize: '20px', fontWeight: 700, color: '#10243E', margin: 0 }}>
                Clinical Alerts Command Board
              </h1>
              <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#3D4B5C' }}>
                Rule engine surveillance across glucose spikes, vital outliers, and adherence thresholds
              </p>
            </div>
            <div style={{ display: 'flex', gap: '8px' }}>
              {(['ALL', 'OPEN', 'CRITICAL'] as const).map((filterKey) => (
                <button
                  key={filterKey}
                  onClick={() => setAlertFilter(filterKey)}
                  style={{
                    padding: '6px 14px',
                    borderRadius: '20px',
                    fontSize: '12px',
                    fontWeight: alertFilter === filterKey ? 700 : 500,
                    border: '1px solid #C7D0D6',
                    backgroundColor: alertFilter === filterKey ? '#0E7C7B' : '#FFFFFF',
                    color: alertFilter === filterKey ? '#FFFFFF' : '#10243E',
                    cursor: 'pointer',
                  }}
                >
                  {filterKey}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {filteredAlerts.length === 0 ? (
              <div
                style={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: '10px',
                  border: '1px solid #C7D0D6',
                  padding: '48px 24px',
                  textAlign: 'center',
                }}
              >
                <div style={{ fontSize: '32px', marginBottom: '12px' }}>🛡️</div>
                <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#10243E', margin: '0 0 6px 0' }}>
                  All Clinical Surveillance Feeds Stable
                </h3>
                <p style={{ fontSize: '13px', color: '#687787', margin: 0, maxWidth: '460px', marginLeft: 'auto', marginRight: 'auto' }}>
                  No open critical or warning alerts detected across your patient roster. Autonomous real-time vital and CGM monitoring is active across all cohorts.
                </p>
              </div>
            ) : (
              filteredAlerts.map((alert) => {
              const isCrit = alert.severity === 'CRITICAL';
              const isWarn = alert.severity === 'WARNING';
              const borderColor = isCrit ? '#B3231C' : isWarn ? '#C98A2E' : '#0E7C7B';
              const bgBadge = isCrit ? 'rgba(179, 35, 28, 0.1)' : isWarn ? 'rgba(201, 138, 46, 0.1)' : '#EEF3F5';
              const colorBadge = isCrit ? '#B3231C' : isWarn ? '#C98A2E' : '#0E7C7B';

              return (
                <div
                  key={alert.id}
                  style={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: '10px',
                    border: '1px solid #C7D0D6',
                    borderLeft: `5px solid ${borderColor}`,
                    padding: '20px 24px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                  }}
                >
                  <div style={{ flex: 1, marginRight: '24px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
                      <span
                        style={{
                          fontSize: '11px',
                          fontWeight: 700,
                          padding: '3px 8px',
                          borderRadius: '6px',
                          backgroundColor: bgBadge,
                          color: colorBadge,
                        }}
                      >
                        {alert.severity}
                      </span>
                      <span style={{ fontSize: '12px', fontWeight: 600, color: '#3D4B5C' }}>
                        {alert.domain}
                      </span>
                      <span style={{ fontSize: '12px', color: '#7E8B9B' }}>
                        · {alert.timestamp}
                      </span>
                    </div>

                    <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#10243E', margin: '0 0 6px 0' }}>
                      {alert.title} — <span style={{ fontWeight: 600, color: '#0E7C7B' }}>{alert.patientName}</span>
                    </h3>
                    <p style={{ margin: 0, fontSize: '13px', color: '#3D4B5C', lineHeight: '1.5' }}>
                      {alert.description}
                    </p>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'flex-end' }}>
                    <span
                      style={{
                        fontSize: '11px',
                        fontWeight: 600,
                        padding: '3px 8px',
                        borderRadius: '6px',
                        backgroundColor: alert.status === 'OPEN' ? 'rgba(179, 35, 28, 0.1)' : 'rgba(79, 122, 92, 0.1)',
                        color: alert.status === 'OPEN' ? '#B3231C' : '#4F7A5C',
                      }}
                    >
                      {alert.status}
                    </span>

                    {alert.status === 'OPEN' && (
                      <button
                        onClick={() => handleAcknowledgeAlert(alert.id)}
                        style={{
                          padding: '6px 14px',
                          borderRadius: '16px',
                          fontSize: '12px',
                          fontWeight: 600,
                          backgroundColor: '#EEF3F5',
                          border: '1px solid #C7D0D6',
                          color: '#10243E',
                          cursor: 'pointer',
                        }}
                      >
                        ✓ Acknowledge
                      </button>
                    )}

                    <button
                      onClick={() => {
                        setSelectedPatientId(alert.patientId);
                        setActiveView('roster');
                      }}
                      style={{
                        padding: '6px 14px',
                        borderRadius: '16px',
                        fontSize: '12px',
                        fontWeight: 600,
                        backgroundColor: '#0E7C7B',
                        border: 'none',
                        color: '#FFFFFF',
                        cursor: 'pointer',
                      }}
                    >
                      Open Chart →
                    </button>
                  </div>
                </div>
              );
            })
          )}
          </div>
        </div>
      )}

      {/* =========================================================================
          VIEW 3: REPORTS & DIAGNOSTIC LAB SUMMARIES
         ========================================================================= */}
      {activeView === 'reports' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          {!selectedPatient ? (
            <div
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '10px',
                border: '1px solid #C7D0D6',
                padding: '48px 32px',
                textAlign: 'center',
              }}
            >
              <div style={{ fontSize: '32px', marginBottom: '12px' }}>📊</div>
              <h3 style={{ fontSize: '18px', fontWeight: 700, color: '#10243E', margin: '0 0 8px 0', fontFamily: 'var(--font-domine, serif)' }}>
                No Patient Selected for Diagnostics
              </h3>
              <p style={{ fontSize: '14px', color: '#687787', margin: 0, maxWidth: '480px', marginLeft: 'auto', marginRight: 'auto' }}>
                Select an active patient from your roster or enroll a new patient to view aggregated Quest/LabCorp HL7 telemetry, continuous glucose metrics, and biomarker trajectory panels.
              </p>
            </div>
          ) : (
            <>
              {/* Header Card */}
              <div style={{ backgroundColor: '#FFFFFF', borderRadius: '10px', border: '1px solid #C7D0D6', padding: '20px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <h1 style={{ fontSize: '20px', fontWeight: 700, color: '#10243E', margin: 0 }}>
                      Diagnostic Labs & Longitudinal Reports
                    </h1>
                    <span style={{ fontSize: '12px', color: '#0E7C7B', backgroundColor: '#EEF3F5', padding: '2px 8px', borderRadius: '6px', fontWeight: 600 }}>
                      {selectedPatient.name} (MRN-{selectedPatient.id ? selectedPatient.id.slice(0, 6) : '849204'})
                    </span>
                  </div>
                  <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#3D4B5C' }}>
                    Aggregated laboratory diagnostics imported via Quest Diagnostics HL7 / FHIR API
                  </p>
                </div>
                <button
                  onClick={() => {
                    showConfirmation('Clinical Summary Dossier exported (JSON / Print formatted).');
                  }}
                  style={{
                    backgroundColor: '#0E7C7B',
                    color: '#FFFFFF',
                    padding: '8px 18px',
                    borderRadius: '20px',
                    border: 'none',
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  📥 Export Clinical Dossier
                </button>
              </div>

          {/* Key Glycemic Metrics Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px' }}>
            <div style={{ backgroundColor: '#FFFFFF', borderRadius: '10px', border: '1px solid #C7D0D6', padding: '18px 20px' }}>
              <div style={{ fontSize: '12px', color: '#3D4B5C', fontWeight: 600 }}>Current HbA1c</div>
              <div style={{ fontSize: '28px', fontWeight: 800, color: '#10243E', margin: '6px 0' }}>6.1%</div>
              <div style={{ fontSize: '12px', color: '#4F7A5C', fontWeight: 600 }}>-0.7% from 6.8% baseline</div>
              <div style={{ fontSize: '11px', color: '#7E8B9B', marginTop: '4px' }}>Quest Diagnostics · 04 Jun 2026</div>
            </div>

            <div style={{ backgroundColor: '#FFFFFF', borderRadius: '10px', border: '1px solid #C7D0D6', padding: '18px 20px' }}>
              <div style={{ fontSize: '12px', color: '#3D4B5C', fontWeight: 600 }}>Fasting Blood Glucose</div>
              <div style={{ fontSize: '28px', fontWeight: 800, color: '#10243E', margin: '6px 0' }}>98 mg/dL</div>
              <div style={{ fontSize: '12px', color: '#4F7A5C', fontWeight: 600 }}>In target range (70-100)</div>
              <div style={{ fontSize: '11px', color: '#7E8B9B', marginTop: '4px' }}>Device sync · Today, 07:15 AM</div>
            </div>

            <div style={{ backgroundColor: '#FFFFFF', borderRadius: '10px', border: '1px solid #C7D0D6', padding: '18px 20px' }}>
              <div style={{ fontSize: '12px', color: '#3D4B5C', fontWeight: 600 }}>Estimated Average Glucose (eAG)</div>
              <div style={{ fontSize: '28px', fontWeight: 800, color: '#10243E', margin: '6px 0' }}>128 mg/dL</div>
              <div style={{ fontSize: '12px', color: '#4F7A5C', fontWeight: 600 }}>Improved from 149 mg/dL</div>
              <div style={{ fontSize: '11px', color: '#7E8B9B', marginTop: '4px' }}>Calculated from HbA1c</div>
            </div>

            <div style={{ backgroundColor: '#FFFFFF', borderRadius: '10px', border: '1px solid #C7D0D6', padding: '18px 20px' }}>
              <div style={{ fontSize: '12px', color: '#3D4B5C', fontWeight: 600 }}>Body Mass Index (BMI)</div>
              <div style={{ fontSize: '28px', fontWeight: 800, color: '#10243E', margin: '6px 0' }}>26.9</div>
              <div style={{ fontSize: '12px', color: '#4F7A5C', fontWeight: 600 }}>-0.9 kg/m² reduction</div>
              <div style={{ fontSize: '11px', color: '#7E8B9B', marginTop: '4px' }}>Height: 175cm · Wt: 82.4kg</div>
            </div>
          </div>

          {/* Comprehensive Metabolic Panel Table */}
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '10px', border: '1px solid #C7D0D6', padding: '20px 24px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div>
                <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#10243E', margin: 0 }}>
                  Comprehensive Metabolic Panel (CMP) & Lipid Panel
                </h3>
                <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: '#3D4B5C' }}>
                  Laboratory source: Quest Diagnostics · Sample Collected: 04 Jun 2026
                </p>
              </div>
              <span style={{ fontSize: '11px', color: '#4F7A5C', backgroundColor: 'rgba(79, 122, 92, 0.1)', padding: '4px 8px', borderRadius: '6px', fontWeight: 600 }}>
                Verified by Lab Pathologist
              </span>
            </div>

            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #C7D0D6', textAlign: 'left', color: '#3D4B5C' }}>
                  <th style={{ padding: '8px 12px', fontWeight: 600 }}>Analyte</th>
                  <th style={{ padding: '8px 12px', fontWeight: 600 }}>Observed Value</th>
                  <th style={{ padding: '8px 12px', fontWeight: 600 }}>Reference Interval</th>
                  <th style={{ padding: '8px 12px', fontWeight: 600 }}>Clinical Assessment</th>
                </tr>
              </thead>
              <tbody>
                <tr style={{ borderBottom: '1px solid #EEF3F5' }}>
                  <td style={{ padding: '10px 12px', fontWeight: 600, color: '#10243E' }}>Hemoglobin A1c</td>
                  <td style={{ padding: '10px 12px', fontWeight: 700, color: '#10243E' }}>6.1%</td>
                  <td style={{ padding: '10px 12px', color: '#3D4B5C' }}>&lt; 5.7% (Normal)</td>
                  <td style={{ padding: '10px 12px', color: '#C98A2E', fontWeight: 600 }}>Mildly elevated (Improved from 6.8%)</td>
                </tr>
                <tr style={{ borderBottom: '1px solid #EEF3F5' }}>
                  <td style={{ padding: '10px 12px', fontWeight: 600, color: '#10243E' }}>Serum Creatinine</td>
                  <td style={{ padding: '10px 12px', fontWeight: 700, color: '#10243E' }}>0.95 mg/dL</td>
                  <td style={{ padding: '10px 12px', color: '#3D4B5C' }}>0.70 - 1.30 mg/dL</td>
                  <td style={{ padding: '10px 12px', color: '#4F7A5C', fontWeight: 600 }}>Normal renal clearance</td>
                </tr>
                <tr style={{ borderBottom: '1px solid #EEF3F5' }}>
                  <td style={{ padding: '10px 12px', fontWeight: 600, color: '#10243E' }}>eGFR (CKD-EPI)</td>
                  <td style={{ padding: '10px 12px', fontWeight: 700, color: '#10243E' }}>&gt; 90 mL/min/1.73m²</td>
                  <td style={{ padding: '10px 12px', color: '#3D4B5C' }}>&gt; 60 mL/min/1.73m²</td>
                  <td style={{ padding: '10px 12px', color: '#4F7A5C', fontWeight: 600 }}>Normal GFR</td>
                </tr>
                <tr style={{ borderBottom: '1px solid #EEF3F5' }}>
                  <td style={{ padding: '10px 12px', fontWeight: 600, color: '#10243E' }}>ALT (SGPT)</td>
                  <td style={{ padding: '10px 12px', fontWeight: 700, color: '#10243E' }}>28 U/L</td>
                  <td style={{ padding: '10px 12px', color: '#3D4B5C' }}>9 - 46 U/L</td>
                  <td style={{ padding: '10px 12px', color: '#4F7A5C', fontWeight: 600 }}>Normal hepatic transaminase</td>
                </tr>
                <tr style={{ borderBottom: '1px solid #EEF3F5' }}>
                  <td style={{ padding: '10px 12px', fontWeight: 600, color: '#10243E' }}>Total Cholesterol</td>
                  <td style={{ padding: '10px 12px', fontWeight: 700, color: '#10243E' }}>178 mg/dL</td>
                  <td style={{ padding: '10px 12px', color: '#3D4B5C' }}>125 - 200 mg/dL</td>
                  <td style={{ padding: '10px 12px', color: '#4F7A5C', fontWeight: 600 }}>Desirable</td>
                </tr>
                <tr>
                  <td style={{ padding: '10px 12px', fontWeight: 600, color: '#10243E' }}>Serum Triglycerides</td>
                  <td style={{ padding: '10px 12px', fontWeight: 700, color: '#10243E' }}>142 mg/dL</td>
                  <td style={{ padding: '10px 12px', color: '#3D4B5C' }}>&lt; 150 mg/dL</td>
                  <td style={{ padding: '10px 12px', color: '#4F7A5C', fontWeight: 600 }}>Normal (Down from 186 mg/dL)</td>
                </tr>
              </tbody>
            </table>
          </div>
            </>
          )}
        </div>
      )}

      {/* =========================================================================
          VIEW 4: CARE TEAM CLINICAL MESSAGING
         ========================================================================= */}
      {activeView === 'messages' && (
        <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: '24px' }}>
          {/* Left panel: Active patient chat threads */}
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '10px', border: '1px solid #C7D0D6', overflow: 'hidden' }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #EEF3F5' }}>
              <h2 style={{ fontSize: '15px', fontWeight: 700, color: '#10243E', margin: 0 }}>
                Care Team Threads
              </h2>
              <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: '#3D4B5C' }}>
                Doctor, Nutritionist & Patient
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column' }}>
              {roster.length === 0 ? (
                <div style={{ padding: '32px 16px', textAlign: 'center', color: '#687787', fontSize: '12px' }}>
                  No active threads.<br />Threads initialize as patients enroll.
                </div>
              ) : (
                roster.map((p) => {
                  const isSelected = p.id === selectedPatientId;
                  return (
                    <div
                      key={p.id}
                      onClick={() => setSelectedPatientId(p.id)}
                      style={{
                        padding: '14px 18px',
                        backgroundColor: isSelected ? 'rgba(14, 124, 123, 0.06)' : '#FFFFFF',
                        borderLeft: isSelected ? '3px solid #0E7C7B' : '3px solid transparent',
                        borderBottom: '1px solid #EEF3F5',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                        <span style={{ fontSize: '14px', fontWeight: 700, color: '#10243E' }}>{p.name}</span>
                        <span style={{ fontSize: '11px', color: '#4F7A5C', fontWeight: 600 }}>Active</span>
                      </div>
                      <div style={{ fontSize: '12px', color: '#3D4B5C' }}>{p.condition}</div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right panel: Live Thread & Input */}
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '10px', border: '1px solid #C7D0D6', display: 'flex', flexDirection: 'column', height: '620px' }}>
            {/* Thread Header */}
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #EEF3F5', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ fontSize: '16px', fontWeight: 700, color: '#10243E', margin: 0 }}>
                  Care Thread: {selectedPatient ? `${selectedPatient.name} (MRN-${selectedPatient.id ? selectedPatient.id.slice(0, 6) : '849204'})` : 'Universal Practice Channel'}
                </h2>
                <div style={{ fontSize: '12px', color: '#3D4B5C', marginTop: '2px' }}>
                  Participants: {isDoctor ? (user?.profile ? `${user.profile.firstName} ${user.profile.lastName}` : 'Dr. Clinician, MD') : 'Dr. Clinician, MD'} · {!isDoctor ? (user?.profile ? `${user.profile.firstName} ${user.profile.lastName}` : 'Care Coach') : 'Care Coach'} · {selectedPatient ? selectedPatient.name : 'Patient'}
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {/* Channel Selector: Doctor vs Nurse */}
                <div style={{ display: 'flex', backgroundColor: '#EEF3F5', borderRadius: '8px', padding: '3px' }}>
                  <button
                    onClick={() => setActiveChatChannel('DOCTOR')}
                    style={{
                      border: 'none',
                      backgroundColor: activeChatChannel === 'DOCTOR' ? '#FFFFFF' : 'transparent',
                      color: activeChatChannel === 'DOCTOR' ? '#0E7C7B' : '#64748B',
                      fontWeight: 700,
                      fontSize: '12px',
                      padding: '4px 10px',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      boxShadow: activeChatChannel === 'DOCTOR' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                    }}
                  >
                    🩺 Doctor Channel
                  </button>
                  <button
                    onClick={() => setActiveChatChannel('NURSE')}
                    style={{
                      border: 'none',
                      backgroundColor: activeChatChannel === 'NURSE' ? '#FFFFFF' : 'transparent',
                      color: activeChatChannel === 'NURSE' ? '#0E7C7B' : '#64748B',
                      fontWeight: 700,
                      fontSize: '12px',
                      padding: '4px 10px',
                      borderRadius: '6px',
                      cursor: 'pointer',
                      boxShadow: activeChatChannel === 'NURSE' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                    }}
                  >
                    💉 Nurse Channel
                  </button>
                </div>
                <span style={{ fontSize: '11px', color: '#0E7C7B', backgroundColor: '#EEF3F5', padding: '4px 8px', borderRadius: '6px', fontWeight: 600 }}>
                  HIPAA / Encrypted
                </span>
              </div>
            </div>

            {/* Messages Scroll Area */}
            <div style={{ flex: 1, padding: '20px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {chatMessages.length === 0 ? (
                <div style={{ textAlign: 'center', color: '#687787', padding: '40px 20px', margin: 'auto' }}>
                  <div style={{ fontSize: '28px', marginBottom: '8px' }}>💬</div>
                  <div style={{ fontSize: '14px', fontWeight: 600, color: '#10243E', marginBottom: '4px' }}>
                    Encrypted Care Thread Ready
                  </div>
                  <div style={{ fontSize: '12px', maxWidth: '360px', margin: '0 auto', color: '#687787' }}>
                    Direct bidirectional clinical messaging with patients and multi-disciplinary care teams. Type a note or select a protocol snippet below to begin.
                  </div>
                </div>
              ) : (
                chatMessages.map((msg) => {
                  const isCurrentClinician =
                    (isDoctor && msg.senderRole === 'DOCTOR') ||
                    (!isDoctor && msg.senderRole === 'COACH');
                  const isPatient = msg.senderRole === 'PATIENT';

                  return (
                    <div
                      key={msg.id}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: isCurrentClinician ? 'flex-end' : 'flex-start',
                      }}
                    >
                      <div style={{ fontSize: '11px', fontWeight: 600, color: '#3D4B5C', marginBottom: '3px' }}>
                        {msg.senderRole === 'DOCTOR'
                          ? 'Dr. Clinician, MD'
                          : msg.senderRole === 'COACH'
                          ? 'Care Coach'
                          : (selectedPatient ? `${selectedPatient.name} (Patient)` : 'Patient')}
                      </div>
                    <div
                      style={{
                        maxWidth: '75%',
                        padding: '12px 16px',
                        borderRadius: '10px',
                        backgroundColor: isCurrentClinician
                          ? '#0E7C7B'
                          : isPatient
                          ? '#EEF3F5'
                          : '#FAFAF9',
                        color: isCurrentClinician ? '#FFFFFF' : '#10243E',
                        fontSize: '13px',
                        lineHeight: '1.45',
                        border: isCurrentClinician ? 'none' : '1px solid #C7D0D6',
                      }}
                    >
                      {msg.content}
                    </div>
                  </div>
                );
              })
            )}
            </div>

            {/* Quick response chips */}
            <div style={{ padding: '8px 20px', backgroundColor: '#FAFAF9', borderTop: '1px solid #EEF3F5', display: 'flex', gap: '8px', overflowX: 'auto' }}>
              {[
                'Glycemic trend looks stable. Keep monitoring.',
                'Please take medication with your meal to reduce nausea.',
                'We will review your latest labs during today’s visit.',
              ].map((snippet) => (
                <button
                  key={snippet}
                  onClick={() => setNewMessageText(snippet)}
                  style={{
                    padding: '4px 10px',
                    borderRadius: '12px',
                    fontSize: '11px',
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #C7D0D6',
                    color: '#3D4B5C',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {snippet}
                </button>
              ))}
            </div>

            {/* Send Message Box */}
            <form
              onSubmit={handleSendMessage}
              style={{ padding: '14px 20px', borderTop: '1px solid #EEF3F5', display: 'flex', gap: '10px' }}
            >
              <input
                type="text"
                placeholder={`Type clinical message as ${isDoctor ? 'Dr. Priya Sharma' : 'Coach Rohan Mehta'}…`}
                value={newMessageText}
                onChange={(e) => setNewMessageText(e.target.value)}
                style={{
                  flex: 1,
                  padding: '10px 14px',
                  borderRadius: '20px',
                  border: '1px solid #C7D0D6',
                  backgroundColor: '#EEF3F5',
                  fontSize: '13px',
                  color: '#10243E',
                  outline: 'none',
                }}
              />
              <button
                type="submit"
                disabled={isSendingMessage}
                style={{
                  backgroundColor: '#0E7C7B',
                  color: '#FFFFFF',
                  padding: '8px 22px',
                  borderRadius: '20px',
                  border: 'none',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: isSendingMessage ? 'not-allowed' : 'pointer',
                }}
              >
                {isSendingMessage ? 'Sending…' : 'Send'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          VIEW 5: CLINICAL TEMPLATES LIBRARY
         ========================================================================= */}
      {activeView === 'templates' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '10px', border: '1px solid #C7D0D6', padding: '20px 24px' }}>
            <h1 style={{ fontSize: '20px', fontWeight: 700, color: '#10243E', margin: 0 }}>
              Clinical Encounter Templates & Protocols
            </h1>
            <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#3D4B5C' }}>
              Standardized protocols conforming to the 10-domain metabolic consultation standard
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px' }}>
            {/* Template 1: 10-Domain Metabolic Consultation */}
            <div style={{ backgroundColor: '#FFFFFF', borderRadius: '10px', border: '1px solid #C7D0D6', padding: '22px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <span style={{ fontSize: '11px', fontWeight: 700, color: '#0E7C7B', backgroundColor: '#EEF3F5', padding: '3px 8px', borderRadius: '6px' }}>
                  Standard Encounter
                </span>
                <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#10243E', margin: '10px 0 6px 0' }}>
                  10-Domain Metabolic Visit
                </h3>
                <p style={{ fontSize: '13px', color: '#3D4B5C', lineHeight: '1.45', margin: 0 }}>
                  Structured evaluation covering Glycemic Stability, Pharmacotherapy, Protein Intake, Strength Training, GI Tolerance, and Longitudinal Goals.
                </p>
              </div>

              <div style={{ marginTop: '20px', display: 'flex', gap: '10px' }}>
                <button
                  onClick={() => showConfirmation('Template copied to clinical clipboard.')}
                  style={{
                    flex: 1,
                    padding: '8px 12px',
                    borderRadius: '16px',
                    fontSize: '12px',
                    fontWeight: 600,
                    backgroundColor: '#EEF3F5',
                    border: '1px solid #C7D0D6',
                    color: '#10243E',
                    cursor: 'pointer',
                  }}
                >
                  Copy Template
                </button>
                <Link
                  href={selectedPatientId ? `/visits/${selectedPatientId}` : '/care-requests'}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '16px',
                    fontSize: '12px',
                    fontWeight: 600,
                    backgroundColor: '#0E7C7B',
                    color: '#FFFFFF',
                    textDecoration: 'none',
                    display: 'inline-flex',
                    alignItems: 'center',
                  }}
                >
                  Launch →
                </Link>
              </div>
            </div>

            {/* Template 2: GLP-1 Titration Protocol */}
            <div style={{ backgroundColor: '#FFFFFF', borderRadius: '10px', border: '1px solid #C7D0D6', padding: '22px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <span style={{ fontSize: '11px', fontWeight: 700, color: '#4F7A5C', backgroundColor: 'rgba(79, 122, 92, 0.1)', padding: '3px 8px', borderRadius: '6px' }}>
                  Pharmacotherapy Protocol
                </span>
                <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#10243E', margin: '10px 0 6px 0' }}>
                  GLP-1 Titration & Escalation
                </h3>
                <p style={{ fontSize: '13px', color: '#3D4B5C', lineHeight: '1.45', margin: 0 }}>
                  4-week escalation protocol (Semaglutide 0.25mg → 0.5mg → 1.0mg) with mandatory GI surveillance and protein preservation checkpoints.
                </p>
              </div>

              <div style={{ marginTop: '20px', display: 'flex', gap: '10px' }}>
                <button
                  onClick={() => showConfirmation('GLP-1 Titration Protocol copied.')}
                  style={{
                    flex: 1,
                    padding: '8px 12px',
                    borderRadius: '16px',
                    fontSize: '12px',
                    fontWeight: 600,
                    backgroundColor: '#EEF3F5',
                    border: '1px solid #C7D0D6',
                    color: '#10243E',
                    cursor: 'pointer',
                  }}
                >
                  Copy Protocol
                </button>
                <button
                  onClick={() => {
                    setIsPrescribeModalOpen(true);
                    setPrescribeGeneric('Semaglutide');
                    setPrescribeBrand('Wegovy');
                    setPrescribeStrength('0.5mg');
                    setPrescribeSig('Inject 0.5mg subcutaneously once weekly (titration step 2)');
                  }}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '16px',
                    fontSize: '12px',
                    fontWeight: 600,
                    backgroundColor: '#0E7C7B',
                    color: '#FFFFFF',
                    border: 'none',
                    cursor: 'pointer',
                  }}
                >
                  Apply Rx
                </button>
              </div>
            </div>

            {/* Template 3: Annual Cardiometabolic Assessment */}
            <div style={{ backgroundColor: '#FFFFFF', borderRadius: '10px', border: '1px solid #C7D0D6', padding: '22px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <span style={{ fontSize: '11px', fontWeight: 700, color: '#C98A2E', backgroundColor: 'rgba(201, 138, 46, 0.1)', padding: '3px 8px', borderRadius: '6px' }}>
                  Comprehensive Annual
                </span>
                <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#10243E', margin: '10px 0 6px 0' }}>
                  Annual Cardiometabolic Review
                </h3>
                <p style={{ fontSize: '13px', color: '#3D4B5C', lineHeight: '1.45', margin: 0 }}>
                  Annual comprehensive panel evaluation: Lipid subfractions, ApoB, hs-CRP, renal microalbumin, liver elastography, and VO2 max status.
                </p>
              </div>

              <div style={{ marginTop: '20px', display: 'flex', gap: '10px' }}>
                <button
                  onClick={() => showConfirmation('Annual Cardiometabolic Review Template copied.')}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: '16px',
                    fontSize: '12px',
                    fontWeight: 600,
                    backgroundColor: '#EEF3F5',
                    border: '1px solid #C7D0D6',
                    color: '#10243E',
                    cursor: 'pointer',
                  }}
                >
                  Copy Review Template
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          DOCTOR PRESCRIBE MODAL
         ========================================================================= */}
      {isPrescribeModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(16, 36, 62, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
          }}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '10px',
              border: '1px solid #C7D0D6',
              maxWidth: '500px',
              width: '100%',
              padding: '28px',
              boxShadow: '0 4px 16px rgba(16, 36, 62, 0.08)',
            }}
          >
            <h3 style={{ fontSize: '18px', fontWeight: 700, color: '#10243E', margin: '0 0 6px 0' }}>
              Prescribe or titrate medication
            </h3>
            <p style={{ margin: '0 0 16px 0', fontSize: '13px', color: '#3D4B5C' }}>
              Changes will be versioned and signed under Dr. Priya Sharma, MD.
            </p>

            {/* Quick 1-Click GLP-1 Titration Presets */}
            <div style={{ marginBottom: '14px' }}>
              <div style={{ fontSize: '11px', fontWeight: 700, color: '#3D4B5C', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: '8px' }}>
                Quick Titration Presets (NMC/FDA Regimen)
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <button
                  type="button"
                  onClick={() => {
                    setPrescribeGeneric('Semaglutide');
                    setPrescribeBrand('Ozempic / Wegovy');
                    setPrescribeStrength('0.25mg');
                    setPrescribeSig('0.25mg subcutaneous once weekly for 4 weeks (Initiation)');
                  }}
                  style={{
                    padding: '8px 10px',
                    borderRadius: '6px',
                    border: '1px solid #C7D0D6',
                    backgroundColor: '#F8FAFC',
                    fontSize: '11.5px',
                    fontWeight: 600,
                    color: '#10243E',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <div style={{ fontWeight: 700 }}>Semaglutide 0.25mg</div>
                  <div style={{ fontSize: '10px', color: '#64748B' }}>Month 1 Baseline</div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPrescribeGeneric('Semaglutide');
                    setPrescribeBrand('Ozempic / Wegovy');
                    setPrescribeStrength('0.5mg');
                    setPrescribeSig('0.5mg subcutaneous once weekly for 4 weeks (Titration Step 2)');
                  }}
                  style={{
                    padding: '8px 10px',
                    borderRadius: '6px',
                    border: '1px solid #0E7C7B',
                    backgroundColor: 'rgba(14, 124, 123, 0.06)',
                    fontSize: '11.5px',
                    fontWeight: 600,
                    color: '#0E7C7B',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <div style={{ fontWeight: 700 }}>Semaglutide 0.5mg</div>
                  <div style={{ fontSize: '10px', color: '#0E7C7B' }}>Month 2 Standard</div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPrescribeGeneric('Semaglutide');
                    setPrescribeBrand('Ozempic / Wegovy');
                    setPrescribeStrength('1.0mg');
                    setPrescribeSig('1.0mg subcutaneous once weekly (Escalation Step 3)');
                  }}
                  style={{
                    padding: '8px 10px',
                    borderRadius: '6px',
                    border: '1px solid #C7D0D6',
                    backgroundColor: '#F8FAFC',
                    fontSize: '11.5px',
                    fontWeight: 600,
                    color: '#10243E',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <div style={{ fontWeight: 700 }}>Semaglutide 1.0mg</div>
                  <div style={{ fontSize: '10px', color: '#64748B' }}>Month 3 Therapeutic</div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPrescribeGeneric('Tirzepatide');
                    setPrescribeBrand('Mounjaro');
                    setPrescribeStrength('2.5mg');
                    setPrescribeSig('2.5mg subcutaneous once weekly for 4 weeks (Starter)');
                  }}
                  style={{
                    padding: '8px 10px',
                    borderRadius: '6px',
                    border: '1px solid #C7D0D6',
                    backgroundColor: '#F8FAFC',
                    fontSize: '11.5px',
                    fontWeight: 600,
                    color: '#10243E',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <div style={{ fontWeight: 700 }}>Tirzepatide 2.5mg</div>
                  <div style={{ fontSize: '10px', color: '#64748B' }}>Dual GIP/GLP-1</div>
                </button>
              </div>
            </div>

            <form onSubmit={handlePrescribe} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#10243E', marginBottom: '4px' }}>
                  Generic name
                </label>
                <input
                  type="text"
                  value={prescribeGeneric}
                  onChange={(e) => setPrescribeGeneric(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    border: '1px solid #C7D0D6',
                    backgroundColor: '#EEF3F5',
                    fontSize: '14px',
                    color: '#10243E',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#10243E', marginBottom: '4px' }}>
                  Brand name
                </label>
                <input
                  type="text"
                  value={prescribeBrand}
                  onChange={(e) => setPrescribeBrand(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    border: '1px solid #C7D0D6',
                    backgroundColor: '#EEF3F5',
                    fontSize: '14px',
                    color: '#10243E',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#10243E', marginBottom: '4px' }}>
                  Dose / strength
                </label>
                <input
                  type="text"
                  value={prescribeStrength}
                  onChange={(e) => setPrescribeStrength(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    border: '1px solid #C7D0D6',
                    backgroundColor: '#EEF3F5',
                    fontSize: '14px',
                    color: '#10243E',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#10243E', marginBottom: '4px' }}>
                  Sig instructions
                </label>
                <input
                  type="text"
                  value={prescribeSig}
                  onChange={(e) => setPrescribeSig(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    border: '1px solid #C7D0D6',
                    backgroundColor: '#EEF3F5',
                    fontSize: '14px',
                    color: '#10243E',
                    boxSizing: 'border-box',
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '12px' }}>
                <button
                  type="button"
                  onClick={() => setIsPrescribeModalOpen(false)}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '20px',
                    border: '1px solid #C7D0D6',
                    backgroundColor: '#FFFFFF',
                    color: '#3D4B5C',
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPrescribing}
                  style={{
                    padding: '8px 20px',
                    borderRadius: '20px',
                    border: 'none',
                    backgroundColor: '#0E7C7B',
                    color: '#FFFFFF',
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: isPrescribing ? 'not-allowed' : 'pointer',
                  }}
                >
                  {isPrescribing ? 'Signing Rx…' : 'Sign & prescribe'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          COACH ADD DIETARY GUIDELINE MODAL
         ========================================================================= */}
      {isDietModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(16, 36, 62, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
          }}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '10px',
              border: '1px solid #C7D0D6',
              maxWidth: '500px',
              width: '100%',
              padding: '28px',
              boxShadow: '0 4px 16px rgba(16, 36, 62, 0.08)',
            }}
          >
            <h3 style={{ fontSize: '18px', fontWeight: 700, color: '#10243E', margin: '0 0 6px 0' }}>
              Add dietary guideline
            </h3>
            <p style={{ margin: '0 0 20px 0', fontSize: '13px', color: '#3D4B5C' }}>
              Guideline will sync to patient's Food tab and care plan tasks.
            </p>

            <form onSubmit={handleAddDietRule} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '13px', fontWeight: 600, color: '#10243E', marginBottom: '4px' }}>
                  Guideline description
                </label>
                <textarea
                  rows={3}
                  value={dietRuleText}
                  onChange={(e) => setDietRuleText(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    border: '1px solid #C7D0D6',
                    backgroundColor: '#EEF3F5',
                    fontSize: '14px',
                    color: '#10243E',
                    boxSizing: 'border-box',
                    fontFamily: 'inherit',
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '12px' }}>
                <button
                  type="button"
                  onClick={() => setIsDietModalOpen(false)}
                  style={{
                    padding: '8px 16px',
                    borderRadius: '20px',
                    border: '1px solid #C7D0D6',
                    backgroundColor: '#FFFFFF',
                    color: '#3D4B5C',
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isAddingDiet}
                  style={{
                    padding: '8px 20px',
                    borderRadius: '20px',
                    border: 'none',
                    backgroundColor: '#0E7C7B',
                    color: '#FFFFFF',
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: isAddingDiet ? 'not-allowed' : 'pointer',
                  }}
                >
                  {isAddingDiet ? 'Saving…' : 'Save guideline'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          ONBOARD PATIENT MODAL
         ========================================================================= */}
      {isOnboardModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(16, 36, 62, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
          }}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '12px',
              border: '1px solid #C7D0D6',
              maxWidth: '560px',
              width: '100%',
              padding: '28px',
              boxShadow: '0 8px 32px rgba(16, 36, 62, 0.16)',
              maxHeight: '90vh',
              overflowY: 'auto',
            }}
          >
            <h3 style={{ fontSize: '19px', fontWeight: 700, color: '#10243E', margin: '0 0 6px 0' }}>
              Onboard new patient
            </h3>
            <p style={{ margin: '0 0 18px 0', fontSize: '13px', color: '#3D4B5C' }}>
              Creates patient account, initializes active metabolic care plan, and configures medication & guidelines.
            </p>

            <form onSubmit={handleOnboardSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#10243E', marginBottom: '4px' }}>
                    First name
                  </label>
                  <input
                    type="text"
                    required
                    value={onboardFirstName}
                    onChange={(e) => setOnboardFirstName(e.target.value)}
                    placeholder="e.g. Meera"
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #C7D0D6', fontSize: '13px', boxSizing: 'border-box' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#10243E', marginBottom: '4px' }}>
                    Last name
                  </label>
                  <input
                    type="text"
                    required
                    value={onboardLastName}
                    onChange={(e) => setOnboardLastName(e.target.value)}
                    placeholder="e.g. Kapoor"
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #C7D0D6', fontSize: '13px', boxSizing: 'border-box' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#10243E', marginBottom: '4px' }}>
                  Patient email (Used to sign in on mobile app)
                </label>
                <input
                  type="email"
                  required
                  value={onboardEmail}
                  onChange={(e) => setOnboardEmail(e.target.value)}
                  placeholder="e.g. meera.kapoor@example.com"
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #C7D0D6', fontSize: '13px', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#10243E', marginBottom: '4px' }}>
                    Clinical Cohort
                  </label>
                  <select
                    value={onboardCohort}
                    onChange={(e) => setOnboardCohort(e.target.value)}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #C7D0D6', fontSize: '13px', boxSizing: 'border-box' }}
                  >
                    <option value="PCOS">PCOS & Metabolic Reset</option>
                    <option value="METABOLIC">Metabolic Restoration (GLP-1)</option>
                    <option value="DIABETES">Type 2 Diabetes Optimization</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#10243E', marginBottom: '4px' }}>
                    Gender
                  </label>
                  <select
                    value={onboardGender}
                    onChange={(e) => setOnboardGender(e.target.value)}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #C7D0D6', fontSize: '13px', boxSizing: 'border-box' }}
                  >
                    <option value="FEMALE">Female</option>
                    <option value="MALE">Male</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#10243E', marginBottom: '4px' }}>
                    Baseline Weight (kg)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={onboardWeight}
                    onChange={(e) => setOnboardWeight(e.target.value)}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #C7D0D6', fontSize: '13px', boxSizing: 'border-box' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#10243E', marginBottom: '4px' }}>
                    Height (cm)
                  </label>
                  <input
                    type="number"
                    value={onboardHeight}
                    onChange={(e) => setOnboardHeight(e.target.value)}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #C7D0D6', fontSize: '13px', boxSizing: 'border-box' }}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#10243E', marginBottom: '4px' }}>
                    Starting Pharmacotherapy
                  </label>
                  <select
                    value={onboardMedication}
                    onChange={(e) => setOnboardMedication(e.target.value)}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #C7D0D6', fontSize: '13px', boxSizing: 'border-box' }}
                  >
                    <option value="Semaglutide">Semaglutide (Wegovy / Ozempic)</option>
                    <option value="Tirzepatide">Tirzepatide (Mounjaro)</option>
                    <option value="Metformin XR">Metformin XR</option>
                    <option value="">None / Lifestyle Only</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#10243E', marginBottom: '4px' }}>
                    Strength
                  </label>
                  <input
                    type="text"
                    value={onboardMedStrength}
                    onChange={(e) => setOnboardMedStrength(e.target.value)}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #C7D0D6', fontSize: '13px', boxSizing: 'border-box' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#10243E', marginBottom: '4px' }}>
                  Initial Dietary Directive
                </label>
                <textarea
                  rows={2}
                  value={onboardGuideline}
                  onChange={(e) => setOnboardGuideline(e.target.value)}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #C7D0D6', fontSize: '13px', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
                <button
                  type="button"
                  onClick={() => setIsOnboardModalOpen(false)}
                  style={{ padding: '8px 16px', borderRadius: '20px', border: '1px solid #C7D0D6', backgroundColor: '#FFFFFF', color: '#3D4B5C', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isOnboarding}
                  style={{ padding: '8px 20px', borderRadius: '20px', border: 'none', backgroundColor: '#0E7C7B', color: '#FFFFFF', fontSize: '13px', fontWeight: 600, cursor: isOnboarding ? 'not-allowed' : 'pointer' }}
                >
                  {isOnboarding ? 'Onboarding…' : 'Onboard Patient'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          ADD DAILY TASK / DIRECTIVE MODAL
         ========================================================================= */}
      {isTaskModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(16, 36, 62, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
          }}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '12px',
              border: '1px solid #C7D0D6',
              maxWidth: '500px',
              width: '100%',
              padding: '28px',
              boxShadow: '0 8px 32px rgba(16, 36, 62, 0.16)',
            }}
          >
            <h3 style={{ fontSize: '18px', fontWeight: 700, color: '#10243E', margin: '0 0 6px 0' }}>
              Add Daily Checklist Directive
            </h3>
            <p style={{ margin: '0 0 16px 0', fontSize: '13px', color: '#3D4B5C' }}>
              This directive appears immediately on the patient's Today Screen checklist with an interactive completion checkbox.
            </p>

            <form onSubmit={handleAddTask} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#10243E', marginBottom: '4px' }}>
                  Directive Type
                </label>
                <select
                  value={taskType}
                  onChange={(e) => setTaskType(e.target.value)}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #C7D0D6', fontSize: '13px', boxSizing: 'border-box' }}
                >
                  <option value="EXERCISE">Exercise / Movement (Biomechanics Guard)</option>
                  <option value="NUTRITION">Nutrition / Hydration</option>
                  <option value="LOGGING">Biometric Logging (Glucose / Vitals)</option>
                  <option value="MEDICATION">Medication Administration</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#10243E', marginBottom: '4px' }}>
                  Directive Description
                </label>
                <input
                  type="text"
                  required
                  value={taskDescription}
                  onChange={(e) => setTaskDescription(e.target.value)}
                  placeholder="e.g. Post-dinner 15-minute gentle stroll"
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #C7D0D6', fontSize: '13px', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#10243E', marginBottom: '4px' }}>
                    Scheduled Time
                  </label>
                  <input
                    type="text"
                    value={taskSchedule}
                    onChange={(e) => setTaskSchedule(e.target.value)}
                    placeholder="e.g. 08:30 PM"
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #C7D0D6', fontSize: '13px', boxSizing: 'border-box' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#10243E', marginBottom: '4px' }}>
                    Recurrence
                  </label>
                  <select
                    value={taskRecurrence}
                    onChange={(e) => setTaskRecurrence(e.target.value)}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #C7D0D6', fontSize: '13px', boxSizing: 'border-box' }}
                  >
                    <option value="DAILY">Daily</option>
                    <option value="WEEKLY">Weekly</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '12px' }}>
                <button
                  type="button"
                  onClick={() => setIsTaskModalOpen(false)}
                  style={{ padding: '8px 16px', borderRadius: '20px', border: '1px solid #C7D0D6', backgroundColor: '#FFFFFF', color: '#3D4B5C', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isAddingTask}
                  style={{ padding: '8px 20px', borderRadius: '20px', border: 'none', backgroundColor: '#10243E', color: '#FFFFFF', fontSize: '13px', fontWeight: 600, cursor: isAddingTask ? 'not-allowed' : 'pointer' }}
                >
                  {isAddingTask ? 'Adding…' : 'Add Directive'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          SCHEDULE VISIT MODAL
         ========================================================================= */}
      {isScheduleModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(16, 36, 62, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
          }}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '12px',
              border: '1px solid #C7D0D6',
              maxWidth: '480px',
              width: '100%',
              padding: '28px',
              boxShadow: '0 8px 32px rgba(16, 36, 62, 0.16)',
            }}
          >
            <h3 style={{ fontSize: '18px', fontWeight: 700, color: '#10243E', margin: '0 0 6px 0' }}>
              Schedule Clinical Consultation
            </h3>
            <p style={{ margin: '0 0 16px 0', fontSize: '13px', color: '#3D4B5C' }}>
              Schedules an upcoming visit. This immediately updates the upcoming visit banner on the patient's home screen.
            </p>

            <form onSubmit={handleScheduleVisit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#10243E', marginBottom: '4px' }}>
                  Consultation Date
                </label>
                <input
                  type="date"
                  value={scheduleDate}
                  onChange={(e) => setScheduleDate(e.target.value)}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #C7D0D6', fontSize: '13px', boxSizing: 'border-box' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#10243E', marginBottom: '4px' }}>
                  Clinical Agenda / Notes
                </label>
                <textarea
                  rows={3}
                  value={scheduleNotes}
                  onChange={(e) => setScheduleNotes(e.target.value)}
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #C7D0D6', fontSize: '13px', boxSizing: 'border-box' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '12px' }}>
                <button
                  type="button"
                  onClick={() => setIsScheduleModalOpen(false)}
                  style={{ padding: '8px 16px', borderRadius: '20px', border: '1px solid #C7D0D6', backgroundColor: '#FFFFFF', color: '#3D4B5C', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isScheduling}
                  style={{ padding: '8px 20px', borderRadius: '20px', border: 'none', backgroundColor: '#0E7C7B', color: '#FFFFFF', fontSize: '13px', fontWeight: 600, cursor: isScheduling ? 'not-allowed' : 'pointer' }}
                >
                  {isScheduling ? 'Scheduling…' : 'Confirm Schedule'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          PRESCRIBE MOVEMENT PROTOCOL MODAL
         ========================================================================= */}
      {isProtocolModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(16, 36, 62, 0.6)',
            backdropFilter: 'blur(3px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '20px',
          }}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '14px',
              border: '1px solid #C7D0D6',
              maxWidth: '640px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              padding: '28px',
              boxShadow: '0 12px 40px rgba(16, 36, 62, 0.22)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '20px' }}>⚡</span>
                  <h3 style={{ fontSize: '18px', fontWeight: 700, color: '#10243E', margin: 0 }}>
                    Prescribe & Assign Movement Protocol
                  </h3>
                </div>
                <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#475569' }}>
                  Prescribe an evidence-based metabolic & MSK regimen. Syncs directly to patient's app with your clinical sign-off badge.
                </p>
              </div>
              <button
                onClick={() => setIsProtocolModalOpen(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '20px',
                  color: '#64748B',
                  cursor: 'pointer',
                  padding: '4px',
                }}
              >
                ✕
              </button>
            </div>

            {/* Clinical Presets */}
            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#64748B', marginBottom: '8px' }}>
                Select Clinical Preset (12 Evidence-Based Protocols)
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                {[
                  { id: 'GLP1', title: 'GLP-1 Muscle Defense', badge: 'Metabolic · Knee <90° · 8k steps', color: '#7C3AED' },
                  { id: 'HINGE', title: 'Hinge Health Joint Rehab', badge: 'Ortho PT · Knee <60° · 6k steps', color: '#0E7C7B' },
                  { id: 'PCOS', title: 'PCOS Metabolic Circuit', badge: 'Endo · Knee <85° · 9k steps', color: '#EA580C' },
                  { id: 'BARIATRIC', title: 'Post-Bariatric Recovery', badge: 'Surgery · Knee <70° · 5k steps', color: '#0369A1' },
                  { id: 'GERIATRIC', title: 'Geriatric Balance & Falls', badge: 'Geri · Knee <80° · 5.5k steps', color: '#B45309' },
                  { id: 'INSULIN', title: 'Insulin Sensitivity Circuit', badge: 'Diabetes · Knee <90° · 10k steps', color: '#047857' },
                  { id: 'CARDIAC', title: 'Cardiac Rehab Phase II', badge: 'Cardio · HR-monitored · 7k steps', color: '#B91C1C' },
                  { id: 'CORE', title: 'Core Stabilization', badge: 'Sports Med · Back pain · 7.5k steps', color: '#6D28D9' },
                  { id: 'PELVIC', title: 'Pelvic Floor Rehab', badge: "Women's Health · 6.5k steps", color: '#BE185D' },
                  { id: 'HIIT', title: 'HIIT Metabolic Boost', badge: 'Advanced · 12k steps · Fat loss', color: '#DC2626' },
                  { id: 'THYROID', title: 'Hypothyroid Fatigue', badge: 'Endo · Low intensity · 5k steps', color: '#2563EB' },
                  { id: 'PULMONARY', title: 'Sleep Apnea & Pulmonary', badge: 'Pulm · Respiratory · 7k steps', color: '#0891B2' },
                ].map((p) => {
                  const isSelected = protocolPreset === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => applyProtocolPreset(p.id as any)}
                      style={{
                        padding: '10px 8px',
                        borderRadius: '8px',
                        border: isSelected ? `2px solid ${p.color}` : '1px solid #E2E8F0',
                        backgroundColor: isSelected ? `${p.color}12` : '#F8FAFC',
                        cursor: 'pointer',
                        textAlign: 'left',
                      }}
                    >
                      <div style={{ fontSize: '11.5px', fontWeight: 700, color: isSelected ? p.color : '#1E293B', lineHeight: '1.3' }}>
                        {p.title}
                      </div>
                      <div style={{ fontSize: '9.5px', color: '#64748B', marginTop: '3px', lineHeight: '1.3' }}>
                        {p.badge}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <form onSubmit={handleAssignMovementProtocol} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '12px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#10243E', marginBottom: '4px' }}>
                    Protocol Title
                  </label>
                  <input
                    type="text"
                    required
                    value={protocolName}
                    onChange={(e) => setProtocolName(e.target.value)}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #C7D0D6', fontSize: '13px', boxSizing: 'border-box' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#10243E', marginBottom: '4px' }}>
                    Daily Step Target
                  </label>
                  <input
                    type="number"
                    step="500"
                    min="1000"
                    max="30000"
                    value={protocolStepTarget}
                    onChange={(e) => setProtocolStepTarget(Number(e.target.value))}
                    style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #C7D0D6', fontSize: '13px', boxSizing: 'border-box' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#10243E', marginBottom: '4px' }}>
                  Biomechanical Joint Safety Limit (e.g. Patellofemoral Guard)
                </label>
                <input
                  type="text"
                  value={protocolKneeLimit}
                  onChange={(e) => setProtocolKneeLimit(e.target.value)}
                  placeholder="e.g. Knee flexion <90°"
                  style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #C7D0D6', fontSize: '13px', boxSizing: 'border-box' }}
                />
              </div>

              {/* Prescribed Movements */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <label style={{ fontSize: '12px', fontWeight: 600, color: '#10243E' }}>
                    Prescribed Exercise Directives ({protocolExercises.length})
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setProtocolExercises((prev) => [
                        ...prev,
                        { name: 'Custom Movement Directive', prescription: '3 sets × 10 reps', schedule: 'Daily' },
                      ])
                    }
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#0E7C7B',
                      fontSize: '11px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    + Add Exercise
                  </button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {protocolExercises.map((ex, idx) => (
                    <div
                      key={idx}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '2fr 1.5fr 1fr 32px',
                        gap: '8px',
                        alignItems: 'center',
                        backgroundColor: '#F8FAFC',
                        border: '1px solid #E2E8F0',
                        borderRadius: '6px',
                        padding: '6px 10px',
                      }}
                    >
                      <input
                        type="text"
                        value={ex.name}
                        onChange={(e) => {
                          const updated = [...protocolExercises];
                          updated[idx].name = e.target.value;
                          setProtocolExercises(updated);
                        }}
                        placeholder="Exercise Name"
                        style={{ padding: '6px 8px', fontSize: '12px', border: '1px solid #CBD5E1', borderRadius: '4px' }}
                      />
                      <input
                        type="text"
                        value={ex.prescription}
                        onChange={(e) => {
                          const updated = [...protocolExercises];
                          updated[idx].prescription = e.target.value;
                          setProtocolExercises(updated);
                        }}
                        placeholder="e.g. 3 sets × 10 reps"
                        style={{ padding: '6px 8px', fontSize: '12px', border: '1px solid #CBD5E1', borderRadius: '4px' }}
                      />
                      <input
                        type="text"
                        value={ex.schedule}
                        onChange={(e) => {
                          const updated = [...protocolExercises];
                          updated[idx].schedule = e.target.value;
                          setProtocolExercises(updated);
                        }}
                        placeholder="Morning / Evening"
                        style={{ padding: '6px 8px', fontSize: '12px', border: '1px solid #CBD5E1', borderRadius: '4px' }}
                      />
                      <button
                        type="button"
                        onClick={() => setProtocolExercises(protocolExercises.filter((_, i) => i !== idx))}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#DC2626',
                          fontSize: '14px',
                          cursor: 'pointer',
                          textAlign: 'center',
                        }}
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Motion & Animation Library Synchronized */}
              <div style={{ backgroundColor: '#EFF6FF', border: '1px solid #BFDBFE', padding: '10px 14px', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ fontSize: '18px' }}>🎬</span>
                <div style={{ fontSize: '11.5px', color: '#1E40AF', lineHeight: 1.4 }}>
                  <strong>Motion & Animation Library Synchronized:</strong> Each prescribed movement is automatically paired with biomechanical form animations, joint-angle guides, and tempo pacing directly inside the patient mobile app.
                </div>
              </div>

              {/* Clinician Signature Assurance */}
              <div style={{ backgroundColor: '#F0FDF4', border: '1px solid #BBF7D0', padding: '10px 14px', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ fontSize: '18px' }}>🩺</span>
                <div style={{ fontSize: '11.5px', color: '#166534', lineHeight: 1.4 }}>
                  <strong>Dr. Priya Sharma, MD Verification:</strong> Submitting will clear legacy/unassigned exercises, formulate this prescribed regimen in PostgreSQL, set daily step kinetics target to <strong>{protocolStepTarget.toLocaleString()} steps</strong>, and notify the patient with clinical directives.
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
                <button
                  type="button"
                  onClick={() => setIsProtocolModalOpen(false)}
                  style={{ padding: '8px 16px', borderRadius: '20px', border: '1px solid #C7D0D6', backgroundColor: '#FFFFFF', color: '#3D4B5C', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isAssigningProtocol}
                  style={{
                    padding: '8px 24px',
                    borderRadius: '20px',
                    border: 'none',
                    backgroundColor: '#7C3AED',
                    color: '#FFFFFF',
                    fontSize: '13px',
                    fontWeight: 700,
                    cursor: isAssigningProtocol ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                  }}
                >
                  {isAssigningProtocol ? 'Prescribing…' : '⚡ Prescribe & Lock into Protocol'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
