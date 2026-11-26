'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useClinicianAuth } from '../../../context/ClinicianAuthContext';

const api = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

type SaveFn = (path: string, method: string, body?: object) => Promise<boolean>;

type MovementProtocol = {
  id: string;
  name: string;
  specialty: string;
  duration: string;
  kneeFlexionLimit: string;
  dailyStepTarget: number;
  description: string;
  exercises: Array<{ name: string; prescription: string }>;
};

const VITAL_OPTIONS: Array<{ type: string; label: string; unit: string; step: string }> = [
  { type: 'WEIGHT', label: 'Weight (kg)', unit: 'kg', step: '0.1' },
  { type: 'WAIST_CIRCUMFERENCE', label: 'Waist circumference (cm)', unit: 'cm', step: '0.5' },
  { type: 'BLOOD_PRESSURE_SYSTOLIC', label: 'Blood pressure · systolic (mmHg)', unit: 'mmHg', step: '1' },
  { type: 'BLOOD_PRESSURE_DIASTOLIC', label: 'Blood pressure · diastolic (mmHg)', unit: 'mmHg', step: '1' },
  { type: 'HEART_RATE', label: 'Resting heart rate (bpm)', unit: 'bpm', step: '1' },
  { type: 'HEIGHT', label: 'Height (cm)', unit: 'cm', step: '0.5' },
  { type: 'STEPS', label: 'Daily steps (steps)', unit: 'steps', step: '1' },
];

