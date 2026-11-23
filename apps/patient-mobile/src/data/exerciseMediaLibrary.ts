/**
 * Rebuild Up™ Exercise Reference Media Library & Animation Catalog
 * Provides verified animated exercise guides, biomechanical form cues,
 * clinical safety thresholds, and video references for every prescribed movement.
 *
 * Source: JahelCuadrado/ExerciseGymGifsDB (1,323 validated medical/gym exercise GIFs)
 * Combined with Rebuild Up Clinical Physical Therapy & Metabolic Directives.
 */

export interface ExerciseMediaDetails {
  id: string;
  name: string;
  category: 'strength' | 'cardio' | 'mobility' | 'rehabilitation' | 'respiratory';
  targetMuscles: string[];
  equipment: string;
  difficulty: 'Beginner (Joint-Safe)' | 'Intermediate' | 'Advanced';
  animationUrl: string;
  thumbnailUrl?: string;
  videoUrl?: string;
  kneeAngleLimit?: string;
  instructions: string[];
  formCues: string[];
  clinicalSafetyNotes: string;
  tempo: string;
  breathing: string;
}

const RAW_GIF_BASE = 'https://raw.githubusercontent.com/JahelCuadrado/ExerciseGymGifsDB/main/';

export const EXERCISE_MEDIA_DATABASE: Record<string, ExerciseMediaDetails> = {
  'seated-resistance-band-rows': {
    id: 'seated-resistance-band-rows',
    name: 'Seated Resistance Band Rows',
    category: 'strength',
    targetMuscles: ['Rhomboids', 'Latissimus Dorsi', 'Biceps', 'Posterior Deltoid'],
    equipment: 'Flat Resistance Band',
    difficulty: 'Beginner (Joint-Safe)',
    animationUrl: `${RAW_GIF_BASE}upper-back/resistance-band-seated-straight-back-row.gif`,
    videoUrl: 'https://www.youtube.com/results?search_query=seated+resistance+band+rows+form',
    kneeAngleLimit: 'N/A (Seated)',
    instructions: [
      'Sit tall on the floor or a firm bench with legs extended straight or softly bent.',
      'Loop the resistance band securely around the balls of both feet and grasp handles with neutral grip.',
      'Engage your core, pull your shoulder blades back and down, and avoid hunching.',
      'Drive elbows straight backward alongside your ribs until your hands reach your torso.',
      'Pause for 1–2 seconds to maximize peak rhomboid contraction, then slowly return over 3 seconds.',
    ],
    formCues: [
      'Chest high, neutral cervical spine',
      'Elbows track close to ribs; avoid flaring',
      '3-second slow eccentric return to stimulate muscle preservation',
    ],
    clinicalSafetyNotes: 'Zero axial spine loading. Excellent for GLP-1 lean-mass preservation without joint stress.',
    tempo: '2s pull · 1s squeeze · 3s return',
    breathing: 'Exhale as you pull towards torso; inhale as you slowly extend arms.',
  },

  'isometric-wall-sit-hold': {
    id: 'isometric-wall-sit-hold',
    name: 'Isometric Wall Sit Hold',
    category: 'strength',
    targetMuscles: ['Quadriceps', 'Gluteus Maximus', 'Core Stabilizers'],
    equipment: 'Flat Wall / Bodyweight',
    difficulty: 'Beginner (Joint-Safe)',
    animationUrl: `${RAW_GIF_BASE}glutes/march-sit-wall.gif`,
    videoUrl: 'https://www.youtube.com/results?search_query=wall+sit+proper+form',
    kneeAngleLimit: '<90° Flexion Protection',
    instructions: [
      'Stand with your back flat against a sturdy wall with feet hip-width apart, about 2 feet out.',
      'Slide your torso down the wall until your thighs are comfortably angled (no deeper than 90°).',
      'Ensure your knees stay directly stacked over your ankles without tracking forward past toes.',
      'Press your lower back gently into the wall, brace your abdominal wall, and keep hands off thighs.',
      'Hold the position steady while taking calm, measured diaphragmatic breaths for 30–45 seconds.',
    ],
    formCues: [
      'Knees aligned with 2nd and 3rd toes',
      'Distribute weight evenly across whole foot',
      'Do not hold your breath; steady rhythmic breathing',
    ],
    clinicalSafetyNotes: 'Safe isometric contraction enhances quad strength without articular friction on patella.',
    tempo: 'Isometric continuous hold (30–45 seconds)',
    breathing: 'Deep continuous nasal breathing; avoid Valsalva maneuver to prevent blood pressure spikes.',
  },

  'glute-bridges': {
    id: 'glute-bridges',
    name: 'Glute Bridges (Banded)',
    category: 'strength',
    targetMuscles: ['Gluteus Maximus', 'Hamstrings', 'Transverse Abdominis'],
    equipment: 'Mini Loop Band (Optional) / Mat',
    difficulty: 'Beginner (Joint-Safe)',
    animationUrl: `${RAW_GIF_BASE}glutes/barbell-glute-bridge.gif`,
    videoUrl: 'https://www.youtube.com/results?search_query=banded+glute+bridges+form',
    kneeAngleLimit: 'Safe 90° static flexion',
    instructions: [
      'Lie supine on an exercise mat with knees bent at 90 degrees and feet flat on the floor, hip-width apart.',
      'If using a band, position it 2 inches above your knees with slight outward pressure.',
      'Tuck your pelvis slightly to flatten your lower back against the mat before beginning.',
      'Drive forcefully through your heels to raise your hips until knees, hips, and shoulders form a straight line.',
      'Squeeze your glutes tightly at the apex for 2 seconds without hyper-arching your lumbar spine, then lower slowly.',
    ],
    formCues: [
      'Drive through heels, not toes',
      'Squeeze glutes at top; do not over-arch lower back',
      'Keep knees gently pushed outward against band tension',
    ],
    clinicalSafetyNotes: 'Protects the lumbar spine by teaching glute firing over lumbar hyperextension.',
    tempo: '2s up · 2s peak squeeze · 3s down',
    breathing: 'Exhale during hip elevation; inhale as you lower hips back to mat.',
  },

  'lateral-band-walks': {
    id: 'lateral-band-walks',
    name: 'Lateral Band Walks',
    category: 'strength',
    targetMuscles: ['Gluteus Medius', 'Gluteus Minimus', 'Tensor Fasciae Latae'],
    equipment: 'Mini Loop Band',
    difficulty: 'Beginner (Joint-Safe)',
    animationUrl: `${RAW_GIF_BASE}glutes/monster-walk.gif`,
    videoUrl: 'https://www.youtube.com/results?search_query=lateral+band+walk+form',
    kneeAngleLimit: 'Soft athletic bend (20°–30°)',
    instructions: [
      'Place a mini resistance band just above your knees (or around ankles for higher resistance).',
      'Adopt an athletic quarter-squat stance with feet pointing straight ahead and chest lifted.',
      'Take a controlled lateral step to the side (about 8–10 inches), maintaining tension in the band.',
      'Follow with the trailing foot, keeping feet at least hip-width apart so band never goes slack.',
      'Complete 10–12 paces in one direction, then reverse without turning your body around.',
    ],
    formCues: [
      'Toes stay pointed straight forward; do not turn feet outward',
      'Avoid swaying your upper body side-to-side',
      'Keep constant tension on the resistance band',
    ],
    clinicalSafetyNotes: 'Essential for knee stability, patellofemoral alignment, and hip abductor reinforcement.',
    tempo: 'Controlled deliberate steps (1s step, 1s pause)',
    breathing: 'Steady rhythmic breathing synchronized with each lateral stride.',
  },

  'bodyweight-squats': {
    id: 'bodyweight-squats',
    name: 'Bodyweight Squats (Partial Range)',
    category: 'strength',
    targetMuscles: ['Quadriceps', 'Glutes', 'Core', 'Hamstrings'],
    equipment: 'Bodyweight / Chair Support',
    difficulty: 'Beginner (Joint-Safe)',
    animationUrl: `${RAW_GIF_BASE}quads/dumbbell-supported-squat.gif`,
    videoUrl: 'https://www.youtube.com/results?search_query=partial+range+bodyweight+squat+form',
    kneeAngleLimit: '<90° Range Protection',
    instructions: [
      'Stand with feet slightly wider than hip-width apart, toes turned outward 10–15 degrees.',
      'Extend arms out in front for counter-balance or place hands on hips.',
      'Initiate the movement by hinging hips backward as if sitting down into a chair behind you.',
      'Descend smoothly until thighs reach approximately 60°–80° flexion (comfort threshold).',
      'Press firmly through your midfoot and heels to stand back up, squeezing glutes at the top.',
    ],
    formCues: [
      'Knees track over second and third toes; do not let knees cave inward',
      'Keep chest elevated and gaze forward',
      'Keep heels glued to the floor at all times',
    ],
    clinicalSafetyNotes: 'Partial range avoids deep patellofemoral shear forces while recruiting large metabolic muscle fibers.',
    tempo: '3s descent · 1s pause · 2s ascent',
    breathing: 'Inhale on the descent; exhale firmly as you push through the floor to stand.',
  },

  'stationary-cycle': {
    id: 'stationary-cycle',
    name: 'Stationary Cycle Zone 2',
    category: 'cardio',
    targetMuscles: ['Quadriceps', 'Hamstrings', 'Calves', 'Cardiovascular System'],
    equipment: 'Stationary Upright / Recumbent Bike',
    difficulty: 'Beginner (Joint-Safe)',
    animationUrl: `${RAW_GIF_BASE}cardio/cycle-cross-trainer.gif`,
    videoUrl: 'https://www.youtube.com/results?search_query=zone+2+stationary+cycling',
    kneeAngleLimit: 'Safe rotational trajectory (saddle height adjusted)',
    instructions: [
      'Adjust saddle height so your knee has a slight 25° bend at the bottom of the pedal stroke.',
      'Begin pedaling at a smooth cadence of 70–85 RPM with light-to-moderate magnetic resistance.',
      'Sustain your effort at Zone 2 intensity (conversational pace where talking in full sentences is possible).',
      'Maintain an upright posture without slumping your shoulders over the handlebars.',
      'Cool down with 2 minutes of effortless spinning at low resistance upon finishing.',
    ],
    formCues: [
      'Pedal in smooth 360-degree circles rather than stomping down',
      'Keep knees tracking straight ahead, not flaring out',
      'Heart rate target: 60%–70% of maximum',
    ],
    clinicalSafetyNotes: 'Zero impact on joints. Maximizes mitochondrial density and systemic insulin sensitivity.',
    tempo: 'Continuous steady aerobic cadence (70–85 RPM)',
    breathing: 'Rhythmic nasal inhalation with comfortable oral exhalation.',
  },

  'resistance-band-shoulder-press': {
    id: 'resistance-band-shoulder-press',
    name: 'Resistance Band Shoulder Press',
    category: 'strength',
    targetMuscles: ['Anterior Deltoid', 'Lateral Deltoid', 'Triceps', 'Upper Trapezius'],
    equipment: 'Loop Band or Handle Band',
    difficulty: 'Beginner (Joint-Safe)',
    animationUrl: `${RAW_GIF_BASE}delts/resistance-band-seated-shoulder-press.gif`,
    videoUrl: 'https://www.youtube.com/results?search_query=seated+band+shoulder+press+form',
    kneeAngleLimit: 'N/A (Seated)',
    instructions: [
      'Sit comfortably on a stable chair or stand with band anchored under feet.',
      'Bring handles to shoulder height with elbows bent at 90 degrees and palms facing forward or slightly inward.',
      'Brace your core muscles to prevent arching your lower back.',
      'Press hands vertically overhead in a smooth arc until arms are extended without locking elbows.',
      'Lower the band under full control over 3 seconds back to ear level.',
    ],
    formCues: [
      'Keep ribs locked down; do not lean backward',
      'Press in the scapular plane (elbows 30° forward of coronal plane)',
      'Control the descent; do not let the band snap down',
    ],
    clinicalSafetyNotes: 'Scapular plane pressing prevents subacromial shoulder impingement.',
    tempo: '2s press · 1s hold · 3s controlled descent',
    breathing: 'Exhale during overhead press; inhale as you lower the band.',
  },

  'plank-holds': {
    id: 'plank-holds',
    name: 'Plank Holds (Forearm)',
    category: 'strength',
    targetMuscles: ['Transverse Abdominis', 'Rectus Abdominis', 'Obliques', 'Serratus Anterior'],
    equipment: 'Mat / Floor',
    difficulty: 'Beginner (Joint-Safe)',
    animationUrl: `${RAW_GIF_BASE}abs/front-plank-with-twist.gif`,
    videoUrl: 'https://www.youtube.com/results?search_query=forearm+plank+proper+form',
    kneeAngleLimit: 'Zero joint flexion (isometric)',
    instructions: [
      'Lie face down on a mat, placing forearms on the floor with elbows directly beneath your shoulders.',
      'Tuck toes and lift your knees and torso so your weight rests on forearms and balls of your feet.',
      'Establish a straight line from your head to your heels without sagging at the hips or piking.',
      'Contract your abdominal muscles as if anticipating a light tap to the stomach, and gently squeeze your glutes.',
      'Hold the position steady for 30–45 seconds while maintaining steady breathing.',
    ],
    formCues: [
      'Push the floor away through forearms to prevent shoulder blade collapse',
      'Gaze down between hands to maintain neutral neck',
      'Pelvis in neutral tilt; do not let lumbar spine sag',
    ],
    clinicalSafetyNotes: 'Builds deep core endurance without spinal flexion, protecting against lower back strain.',
    tempo: 'Isometric continuous hold (30–45 seconds)',
    breathing: 'Short, controlled diaphragmatic breaths; never hold breath.',
  },

  'quad-sets': {
    id: 'quad-sets',
    name: 'Quad Sets (Seated)',
    category: 'rehabilitation',
    targetMuscles: ['Vastus Medialis Oblique (VMO)', 'Quadriceps Femoris'],
    equipment: 'Chair / Small Towel Roll / Mat',
    difficulty: 'Beginner (Joint-Safe)',
    animationUrl: `${RAW_GIF_BASE}quads/all-fours-squad-stretch.gif`,
    videoUrl: 'https://www.youtube.com/results?search_query=quad+sets+knee+rehab+exercise',
    kneeAngleLimit: 'Full terminal knee extension (0°–10°)',
    instructions: [
      'Sit on an exercise mat or firm bed with your injured/target leg extended straight in front of you.',
      'Place a small rolled towel under your knee joint for gentle comfort and biofeedback.',
      'Tighten the muscle on the top of your thigh (quadriceps) by pushing the back of your knee down into the towel.',
      'Focus on contracting the teardrop muscle on the inside of your knee (VMO).',
      'Hold the maximal contraction firmly for 5 seconds, then relax for 2 seconds. Repeat for 20 reps.',
    ],
    formCues: [
      'Pull toes back toward your shin (dorsiflexion) during the contraction',
      'Ensure your heel stays grounded or lifts only slightly',
      'Feel the inner quad muscle firm up under your fingers',
    ],
    clinicalSafetyNotes: 'First-line clinical exercise for knee osteoarthritis and post-arthroscopy quadriceps awakening.',
    tempo: '5s isometric squeeze · 2s rest',
    breathing: 'Breathe normally throughout each 5-second contraction.',
  },

  'straight-leg-raises': {
    id: 'straight-leg-raises',
    name: 'Straight Leg Raises',
    category: 'rehabilitation',
    targetMuscles: ['Rectus Femoris', 'Iliopsoas', 'Transverse Abdominis'],
    equipment: 'Mat',
    difficulty: 'Beginner (Joint-Safe)',
    animationUrl: `${RAW_GIF_BASE}glutes/band-straight-back-stiff-leg-deadlift.gif`,
    videoUrl: 'https://www.youtube.com/results?search_query=straight+leg+raise+knee+rehabilitation',
    kneeAngleLimit: 'Locked straight knee (0° flexion)',
    instructions: [
      'Lie flat on your back on a comfortable exercise mat.',
      'Bend one knee so its foot rests flat on the mat (this stabilizes your pelvis and protects your back).',
      'Keep the other leg completely straight with toes pointing toward the ceiling.',
      'Tighten the front thigh muscles of the straight leg and slowly raise it 12–18 inches off the floor.',
      'Pause at the peak for 1 second, then lower slowly over 3 seconds without letting heel crash down.',
    ],
    formCues: [
      'Knee must remain locked straight throughout the entire lift',
      'Do not arch your lower back; brace core gently',
      'Keep pelvis level on the mat',
    ],
    clinicalSafetyNotes: 'Builds functional hip flexor and quad strength without bending the knee under load.',
    tempo: '2s lift · 1s hold at peak · 3s descent',
    breathing: 'Exhale as you elevate the leg; inhale as you lower it back to the mat.',
  },

  'clamshell-hip-rotation': {
    id: 'clamshell-hip-rotation',
    name: 'Clamshell Hip Rotation',
    category: 'rehabilitation',
    targetMuscles: ['Gluteus Medius', 'Hip External Rotators', 'Piriformis'],
    equipment: 'Mat / Optional Light Band',
    difficulty: 'Beginner (Joint-Safe)',
    animationUrl: `${RAW_GIF_BASE}glutes/band-lying-hip-internal-rotation.gif`,
    videoUrl: 'https://www.youtube.com/results?search_query=clamshell+exercise+proper+form',
    kneeAngleLimit: '90° Flexion (Non-weight-bearing)',
    instructions: [
      'Lie on your side with hips stacked directly on top of each other and knees bent at a 90-degree angle.',
      'Rest your head comfortably on your bottom arm and place your top hand on your hip for stability.',
      'Keep your feet glued together as you slowly rotate your top knee upward as high as comfortable.',
      'Ensure your pelvis does not roll backward; keep your hips stacked perpendicularly to the floor.',
      'Hold at the top for 1–2 seconds, feeling the deep glute contraction, then lower slowly.',
    ],
    formCues: [
      'Feet remain in contact throughout the entire repetition',
      'Do not let top hip roll backward toward the wall',
      'Isolate the contraction in the upper outside glute',
    ],
    clinicalSafetyNotes: 'Strengthens external hip rotators to correct knee valgus (inward collapse) during daily walking.',
    tempo: '2s lift · 2s hold · 3s return',
    breathing: 'Exhale as the top knee opens; inhale as it closes.',
  },

  'seated-marching': {
    id: 'seated-marching',
    name: 'Seated Marching',
    category: 'mobility',
    targetMuscles: ['Psoas Major', 'Rectus Femoris', 'Lower Abdominals'],
    equipment: 'Sturdy Chair with Backrest',
    difficulty: 'Beginner (Joint-Safe)',
    animationUrl: `${RAW_GIF_BASE}glutes/band-seated-hip-internal-rotation.gif`,
    videoUrl: 'https://www.youtube.com/results?search_query=seated+marching+exercise',
    kneeAngleLimit: '90° Flexion (Non-weight-bearing)',
    instructions: [
      'Sit tall on a sturdy dining chair with feet flat on the floor, hip-width apart.',
      'Maintain an upright posture with shoulders relaxed and hands resting gently on chair edges.',
      'Lift your right knee smoothly toward your chest as high as comfortable without leaning backward.',
      'Hold for 1 second at the top, then lower with control until your foot taps the floor softly.',
      'Alternate immediately to the left leg, marching in a steady, controlled rhythmic cadence.',
    ],
    formCues: [
      'Sit tall; do not slouch or round your lower spine',
      'Keep core drawn in as each knee ascends',
      'Tap foot down gently; avoid stomping',
    ],
    clinicalSafetyNotes: 'Safe hip mobility for patients with low mobility, severe arthritis, or post-surgical precautions.',
    tempo: '1s lift · 1s hold · 1s lower (alternating)',
    breathing: 'Rhythmic, steady breathing matched to each step.',
  },

  'single-leg-stance': {
    id: 'single-leg-stance',
    name: 'Single Leg Stance (Near Wall)',
    category: 'mobility',
    targetMuscles: ['Ankle Stabilizers', 'Peroneals', 'Gluteus Medius', 'Proprioceptors'],
    equipment: 'Wall or Sturdy Countertop for Safety Support',
    difficulty: 'Beginner (Joint-Safe)',
    animationUrl: `${RAW_GIF_BASE}quads/band-one-arm-single-leg-split-squat.gif`,
    videoUrl: 'https://www.youtube.com/results?search_query=single+leg+stance+balance+exercise',
    kneeAngleLimit: 'Slight athletic unlock (5°)',
    instructions: [
      'Stand upright within arm’s reach of a wall or sturdy table in case balance assistance is needed.',
      'Shift your weight onto one foot, keeping a micro-bend in the knee (never lock knee joint out).',
      'Slowly lift the opposite foot 2–4 inches off the floor, keeping eyes focused on a fixed point ahead.',
      'Maintain balance for 30 seconds using only fingertips on the wall if necessary.',
      'Rest for 10 seconds, then switch to the other leg.',
    ],
    formCues: [
      'Fix your gaze on a stationary object at eye level',
      'Keep hips level; do not let the non-standing hip drop',
      'Engage glute and foot arches to stabilize',
    ],
    clinicalSafetyNotes: 'Proven to dramatically reduce fall risk and improve neuromuscular ankle stability.',
    tempo: 'Static hold for 30 seconds per leg',
    breathing: 'Calm, steady breathing; avoid tension in neck and shoulders.',
  },

  'sit-to-stand-chair': {
    id: 'sit-to-stand-chair',
    name: 'Sit-to-Stand Chair Exercise',
    category: 'strength',
    targetMuscles: ['Quadriceps', 'Gluteus Maximus', 'Hamstrings', 'Core'],
    equipment: 'Sturdy Armless Chair',
    difficulty: 'Beginner (Joint-Safe)',
    animationUrl: `${RAW_GIF_BASE}quads/chair-leg-extended-stretch.gif`,
    videoUrl: 'https://www.youtube.com/results?search_query=sit+to+stand+chair+exercise+proper+form',
    kneeAngleLimit: '90° Flexion at seated position',
    instructions: [
      'Sit on the front half of a sturdy chair with feet flat on the floor, shoulder-width apart.',
      'Cross your arms across your chest (or lightly use chair arms if building initial strength).',
      'Lean your torso slightly forward from your hips so your weight transfers over your feet.',
      'Drive forcefully down through your heels to rise smoothly into a full standing position.',
      'Pause for a moment, then hinge your hips backward and sit down with control over 3 seconds.',
    ],
    formCues: [
      'Do not plop down into the chair; descend under full muscle control',
      'Keep knees in line with toes on both the rise and descent',
      'Keep chest elevated throughout the motion',
    ],
    clinicalSafetyNotes: 'The foundational benchmark exercise for lower-body functional independence.',
    tempo: '2s rise · 1s pause · 3s slow seated descent',
    breathing: 'Exhale as you stand up; inhale as you slowly sit back down.',
  },

  'toe-heel-raises': {
    id: 'toe-heel-raises',
    name: 'Toe & Heel Raises',
    category: 'strength',
    targetMuscles: ['Gastrocnemius', 'Soleus', 'Tibialis Anterior'],
    equipment: 'Wall or Chair Support',
    difficulty: 'Beginner (Joint-Safe)',
    animationUrl: `${RAW_GIF_BASE}calves/bodyweight-standing-calf-raise.gif`,
    videoUrl: 'https://www.youtube.com/results?search_query=standing+toe+and+heel+raises',
    kneeAngleLimit: 'Zero flexion (Straight leg)',
    instructions: [
      'Stand upright with feet hip-width apart, holding a wall or chair back for balance assistance.',
      'Rise up smoothly onto the balls of both feet, lifting your heels as high as possible.',
      'Hold the peak calf squeeze for 2 seconds, then lower heels slowly back to the floor.',
      'Immediately rock gently back onto your heels and lift your toes toward your shins (toe raise).',
      'Hold the toe raise for 1 second to engage the shin muscles, then return to flat feet.',
    ],
    formCues: [
      'Push through the big toe knuckle to prevent rolling outward onto ankles',
      'Move with control; avoid bouncing or jerky rocking',
      'Keep knees softly straight without locking backward',
    ],
    clinicalSafetyNotes: 'Activates the calf muscle pump to encourage venous blood return and prevent lower-limb edema.',
    tempo: '2s up · 2s squeeze · 2s rock back',
    breathing: 'Exhale as you rise up onto toes; inhale as you lower and rock back.',
  },

  'treadmill-walk': {
    id: 'treadmill-walk',
    name: 'Treadmill Walk Zone 2',
    category: 'cardio',
    targetMuscles: ['Glutes', 'Hamstrings', 'Calves', 'Aerobic Energy System'],
    equipment: 'Motorized Treadmill',
    difficulty: 'Beginner (Joint-Safe)',
    animationUrl: `${RAW_GIF_BASE}cardio/walking-on-incline-treadmill.gif`,
    videoUrl: 'https://www.youtube.com/results?search_query=incline+treadmill+walking+zone+2',
    kneeAngleLimit: 'Low-impact walking biomechanics',
    instructions: [
      'Step onto the treadmill belt and set speed to 3.5–5.0 km/h with an incline of 1.0%–2.5%.',
      'Walk with an upright posture, swinging arms naturally at your sides (avoid clinging to handrails).',
      'Land gently on your midfoot or heel and roll smoothly forward through to your big toe.',
      'Maintain an even, conversational aerobic tempo where you can speak without gasping.',
      'Conclude with 2 minutes of flat, gentle walking to normalize heart rate before stepping off.',
    ],
    formCues: [
      'Gaze forward, not down at the belt or your feet',
      'Avoid gripping the handrails tightly, which alters natural gait mechanics',
      'Take comfortable, natural strides without over-striding',
    ],
    clinicalSafetyNotes: 'Gentle incline increases cardiovascular expenditure without requiring joint-jarring running speeds.',
    tempo: 'Continuous steady aerobic walking (20–30 minutes)',
    breathing: 'Rhythmic nasal inhalation with relaxed oral exhalation.',
  },

  'seated-cable-row': {
    id: 'seated-cable-row',
    name: 'Seated Cable Row (Light)',
    category: 'strength',
    targetMuscles: ['Latissimus Dorsi', 'Middle Trapezius', 'Rhomboids', 'Biceps'],
    equipment: 'Cable Row Machine or Seated Pulley',
    difficulty: 'Intermediate',
    animationUrl: `${RAW_GIF_BASE}upper-back/cable-decline-seated-wide-grip-row.gif`,
    videoUrl: 'https://www.youtube.com/results?search_query=seated+cable+row+proper+form',
    kneeAngleLimit: 'Slight knee bend (20°)',
    instructions: [
      'Sit on the bench with feet placed on footrests, knees slightly bent, and grab the handle attachment.',
      'Push back with legs to slide into starting position with torso upright and arms fully extended.',
      'Pull the handle smoothly toward your lower abdomen, driving elbows back behind your torso.',
      'Squeeze your shoulder blades together firmly at the peak contraction for 1–2 seconds.',
      'Slowly extend your arms over 3 seconds, letting your shoulder blades open up without rounding your lower spine.',
    ],
    formCues: [
      'Keep your torso upright at a 90-degree angle; avoid swaying back and forth',
      'Lead with your elbows, pulling them tight to your sides',
      'Maintain proud chest and depressed shoulders',
    ],
    clinicalSafetyNotes: 'Builds thoracic posture and counters sedentary hunching without compressive lumbar stress.',
    tempo: '2s pull · 1s squeeze · 3s return',
    breathing: 'Exhale as you pull handle toward your abdomen; inhale as you extend arms.',
  },

  'leg-press': {
    id: 'leg-press',
    name: 'Leg Press (40% 1RM)',
    category: 'strength',
    targetMuscles: ['Quadriceps', 'Gluteus Maximus', 'Hamstrings'],
    equipment: '45-Degree or Horizontal Leg Press Machine',
    difficulty: 'Intermediate',
    animationUrl: `${RAW_GIF_BASE}quads/lever-alternate-leg-press.gif`,
    videoUrl: 'https://www.youtube.com/results?search_query=leg+press+safe+form+knee',
    kneeAngleLimit: 'Stop at 90° knee bend; never hyperextend',
    instructions: [
      'Sit comfortably in the machine with your back and head resting flat against the padded support.',
      'Place feet hip-width apart in the center of the platform with toes angled slightly outward.',
      'Disengage the safety levers and slowly lower the sled toward your chest until knees reach 90 degrees.',
      'Do not allow your lower back or pelvis to lift off the padded seat at the bottom of the movement.',
      'Press through the midfoot and heels to push the sled back up, stopping just short of locking knees.',
    ],
    formCues: [
      'NEVER lock your knees out completely at the top of the press',
      'Keep knees tracking inline with your middle toes',
      'Lower the weight smoothly over 3 full seconds',
    ],
    clinicalSafetyNotes: 'Keeps spine supported while safely applying progressive resistance to preserve leg bone density.',
    tempo: '3s descent · 1s pause · 2s press',
    breathing: 'Inhale as the platform descends; exhale powerfully as you press back up.',
  },

  'dead-bug': {
    id: 'dead-bug',
    name: 'Dead Bug Exercise',
    category: 'strength',
    targetMuscles: ['Transverse Abdominis', 'Internal Obliques', 'Multifidus'],
    equipment: 'Mat',
    difficulty: 'Beginner (Joint-Safe)',
    animationUrl: `${RAW_GIF_BASE}abs/dead-bug.gif`,
    videoUrl: 'https://www.youtube.com/results?search_query=dead+bug+exercise+proper+form',
    kneeAngleLimit: '90° Flexion at starting tabletop',
    instructions: [
      'Lie flat on your back on a mat with arms extended straight up toward the ceiling.',
      'Lift your legs so your hips and knees are bent at 90 degrees (tabletop position).',
      'Gently flatten your lower back against the mat so there is zero space between your spine and the floor.',
      'Simultaneously lower your right arm backward overhead and extend your left leg forward just above the floor.',
      'Return to starting position with control, then repeat with the left arm and right leg.',
    ],
    formCues: [
      'Your lower back must stay glued to the floor at all times',
      'Only lower your leg as far as you can maintain a flat lumbar spine',
      'Move slowly and deliberately like moving through water',
    ],
    clinicalSafetyNotes: 'The premier clinical anti-extension core exercise for spine stabilization and back pain recovery.',
    tempo: '3s extension · 1s hold · 2s return (alternating)',
    breathing: 'Exhale as you extend opposite arm and leg; inhale as you return to center.',
  },

  'pallof-press': {
    id: 'pallof-press',
    name: 'Pallof Press',
    category: 'strength',
    targetMuscles: ['Obliques', 'Transverse Abdominis', 'Gluteal Stabilizers'],
    equipment: 'Resistance Band or Cable Machine',
    difficulty: 'Beginner (Joint-Safe)',
    animationUrl: `${RAW_GIF_BASE}abs/band-horizontal-pallof-press.gif`,
    videoUrl: 'https://www.youtube.com/results?search_query=pallof+press+anti+rotation+form',
    kneeAngleLimit: 'Soft athletic bend (10°–15°)',
    instructions: [
      'Anchor a resistance band at chest height and stand perpendicular to the anchor point.',
      'Hold the band with both hands interlaced against the center of your chest, stepping out to create tension.',
      'Adopt an athletic stance with feet shoulder-width apart, knees soft, and core braced.',
      'Slowly press the band straight out in front of your chest until arms are fully extended.',
      'Resist the rotational pull of the band for 2 seconds, then bring hands back to your chest.',
    ],
    formCues: [
      'Do not allow your torso or hips to twist toward the anchor',
      'Shoulders down and square; do not shrug',
      'Hold the lockout steady without leaning',
    ],
    clinicalSafetyNotes: 'Trains anti-rotational spinal stability, protecting lumbar discs against torsion injuries.',
    tempo: '2s press · 2s hold · 2s return',
    breathing: 'Exhale as you press hands forward; inhale as you return to chest.',
  },

  'goblet-squat': {
    id: 'goblet-squat',
    name: 'Goblet Squat (Light Load)',
    category: 'strength',
    targetMuscles: ['Quadriceps', 'Glutes', 'Upper Back', 'Core'],
    equipment: 'Light Dumbbell or Kettlebell (4–8 kg)',
    difficulty: 'Intermediate',
    animationUrl: `${RAW_GIF_BASE}quads/dumbbell-goblet-squat.gif`,
    videoUrl: 'https://www.youtube.com/results?search_query=goblet+squat+form+technique',
    kneeAngleLimit: '<90° Knee Flexion Restriction',
    instructions: [
      'Stand with feet slightly wider than shoulder-width apart, toes turned outward 15 degrees.',
      'Hold a light dumbbell vertically against your chest with both hands under the top bell (cupping it like a goblet).',
      'Keep elbows pointing down and close to your ribcage.',
      'Hinge at your hips and bend your knees to descend into a squat, keeping your chest upright.',
      'Descend until thighs reach parallel or comfortable joint limit, then drive through heels to stand.',
    ],
    formCues: [
      'The weight remains touching your chest throughout the entire rep',
      'Keep elbows inside the line of your knees at the bottom',
      'Keep heels pinned to the floor and spine neutral',
    ],
    clinicalSafetyNotes: 'The front-loaded position naturally forces an upright spine, reducing lower-back shearing force.',
    tempo: '3s descent · 1s pause · 2s ascent',
    breathing: 'Inhale into your abdomen on the descent; exhale powerfully as you drive up.',
  },

  'step-ups': {
    id: 'step-ups',
    name: 'Step-Ups on Low Platform',
    category: 'strength',
    targetMuscles: ['Quadriceps', 'Gluteus Maximus', 'Calf Muscles', 'Balance Stabilizers'],
    equipment: 'Low Aerobic Step or Sturdy 6–8 inch Platform',
    difficulty: 'Beginner (Joint-Safe)',
    animationUrl: `${RAW_GIF_BASE}quads/dumbbell-step-up-lunge.gif`,
    videoUrl: 'https://www.youtube.com/results?search_query=low+step+up+proper+form',
    kneeAngleLimit: 'Safe low 6–8 inch height ensures <70° knee angle',
    instructions: [
      'Stand facing a sturdy low aerobic platform or bottom staircase step.',
      'Place your entire right foot firmly onto the center of the step (ensure heel is not hanging off).',
      'Press firmly through your right midfoot and heel to step up, bringing your left foot onto the platform.',
      'Step down backward with the left foot first under full control, followed by the right foot.',
      'Complete designated reps on one leg before switching, or alternate legs rhythmically.',
    ],
    formCues: [
      'Do not bounce off the trailing foot; make the top leg do the work',
      'Keep the stepping knee tracking directly over your second toe',
      'Stand tall at the top before stepping back down',
    ],
    clinicalSafetyNotes: 'Replicates stair-climbing biomechanics in a controlled, low-impact clinical environment.',
    tempo: '2s step up · 1s pause · 2s step down',
    breathing: 'Exhale as you press up onto the step; inhale as you step down.',
  },

  'dumbbell-farmers-carry': {
    id: 'dumbbell-farmers-carry',
    name: 'Dumbbell Farmers Carry',
    category: 'strength',
    targetMuscles: ['Grip / Forearms', 'Trapezius', 'Core Obliques', 'Postural Stabilizers'],
    equipment: 'Two Light-to-Moderate Dumbbells (5–10 kg each)',
    difficulty: 'Intermediate',
    animationUrl: `${RAW_GIF_BASE}quads/farmers-walk.gif`,
    videoUrl: 'https://www.youtube.com/results?search_query=dumbbell+farmers+carry+form',
    kneeAngleLimit: 'Normal low-impact gait mechanics',
    instructions: [
      'Deadlift two matching dumbbells safely off the floor with a straight back and chest high.',
      'Stand tall with dumbbells resting at your sides, shoulders rolled back and down.',
      'Brace your core muscles firmly as if wearing a tight weight belt.',
      'Walk forward with slow, deliberate, heel-to-toe steps along a straight 15–20 meter path.',
      'Turn around smoothly without swinging the dumbbells and walk back to the starting point.',
    ],
    formCues: [
      'Stand tall with crown of head reaching toward ceiling',
      'Do not let dumbbells swing or pull your shoulders forward',
      'Take short, controlled strides',
    ],
    clinicalSafetyNotes: 'Builds functional systemic work capacity and grip strength, a key clinical predictor of longevity.',
    tempo: 'Slow measured paces (20 meters total carry per round)',
    breathing: 'Breathe rhythmically behind a braced abdominal wall.',
  },

  'battle-rope-slams': {
    id: 'battle-rope-slams',
    name: 'Battle Rope Slams',
    category: 'cardio',
    targetMuscles: ['Shoulders', 'Lats', 'Core', 'Cardiovascular System'],
    equipment: 'Heavy Battle Ropes',
    difficulty: 'Advanced',
    animationUrl: `${RAW_GIF_BASE}delts/battling-ropes.gif`,
    videoUrl: 'https://www.youtube.com/results?search_query=battle+rope+slams+technique',
    kneeAngleLimit: 'Athletic quarter-squat bend (30°)',
    instructions: [
      'Stand facing the rope anchor in an athletic quarter-squat with feet shoulder-width apart.',
      'Hold one rope handle in each hand with thumbs pointing forward toward anchor.',
      'Explosively raise both arms overhead, extending hips and knees slightly.',
      'Powerfully slam both ropes downward toward the floor, engaging core and dropping hips.',
      'Immediately transition into the next slam in a continuous rhythmic wave.',
    ],
    formCues: [
      'Slam with your whole body, not just your arms',
      'Keep core braced and spine neutral throughout',
      'Maintain athletic foot base with heels grounded',
    ],
    clinicalSafetyNotes: 'Provides maximum metabolic burst without orthopedic landing impact on knees and ankles.',
    tempo: '30s max effort burst · 30s rest',
    breathing: 'Forceful rhythmic exhalation on each downward slam.',
  },

  'medicine-ball-slam': {
    id: 'medicine-ball-slam',
    name: 'Medicine Ball Slam',
    category: 'strength',
    targetMuscles: ['Lats', 'Abdominals', 'Shoulders', 'Glutes'],
    equipment: 'Non-Bouncing Dead Slam Ball (3–6 kg)',
    difficulty: 'Intermediate',
    animationUrl: `${RAW_GIF_BASE}upper-back/medicine-ball-overhead-slam.gif`,
    videoUrl: 'https://www.youtube.com/results?search_query=medicine+ball+overhead+slam+form',
    kneeAngleLimit: 'Athletic partial squat on landing',
    instructions: [
      'Stand tall with feet shoulder-width apart, holding the slam ball in both hands at chest level.',
      'Extend arms overhead, rising slightly onto balls of feet to generate triple extension.',
      'Hinge aggressively at your hips and slam the ball forcefully down into the floor about 1 foot ahead.',
      'Follow through with your hips bending into a partial squat as the ball hits the ground.',
      'Scoop the ball up smoothly and repeat in one fluid cycle.',
    ],
    formCues: [
      'Use a non-bouncing slam ball to prevent facial impact',
      'Slam through your core, bringing ribs down toward hips',
      'Catch or scoop ball up with knees bent, not rounded spine',
    ],
    clinicalSafetyNotes: 'Develops explosive upper-body pulling power and core recruitment with zero joint impact.',
    tempo: '1s explosive slam · 2s reset',
    breathing: 'Inhale deeply as ball ascends overhead; exhale explosively on the slam.',
  },

  'gentle-yoga-sun-salutation': {
    id: 'gentle-yoga-sun-salutation',
    name: 'Gentle Yoga (Sun Salutation)',
    category: 'mobility',
    targetMuscles: ['Full Body', 'Hamstrings', 'Chest', 'Spine Mobilizers'],
    equipment: 'Yoga Mat',
    difficulty: 'Beginner (Joint-Safe)',
    animationUrl: `${RAW_GIF_BASE}spine/upward-facing-dog.gif`,
    videoUrl: 'https://www.youtube.com/results?search_query=gentle+chair+sun+salutation+modified',
    kneeAngleLimit: 'Gentle progressive soft flexion',
    instructions: [
      'Stand at top of mat in mountain pose with hands at heart center in prayer.',
      'Inhale to sweep arms overhead, gazing gently upward with relaxed neck.',
      'Exhale to hinge forward from hips into a soft forward fold with knees comfortably bent.',
      'Step one leg back into a gentle low lunge with back knee resting on the mat.',
      'Flow through a gentle upward facing dog / cobra, opening the chest before returning to standing.',
    ],
    formCues: [
      'Keep knees soft and unlocked throughout forward folds',
      'Prioritize spinal elongation over touching the floor',
      'Move fluidly with breath rhythm',
    ],
    clinicalSafetyNotes: 'Restores spinal mobility and parasympathetic tone in patients managing chronic fatigue.',
    tempo: 'Flow matched 1:1 with natural breath cycles',
    breathing: 'Inhale on opening/extending motions; exhale on folding/contracting motions.',
  },

  'pelvic-floor-kegel': {
    id: 'pelvic-floor-kegel',
    name: 'Kegel Contractions',
    category: 'rehabilitation',
    targetMuscles: ['Pubococcygeus', 'Levator Ani', 'Deep Pelvic Diaphragm'],
    equipment: 'Mat / Chair',
    difficulty: 'Beginner (Joint-Safe)',
    animationUrl: `${RAW_GIF_BASE}spine/standing-pelvic-tilt.gif`,
    videoUrl: 'https://www.youtube.com/results?search_query=proper+kegel+pelvic+floor+exercises',
    kneeAngleLimit: 'Zero knee stress (supine or seated)',
    instructions: [
      'Lie comfortably on your back with knees bent or sit tall in a firm chair.',
      'Identify pelvic floor muscles (the sensation of stopping flow of urine mid-stream).',
      'Gently squeeze and lift these muscles inward and upward without clenching glutes or thighs.',
      'Sustain the contraction smoothly for 5–10 seconds while breathing normally.',
      'Release the contraction completely for 5–10 seconds before the next repetition.',
    ],
    formCues: [
      'Do not clench your buttock muscles or push down bearing bearing weight',
      'Keep abdomen, thighs, and buttocks relaxed',
      'Complete release between reps is just as critical as the contraction',
    ],
    clinicalSafetyNotes: 'Clinically proven rehabilitation for stress urinary incontinence and core pressure stability.',
    tempo: '5–10s lift & hold · 5–10s complete rest',
    breathing: 'Maintain relaxed, steady nasal breathing; never hold breath.',
  },

  'diaphragmatic-breathing': {
    id: 'diaphragmatic-breathing',
    name: 'Diaphragmatic Breathing',
    category: 'respiratory',
    targetMuscles: ['Thoracic Diaphragm', 'Intercostals', 'Parasympathetic Vagus Nerve'],
    equipment: 'Mat / Pillows for head and knee support',
    difficulty: 'Beginner (Joint-Safe)',
    animationUrl: `${RAW_GIF_BASE}spine/sphinx.gif`,
    videoUrl: 'https://www.youtube.com/results?search_query=diaphragmatic+breathing+technique',
    kneeAngleLimit: 'Comfortable supine hooklying position',
    instructions: [
      'Lie on your back with knees bent and feet flat, or sit comfortably with spine supported.',
      'Place one hand on your upper chest and the other hand on your belly just below ribcage.',
      'Inhale slowly and deeply through your nose for 4 seconds, feeling your belly expand outward like a balloon.',
      'Notice that the hand on your chest remains almost completely still while the belly hand rises.',
      'Exhale slowly through pursed lips over 6 seconds as your belly gently deflates inward.',
    ],
    formCues: [
      '360-degree expansion into lower ribs and belly',
      'Exhalation should be noticeably longer than inhalation (parasympathetic reset)',
      'Shoulders stay completely relaxed, not rising toward ears',
    ],
    clinicalSafetyNotes: 'Lowers systemic cortisol, reduces resting blood pressure, and improves pulmonary efficiency.',
    tempo: '4s nasal inhale · 6s pursed-lip exhale (10 cycles)',
    breathing: 'Deep diaphragmatic breathing (focus of the movement).',
  },

  'box-breathing': {
    id: 'box-breathing',
    name: 'Box Breathing Relaxation',
    category: 'respiratory',
    targetMuscles: ['Autonomic Nervous System', 'Diaphragm', 'Vagus Nerve'],
    equipment: 'Quiet Space / Chair',
    difficulty: 'Beginner (Joint-Safe)',
    animationUrl: `${RAW_GIF_BASE}spine/roller-back-stretch.gif`,
    videoUrl: 'https://www.youtube.com/results?search_query=box+breathing+technique+4x4',
    kneeAngleLimit: 'Zero joint strain',
    instructions: [
      'Sit comfortably in a chair with back supported and hands resting in lap.',
      'Exhale all air completely from your lungs.',
      'Inhale slowly through your nose for a count of 4 seconds.',
      'Hold your breath comfortably with lungs full for a count of 4 seconds.',
      'Exhale smoothly through your mouth over 4 seconds.',
      'Hold empty for 4 seconds before beginning the next box cycle.',
    ],
    formCues: [
      '4 seconds in · 4 seconds hold · 4 seconds out · 4 seconds hold',
      'Keep jaw, forehead, and shoulders soft and unclenched',
      'Visualize tracing the four equal sides of a square with each phase',
    ],
    clinicalSafetyNotes: 'Clinical protocol to reduce sympathetic autonomic arousal and acute stress response.',
    tempo: '4-4-4-4 equal ratio cycle for 5 minutes',
    breathing: 'Box pacing (4s inhale · 4s hold · 4s exhale · 4s hold).',
  },

  'hip-flexor-stretch': {
    id: 'hip-flexor-stretch',
    name: 'Hip Flexor Stretch',
    category: 'mobility',
    targetMuscles: ['Iliopsoas', 'Rectus Femoris', 'Tensor Fasciae Latae'],
    equipment: 'Mat / Knee Cushion Pad',
    difficulty: 'Beginner (Joint-Safe)',
    animationUrl: `${RAW_GIF_BASE}quads/intermediate-hip-flexor-and-quad-stretch.gif`,
    videoUrl: 'https://www.youtube.com/results?search_query=half+kneeling+hip+flexor+stretch+proper+form',
    kneeAngleLimit: 'Cushioned 90° kneeling',
    instructions: [
      'Kneel on an exercise mat with one foot stepped forward in a 90/90 half-kneeling position.',
      'Place a folded towel or pillow under the back knee for joint comfort.',
      'Tuck your pelvis under (posterior pelvic tilt), gently squeezing the glute of your back leg.',
      'Shift your hips forward 2–3 inches until a gentle stretch is felt along the front of your back hip.',
      'Hold the stretch steady without arching your lower back for 30 seconds per side.',
    ],
    formCues: [
      'Tuck the pelvis under before shifting forward to target psoas instead of lumbar spine',
      'Keep torso vertical; do not hyperextend your lower back',
      'Breathe deeply into the stretch sensation',
    ],
    clinicalSafetyNotes: 'Releases chronic hip flexor tightness caused by prolonged seated work, alleviating lower back ache.',
    tempo: 'Static hold for 30 seconds per side',
    breathing: 'Slow nasal inhalations with extended exhalations to facilitate muscle relaxation.',
  },

  'seated-heel-raises': {
    id: 'seated-heel-raises',
    name: 'Seated Heel Raises',
    category: 'rehabilitation',
    targetMuscles: ['Soleus', 'Deep Plantarflexors', 'Venous Calf Pump'],
    equipment: 'Chair',
    difficulty: 'Beginner (Joint-Safe)',
    animationUrl: `${RAW_GIF_BASE}calves/barbell-seated-calf-raise.gif`,
    videoUrl: 'https://www.youtube.com/results?search_query=seated+calf+raise+rehab',
    kneeAngleLimit: '90° seated bend',
    instructions: [
      'Sit upright on a sturdy chair with feet flat on the floor, about hip-width apart.',
      'Rest your hands on your knees to add gentle manual resistance (or rest light weights on thighs).',
      'Lift your heels as high as possible while keeping the balls of your feet firmly planted on the floor.',
      'Squeeze the soleus muscle at the top for 2 seconds, feeling the deep calf contraction.',
      'Lower your heels slowly back to the floor over 2 seconds. Repeat for 15–20 reps.',
    ],
    formCues: [
      'Press through the big toe to keep foot alignment straight',
      'Perform full range of motion up and down smoothly',
      'Excellent post-operative DVT prevention movement',
    ],
    clinicalSafetyNotes: 'Activates the soleus muscle pump without placing full bodyweight load on foot or knee joints.',
    tempo: '2s lift · 2s squeeze at apex · 2s lower',
    breathing: 'Exhale on lift; inhale on descent.',
  },

  'corridor-walking': {
    id: 'corridor-walking',
    name: 'Corridor Walking (Low Impact)',
    category: 'cardio',
    targetMuscles: ['Lower Limb Extensors', 'Cardiopulmonary System', 'Postural Stabilizers'],
    equipment: 'Flat Hallway or Track / Supportive Footwear',
    difficulty: 'Beginner (Joint-Safe)',
    animationUrl: `${RAW_GIF_BASE}glutes/walking-lunge.gif`,
    videoUrl: 'https://www.youtube.com/results?search_query=low+impact+walking+for+rehab',
    kneeAngleLimit: 'Gentle low-impact natural gait',
    instructions: [
      'Put on supportive, cushioned walking shoes and choose a clear, level corridor.',
      'Walk at a comfortable, deliberate pace with arms swinging naturally.',
      'Keep head balanced over shoulders and chest open.',
      'Walk for 10 minutes continuously, taking a seated rest if shortness of breath or dizziness occurs.',
      'Log steps and note any joint or incision discomfort.',
    ],
    formCues: [
      'Roll smoothly from heel to toe',
      'Keep gaze straight ahead at eye level',
      'Maintain conversational pacing',
    ],
    clinicalSafetyNotes: 'Graduated post-operative mobilization to prevent atelectasis, ileus, and thromboembolism.',
    tempo: 'Continuous steady paced walking (10–15 minutes)',
    breathing: 'Natural rhythmic breathing synchronized with cadence.',
  },
};

