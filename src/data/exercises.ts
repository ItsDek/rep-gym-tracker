import type { Group, Slug } from './muscles';

/**
 * weight  – kg × reps (0 kg = bodyweight)
 * time    – seconds held (optional kg)
 * cardio  – minutes + speed (km/h) or level
 */
export type Kind = 'weight' | 'time' | 'cardio';

export interface Exercise {
  id: string;
  name: string;
  kind: Kind;
  primary: Group;
  secondary?: Group[];
  /** Highlight only these regions for the primary group (e.g. back extension = lower back). */
  focus?: Slug[];
  /** Machine gives assistance: less weight = harder. */
  assisted?: boolean;
  /** Bodyweight move where added weight is optional. */
  bodyweight?: boolean;
  reps: string;
  /** [setup, how to move, what to avoid] */
  tips?: [string, string, string];
  custom?: boolean;
  /** Other names people use (searched in the picker). */
  aka?: string[];
}

const E = (
  id: string, name: string, primary: Group, reps: string,
  tips: [string, string, string], extra: Partial<Exercise> = {}
): Exercise => ({ id, name, kind: 'weight', primary, reps, tips, ...extra });

export const LIBRARY: Exercise[] = [
  // ---- Back ----
  E('lat-pulldown', 'Lat pulldown', 'Back', '10-12', [
    'Lock your thighs under the pad and grip a little wider than your shoulders.',
    'Lean back slightly and pull the bar to your upper chest, driving your elbows down toward your ribs. Squeeze, then let it rise slowly.',
    'Swinging your torso, pulling behind your neck, or shrugging your shoulders up.'
  ], { secondary: ['Biceps'], focus: ['upper-back'] }),
  E('divergent-pulldown', 'Divergent lat pulldown', 'Back', '10-12', [
    'Sit tall with your thighs locked in and grab both handles.',
    'Pull your elbows down and slightly back, squeeze your lats at the bottom, and return all the way up under control.',
    'Using momentum or letting your shoulders shrug toward your ears.'
  ], { secondary: ['Biceps'], focus: ['upper-back'] }),
  E('close-grip-pulldown', 'Close-grip pulldown', 'Back', '10-12', [
    'Use the V-handle and sit tall.',
    'Pull to your upper chest with your elbows tucked close to your sides, then return slowly.',
    'Leaning far back or rolling your shoulders forward.'
  ], { secondary: ['Biceps'], focus: ['upper-back'] }),
  E('assisted-pullup', 'Assisted pull-up', 'Back', '8-10', [
    'Kneel on the pad. Overhand grip a bit wider than your shoulders, shoulders pulled down.',
    'Pull your elbows down until your chin clears the bar, then lower over 2-3 seconds. The slow lowering builds the strength for real pull-ups.',
    'Swinging, half reps, or dropping quickly. When 3 × 10 feels easy, take 5 kg of assistance off.'
  ], { secondary: ['Biceps', 'Forearms'], focus: ['upper-back'], assisted: true }),
  E('seated-row', 'Seated cable row', 'Back', '10-12', [
    'Feet on the plate, knees soft, chest tall.',
    'Pull the handle to your lower ribs, squeeze your shoulder blades together, pause, and return slowly.',
    'Rocking your torso back and forth or rounding your lower back.'
  ], { secondary: ['Biceps'], focus: ['upper-back', 'trapezius'] }),
  E('divergent-row', 'Divergent seated row', 'Back', '10-12', [
    'Chest against the pad, sit tall, one handle in each hand.',
    'Drive your elbows back and squeeze your shoulder blades together, then return under control.',
    'Shrugging, or lifting your chest off the pad to heave the weight.'
  ], { secondary: ['Biceps'], focus: ['upper-back', 'trapezius'] }),
  E('low-row', 'Low row machine', 'Back', '10-12', [
    'Set the seat so you reach the handles with straight arms.',
    'Pull your elbows back along your sides and squeeze your back.',
    'Jerking the weight or leaning back to finish the rep.'
  ], { secondary: ['Biceps'], focus: ['upper-back'] }),
  E('iso-row', 'Iso-lateral row', 'Back', '10-12', [
    'Chest on the pad, one handle in each hand. You can do one arm at a time.',
    'Drive your elbow back past your body and squeeze your back, then return slowly.',
    'Twisting your torso or lifting your chest off the pad.'
  ], { secondary: ['Biceps'], focus: ['upper-back', 'trapezius'], aka: ['converging row', 'plate loaded row'] }),
  E('t-bar-row', 'T-bar row', 'Back', '8-10', [
    'Use the chest pad if there is one. Otherwise hinge at the hips with a flat back.',
    'Pull toward your lower chest with your elbows close to your body and squeeze at the top.',
    'Rounding your back or using your legs to swing the weight up.'
  ], { secondary: ['Biceps'], focus: ['upper-back', 'trapezius'] }),
  E('back-extension', 'Back extension', 'Back', '12-15', [
    'Hips just over the edge of the pad, feet locked in.',
    'Lower with control, then rise until your body forms a straight line and squeeze your glutes.',
    'Over-arching at the top. With a curved lower back, stop exactly at a straight line.'
  ], { secondary: ['Glutes', 'Hamstrings'], focus: ['lower-back'], bodyweight: true }),
  E('shrugs', 'Shrugs', 'Back', '12-15', [
    'Hold dumbbells at your sides and stand tall.',
    'Lift your shoulders straight up toward your ears, pause, then lower slowly.',
    'Rolling your shoulders or bending your elbows.'
  ], { secondary: ['Forearms'], focus: ['trapezius'] }),

  // ---- Chest ----
  E('chest-press', 'Chest press machine', 'Chest', '10-12', [
    'Set the seat so the handles line up with mid-chest. Back flat, feet down.',
    'Press until your arms are almost straight, then return slowly until you feel a stretch.',
    'Flaring your elbows straight out or letting your shoulders lift off the pad.'
  ], { secondary: ['Triceps', 'Shoulders'] }),
  E('incline-press', 'Incline chest press', 'Chest', '10-12', [
    'Handles at upper-chest height, shoulder blades pulled back and down.',
    'Press up and slightly forward, then lower under control.',
    'Shrugging your shoulders toward your ears.'
  ], { secondary: ['Shoulders', 'Triceps'] }),
  E('pec-deck', 'Pec deck', 'Chest', '12-15', [
    'Elbows at shoulder height, back flat against the pad, a slight bend in your elbows.',
    'Keep that bend fixed and bring your arms together like hugging a tree. Squeeze your chest for a second, then open slowly.',
    'Straightening and bending your elbows (that turns it into a press), or letting your elbows go behind your shoulders.'
  ], { secondary: ['Shoulders'] }),
  E('converging-press', 'Converging chest press', 'Chest', '10-12', [
    'Set the seat so the handles start at mid-chest. Shoulder blades back and down, chest up against the pad.',
    'Press forward and in until the handles almost meet, squeeze your chest, then return slowly to a stretch.',
    'Shrugging or flaring your elbows straight out. Your front shoulders will help a bit, but the chest should do most of the work.'
  ], { secondary: ['Triceps', 'Shoulders'], aka: ['convergent', 'iso-lateral chest press', 'plate loaded chest press'] }),
  E('cable-fly', 'Cable fly', 'Chest', '12-15', [
    'Cables at shoulder height, one step forward, slight bend in your elbows.',
    'Bring your hands together in front of your chest, squeeze, then open slowly.',
    'Bending your elbows more as you go, which turns it into a press.'
  ], { secondary: ['Shoulders'], aka: ['crossover', 'cable crossover'] }),
  E('low-high-fly', 'Low-to-high cable fly', 'Chest', '12-15', [
    'Handles at the lowest setting, one step forward, slight bend in your elbows.',
    'Sweep your hands up and together to about chin height, squeezing your upper chest, then lower slowly.',
    'Lifting with your shoulders. Go light; this one targets the upper chest.'
  ], { secondary: ['Shoulders'], focus: ['chest'], aka: ['upper chest fly'] }),
  E('incline-db-press', 'Incline dumbbell press', 'Chest', '8-12', [
    'Bench at about 30°, dumbbells at your upper chest, shoulder blades pinned back.',
    'Press up and slightly together, then lower slowly until you feel a stretch.',
    'A bench angle above 45° (that becomes a shoulder press) or bouncing at the bottom.'
  ], { secondary: ['Shoulders', 'Triceps'], aka: ['incline db'] }),
  E('smith-incline', 'Smith incline press', 'Chest', '8-12', [
    'Bench at about 30° under the Smith bar so it touches your upper chest.',
    'Lower the bar to your upper chest under control, then press up.',
    'Flaring your elbows straight out or bouncing the bar.'
  ], { secondary: ['Shoulders', 'Triceps'] }),
  E('db-bench', 'Dumbbell bench press', 'Chest', '8-12', [
    'Flat bench, feet on the floor, shoulder blades pulled together.',
    'Lower the dumbbells to the sides of your chest, then press up.',
    'Elbows flared at 90°. Keep them around 45° from your body.'
  ], { secondary: ['Triceps', 'Shoulders'], aka: ['bench press'] }),
  E('push-up', 'Push-up', 'Chest', '10-15', [
    'Hands a bit wider than your shoulders, body in a straight line.',
    'Lower your chest to just above the floor, then push back up.',
    'Sagging hips. Do them on your knees or against a bench if needed.'
  ], { secondary: ['Triceps', 'Shoulders', 'Abs'], bodyweight: true, aka: ['pompes'] }),
  E('assisted-dips', 'Assisted dips', 'Triceps', '8-12', [
    'Kneel on the pad with your hands on the handles and shoulders pulled down.',
    'Lower until your elbows reach about 90°, then press back up.',
    'Going deeper than feels comfortable for your shoulders.'
  ], { secondary: ['Chest', 'Shoulders'], assisted: true }),

  // ---- Shoulders ----
  E('shoulder-press', 'Shoulder press machine', 'Shoulders', '10-12', [
    'Set the seat so the handles start at shoulder height. Back against the pad.',
    'Press up until your arms are almost straight, then lower slowly.',
    'Arching your lower back off the pad or shrugging.'
  ], { secondary: ['Triceps'] }),
  E('converging-shoulder-press', 'Converging shoulder press', 'Shoulders', '10-12', [
    'Seat so the handles start at shoulder height, back flat on the pad.',
    'Press up and in until your arms are almost straight, then lower slowly.',
    'Arching your lower back or shrugging.'
  ], { secondary: ['Triceps'], aka: ['convergent'] }),
  E('db-shoulder-press', 'Dumbbell shoulder press', 'Shoulders', '8-12', [
    'Seated on an upright bench, dumbbells at shoulder height.',
    'Press up until your arms are almost straight, then lower to ear level.',
    'Arching your back to finish the rep.'
  ], { secondary: ['Triceps'] }),
  E('lateral-raise', 'Lateral raise', 'Shoulders', '12-15', [
    'Light dumbbells or the machine, a slight bend in your elbows.',
    'Raise your arms out to the side up to shoulder height, then lower over 2-3 seconds.',
    'Swinging your body or lifting above shoulder height.'
  ]),
  E('rear-delt-fly', 'Rear delt fly', 'Shoulders', '12-15', [
    'Face the pec deck with your chest on the pad and handles at shoulder level.',
    'Open your arms backward, squeeze the back of your shoulders, return slowly.',
    'Using momentum or shrugging.'
  ], { secondary: ['Back'] }),
  E('cable-lateral-raise', 'Cable lateral raise', 'Shoulders', '12-15', [
    'Stand side-on to a low cable, handle in the far hand.',
    'Raise your arm out to the side up to shoulder height, then lower slowly.',
    'Leaning away or swinging.'
  ]),
  E('face-pull', 'Face pull', 'Shoulders', '12-15', [
    'Rope on a cable at face height. Step back until your arms are straight.',
    'Pull the rope toward your face with your elbows high and wide, squeezing the back of your shoulders.',
    'Leaning back or going so heavy that your elbows drop.'
  ], { secondary: ['Back'] }),

  // ---- Arms ----
  E('biceps-curl', 'Biceps curl', 'Biceps', '10-12', [
    'Dumbbells or cable, elbows pinned by your sides.',
    'Curl up and squeeze, then lower over 2-3 seconds.',
    'Swinging your body or letting your elbows drift forward.'
  ], { secondary: ['Forearms'] }),
  E('arm-curl-machine', 'Arm curl machine', 'Biceps', '10-12', [
    'Seat so your armpits sit at the top of the pad, backs of your arms flat on it.',
    'Curl up and squeeze, then lower slowly until your arms are almost straight.',
    'Lifting your arms off the pad or dropping the weight at the bottom.'
  ], { aka: ['biceps machine', 'curl machine'] }),
  E('cable-curl', 'Cable curl', 'Biceps', '10-12', [
    'Bar or rope on a low cable, elbows by your sides.',
    'Curl up, squeeze, then lower slowly.',
    'Leaning back or letting your elbows drift forward.'
  ], { secondary: ['Forearms'] }),
  E('hammer-curl', 'Hammer curl', 'Biceps', '10-12', [
    'Palms facing each other, elbows by your sides.',
    'Curl up without twisting your wrists, then lower slowly.',
    'Swinging or shrugging to get the weight up.'
  ], { secondary: ['Forearms'] }),
  E('preacher-curl', 'Preacher curl machine', 'Biceps', '10-12', [
    'Arms flat on the pad with your armpits at its top edge.',
    'Curl up, then lower slowly until your arms are almost straight.',
    'Lifting your shoulders or letting the weight drop at the bottom.'
  ]),
  E('triceps-pushdown', 'Triceps pushdown', 'Triceps', '10-12', [
    'Rope or bar on a high cable. Elbows pinned to your sides, slight forward lean.',
    'Push down until your arms are straight, then let them come back to about 90°.',
    'Elbows drifting forward or leaning your body weight into it.'
  ]),
  E('overhead-triceps', 'Overhead triceps extension', 'Triceps', '10-12', [
    'Cable or dumbbell, elbows pointing up and close to your head.',
    'Extend until your arms are straight, then lower slowly behind your head.',
    'Flaring your elbows or arching your back.'
  ]),
  E('wrist-curl', 'Wrist curl', 'Forearms', '15-20', [
    'Forearms on your thighs or a bench, palms up, wrists just past the edge.',
    'Curl the weight up using only your wrists, then lower slowly.',
    'Lifting your forearms off the support or going too heavy.'
  ]),
  E('reverse-wrist-curl', 'Reverse wrist curl', 'Forearms', '15-20', [
    'Same setup with your palms facing down.',
    'Lift the backs of your hands up, then lower slowly.',
    'Using momentum. Keep this one light.'
  ]),
  E('farmers-carry', "Farmer's carry", 'Forearms', '30-40', [
    'Pick up heavy dumbbells and stand tall.',
    'Walk with short, steady steps, shoulders back, core tight.',
    'Leaning to one side or letting your shoulders round forward.'
  ], { kind: 'time', secondary: ['Back', 'Abs'], focus: ['forearm'] }),

  // ---- Abs ----
  E('ab-machine', 'Ab crunch machine', 'Abs', '12-15', [
    'Adjust the seat so the pads rest on your chest or shoulders. Feet locked in.',
    'Curl your ribs toward your hips and breathe out at the bottom, then return slowly.',
    'Pulling with your arms or hips instead of your abs.'
  ]),
  E('cable-crunch', 'Cable crunch', 'Abs', '12-15', [
    'Kneel under a high cable with the rope beside your head.',
    'Curl your ribs toward your pelvis while your hips stay still, then return slowly.',
    'Sitting back onto your heels or pulling with your arms.'
  ]),
  E('leg-raise', 'Lying leg raise', 'Abs', '10-12', [
    'Lie on your back, hands under your hips, lower back pressed into the floor.',
    'Lift your legs to 90°, then lower slowly toward the floor without touching it.',
    'Letting your lower back arch. If it does, bend your knees or stop higher.'
  ], { bodyweight: true }),
  E('reverse-crunch', 'Reverse crunch', 'Abs', '12-15', [
    'Lie on your back with your knees bent at 90°.',
    'Curl your hips off the floor toward your ribs, then lower slowly.',
    'Using momentum or arching your lower back.'
  ], { bodyweight: true }),
  E('knee-raise', 'Hanging knee raise', 'Abs', '10-12', [
    "Hang from a bar or use the captain's chair with your shoulders pulled down.",
    'Curl your pelvis up and bring your knees toward your chest, then lower slowly.',
    'Swinging your body to get the knees up.'
  ], { secondary: ['Forearms'], bodyweight: true }),
  E('dead-bug', 'Dead bug', 'Abs', '8/side', [
    'Lie on your back, arms up, knees bent at 90°, lower back flat on the floor.',
    'Slowly lower the opposite arm and leg, return, then switch sides.',
    'Letting your lower back lift off the floor. Great for a curved lower back.'
  ], { bodyweight: true }),
  E('plank', 'Plank', 'Abs', '30-45', [
    'Elbows under your shoulders, body in a straight line from head to heels.',
    'Squeeze your glutes and abs, tuck your pelvis slightly, and keep breathing.',
    'Sagging or piking your hips. End the set when your form breaks.'
  ], { kind: 'time' }),
  E('side-plank', 'Side plank', 'Abs', '20-40', [
    'Elbow under your shoulder, feet stacked or staggered.',
    'Lift your hips until your body is a straight line and hold.',
    'Letting your hips sag or rolling forward.'
  ], { kind: 'time', focus: ['obliques'] }),

  // ---- Legs ----
  E('leg-press', 'Leg press', 'Quads', '10-12', [
    'Feet shoulder-width on the platform, back and hips flat on the seat.',
    'Lower until your knees are about 90°, then push through your whole foot without locking out.',
    'Letting your hips curl up off the seat at the bottom (hard on your lower back) or locking your knees.'
  ], { secondary: ['Glutes', 'Adductors'] }),
  E('goblet-squat', 'Goblet squat', 'Quads', '10-12', [
    'Hold a dumbbell against your chest, feet a bit wider than your shoulders.',
    'Sit down between your heels with your chest up, then stand.',
    'Heels lifting or your back rounding at the bottom.'
  ], { secondary: ['Glutes', 'Adductors'] }),
  E('split-squat', 'Bulgarian split squat', 'Quads', '8-10', [
    'Back foot on a bench, front foot far enough forward that your knee stays over your foot.',
    'Lower straight down until your back knee nearly touches the floor, then push up through your front heel.',
    'Leaning forward a lot or pushing off the back foot.'
  ], { secondary: ['Glutes'] }),
  E('hack-squat', 'Hack squat', 'Quads', '8-10', [
    'Back flat on the pad, feet shoulder-width.',
    'Lower to about 90° at the knees, then push up through your heels.',
    'Knees caving inward or locking out at the top.'
  ], { secondary: ['Glutes'] }),
  E('leg-extension', 'Leg extension', 'Quads', '12-15', [
    'Pad on your lower shins, knees lined up with the machine pivot.',
    'Extend until your legs are almost straight, squeeze your quads, lower slowly.',
    'Swinging the weight or letting the stack slam.'
  ]),
  E('leg-curl', 'Leg curl', 'Hamstrings', '10-12', [
    'Seated or lying. Pad just above your heels, hips pressed down.',
    'Curl your heels toward your glutes, squeeze, then lower over 2-3 seconds.',
    'Lifting your hips or using momentum.'
  ], { secondary: ['Calves'] }),
  E('rdl', 'Romanian deadlift', 'Hamstrings', '8-10', [
    'Dumbbells close to your legs, soft knees, flat back.',
    'Push your hips back and slide the weights down your thighs until you feel a hamstring stretch, then drive your hips forward.',
    'Rounding your back. Go light and only as low as your back stays flat.'
  ], { secondary: ['Glutes', 'Back'] }),
  E('hip-thrust', 'Hip thrust', 'Glutes', '10-12', [
    'Upper back on a bench or the machine pad, feet flat, knees at 90° at the top.',
    'Drive through your heels, squeeze your glutes hard at the top, then lower under control.',
    'Over-arching your lower back. Finish with your ribs down and chin tucked.'
  ], { secondary: ['Hamstrings'] }),
  E('glute-kickback', 'Glute kickback', 'Glutes', '12-15', [
    'Cable or machine. Brace your core and keep your hips square.',
    'Push your leg back by squeezing the glute, then return slowly.',
    'Arching your back or swinging the leg.'
  ], { secondary: ['Hamstrings'] }),
  E('hip-abduction', 'Hip abduction', 'Glutes', '12-15', [
    'Sit tall with your back on the pad and the pads on your outer knees.',
    'Open your legs, pause at the widest point, then close over about 3 seconds.',
    'Rocking or slamming. Use a weight you can control through the full range. Drop the weight mid-set if you need to.'
  ]),
  E('hip-adduction', 'Hip adduction', 'Adductors', '12-15', [
    'Sit tall with the pads on your inner knees, starting at a comfortable width.',
    'Squeeze your legs together, pause, then open slowly.',
    'Starting wider than is comfortable or letting the stack slam.'
  ]),
  E('calf-raise', 'Standing calf raise', 'Calves', '12-15', [
    'Machine, or a dumbbell in one hand on a step. Heels hanging off the edge.',
    'Rise as high as you can, pause 1 second, then lower into a deep stretch.',
    'Bouncing at the bottom or bending your knees.'
  ]),
  E('seated-calf-raise', 'Seated calf raise', 'Calves', '12-15', [
    'Pad on your lower thighs, balls of your feet on the platform.',
    'Lift your heels high, pause, then lower into a full stretch.',
    'Bouncing at the bottom.'
  ]),

  // ---- Cardio ----
  E('treadmill', 'Treadmill run', 'Quads', '20 min', [
    'Start with 3-5 minutes of walking or easy jogging.',
    'Run at a pace where you can still talk in full sentences (about 7-9 km/h). Save faster speeds for short intervals.',
    'Running fast the day after leg day. Your calves and feet will burn.'
  ], { kind: 'cardio', secondary: ['Calves', 'Hamstrings', 'Glutes'] }),
  E('stairmaster', 'StairMaster', 'Glutes', '15 min', [
    'Stand tall and hold the rails lightly, for balance only.',
    'Take full steps and lean slightly forward from your hips to load your glutes.',
    'Leaning on the rails, which takes the work away from your legs.'
  ], { kind: 'cardio', secondary: ['Quads', 'Calves', 'Hamstrings'] }),
  E('bike', 'Stationary bike', 'Quads', '20 min', [
    'Seat height so your knee is slightly bent at the bottom of the pedal stroke.',
    'Keep a steady cadence and adjust resistance so it feels moderate.',
    'A seat so low that your knees come up high.'
  ], { kind: 'cardio', secondary: ['Calves', 'Glutes'] }),
  E('incline-walk', 'Incline walk', 'Glutes', '20 min', [
    'Treadmill at 8-12% incline, 4.5-5.5 km/h.',
    'Walk tall with a natural arm swing.',
    'Holding the handrails, which cuts the effort a lot.'
  ], { kind: 'cardio', secondary: ['Calves', 'Hamstrings'] })
];


const ALIASES: Record<string, string[]> = {
  'pec-deck': ['pec fly', 'butterfly', 'chest fly machine'],
  'chest-press': ['bench', 'seated chest press'],
  'biceps-curl': ['dumbbell curl', 'arm curl'],
  'seated-row': ['cable row'],
  'leg-curl': ['hamstring curl', 'lying leg curl', 'seated leg curl'],
  'hip-abduction': ['abductor', 'outer thigh'],
  'hip-adduction': ['adductor', 'inner thigh'],
  'ab-machine': ['abdominal machine', 'crunch machine'],
  'knee-raise': ["captain's chair"],
  'treadmill': ['running', 'course', 'tapis'],
  'stairmaster': ['stairs', 'stair climber']
};
for (const e of LIBRARY) if (ALIASES[e.id]) e.aka = [...(e.aka || []), ...ALIASES[e.id]];

export const LIB_BY_ID = new Map(LIBRARY.map((e) => [e.id, e]));