export function VitalRecorder({ patientId, save }: { patientId: string; save: SaveFn }) {
  const [vitalType, setVitalType] = useState(VITAL_OPTIONS[0].type);
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const selected = VITAL_OPTIONS.find((item) => item.type === vitalType) || VITAL_OPTIONS[0];

  async function submit(event: FormEvent) {
    event.preventDefault();
    const numeric = Number(value);
    if (!Number.isFinite(numeric) || numeric <= 0) return;
    setBusy(true);
    try {
      const ok = await save('/patients/' + encodeURIComponent(patientId) + '/vitals', 'POST', {
        type: selected.type,
        value: numeric,
        unit: selected.unit,
      });
      if (ok) setValue('');
    } finally {
      setBusy(false);
    }
  }

  return (
    <details className="wp-panel">
      <summary>Record clinical vital / measurement</summary>
      <form className="wp-message" onSubmit={submit}>
        <label>
          Measurement type
          <select
            value={vitalType}
            onChange={(event) => {
              setVitalType(event.target.value);
              setValue('');
            }}
          >
            {VITAL_OPTIONS.map((opt) => (
              <option key={opt.type} value={opt.type}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Value ({selected.unit})
          <input
            type="number"
            min="0.1"
            step={selected.step}
            required
            value={value}
            onChange={(event) => setValue(event.target.value)}
          />
        </label>
        <div className="wp-actions">
          <button className="wp-primary" disabled={busy}>
            Save measurement
          </button>
        </div>
      </form>
    </details>
  );
}

export function ConstraintWriter({ planId, save }: { planId: string; save: SaveFn }) {
  const [type, setType] = useState('DIETARY');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const text = description.trim();
    if (!text) return;
    setBusy(true);
    try {
      const ok = await save('/care-plans/' + encodeURIComponent(planId) + '/constraints', 'POST', {
        type,
        description: text,
        source: 'Clinician',
      });
      if (ok) setDescription('');
    } finally {
      setBusy(false);
    }
  }

  return (
    <details className="wp-panel">
      <summary>Add diet, movement or clinical instruction</summary>
      <form className="wp-message" onSubmit={submit}>
        <label>
          Category
          <select value={type} onChange={(event) => setType(event.target.value)}>
            <option value="DIETARY">Dietary</option>
            <option value="EXERCISE">Movement / exercise</option>
            <option value="MEDICAL">Clinical precaution</option>
            <option value="SLEEP">Sleep / recovery</option>
          </select>
        </label>
        <label>
          Clinical guidance
          <textarea
            required
            maxLength={500}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="E.g. 90g minimum protein daily; avoid knee flexion beyond 90 degrees"
          />
        </label>
        <div className="wp-actions">
          <button className="wp-primary" disabled={busy}>
            Save instruction
          </button>
        </div>
      </form>
    </details>
  );
}

export function CarePlanInitializer({
  patientId,
  hasPlan,
  onAssigned,
}: {
  patientId: string;
  hasPlan: boolean;
  onAssigned: () => void;
}) {
  const { authFetch } = useClinicianAuth();
  const [protocols, setProtocols] = useState<MovementProtocol[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [stepTarget, setStepTarget] = useState('8000');
  const [kneeLimit, setKneeLimit] = useState('<90°');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [goalMetric, setGoalMetric] = useState('Daily Steps');
  const [goalValue, setGoalValue] = useState('8000');
  const [goalUnit, setGoalUnit] = useState('steps');
  const [taskDesc, setTaskDesc] = useState('');
  const [constraintDesc, setConstraintDesc] = useState('');

  useEffect(() => {
    let active = true;
    authFetch(api + '/care-plans/protocols')
      .then((res) => (res.ok ? res.json() : []))
      .then((data: MovementProtocol[]) => {
        if (!active || !Array.isArray(data) || !data.length) return;
        setProtocols(data);
        setSelectedId(data[0].id);
        setStepTarget(String(data[0].dailyStepTarget || 8000));
        setKneeLimit(data[0].kneeFlexionLimit || '<90°');
      })
      .catch(() => {
        if (active) setProtocols([]);
      });
    return () => {
      active = false;
    };
  }, [authFetch]);

  const current = protocols.find((item) => item.id === selectedId);

  async function assignProtocol(event: FormEvent) {
    event.preventDefault();
    if (!current) return;
    setBusy(true);
    setError('');
    try {
      const response = await authFetch(
        api + '/care-plans/patient/' + encodeURIComponent(patientId) + '/assign-protocol',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            protocolName: current.name,
            specialty: current.specialty,
            kneeFlexionLimit: kneeLimit.trim() || current.kneeFlexionLimit,
            dailyStepTarget: Number(stepTarget) > 0 ? Number(stepTarget) : current.dailyStepTarget,
            exercises: current.exercises,
          }),
        },
      );
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body.message || 'Protocol assignment failed.');
      }
      onAssigned();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Protocol assignment failed.');
    } finally {
      setBusy(false);
    }
  }

  async function createCustomPlan(event: FormEvent) {
    event.preventDefault();
    const cleanMetric = goalMetric.trim();
    const cleanUnit = goalUnit.trim();
    const cleanTask = taskDesc.trim();
    const targetNum = Number(goalValue);
    if (!cleanMetric || !cleanUnit || !cleanTask || !Number.isFinite(targetNum) || targetNum <= 0) {
      setError('Enter a goal metric, positive target value, unit, and opening task.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const response = await authFetch(api + '/care-plans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patientId,
          goals: [
            {
              metric: cleanMetric,
              targetValue: targetNum,
              targetUnit: cleanUnit,
              frequency: 'DAILY',
              source: 'CLINICIAN_ENTERED',
            },
          ],
          tasks: [
            {
              type: 'EXERCISE',
              description: cleanTask,
              schedule: 'Daily',
              recurrence: 'DAILY',
              ownerId: patientId,
            },
          ],
          constraints: constraintDesc.trim()
            ? [{ type: 'DIETARY', description: constraintDesc.trim(), source: 'Clinician' }]
            : undefined,
        }),
      });
      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body.message || 'Care plan creation failed.');
      }
      setTaskDesc('');
      setConstraintDesc('');
      onAssigned();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Care plan creation failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <details className="wp-panel" open={!hasPlan || undefined}>
      <summary>{hasPlan ? 'Assign or update movement protocol' : 'Start active care plan & assign protocol'}</summary>
      {error && <p role="alert">{error}</p>}
      <form className="wp-message" onSubmit={assignProtocol}>
        <label>
          Clinical movement protocol
          <select
            value={selectedId}
            onChange={(event) => {
              const next = protocols.find((item) => item.id === event.target.value);
              setSelectedId(event.target.value);
              if (next) {
                setStepTarget(String(next.dailyStepTarget));
                setKneeLimit(next.kneeFlexionLimit);
              }
            }}
          >
            {protocols.map((protocol) => (
              <option key={protocol.id} value={protocol.id}>
                {protocol.name} · {protocol.specialty} ({protocol.duration})
              </option>
            ))}
          </select>
        </label>
        {current && (
          <div>
            <p>{current.description}</p>
            <ul>
              {current.exercises.map((ex, index) => (
                <li key={index}>
                  <strong>{ex.name}</strong> — {ex.prescription}
                </li>
              ))}
            </ul>
          </div>
        )}
        <label>
          Daily step target
          <input
            type="number"
            min="500"
            step="100"
            required
            value={stepTarget}
            onChange={(event) => setStepTarget(event.target.value)}
          />
        </label>
        <label>
          Joint / knee flexion restriction
          <input
            maxLength={60}
            value={kneeLimit}
            onChange={(event) => setKneeLimit(event.target.value)}
          />
        </label>
        <div className="wp-actions">
          <button className="wp-primary" disabled={busy || !current}>
            {hasPlan ? 'Update protocol on active plan' : 'Start care plan with protocol'}
          </button>
        </div>
      </form>
      {!hasPlan && (
        <details style={{ marginTop: 12 }}>
          <summary>Or initialize a custom care plan</summary>
          <form className="wp-message" onSubmit={createCustomPlan}>
            <label>
              Primary goal metric
              <input required maxLength={120} value={goalMetric} onChange={(e) => setGoalMetric(e.target.value)} />
            </label>
            <label>
              Target value
              <input
                type="number"
                min="0.1"
                step="any"
                required
                value={goalValue}
                onChange={(e) => setGoalValue(e.target.value)}
              />
            </label>
            <label>
              Unit
              <input required maxLength={40} value={goalUnit} onChange={(e) => setGoalUnit(e.target.value)} />
            </label>
            <label>
              Opening daily task
              <input
                required
                maxLength={240}
                value={taskDesc}
                onChange={(e) => setTaskDesc(e.target.value)}
                placeholder="E.g. 20-minute post-dinner walk"
              />
            </label>
            <label>
              Dietary / safety note (optional)
              <input
                maxLength={300}
                value={constraintDesc}
                onChange={(e) => setConstraintDesc(e.target.value)}
              />
            </label>
            <div className="wp-actions">
              <button className="wp-primary" disabled={busy}>
                Create custom care plan
              </button>
            </div>
          </form>
        </details>
      )}
    </details>
  );
}