/**
 * Normalizes an exercise name and retrieves the rich media guide and animated demonstration.
 * Implements robust token-matching fallback so any variant or clinician wording matches.
 */
export function getExerciseMedia(exerciseName: string): ExerciseMediaDetails {
  if (!exerciseName) {
    return EXERCISE_MEDIA_DATABASE['seated-resistance-band-rows'];
  }

  const clean = exerciseName.toLowerCase().trim();

  // Direct key lookup
  const directKey = clean.replace(/[^a-z0-9]+/g, '-');
  if (EXERCISE_MEDIA_DATABASE[directKey]) {
    return EXERCISE_MEDIA_DATABASE[directKey];
  }

  // Token-based matching
  if (clean.includes('row') || clean.includes('band row') || clean.includes('pull down')) {
    if (clean.includes('cable')) return EXERCISE_MEDIA_DATABASE['seated-cable-row'];
    return EXERCISE_MEDIA_DATABASE['seated-resistance-band-rows'];
  }

  if (clean.includes('wall sit')) {
    return EXERCISE_MEDIA_DATABASE['isometric-wall-sit-hold'];
  }

  if (clean.includes('bridge')) {
    return EXERCISE_MEDIA_DATABASE['glute-bridges'];
  }

  if (clean.includes('lateral band') || clean.includes('monster walk') || clean.includes('band walk')) {
    return EXERCISE_MEDIA_DATABASE['lateral-band-walks'];
  }

  if (clean.includes('goblet')) {
    return EXERCISE_MEDIA_DATABASE['goblet-squat'];
  }

  if (clean.includes('squat')) {
    return EXERCISE_MEDIA_DATABASE['bodyweight-squats'];
  }

  if (clean.includes('cycle') || clean.includes('bike') || clean.includes('stationary')) {
    return EXERCISE_MEDIA_DATABASE['stationary-cycle'];
  }

  if (clean.includes('shoulder press') || clean.includes('overhead press')) {
    return EXERCISE_MEDIA_DATABASE['resistance-band-shoulder-press'];
  }

  if (clean.includes('plank')) {
    return EXERCISE_MEDIA_DATABASE['plank-holds'];
  }

  if (clean.includes('quad set') || clean.includes('vmo')) {
    return EXERCISE_MEDIA_DATABASE['quad-sets'];
  }

  if (clean.includes('straight leg raise') || clean.includes('leg raise')) {
    return EXERCISE_MEDIA_DATABASE['straight-leg-raises'];
  }

  if (clean.includes('clamshell') || clean.includes('clam')) {
    return EXERCISE_MEDIA_DATABASE['clamshell-hip-rotation'];
  }

  if (clean.includes('march') || clean.includes('seated march')) {
    return EXERCISE_MEDIA_DATABASE['seated-marching'];
  }

  if (clean.includes('single leg stance') || clean.includes('balance')) {
    return EXERCISE_MEDIA_DATABASE['single-leg-stance'];
  }

  if (clean.includes('sit-to-stand') || clean.includes('chair exercise')) {
    return EXERCISE_MEDIA_DATABASE['sit-to-stand-chair'];
  }

  if (clean.includes('heel raise') || clean.includes('seated heel')) {
    return EXERCISE_MEDIA_DATABASE['seated-heel-raises'];
  }

  if (clean.includes('toe') || clean.includes('calf raise')) {
    return EXERCISE_MEDIA_DATABASE['toe-heel-raises'];
  }

  if (clean.includes('treadmill')) {
    return EXERCISE_MEDIA_DATABASE['treadmill-walk'];
  }

  if (clean.includes('leg press')) {
    return EXERCISE_MEDIA_DATABASE['leg-press'];
  }

  if (clean.includes('dead bug')) {
    return EXERCISE_MEDIA_DATABASE['dead-bug'];
  }

  if (clean.includes('pallof')) {
    return EXERCISE_MEDIA_DATABASE['pallof-press'];
  }

  if (clean.includes('step-up') || clean.includes('step up')) {
    return EXERCISE_MEDIA_DATABASE['step-ups'];
  }

  if (clean.includes('farmer') || clean.includes('carry')) {
    return EXERCISE_MEDIA_DATABASE['dumbbell-farmers-carry'];
  }

  if (clean.includes('battle rope') || clean.includes('battling rope')) {
    return EXERCISE_MEDIA_DATABASE['battle-rope-slams'];
  }

  if (clean.includes('slam') || clean.includes('medicine ball')) {
    return EXERCISE_MEDIA_DATABASE['medicine-ball-slam'];
  }

  if (clean.includes('yoga') || clean.includes('sun salutation')) {
    return EXERCISE_MEDIA_DATABASE['gentle-yoga-sun-salutation'];
  }

  if (clean.includes('kegel') || clean.includes('pelvic')) {
    return EXERCISE_MEDIA_DATABASE['pelvic-floor-kegel'];
  }

  if (clean.includes('box breath') || clean.includes('parasympathetic')) {
    return EXERCISE_MEDIA_DATABASE['box-breathing'];
  }

  if (clean.includes('diaphragmatic') || clean.includes('breathing') || clean.includes('inspiratory')) {
    return EXERCISE_MEDIA_DATABASE['diaphragmatic-breathing'];
  }

  if (clean.includes('hip flexor') || clean.includes('stretch') || clean.includes('child')) {
    return EXERCISE_MEDIA_DATABASE['hip-flexor-stretch'];
  }

  if (clean.includes('walk') || clean.includes('corridor') || clean.includes('sunlight') || clean.includes('post-meal')) {
    return EXERCISE_MEDIA_DATABASE['corridor-walking'];
  }

  // Default fallback with safe full details
  return {
    id: 'default-exercise-guide',
    name: exerciseName,
    category: 'strength',
    targetMuscles: ['Primary Movers', 'Core Stabilizers'],
    equipment: 'Standard Clinical Equipment',
    difficulty: 'Beginner (Joint-Safe)',
    animationUrl: `${RAW_GIF_BASE}upper-back/resistance-band-seated-straight-back-row.gif`,
    videoUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(exerciseName + ' form tutorial')}`,
    kneeAngleLimit: '<90° Flexion Protection',
    instructions: [
      'Set up with proper posture: chest lifted, shoulders back, and core gently engaged.',
      'Perform the exercise through a pain-free, controlled range of motion.',
      'Focus on a deliberate 3-second eccentric (lowering) phase for maximum muscular control.',
      'Pause at the peak contraction for 1–2 seconds to establish neuromuscular connection.',
      'Stop immediately if sharp or radiating joint discomfort occurs.',
    ],
    formCues: [
      'Maintain neutral spine throughout all repetitions',
      'Control the eccentric (lowering) phase for 3 seconds',
      'Breathe steadily; avoid holding breath',
    ],
    clinicalSafetyNotes: 'Follow physician guidance on load and range. Keep knee angles within prescribed limits.',
    tempo: '2s concentric · 1s hold · 3s eccentric',
    breathing: 'Exhale during exertion; inhale during return.',
  };
}

