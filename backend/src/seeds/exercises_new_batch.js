// New Exercise Batch - 200 exercises
module.exports = [
  // ─────────────────────────────────────────────
  // SQUAT  (20)
  // ─────────────────────────────────────────────
  {
    canonicalName: "Lateral Lunge",
    aliases: ["Side Lunge", "Lateral Step Lunge"],
    movementPattern: "SQUAT",
    primaryMuscle: "Quadriceps",
    secondaryMuscles: ["Gluteus Medius", "Adductors", "Hamstrings"],
    equipmentRequired: "BODYWEIGHT",
    skillLevel: "BEGINNER",
    instructions: [
      "Stand with feet hip-width apart and hands on hips or clasped at chest.",
      "Step directly to the right with your right foot, landing with toes pointed forward.",
      "Bend the right knee and push your hips back, keeping the left leg straight.",
      "Drive through the right heel to return to the start, then repeat on the left side."
    ],
    coachingCues: [
      "Keep the stepping knee tracking over the toes.",
      "Maintain a tall spine — do not let the torso collapse forward.",
      "Push the floor away as you return to standing."
    ],
    contraindications: ["Knee ligament injury", "Hip adductor strain"]
  },
  {
    canonicalName: "Curtsy Lunge",
    aliases: ["Cross-Behind Lunge", "Crossover Lunge"],
    movementPattern: "SQUAT",
    primaryMuscle: "Gluteus Medius",
    secondaryMuscles: ["Quadriceps", "Gluteus Maximus", "Adductors"],
    equipmentRequired: "BODYWEIGHT",
    skillLevel: "BEGINNER",
    instructions: [
      "Stand with feet hip-width apart and core braced.",
      "Step the right foot diagonally behind and to the left of the left foot.",
      "Lower your back knee toward the floor while keeping the front shin vertical.",
      "Drive through the front heel to return, then alternate sides."
    ],
    coachingCues: [
      "Think 'curtsy' — your rear foot crosses behind, not beside.",
      "Keep the front knee stable and do not let it cave inward.",
      "Engage your glutes at the top of every rep."
    ],
    contraindications: ["IT band syndrome", "Knee pain"]
  },
  {
    canonicalName: "Dumbbell Lateral Lunge",
    aliases: ["Weighted Side Lunge"],
    movementPattern: "SQUAT",
    primaryMuscle: "Quadriceps",
    secondaryMuscles: ["Gluteus Medius", "Adductors", "Hamstrings"],
    equipmentRequired: "DUMBBELLS",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Hold a dumbbell in each hand at your sides.",
      "Step to the right, keeping both feet pointing forward.",
      "Bend the right knee and sit your hips back and down while keeping the left leg straight.",
      "Return to the starting position and alternate sides."
    ],
    coachingCues: [
      "Keep the chest tall and dumbbells close to the body.",
      "Full hip hinge — feel the stretch in the inner thigh of the straight leg.",
      "Drive the floor away with the working heel."
    ],
    contraindications: ["Knee ligament injury", "Groin strain"]
  },
  {
    canonicalName: "Barbell Lunge",
    aliases: ["Barbell Forward Lunge", "Loaded Lunge"],
    movementPattern: "SQUAT",
    primaryMuscle: "Quadriceps",
    secondaryMuscles: ["Gluteus Maximus", "Hamstrings", "Core"],
    equipmentRequired: "BARBELL",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Place a barbell across your upper traps as in a back squat.",
      "Stand with feet hip-width apart and brace your core.",
      "Step one foot forward roughly 2–3 feet; lower the back knee toward the floor.",
      "Push off the front foot to return, then alternate legs."
    ],
    coachingCues: [
      "Keep the torso upright — resist the urge to lean forward.",
      "Front shin should stay as vertical as possible.",
      "Drive the floor away powerfully through the front heel."
    ],
    contraindications: ["Lumbar disc herniation", "Knee replacement"]
  },
  {
    canonicalName: "Dumbbell Walking Lunge",
    aliases: ["Weighted Walking Lunge"],
    movementPattern: "SQUAT",
    primaryMuscle: "Quadriceps",
    secondaryMuscles: ["Gluteus Maximus", "Hamstrings", "Core"],
    equipmentRequired: "DUMBBELLS",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Hold a dumbbell in each hand and stand upright.",
      "Step forward with the right foot and lower your back knee toward the floor.",
      "Without pausing, drive up and step the left foot forward into the next lunge.",
      "Continue for the prescribed distance or rep count."
    ],
    coachingCues: [
      "Think long, controlled strides — not short choppy steps.",
      "Keep your torso stacked over your hips.",
      "Squeeze the glute of the rear leg as you push off."
    ],
    contraindications: ["Knee pain", "Patellar tendinopathy"]
  },
  {
    canonicalName: "Pause Squat",
    aliases: ["Paused Back Squat", "Dead Squat"],
    movementPattern: "SQUAT",
    primaryMuscle: "Quadriceps",
    secondaryMuscles: ["Gluteus Maximus", "Hamstrings", "Erector Spinae"],
    equipmentRequired: "BARBELL",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Set up as you would for a standard barbell back squat.",
      "Descend to full depth (hip crease below knee) and hold for 2–3 seconds.",
      "Maintain full tension — do not relax or bounce at the bottom.",
      "Drive powerfully out of the hole to lockout."
    ],
    coachingCues: [
      "Stay tight at the bottom — 'sit and squeeze'.",
      "Keep your chest up and elbows tucked under the bar.",
      "Controlled descent, explosive ascent."
    ],
    contraindications: ["Lumbar disc herniation", "Acute knee injury"]
  },
  {
    canonicalName: "Tempo Squat",
    aliases: ["Slow Eccentric Squat", "3-1-1 Squat"],
    movementPattern: "SQUAT",
    primaryMuscle: "Quadriceps",
    secondaryMuscles: ["Gluteus Maximus", "Hamstrings", "Erector Spinae"],
    equipmentRequired: "BARBELL",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Set up a barbell in the high-bar position.",
      "Descend slowly over 3–5 seconds, maintaining controlled tension throughout.",
      "Pause briefly at the bottom, then ascend at a normal pace.",
      "Lock out at the top before beginning the next rep."
    ],
    coachingCues: [
      "Count seconds on the way down — do not drift or lose position.",
      "Create maximal whole-body tension during the slow descent.",
      "Breathe in on the way down, exhale forcefully on the way up."
    ],
    contraindications: ["Acute knee injury"]
  },
  {
    canonicalName: "Anderson Squat",
    aliases: ["Pin Squat", "Dead Squat from Pins"],
    movementPattern: "SQUAT",
    primaryMuscle: "Quadriceps",
    secondaryMuscles: ["Gluteus Maximus", "Erector Spinae", "Hamstrings"],
    equipmentRequired: "BARBELL",
    skillLevel: "ADVANCED",
    instructions: [
      "Set safety pins in a rack at your bottom squat position (hip crease level).",
      "Place the barbell on the pins and get underneath it.",
      "Brace fully before lifting — there is no stretch-shortening cycle to rely on.",
      "Drive the bar up from a dead stop to full lockout, then lower back to pins."
    ],
    coachingCues: [
      "Build tension before the bar leaves the pins — 'try to break the bar'.",
      "Drive through mid-foot and think 'chest up' as you ascend.",
      "No bounce — reset fully between reps."
    ],
    contraindications: ["Lumbar spine pathology"]
  },
  {
    canonicalName: "Heel-Elevated Goblet Squat",
    aliases: ["Quad-Bias Goblet Squat", "Heel Raise Goblet Squat"],
    movementPattern: "SQUAT",
    primaryMuscle: "Quadriceps",
    secondaryMuscles: ["Gluteus Maximus", "Adductors", "Core"],
    equipmentRequired: "DUMBBELLS",
    skillLevel: "BEGINNER",
    instructions: [
      "Place a 25 lb plate (or squat wedge) under both heels.",
      "Hold a dumbbell vertically at chest height with both hands.",
      "Squat deep, allowing knees to travel well forward over toes.",
      "Drive up through the full foot to return to standing."
    ],
    coachingCues: [
      "The heel elevation shifts load to the quads — embrace the knee travel.",
      "Keep the dumbbell close to the chest as a counterbalance.",
      "Full depth every rep — below parallel."
    ],
    contraindications: ["Patellar tendinopathy", "Knee replacement"]
  },
  {
    canonicalName: "Dumbbell Split Squat",
    aliases: ["Stationary Lunge with Dumbbells", "DB Split Squat"],
    movementPattern: "SQUAT",
    primaryMuscle: "Quadriceps",
    secondaryMuscles: ["Gluteus Maximus", "Hamstrings", "Hip Flexors"],
    equipmentRequired: "DUMBBELLS",
    skillLevel: "BEGINNER",
    instructions: [
      "Hold a dumbbell in each hand and step into a staggered stance.",
      "Lower the rear knee straight down toward the floor.",
      "Keep the front shin close to vertical and the torso upright.",
      "Return to the top and complete all reps before switching legs."
    ],
    coachingCues: [
      "Think of going 'down and up,' not 'forward and back.'",
      "Squeeze the rear glute at the bottom to protect the hip flexor.",
      "Maintain a neutral spine — no excessive forward lean."
    ],
    contraindications: ["Knee pain", "Hip flexor strain"]
  },
  {
    canonicalName: "Barbell Split Squat",
    aliases: ["Loaded Split Squat"],
    movementPattern: "SQUAT",
    primaryMuscle: "Quadriceps",
    secondaryMuscles: ["Gluteus Maximus", "Hamstrings", "Core"],
    equipmentRequired: "BARBELL",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Place a barbell on your upper traps and step into a split stance.",
      "Lower the rear knee toward the floor, keeping the front shin close to vertical.",
      "Drive through the front foot to return to the top position.",
      "Complete all reps on one side before switching."
    ],
    coachingCues: [
      "Brace the core hard — the barbell amplifies any imbalances.",
      "Drive the floor away through the heel of the front foot.",
      "Think 'tall and strong' — no torso collapse."
    ],
    contraindications: ["Lower back injury", "Knee ligament injury"]
  },
  {
    canonicalName: "Rear-Foot Elevated Split Squat (Dumbbell)",
    aliases: ["DB Bulgarian Split Squat", "Dumbbell BSS"],
    movementPattern: "SQUAT",
    primaryMuscle: "Quadriceps",
    secondaryMuscles: ["Gluteus Maximus", "Hip Flexors", "Hamstrings"],
    equipmentRequired: "DUMBBELLS",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Hold a dumbbell in each hand and place your rear foot on a bench (laces down).",
      "Stand far enough from the bench that the front shin is roughly vertical at the bottom.",
      "Lower your hips straight down until the rear knee nearly touches the floor.",
      "Drive through the front foot to return to the top."
    ],
    coachingCues: [
      "Hips drop straight down — think elevator, not escalator.",
      "Keep the torso upright or with slight forward lean for glute bias.",
      "Control the descent; do not fall into the bottom position."
    ],
    contraindications: ["Hip flexor injury", "Knee pain", "Ankle mobility restriction"]
  },
  {
    canonicalName: "Dumbbell Box Squat",
    aliases: ["DB Box Squat", "Dumbbell Sit-and-Stand Squat"],
    movementPattern: "SQUAT",
    primaryMuscle: "Gluteus Maximus",
    secondaryMuscles: ["Quadriceps", "Hamstrings", "Erector Spinae"],
    equipmentRequired: "DUMBBELLS",
    skillLevel: "BEGINNER",
    instructions: [
      "Hold dumbbells at your sides; stand in front of a sturdy box or bench.",
      "Hinge the hips back and squat down until you sit fully on the box.",
      "Pause for one second, maintaining core tension and upright posture.",
      "Drive through both heels to stand, squeezing the glutes at the top."
    ],
    coachingCues: [
      "Sit back and down — push the knees out as you descend.",
      "Do not relax fully at the bottom — stay braced.",
      "Explode up from the box; think 'spread the floor.'"
    ],
    contraindications: ["Hip replacement", "Severe knee arthritis"]
  },
  {
    canonicalName: "Single-Leg Box Squat",
    aliases: ["Skater Squat Variation", "1-Leg Box Squat"],
    movementPattern: "SQUAT",
    primaryMuscle: "Quadriceps",
    secondaryMuscles: ["Gluteus Maximus", "Gluteus Medius", "Core"],
    equipmentRequired: "BODYWEIGHT",
    skillLevel: "ADVANCED",
    instructions: [
      "Stand on one foot in front of a low box or bench.",
      "Extend both arms forward for balance and slowly lower yourself onto the box.",
      "Pause on the box without shifting weight to the other leg.",
      "Drive through the standing heel to return to the start."
    ],
    coachingCues: [
      "Control the descent with your knee tracking in line with the toes.",
      "Do not plop — lower with intention.",
      "Squeeze every muscle at the top before the next rep."
    ],
    contraindications: ["Knee ligament injury", "Ankle instability"]
  },
  {
    canonicalName: "Smith Machine Lunge",
    aliases: ["Fixed Bar Lunge"],
    movementPattern: "SQUAT",
    primaryMuscle: "Quadriceps",
    secondaryMuscles: ["Gluteus Maximus", "Hamstrings"],
    equipmentRequired: "MACHINES",
    skillLevel: "BEGINNER",
    instructions: [
      "Set the Smith machine bar to shoulder height and place it on your upper traps.",
      "Stand with feet staggered; front foot 2–3 feet ahead of rear foot.",
      "Unhook the bar and lower the rear knee toward the floor.",
      "Drive through the front heel to return; re-hook to switch sides."
    ],
    coachingCues: [
      "Because the bar is fixed, place the front foot slightly more forward than a free-bar lunge.",
      "Keep the core braced and the torso vertical.",
      "Control the descent — no crashing to the bottom."
    ],
    contraindications: ["Knee ligament injury"]
  },
  {
    canonicalName: "Lateral Band Walk Squat",
    aliases: ["Monster Walk Squat", "Band Lateral Squat Walk"],
    movementPattern: "SQUAT",
    primaryMuscle: "Gluteus Medius",
    secondaryMuscles: ["Gluteus Maximus", "Quadriceps", "Hip Abductors"],
    equipmentRequired: "RESISTANCE_BANDS",
    skillLevel: "BEGINNER",
    instructions: [
      "Place a mini-band just above the knees and stand in a quarter-squat position.",
      "Step the right foot wide to the right, then follow with the left foot, maintaining tension on the band.",
      "Continue for the prescribed steps, then reverse direction.",
      "Keep the hips level and the torso upright throughout."
    ],
    coachingCues: [
      "Drive the knees out against the band — do not let them cave.",
      "Stay low in the squat for the entire set.",
      "Controlled, equal-width steps — do not let the band pull the feet together."
    ],
    contraindications: ["IT band syndrome", "Hip bursitis"]
  },
  {
    canonicalName: "Zercher Lunge",
    aliases: ["Zercher Split Squat"],
    movementPattern: "SQUAT",
    primaryMuscle: "Quadriceps",
    secondaryMuscles: ["Gluteus Maximus", "Core", "Biceps"],
    equipmentRequired: "BARBELL",
    skillLevel: "ADVANCED",
    instructions: [
      "Hold the barbell in the crook of your elbows (Zercher position) with arms bent at 90°.",
      "Stand with feet staggered in a split stance.",
      "Lower the rear knee toward the floor while keeping the barbell close to the body.",
      "Drive through the front foot to return and alternate legs."
    ],
    coachingCues: [
      "Brace the core extremely hard — the anterior load challenges spinal stability.",
      "Keep elbows high to prevent the bar from rolling down.",
      "Squeeze the biceps to cradle the bar throughout."
    ],
    contraindications: ["Elbow injury", "Lumbar spine pathology"]
  },
  {
    canonicalName: "Suspension Trainer Squat",
    aliases: ["TRX Squat", "Ring Squat"],
    movementPattern: "SQUAT",
    primaryMuscle: "Quadriceps",
    secondaryMuscles: ["Gluteus Maximus", "Hamstrings", "Core"],
    equipmentRequired: "FULL_GYM",
    skillLevel: "BEGINNER",
    instructions: [
      "Hold the handles of a suspension trainer with arms extended and slight tension.",
      "Feet hip-width apart; use the strap to assist balance as you squat.",
      "Lower to full depth, letting the straps support your weight as needed.",
      "Push through both heels to stand, keeping tension on the straps throughout."
    ],
    coachingCues: [
      "Use only as much strap tension as you need — work toward less assistance.",
      "Keep knees tracking over toes.",
      "Tall chest throughout the movement."
    ],
    contraindications: ["Knee replacement", "Severe osteoarthritis"]
  },
  {
    canonicalName: "Plie Squat",
    aliases: ["Sumo Goblet Squat", "Wide-Stance Goblet Squat"],
    movementPattern: "SQUAT",
    primaryMuscle: "Adductors",
    secondaryMuscles: ["Quadriceps", "Gluteus Maximus", "Gluteus Medius"],
    equipmentRequired: "DUMBBELLS",
    skillLevel: "BEGINNER",
    instructions: [
      "Stand with feet wider than shoulder-width, toes turned out 30–45°.",
      "Hold a single dumbbell vertically by one end at chest height.",
      "Lower straight down, keeping the knees tracking over the toes.",
      "Drive through both heels to return to the start."
    ],
    coachingCues: [
      "Drive the knees outward in line with the toes throughout.",
      "Keep the torso upright — no forward lean.",
      "Squeeze the inner thighs at the top to fully work the adductors."
    ],
    contraindications: ["Groin strain", "Hip replacement"]
  },
  {
    canonicalName: "Jump Lunge",
    aliases: ["Scissor Jump", "Plyo Lunge", "Split Jump"],
    movementPattern: "SQUAT",
    primaryMuscle: "Quadriceps",
    secondaryMuscles: ["Gluteus Maximus", "Hamstrings", "Calves", "Core"],
    equipmentRequired: "BODYWEIGHT",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Start in a lunge position with the right foot forward.",
      "Drop to the bottom of the lunge, then explosively jump up.",
      "While in the air, switch legs so the left foot lands forward.",
      "Land softly and immediately lower into the next lunge."
    ],
    coachingCues: [
      "Soft landing — absorb through hips, knees, and ankles.",
      "Drive the arms for maximum power.",
      "Keep the torso upright and square throughout."
    ],
    contraindications: ["Patellar tendinopathy", "ACL injury", "Ankle sprain"]
  },

  // ─────────────────────────────────────────────
  // HINGE  (15)
  // ─────────────────────────────────────────────
  {
    canonicalName: "Single-Leg Hip Thrust",
    aliases: ["1-Leg Hip Thrust", "Unilateral Hip Thrust"],
    movementPattern: "HINGE",
    primaryMuscle: "Gluteus Maximus",
    secondaryMuscles: ["Hamstrings", "Core", "Hip Abductors"],
    equipmentRequired: "BODYWEIGHT",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Sit on the floor with your upper back against a bench.",
      "Bend one knee with the foot flat on the floor; extend the other leg straight.",
      "Drive through the planted heel to extend the hips fully, squeezing the glute.",
      "Lower under control and repeat before switching legs."
    ],
    coachingCues: [
      "Full hip extension at the top — do not stop short.",
      "Keep the extended leg parallel to the working leg at the top.",
      "Chin tucked — do not hyperextend the lumbar spine."
    ],
    contraindications: ["Lumbar disc herniation", "Hip flexor strain"]
  },
  {
    canonicalName: "Nordic Hamstring Curl",
    aliases: ["Nordic Curl", "Natural Leg Curl", "Russian Leg Curl"],
    movementPattern: "HINGE",
    primaryMuscle: "Hamstrings",
    secondaryMuscles: ["Gluteus Maximus", "Calves"],
    equipmentRequired: "BODYWEIGHT",
    skillLevel: "ADVANCED",
    instructions: [
      "Kneel on a mat with ankles secured under a barbell or by a partner.",
      "With a straight body from knees to head, slowly lower your torso toward the floor.",
      "Use your hands to catch yourself at the bottom, then assist yourself back up.",
      "Over time, reduce the assistance from your hands to increase eccentric load."
    ],
    coachingCues: [
      "Control the fall — the eccentric phase is the training stimulus.",
      "Keep the hips extended — do not let them flex as you lower.",
      "Start with slow, partial reps if full range is not achievable."
    ],
    contraindications: ["Hamstring tear (acute)", "Proximal hamstring tendinopathy"]
  },
  {
    canonicalName: "Kettlebell Deadlift",
    aliases: ["KB Deadlift", "Single Kettlebell Deadlift"],
    movementPattern: "HINGE",
    primaryMuscle: "Gluteus Maximus",
    secondaryMuscles: ["Hamstrings", "Erector Spinae", "Quadriceps"],
    equipmentRequired: "KETTLEBELL",
    skillLevel: "BEGINNER",
    instructions: [
      "Stand with a kettlebell centered between your feet, feet hip-width apart.",
      "Hinge at the hips and bend the knees slightly to grip the handle.",
      "Drive through both heels and extend the hips to stand tall.",
      "Reverse the movement under control, touching the bell to the floor."
    ],
    coachingCues: [
      "Hinge, don't squat — the hips go back, not down.",
      "Lat engagement ('protect your armpits') keeps the spine safe.",
      "Lock out hips and knees together at the top."
    ],
    contraindications: ["Lumbar disc herniation", "Acute low back pain"]
  },
  {
    canonicalName: "Sumo Kettlebell Deadlift",
    aliases: ["Wide-Stance KB Deadlift"],
    movementPattern: "HINGE",
    primaryMuscle: "Gluteus Maximus",
    secondaryMuscles: ["Adductors", "Hamstrings", "Quadriceps"],
    equipmentRequired: "KETTLEBELL",
    skillLevel: "BEGINNER",
    instructions: [
      "Stand with feet wider than shoulder-width with toes turned out 30–45°.",
      "Place the kettlebell centered between your feet.",
      "Hinge at the hips and grasp the handle, maintaining a neutral spine.",
      "Drive through both heels and squeeze the glutes to stand tall."
    ],
    coachingCues: [
      "Drive the knees out over the toes throughout the lift.",
      "Think 'spread the floor' as you stand.",
      "Chest up, lats engaged — no rounding of the lower back."
    ],
    contraindications: ["Groin strain", "Acute low back pain"]
  },
  {
    canonicalName: "Dumbbell Single-Leg Deadlift",
    aliases: ["DB SLDL", "Single-Leg Dumbbell Deadlift"],
    movementPattern: "HINGE",
    primaryMuscle: "Hamstrings",
    secondaryMuscles: ["Gluteus Maximus", "Erector Spinae", "Core"],
    equipmentRequired: "DUMBBELLS",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Hold a dumbbell in each hand; stand on the right foot.",
      "Hinge at the hip, extending the left leg back as the torso drops toward the floor.",
      "Lower until torso is roughly parallel to the floor, maintaining a neutral spine.",
      "Drive through the right heel and squeeze the glute to return to standing."
    ],
    coachingCues: [
      "Think 'hip hinge,' not 'leg raise' — focus on the working hip hinging.",
      "Keep the hips level — do not let the rear hip open to the side.",
      "Soft bend in the standing knee — it is not a straight-leg exercise."
    ],
    contraindications: ["Balance disorders", "Ankle instability"]
  },
  {
    canonicalName: "Cable Romanian Deadlift",
    aliases: ["Cable RDL", "Low-Pulley RDL"],
    movementPattern: "HINGE",
    primaryMuscle: "Hamstrings",
    secondaryMuscles: ["Gluteus Maximus", "Erector Spinae", "Adductors"],
    equipmentRequired: "CABLES",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Attach a straight bar or rope to the low pulley and face the cable machine.",
      "Grasp the handle, step back to create tension, and stand with a slight knee bend.",
      "Hinge at the hips, pushing them back while keeping the bar close to your legs.",
      "Drive the hips forward to return to the start, squeezing the glutes."
    ],
    coachingCues: [
      "Constant tension from the cable — feel the hamstrings working the entire range.",
      "Keep the bar path close to the body throughout.",
      "Do not hyperextend at the top — stop when hips are fully extended."
    ],
    contraindications: ["Lumbar disc herniation", "Hamstring tear (acute)"]
  },
  {
    canonicalName: "Dumbbell Good Morning",
    aliases: ["DB Good Morning"],
    movementPattern: "HINGE",
    primaryMuscle: "Erector Spinae",
    secondaryMuscles: ["Hamstrings", "Gluteus Maximus", "Core"],
    equipmentRequired: "DUMBBELLS",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Hold a dumbbell in each hand behind your head, resting on your upper traps.",
      "Stand with feet hip-width apart and a slight knee bend.",
      "Hinge forward at the hips, sending the torso toward parallel with the floor.",
      "Drive the hips forward to return to the starting position."
    ],
    coachingCues: [
      "Push the hips back — lead with the hips, not the chest.",
      "Maintain neutral spine throughout — no rounding.",
      "Feel the hamstrings stretch at the bottom; use them to drive back up."
    ],
    contraindications: ["Lumbar disc herniation", "Hamstring proximal tendinopathy"]
  },
  {
    canonicalName: "Seated Good Morning",
    aliases: ["Seated GM"],
    movementPattern: "HINGE",
    primaryMuscle: "Erector Spinae",
    secondaryMuscles: ["Hamstrings", "Gluteus Maximus"],
    equipmentRequired: "BARBELL",
    skillLevel: "ADVANCED",
    instructions: [
      "Sit at the end of a bench with a barbell on your upper traps.",
      "With feet flat on the floor, hinge forward at the waist until the torso is almost parallel to the floor.",
      "Maintain a neutral spine throughout the movement.",
      "Return to upright using the lower back and hamstrings."
    ],
    coachingCues: [
      "The seated position removes leg drive — the spinal erectors work in isolation.",
      "Do not flex the spine — hinge at the hip joint.",
      "Light loads only — this is a technique and strength exercise, not a max-effort lift."
    ],
    contraindications: ["Lumbar disc herniation", "Spinal stenosis"]
  },
  {
    canonicalName: "Hex Bar Romanian Deadlift",
    aliases: ["Trap Bar RDL"],
    movementPattern: "HINGE",
    primaryMuscle: "Hamstrings",
    secondaryMuscles: ["Gluteus Maximus", "Erector Spinae", "Adductors"],
    equipmentRequired: "BARBELL",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Stand inside a loaded hex bar and grasp the handles at mid-height.",
      "Stand tall, brace the core, and push the hips back.",
      "Lower the bar along the legs until a full hamstring stretch is felt.",
      "Drive the hips forward and return to the start."
    ],
    coachingCues: [
      "The neutral-grip handles reduce wrist strain versus a straight bar.",
      "Keep a proud chest — no rounding of the upper back.",
      "Soft knee bend — this is a hinge, not a squat."
    ],
    contraindications: ["Lumbar disc herniation", "Acute low back pain"]
  },
  {
    canonicalName: "Reverse Hyperextension",
    aliases: ["Reverse Hyper", "Reverse Back Extension"],
    movementPattern: "HINGE",
    primaryMuscle: "Gluteus Maximus",
    secondaryMuscles: ["Hamstrings", "Erector Spinae", "Glutes"],
    equipmentRequired: "MACHINES",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Lie face down on a reverse hyper machine with hips at the edge of the pad.",
      "Grasp the handles firmly and let your legs hang straight down.",
      "Swing the legs up and back, squeezing the glutes at full extension.",
      "Lower under control, allowing a slight forward swing before the next rep."
    ],
    coachingCues: [
      "Full range of motion — swing back, not just up.",
      "Squeeze the glutes hard at the top of each rep.",
      "Control the eccentric — do not let gravity yank the legs down."
    ],
    contraindications: ["Lumbar disc herniation", "Hip impingement"]
  },
  {
    canonicalName: "Machine Hip Extension",
    aliases: ["Cable Kickback Machine", "Glute Kickback Machine"],
    movementPattern: "HINGE",
    primaryMuscle: "Gluteus Maximus",
    secondaryMuscles: ["Hamstrings", "Erector Spinae"],
    equipmentRequired: "MACHINES",
    skillLevel: "BEGINNER",
    instructions: [
      "Stand on the platform of a glute kickback machine, gripping the handles for stability.",
      "Place one leg on the padded lever arm.",
      "Press the lever back, fully extending the hip and squeezing the glute.",
      "Return slowly to the start and repeat before switching legs."
    ],
    coachingCues: [
      "Drive back through the heel, not the toe — engage the glute.",
      "Keep the torso stable — do not rotate the hips.",
      "Full hip extension at the top; do not stop short."
    ],
    contraindications: ["Hip replacement", "Lumbar spine pathology"]
  },
  {
    canonicalName: "Banded Hip Thrust",
    aliases: ["Band-Resisted Hip Thrust"],
    movementPattern: "HINGE",
    primaryMuscle: "Gluteus Maximus",
    secondaryMuscles: ["Hamstrings", "Hip Abductors", "Core"],
    equipmentRequired: "RESISTANCE_BANDS",
    skillLevel: "BEGINNER",
    instructions: [
      "Sit with your upper back against a bench and loop a band across your hips.",
      "Secure the band by holding it down or anchoring it to the bench legs.",
      "Drive through both heels to extend the hips fully, squeezing the glutes at the top.",
      "Lower under control and repeat."
    ],
    coachingCues: [
      "The band adds peak-contraction resistance — squeeze hard at the top.",
      "Drive the knees out against the band.",
      "Chin tucked, ribs down — do not over-arch the back."
    ],
    contraindications: ["Hamstring tear (acute)", "Lumbar disc herniation"]
  },
  {
    canonicalName: "Kettlebell Romanian Deadlift",
    aliases: ["KB RDL", "Kettlebell RDL"],
    movementPattern: "HINGE",
    primaryMuscle: "Hamstrings",
    secondaryMuscles: ["Gluteus Maximus", "Erector Spinae"],
    equipmentRequired: "KETTLEBELL",
    skillLevel: "BEGINNER",
    instructions: [
      "Hold a kettlebell in each hand in front of the thighs.",
      "Stand with feet hip-width apart and brace the core.",
      "Hinge at the hips, pushing them back and lowering the bells along the thighs.",
      "Drive the hips forward to return, squeezing the glutes at the top."
    ],
    coachingCues: [
      "Feel the hamstring stretch — go as low as your flexibility allows without spinal rounding.",
      "Keep the bells close to the body the whole time.",
      "Full hip extension at the top."
    ],
    contraindications: ["Hamstring proximal tendinopathy", "Acute low back pain"]
  },
  {
    canonicalName: "45-Degree Back Extension",
    aliases: ["Roman Chair Back Extension", "Hyperextension"],
    movementPattern: "HINGE",
    primaryMuscle: "Erector Spinae",
    secondaryMuscles: ["Gluteus Maximus", "Hamstrings"],
    equipmentRequired: "MACHINES",
    skillLevel: "BEGINNER",
    instructions: [
      "Position yourself in a 45° back extension bench with hips at the top of the pad.",
      "Cross arms over chest or hold a plate at chest height.",
      "Lower the torso toward the floor, maintaining a neutral spine.",
      "Drive up until the body forms a straight line, squeezing the glutes."
    ],
    coachingCues: [
      "Lead with the chest on the way up — do not hyperextend.",
      "Keep the core braced throughout to protect the lumbar spine.",
      "Slow and controlled — not a momentum exercise."
    ],
    contraindications: ["Lumbar disc herniation", "Spinal stenosis"]
  },
  {
    canonicalName: "Snatch-Grip Deadlift",
    aliases: ["Wide-Grip Deadlift", "Snatch Grip Pull"],
    movementPattern: "HINGE",
    primaryMuscle: "Erector Spinae",
    secondaryMuscles: ["Hamstrings", "Gluteus Maximus", "Upper Back", "Trapezius"],
    equipmentRequired: "BARBELL",
    skillLevel: "ADVANCED",
    instructions: [
      "Take a very wide grip on the barbell — typically at the smooth-to-knurl transition.",
      "Set up in a deadlift position with hips lower than a conventional pull (deep squat-like start).",
      "Brace fully and drive through the floor, keeping the bar over mid-foot.",
      "Lock out hips and knees simultaneously at the top."
    ],
    coachingCues: [
      "The wide grip drops the hips and lengthens the range of motion — expect more back work.",
      "Engage the lats hard — the bar must stay close.",
      "Use straps if grip is the limiting factor."
    ],
    contraindications: ["Shoulder impingement", "Lumbar disc herniation", "Wrist injury"]
  },

  // ─────────────────────────────────────────────
  // PUSH_HORIZONTAL  (25)
  // ─────────────────────────────────────────────
  {
    canonicalName: "Incline Barbell Bench Press",
    aliases: ["Incline Bench Press", "Upper Chest Barbell Press"],
    movementPattern: "PUSH_HORIZONTAL",
    primaryMuscle: "Pectoralis Major (Clavicular Head)",
    secondaryMuscles: ["Anterior Deltoid", "Triceps Brachii"],
    equipmentRequired: "BARBELL",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Set an incline bench to 30–45° and lie with the bar over the upper chest.",
      "Grip slightly wider than shoulder-width; unrack the bar.",
      "Lower the bar to the upper chest under control.",
      "Press back up to lockout without bouncing."
    ],
    coachingCues: [
      "Retract and depress the scapulae — create a stable shelf.",
      "Bar touches upper chest, not the throat.",
      "Drive the feet into the floor for a stable base."
    ],
    contraindications: ["Shoulder impingement", "AC joint injury"]
  },
  {
    canonicalName: "Decline Barbell Bench Press",
    aliases: ["Decline Bench Press", "Lower Chest Press"],
    movementPattern: "PUSH_HORIZONTAL",
    primaryMuscle: "Pectoralis Major (Sternal Head)",
    secondaryMuscles: ["Anterior Deltoid", "Triceps Brachii"],
    equipmentRequired: "BARBELL",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Set a decline bench to –15 to –30° and secure your feet under the pads.",
      "Grip the bar slightly wider than shoulder-width and unrack.",
      "Lower to the lower chest with elbows at ~75° to the torso.",
      "Press explosively to lockout."
    ],
    coachingCues: [
      "The decline shifts emphasis to the lower pec — feel the stretch at the bottom.",
      "Keep the shoulder blades retracted throughout.",
      "Do not over-flare the elbows — keep them at 75°."
    ],
    contraindications: ["Shoulder impingement", "Reflux/GERD (inverted position)"]
  },
  {
    canonicalName: "Dumbbell Bench Press",
    aliases: ["DB Flat Bench Press", "Dumbbell Chest Press"],
    movementPattern: "PUSH_HORIZONTAL",
    primaryMuscle: "Pectoralis Major",
    secondaryMuscles: ["Anterior Deltoid", "Triceps Brachii"],
    equipmentRequired: "DUMBBELLS",
    skillLevel: "BEGINNER",
    instructions: [
      "Sit on a flat bench with a dumbbell on each knee; lie back and press them up.",
      "Start with dumbbells at chest height, elbows flared ~75°.",
      "Press both dumbbells up simultaneously until arms are nearly locked.",
      "Lower under control to the start position."
    ],
    coachingCues: [
      "Greater range of motion than a barbell — use it, but don't over-stretch the shoulder.",
      "Keep the wrists straight — do not let them buckle.",
      "The dumbbells should nearly touch at the top of the press."
    ],
    contraindications: ["Rotator cuff tear", "Shoulder instability"]
  },
  {
    canonicalName: "Incline Dumbbell Bench Press",
    aliases: ["Incline DB Press", "Upper Chest Dumbbell Press"],
    movementPattern: "PUSH_HORIZONTAL",
    primaryMuscle: "Pectoralis Major (Clavicular Head)",
    secondaryMuscles: ["Anterior Deltoid", "Triceps Brachii"],
    equipmentRequired: "DUMBBELLS",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Set a bench to 30–45° and sit with a dumbbell on each knee.",
      "Kick the dumbbells up as you lie back and position them at chest height.",
      "Press both up until arms are nearly straight, keeping a slight elbow bend at the top.",
      "Lower under control to the starting position."
    ],
    coachingCues: [
      "Feel the clavicular pec — think 'armpits toward each other' at the top.",
      "Do not let the dumbbells drift too wide at the bottom.",
      "Scapulae retracted and depressed throughout."
    ],
    contraindications: ["AC joint injury", "Shoulder impingement"]
  },
  {
    canonicalName: "Decline Dumbbell Bench Press",
    aliases: ["Decline DB Press"],
    movementPattern: "PUSH_HORIZONTAL",
    primaryMuscle: "Pectoralis Major (Sternal Head)",
    secondaryMuscles: ["Anterior Deltoid", "Triceps Brachii"],
    equipmentRequired: "DUMBBELLS",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Set a decline bench and secure your feet; hold dumbbells at lower chest height.",
      "Press both dumbbells up until arms are nearly extended.",
      "Squeeze the lower pecs at the top.",
      "Lower under control back to the starting position."
    ],
    coachingCues: [
      "Think 'lower chest squeeze' at the top of every rep.",
      "Slight arch in the upper back — not the lower back.",
      "Full range of motion — feel the stretch at the bottom."
    ],
    contraindications: ["Shoulder instability", "Reflux/GERD"]
  },
  {
    canonicalName: "Push-Up",
    aliases: ["Standard Push-Up", "Floor Push-Up"],
    movementPattern: "PUSH_HORIZONTAL",
    primaryMuscle: "Pectoralis Major",
    secondaryMuscles: ["Anterior Deltoid", "Triceps Brachii", "Serratus Anterior", "Core"],
    equipmentRequired: "BODYWEIGHT",
    skillLevel: "BEGINNER",
    instructions: [
      "Start in a plank with hands slightly wider than shoulder-width.",
      "Lower the chest to the floor, keeping elbows at 45° from the torso.",
      "Press through the palms to return to the top position.",
      "Maintain a straight line from head to heels throughout."
    ],
    coachingCues: [
      "Full range — chest touches or nearly touches the floor.",
      "Core tight — do not let the hips sag.",
      "Protract the shoulder blades at the top (push floor away)."
    ],
    contraindications: ["Wrist injury", "Acute shoulder injury"]
  },
  {
    canonicalName: "Wide-Grip Push-Up",
    aliases: ["Wide Push-Up"],
    movementPattern: "PUSH_HORIZONTAL",
    primaryMuscle: "Pectoralis Major",
    secondaryMuscles: ["Anterior Deltoid", "Triceps Brachii", "Core"],
    equipmentRequired: "BODYWEIGHT",
    skillLevel: "BEGINNER",
    instructions: [
      "Start in a plank with hands placed 1.5–2× shoulder-width apart.",
      "Lower your chest toward the floor with elbows flaring wider than a standard push-up.",
      "Press back up, keeping the core tight.",
      "Maintain a straight body line throughout."
    ],
    coachingCues: [
      "Wide grip emphasizes the outer pec — feel the stretch in the chest.",
      "Do not let the lower back sag.",
      "Controlled descent; powerful press."
    ],
    contraindications: ["Shoulder impingement", "Rotator cuff injury"]
  },
  {
    canonicalName: "Diamond Push-Up",
    aliases: ["Tricep Push-Up", "Close-Grip Push-Up"],
    movementPattern: "PUSH_HORIZONTAL",
    primaryMuscle: "Triceps Brachii",
    secondaryMuscles: ["Pectoralis Major", "Anterior Deltoid"],
    equipmentRequired: "BODYWEIGHT",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Place hands together beneath the chest, forming a diamond shape with thumbs and index fingers.",
      "Extend into a push-up plank position.",
      "Lower the chest toward the hands, keeping the elbows close to the body.",
      "Press back up, feeling the triceps work."
    ],
    coachingCues: [
      "Elbows track back alongside the torso — not flared wide.",
      "Full extension at the top to maximally engage the triceps.",
      "Core tight throughout."
    ],
    contraindications: ["Wrist injury", "Elbow tendinopathy"]
  },
  {
    canonicalName: "Decline Push-Up",
    aliases: ["Feet-Elevated Push-Up", "Upper Chest Push-Up"],
    movementPattern: "PUSH_HORIZONTAL",
    primaryMuscle: "Pectoralis Major (Clavicular Head)",
    secondaryMuscles: ["Anterior Deltoid", "Triceps Brachii", "Core"],
    equipmentRequired: "BODYWEIGHT",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Place feet on a bench or box and hands on the floor, slightly wider than shoulder-width.",
      "Maintain a straight body line from heels to head.",
      "Lower the chest toward the floor under control.",
      "Press back to the starting position."
    ],
    coachingCues: [
      "The more elevated the feet, the more upper pec emphasis.",
      "Keep hips neutral — do not pike.",
      "Full range of motion — chest close to the floor."
    ],
    contraindications: ["Shoulder impingement", "Wrist injury"]
  },
  {
    canonicalName: "Incline Push-Up",
    aliases: ["Elevated Hand Push-Up", "Beginner Push-Up Variation"],
    movementPattern: "PUSH_HORIZONTAL",
    primaryMuscle: "Pectoralis Major (Sternal Head)",
    secondaryMuscles: ["Anterior Deltoid", "Triceps Brachii"],
    equipmentRequired: "BODYWEIGHT",
    skillLevel: "BEGINNER",
    instructions: [
      "Place hands on a bench or box and step feet back into a push-up plank.",
      "Lower the chest toward the bench, maintaining a straight body line.",
      "Press through the palms to return to the start.",
      "Adjust bench height to your ability — lower = harder."
    ],
    coachingCues: [
      "An excellent regression for those who cannot perform a full push-up.",
      "Keep the core braced — no sagging hips.",
      "Full range: chest touches the surface."
    ],
    contraindications: ["Wrist injury"]
  },
  {
    canonicalName: "Archer Push-Up",
    aliases: ["Sliding Push-Up", "Side-to-Side Push-Up"],
    movementPattern: "PUSH_HORIZONTAL",
    primaryMuscle: "Pectoralis Major",
    secondaryMuscles: ["Triceps Brachii", "Anterior Deltoid", "Serratus Anterior"],
    equipmentRequired: "BODYWEIGHT",
    skillLevel: "ADVANCED",
    instructions: [
      "Start in a wide push-up position with arms fully extended.",
      "Lower toward one hand, bending that elbow while the opposite arm straightens.",
      "Press back up and shift to the other side.",
      "Alternate sides for the prescribed reps."
    ],
    coachingCues: [
      "Think 'one-arm press with counterbalance' — most load is on the bent-arm side.",
      "Keep hips level and square throughout.",
      "Progress from slide discs or socks on a smooth floor."
    ],
    contraindications: ["Shoulder instability", "Rotator cuff injury"]
  },
  {
    canonicalName: "Chest Dip",
    aliases: ["Pec Dip", "Wide-Grip Dip"],
    movementPattern: "PUSH_HORIZONTAL",
    primaryMuscle: "Pectoralis Major",
    secondaryMuscles: ["Triceps Brachii", "Anterior Deltoid", "Rhomboids"],
    equipmentRequired: "PULL_UP_BAR",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Use parallel bars angled slightly apart or lean forward.",
      "With straight arms, lower yourself by bending the elbows and leaning forward.",
      "Descend until shoulders dip slightly below elbows, feeling the chest stretch.",
      "Press back up, keeping a slight forward lean throughout."
    ],
    coachingCues: [
      "Forward lean = chest emphasis; upright = triceps emphasis.",
      "Control the descent — do not fall through.",
      "Full extension at the top without locking out violently."
    ],
    contraindications: ["AC joint injury", "Shoulder impingement", "Rotator cuff tear"]
  },
  {
    canonicalName: "Machine Chest Press",
    aliases: ["Pec Deck Press", "Chest Press Machine"],
    movementPattern: "PUSH_HORIZONTAL",
    primaryMuscle: "Pectoralis Major",
    secondaryMuscles: ["Anterior Deltoid", "Triceps Brachii"],
    equipmentRequired: "MACHINES",
    skillLevel: "BEGINNER",
    instructions: [
      "Adjust the seat so the handles are at chest height.",
      "Grasp the handles and place feet flat on the floor.",
      "Press the handles forward until arms are nearly straight.",
      "Return slowly to the starting position."
    ],
    coachingCues: [
      "Machine provides stability — focus on squeezing the pecs throughout.",
      "Slow the negative — 2–3 seconds returning to the start.",
      "Adjust the range stop if the shoulder feels uncomfortable."
    ],
    contraindications: ["AC joint injury", "Shoulder impingement"]
  },
  {
    canonicalName: "Cable Chest Press",
    aliases: ["Cable Flat Press", "Standing Cable Press"],
    movementPattern: "PUSH_HORIZONTAL",
    primaryMuscle: "Pectoralis Major",
    secondaryMuscles: ["Anterior Deltoid", "Triceps Brachii", "Core"],
    equipmentRequired: "CABLES",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Set both pulleys at chest height; attach D-handles.",
      "Stand in a staggered stance between the cable stacks, holding a handle in each hand.",
      "Press both handles forward and together, squeezing the pecs at full extension.",
      "Return under control against the constant cable tension."
    ],
    coachingCues: [
      "Unlike a machine press, cables challenge stability — brace the core.",
      "Think of hugging a barrel as the handles come together.",
      "Keep the wrists neutral — no flexion or extension."
    ],
    contraindications: ["Shoulder instability"]
  },
  {
    canonicalName: "Dumbbell Fly",
    aliases: ["Flat Dumbbell Fly", "DB Pec Fly"],
    movementPattern: "PUSH_HORIZONTAL",
    primaryMuscle: "Pectoralis Major",
    secondaryMuscles: ["Anterior Deltoid", "Biceps Brachii (long head)"],
    equipmentRequired: "DUMBBELLS",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Lie flat on a bench with a dumbbell in each hand, arms extended above the chest with a slight elbow bend.",
      "With a fixed arm position, open the arms wide in an arc until you feel a full chest stretch.",
      "Reverse the arc, squeezing the pecs as the dumbbells return to center.",
      "Do not let the elbows drop below the plane of the bench."
    ],
    coachingCues: [
      "Think 'hugging a large tree' — maintain the arc throughout.",
      "Light weight, full range — this is a stretch and squeeze exercise.",
      "Do not add elbow bend as the weight increases — that turns it into a press."
    ],
    contraindications: ["Pectoral muscle tear", "Shoulder instability", "Bicipital tendinopathy"]
  },
  {
    canonicalName: "Incline Dumbbell Fly",
    aliases: ["Incline DB Fly"],
    movementPattern: "PUSH_HORIZONTAL",
    primaryMuscle: "Pectoralis Major (Clavicular Head)",
    secondaryMuscles: ["Anterior Deltoid", "Biceps Brachii (long head)"],
    equipmentRequired: "DUMBBELLS",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Set a bench to 30–45° and lie back with dumbbells above the upper chest.",
      "Arc the dumbbells down and to the sides until a full stretch is felt in the upper chest.",
      "Squeeze the pecs to return the dumbbells to center.",
      "Keep a constant soft bend in the elbows throughout."
    ],
    coachingCues: [
      "Feel the clavicular head stretch at the bottom — that is the stimulus.",
      "Light loads — shoulder is in a vulnerable position.",
      "Avoid letting the dumbbells drop lower than the shoulder plane."
    ],
    contraindications: ["AC joint injury", "Rotator cuff tear"]
  },
  {
    canonicalName: "Cable Fly",
    aliases: ["Cable Crossover Fly", "Cable Pec Fly"],
    movementPattern: "PUSH_HORIZONTAL",
    primaryMuscle: "Pectoralis Major",
    secondaryMuscles: ["Anterior Deltoid"],
    equipmentRequired: "CABLES",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Set both cable pulleys to the highest point and attach D-handles.",
      "Step forward into a staggered stance, holding a handle in each hand with palms facing down.",
      "With soft elbows, bring the handles down and together in a sweeping arc.",
      "Squeeze the pecs at the bottom, then return under control."
    ],
    coachingCues: [
      "Think 'hugging someone around the waist' — it is a hug, not a press.",
      "Lead with the elbows, not the hands.",
      "Keep the torso still — the movement comes entirely from the shoulder joint."
    ],
    contraindications: ["Pectoral muscle tear", "Shoulder instability"]
  },
  {
    canonicalName: "Low-to-High Cable Fly",
    aliases: ["Low Pulley Cable Fly", "Upward Cable Crossover"],
    movementPattern: "PUSH_HORIZONTAL",
    primaryMuscle: "Pectoralis Major (Clavicular Head)",
    secondaryMuscles: ["Anterior Deltoid", "Serratus Anterior"],
    equipmentRequired: "CABLES",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Set both pulleys to the lowest position and attach D-handles.",
      "Stand between the stacks in a staggered stance with handles at hip height.",
      "Sweep the handles up and inward until they meet above chest height.",
      "Return under control and repeat."
    ],
    coachingCues: [
      "Emphasizes the upper / clavicular head of the pec — a valuable complement to flat work.",
      "Keep the motion smooth and arc-like, not a straight upward press.",
      "Soft elbows maintained throughout."
    ],
    contraindications: ["AC joint injury", "Shoulder impingement"]
  },
  {
    canonicalName: "Pec Deck Machine",
    aliases: ["Chest Fly Machine", "Butterfly Machine"],
    movementPattern: "PUSH_HORIZONTAL",
    primaryMuscle: "Pectoralis Major",
    secondaryMuscles: ["Anterior Deltoid"],
    equipmentRequired: "MACHINES",
    skillLevel: "BEGINNER",
    instructions: [
      "Adjust the seat so the elbows are at chest height when placed on the pads.",
      "Press the forearm pads together in a wide arc.",
      "Squeeze the pecs at full adduction.",
      "Return slowly to the starting position."
    ],
    coachingCues: [
      "Lead with the elbows, not the hands — think of them as the contact point.",
      "Full stretch at the bottom — feel the pec open up.",
      "Do not use momentum; controlled reps only."
    ],
    contraindications: ["Shoulder impingement", "Rotator cuff injury"]
  },
  {
    canonicalName: "Dumbbell Pullover",
    aliases: ["DB Chest Pullover", "Straight-Arm Pullover"],
    movementPattern: "PUSH_HORIZONTAL",
    primaryMuscle: "Pectoralis Major",
    secondaryMuscles: ["Latissimus Dorsi", "Triceps Brachii (long head)", "Serratus Anterior"],
    equipmentRequired: "DUMBBELLS",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Lie perpendicular across a bench with the upper back supported; hips drop below bench level.",
      "Hold a single dumbbell above the chest with both hands on the inner plate.",
      "Lower the dumbbell over and beyond the head in a wide arc.",
      "Return to the start by pulling the dumbbell back over the chest."
    ],
    coachingCues: [
      "Keep a slight elbow bend — this is not a tricep extension.",
      "Let the rib cage expand at the bottom — feel the full stretch.",
      "Control the eccentric to maximize the stretch stimulus."
    ],
    contraindications: ["Shoulder impingement", "Rotator cuff tear", "Lumbar disc herniation"]
  },
  {
    canonicalName: "Resistance Band Push-Up",
    aliases: ["Band-Resisted Push-Up"],
    movementPattern: "PUSH_HORIZONTAL",
    primaryMuscle: "Pectoralis Major",
    secondaryMuscles: ["Triceps Brachii", "Anterior Deltoid", "Core"],
    equipmentRequired: "RESISTANCE_BANDS",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Thread a resistance band across your back and hold each end under your palms.",
      "Assume a push-up position with the band applying resistance at the top.",
      "Lower to the floor and press back up against the band.",
      "Full extension at the top where the band is at peak tension."
    ],
    coachingCues: [
      "Band accommodates resistance — most tension at lockout, training the full ROM.",
      "Keep the core braced — the band may try to pull you off-balance.",
      "Use a band that makes the last 2–3 reps challenging."
    ],
    contraindications: ["Wrist injury", "Acute shoulder injury"]
  },
  {
    canonicalName: "Clap Push-Up",
    aliases: ["Plyo Push-Up", "Explosive Push-Up"],
    movementPattern: "PUSH_HORIZONTAL",
    primaryMuscle: "Pectoralis Major",
    secondaryMuscles: ["Triceps Brachii", "Anterior Deltoid", "Core"],
    equipmentRequired: "BODYWEIGHT",
    skillLevel: "ADVANCED",
    instructions: [
      "Start in a standard push-up position.",
      "Lower to the floor, then press with maximum force.",
      "Push hard enough to lift both hands off the floor.",
      "Clap in the air and land with soft hands; absorb immediately into the next rep."
    ],
    coachingCues: [
      "Think 'push the floor away from you' — maximum power.",
      "Land with soft elbows to absorb impact.",
      "Maintain a straight body line even during the explosive phase."
    ],
    contraindications: ["Wrist injury", "Shoulder instability", "Elbow injury"]
  },
  {
    canonicalName: "Smith Machine Bench Press",
    aliases: ["Smith Machine Chest Press"],
    movementPattern: "PUSH_HORIZONTAL",
    primaryMuscle: "Pectoralis Major",
    secondaryMuscles: ["Anterior Deltoid", "Triceps Brachii"],
    equipmentRequired: "MACHINES",
    skillLevel: "BEGINNER",
    instructions: [
      "Set the bench under the Smith machine bar; adjust seat height so the bar is at chest level.",
      "Lie back and grip the bar slightly wider than shoulder-width.",
      "Unhook and lower the bar to the mid-chest.",
      "Press back up and re-hook when done."
    ],
    coachingCues: [
      "The fixed bar path removes the need to stabilize — good for learning the press or rehabbing.",
      "Adjust your grip and bench position — the bar's fixed path should feel natural.",
      "Retract and depress the scapulae for shoulder safety."
    ],
    contraindications: ["AC joint injury", "Shoulder impingement"]
  },
  {
    canonicalName: "Floor Press",
    aliases: ["Barbell Floor Press", "Ground Press"],
    movementPattern: "PUSH_HORIZONTAL",
    primaryMuscle: "Pectoralis Major",
    secondaryMuscles: ["Triceps Brachii", "Anterior Deltoid"],
    equipmentRequired: "BARBELL",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Lie on the floor under a rack-mounted barbell; unrack with a bench-press grip.",
      "Lower the bar until your triceps touch the floor — pause momentarily.",
      "Press back up to lockout without bouncing.",
      "The floor limits range of motion, reducing shoulder stress."
    ],
    coachingCues: [
      "Pause with triceps on the floor — eliminates the stretch-shortening cycle.",
      "Great for lockout strength and shoulder-friendly pressing.",
      "Drive the elbows toward the hips as you press."
    ],
    contraindications: ["Elbow injury"]
  },
  {
    canonicalName: "Guillotine Press",
    aliases: ["Neck Press", "Sternum Press"],
    movementPattern: "PUSH_HORIZONTAL",
    primaryMuscle: "Pectoralis Major (Clavicular Head)",
    secondaryMuscles: ["Anterior Deltoid", "Triceps Brachii"],
    equipmentRequired: "BARBELL",
    skillLevel: "ADVANCED",
    instructions: [
      "Lie on a flat bench with a wider-than-normal grip.",
      "Lower the bar to the upper chest / clavicle area with elbows flared to ~90°.",
      "Press back up carefully to the starting position.",
      "Use light-to-moderate weight — this stresses the shoulder significantly."
    ],
    coachingCues: [
      "Wide flare stresses the upper pec maximally but also the shoulder — keep loads conservative.",
      "Have a spotter at all times.",
      "Feel the clavicular head engage at full stretch."
    ],
    contraindications: ["Rotator cuff injury", "Shoulder impingement", "AC joint injury"]
  },

  // ─────────────────────────────────────────────
  // PUSH_VERTICAL  (20)
  // ─────────────────────────────────────────────
  {
    canonicalName: "Dumbbell Shoulder Press",
    aliases: ["DB Overhead Press", "Seated Dumbbell Press"],
    movementPattern: "PUSH_VERTICAL",
    primaryMuscle: "Deltoid (Anterior and Medial)",
    secondaryMuscles: ["Triceps Brachii", "Upper Trapezius", "Serratus Anterior"],
    equipmentRequired: "DUMBBELLS",
    skillLevel: "BEGINNER",
    instructions: [
      "Sit on a bench with back support, holding a dumbbell in each hand at shoulder height.",
      "Palms facing forward; elbows at roughly 90°.",
      "Press both dumbbells straight up until arms are nearly extended.",
      "Lower under control to shoulder height."
    ],
    coachingCues: [
      "Press in a straight line — do not arc inward.",
      "Keep the core braced and do not arch the lower back.",
      "Full range of motion — arms nearly locked out at the top."
    ],
    contraindications: ["Shoulder impingement", "Rotator cuff tear"]
  },
  {
    canonicalName: "Arnold Press",
    aliases: ["Rotating Dumbbell Press", "Arnold Schwarzenegger Press"],
    movementPattern: "PUSH_VERTICAL",
    primaryMuscle: "Deltoid (Anterior and Medial)",
    secondaryMuscles: ["Triceps Brachii", "Upper Trapezius", "Rotator Cuff"],
    equipmentRequired: "DUMBBELLS",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Sit with dumbbells held in front of the shoulders, palms facing you.",
      "Press up while rotating the forearms so palms face forward at the top.",
      "Lower back down, rotating to the starting palm-in position.",
      "Full rotation on every rep."
    ],
    coachingCues: [
      "The rotation recruits all three deltoid heads — a complete shoulder exercise.",
      "Smooth rotation — do not rush the spin.",
      "Full range: from palm-in at bottom to palm-forward at top."
    ],
    contraindications: ["Rotator cuff injury", "Shoulder impingement"]
  },
  {
    canonicalName: "Barbell Overhead Press",
    aliases: ["Strict Press", "Military Press", "OHP"],
    movementPattern: "PUSH_VERTICAL",
    primaryMuscle: "Deltoid (Anterior and Medial)",
    secondaryMuscles: ["Triceps Brachii", "Upper Trapezius", "Serratus Anterior", "Core"],
    equipmentRequired: "BARBELL",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Stand with the bar on the front of the shoulders (front rack), hands just outside shoulder-width.",
      "Brace the core and squeeze the glutes.",
      "Press the bar straight up, moving the head back slightly to allow bar clearance.",
      "Lock out overhead; lower under control."
    ],
    coachingCues: [
      "The bar travels in a straight line — move your head out of the way, then back under the bar.",
      "Full-body tension: glutes, abs, lats — this is a total-body stability exercise.",
      "Protract the shoulder blades at lockout — shrug the bar up."
    ],
    contraindications: ["Shoulder impingement", "Cervical spine pathology", "AC joint injury"]
  },
  {
    canonicalName: "Push Press",
    aliases: ["Leg-Drive Overhead Press", "Dip-and-Drive Press"],
    movementPattern: "PUSH_VERTICAL",
    primaryMuscle: "Deltoid (Anterior and Medial)",
    secondaryMuscles: ["Triceps Brachii", "Quadriceps", "Gluteus Maximus", "Core"],
    equipmentRequired: "BARBELL",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Hold the bar in a front rack position.",
      "Dip slightly by bending the knees 2–3 inches, then drive upward powerfully with the legs.",
      "Transfer the momentum to press the bar overhead.",
      "Lock out the arms overhead before lowering back to the rack."
    ],
    coachingCues: [
      "The dip-and-drive is quick — think fast legs, fast press.",
      "Lock out aggressively at the top.",
      "Front rack must be solid before the dip — no bar rolling."
    ],
    contraindications: ["Knee injury", "Shoulder impingement"]
  },
  {
    canonicalName: "Seated Barbell Overhead Press",
    aliases: ["Seated Military Press", "Seated OHP"],
    movementPattern: "PUSH_VERTICAL",
    primaryMuscle: "Deltoid (Anterior and Medial)",
    secondaryMuscles: ["Triceps Brachii", "Upper Trapezius"],
    equipmentRequired: "BARBELL",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Sit on a bench with back support; take the bar from a squat rack at shoulder height.",
      "Hold just outside shoulder-width with elbows slightly forward.",
      "Press overhead until arms are locked out.",
      "Lower under control to shoulder height."
    ],
    coachingCues: [
      "Seated removes leg drive — the shoulders and triceps work harder.",
      "Keep the core braced even when seated.",
      "Do not press behind the neck — always press in front."
    ],
    contraindications: ["Shoulder impingement", "Cervical spine pathology"]
  },
  {
    canonicalName: "Z Press",
    aliases: ["Seated Floor Press Overhead", "Zydrunas Press"],
    movementPattern: "PUSH_VERTICAL",
    primaryMuscle: "Deltoid (Anterior and Medial)",
    secondaryMuscles: ["Triceps Brachii", "Core", "Hip Flexors", "Upper Trapezius"],
    equipmentRequired: "BARBELL",
    skillLevel: "ADVANCED",
    instructions: [
      "Sit on the floor with legs extended straight in front of you.",
      "Hold the bar in a front rack position (or use dumbbells at shoulders).",
      "Press overhead without any leg or back support.",
      "Lower under control and repeat."
    ],
    coachingCues: [
      "No back support means maximum core demand — brace hard.",
      "Keep the torso perfectly vertical throughout.",
      "Tight hamstrings? Sit on a small plate to tilt the pelvis forward."
    ],
    contraindications: ["Lower back pain", "Hamstring tightness (severe)", "Shoulder impingement"]
  },
  {
    canonicalName: "Dumbbell Lateral Raise",
    aliases: ["Side Lateral Raise", "DB Side Raise"],
    movementPattern: "PUSH_VERTICAL",
    primaryMuscle: "Deltoid (Medial)",
    secondaryMuscles: ["Upper Trapezius", "Supraspinatus"],
    equipmentRequired: "DUMBBELLS",
    skillLevel: "BEGINNER",
    instructions: [
      "Stand holding a dumbbell in each hand at the sides.",
      "With a slight elbow bend, raise both arms laterally until they reach shoulder height.",
      "Pause briefly at the top, then lower under control.",
      "Lead with the elbows, not the hands."
    ],
    coachingCues: [
      "Think 'pour a glass of water' at the top — slight internal rotation.",
      "Do not shrug — keep the traps relaxed.",
      "Control the descent — 2–3 seconds down."
    ],
    contraindications: ["Supraspinatus impingement", "Rotator cuff tear"]
  },
  {
    canonicalName: "Cable Lateral Raise",
    aliases: ["Cable Side Raise", "Single-Arm Cable Lateral Raise"],
    movementPattern: "PUSH_VERTICAL",
    primaryMuscle: "Deltoid (Medial)",
    secondaryMuscles: ["Upper Trapezius", "Supraspinatus"],
    equipmentRequired: "CABLES",
    skillLevel: "BEGINNER",
    instructions: [
      "Set the cable to the lowest position and attach a D-handle.",
      "Stand sideways with the cable at the low position on the far side.",
      "Raise the handle up and out to shoulder height with a slight elbow bend.",
      "Lower under control against the cable tension."
    ],
    coachingCues: [
      "Cable provides constant tension — the medial deltoid works throughout.",
      "Do not lean away from the cable — stand upright.",
      "Keep the elbow slightly bent and steady."
    ],
    contraindications: ["Rotator cuff injury", "Shoulder impingement"]
  },
  {
    canonicalName: "Dumbbell Front Raise",
    aliases: ["DB Anterior Raise", "Plate Front Raise"],
    movementPattern: "PUSH_VERTICAL",
    primaryMuscle: "Deltoid (Anterior)",
    secondaryMuscles: ["Pectoralis Major (Clavicular Head)", "Upper Trapezius"],
    equipmentRequired: "DUMBBELLS",
    skillLevel: "BEGINNER",
    instructions: [
      "Stand holding dumbbells in front of the thighs, palms facing down.",
      "Raise one or both dumbbells forward to shoulder height.",
      "Pause briefly at the top, then lower under control.",
      "Alternate arms or raise both simultaneously."
    ],
    coachingCues: [
      "Keep the core braced — do not arch the lower back as you raise.",
      "Slow and controlled — avoid swinging.",
      "Stop at shoulder height — going higher shifts load to the traps."
    ],
    contraindications: ["Shoulder impingement", "Rotator cuff injury"]
  },
  {
    canonicalName: "Cable Front Raise",
    aliases: ["Low-Pulley Front Raise"],
    movementPattern: "PUSH_VERTICAL",
    primaryMuscle: "Deltoid (Anterior)",
    secondaryMuscles: ["Pectoralis Major (Clavicular Head)", "Upper Trapezius"],
    equipmentRequired: "CABLES",
    skillLevel: "BEGINNER",
    instructions: [
      "Attach a straight bar or rope to a low pulley and face away from the machine.",
      "Grasp the handle at hip height and raise it forward to shoulder height.",
      "Pause at the top, then lower slowly against cable resistance.",
      "Complete all reps on one or both arms."
    ],
    coachingCues: [
      "Constant cable tension challenges the anterior deltoid through the full range.",
      "Keep the torso still — movement only at the shoulder.",
      "Slight elbow bend; do not turn it into an arm curl."
    ],
    contraindications: ["Shoulder impingement", "Rotator cuff injury"]
  },
  {
    canonicalName: "Handstand Push-Up",
    aliases: ["HSPU", "Inverted Push-Up"],
    movementPattern: "PUSH_VERTICAL",
    primaryMuscle: "Deltoid (Anterior and Medial)",
    secondaryMuscles: ["Triceps Brachii", "Upper Trapezius", "Core"],
    equipmentRequired: "BODYWEIGHT",
    skillLevel: "ADVANCED",
    instructions: [
      "Kick up into a handstand against a wall, with hands shoulder-width from the wall.",
      "Lower yourself slowly until the head lightly touches the floor.",
      "Press back up to the top position.",
      "Control the descent — do not collapse."
    ],
    coachingCues: [
      "Build up with pike push-ups and wall-supported negative HSPUs first.",
      "Keep the core tight — do not banana the spine.",
      "Protract the shoulders at the top — shrug into the floor."
    ],
    contraindications: ["Shoulder instability", "Wrist injury", "High blood pressure", "Cervical spine pathology"]
  },
  {
    canonicalName: "Pike Push-Up",
    aliases: ["Downward Dog Push-Up", "Inverted V Push-Up"],
    movementPattern: "PUSH_VERTICAL",
    primaryMuscle: "Deltoid (Anterior and Medial)",
    secondaryMuscles: ["Triceps Brachii", "Upper Trapezius"],
    equipmentRequired: "BODYWEIGHT",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Start in a push-up position, then walk feet toward hands until the hips are high (inverted V).",
      "Lower the top of the head toward the floor between the hands.",
      "Press back up, returning to the peak position.",
      "Elevating feet increases the shoulder demand."
    ],
    coachingCues: [
      "Think of it as a bodyweight shoulder press.",
      "Hips stay high throughout — do not lower them.",
      "Increase difficulty by elevating feet on a bench."
    ],
    contraindications: ["Shoulder impingement", "Wrist injury"]
  },
  {
    canonicalName: "Landmine Press",
    aliases: ["T-Bar Shoulder Press", "Angled Barbell Press"],
    movementPattern: "PUSH_VERTICAL",
    primaryMuscle: "Deltoid (Anterior)",
    secondaryMuscles: ["Pectoralis Major (Clavicular Head)", "Triceps Brachii", "Core"],
    equipmentRequired: "BARBELL",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Anchor one end of a barbell in a landmine attachment or corner.",
      "Hold the other end at shoulder height with one or both hands.",
      "Press the bar up and forward in an arc.",
      "Return under control to shoulder height."
    ],
    coachingCues: [
      "The arc is shoulder-friendly — a good regression from overhead pressing.",
      "Single-arm version challenges core anti-rotation.",
      "Full extension at the top; control the descent."
    ],
    contraindications: ["Shoulder impingement (full overhead range)"]
  },
  {
    canonicalName: "Resistance Band Overhead Press",
    aliases: ["Band OHP", "Band Shoulder Press"],
    movementPattern: "PUSH_VERTICAL",
    primaryMuscle: "Deltoid (Anterior and Medial)",
    secondaryMuscles: ["Triceps Brachii", "Upper Trapezius"],
    equipmentRequired: "RESISTANCE_BANDS",
    skillLevel: "BEGINNER",
    instructions: [
      "Stand on the center of a resistance band with feet shoulder-width apart.",
      "Hold a handle in each hand at shoulder height, elbows forward.",
      "Press both handles straight overhead until arms are extended.",
      "Lower under control against the band's resistance."
    ],
    coachingCues: [
      "Band accommodates resistance — peak tension at the top.",
      "Keep the core braced and avoid arching the lower back.",
      "Full overhead extension — reach tall at the top."
    ],
    contraindications: ["Shoulder impingement", "Rotator cuff injury"]
  },
  {
    canonicalName: "Single-Arm Dumbbell Overhead Press",
    aliases: ["Unilateral DB Press", "1-Arm OHP"],
    movementPattern: "PUSH_VERTICAL",
    primaryMuscle: "Deltoid (Anterior and Medial)",
    secondaryMuscles: ["Triceps Brachii", "Core", "Upper Trapezius"],
    equipmentRequired: "DUMBBELLS",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Stand or sit holding one dumbbell at shoulder height, palm facing forward.",
      "Press the dumbbell directly overhead until the arm is extended.",
      "Lower under control back to shoulder height.",
      "Complete all reps on one side before switching."
    ],
    coachingCues: [
      "The single arm press challenges anti-lateral-flexion — do not lean to the pressing side.",
      "Keep the non-pressing arm braced at the side.",
      "Fully lock out the arm — drive through the top."
    ],
    contraindications: ["Shoulder impingement", "Rotator cuff tear"]
  },
  {
    canonicalName: "Kettlebell Overhead Press",
    aliases: ["KB Military Press", "KB Press"],
    movementPattern: "PUSH_VERTICAL",
    primaryMuscle: "Deltoid (Anterior and Medial)",
    secondaryMuscles: ["Triceps Brachii", "Core", "Rotator Cuff"],
    equipmentRequired: "KETTLEBELL",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Clean the kettlebell to the rack position (bell resting on forearm, wrist straight).",
      "Press the bell directly overhead in a straight line.",
      "Lock out the elbow and pack the shoulder.",
      "Lower under control back to the rack."
    ],
    coachingCues: [
      "Crush the handle — a tight grip creates irradiation (whole-arm tension).",
      "The bell 'wraps around' the forearm — keep it in the rack, not on the wrist.",
      "Full overhead lockout: ear between the bicep and forearm."
    ],
    contraindications: ["Wrist injury", "Shoulder impingement"]
  },
  {
    canonicalName: "Machine Shoulder Press",
    aliases: ["Seated Machine OHP", "Hammer Strength Shoulder Press"],
    movementPattern: "PUSH_VERTICAL",
    primaryMuscle: "Deltoid (Anterior and Medial)",
    secondaryMuscles: ["Triceps Brachii", "Upper Trapezius"],
    equipmentRequired: "MACHINES",
    skillLevel: "BEGINNER",
    instructions: [
      "Adjust the seat so the handles are at shoulder height.",
      "Grasp the handles with palms facing forward or neutral.",
      "Press directly upward until arms are extended.",
      "Lower under control to the starting position."
    ],
    coachingCues: [
      "Machine provides a fixed path — focus on mind-muscle connection.",
      "Slow the eccentric — 2–3 seconds down.",
      "Keep the lower back pressed against the pad."
    ],
    contraindications: ["Shoulder impingement", "Rotator cuff injury"]
  },
  {
    canonicalName: "EZ-Bar Upright Row",
    aliases: ["Upright Row", "EZ Bar Shoulder Row"],
    movementPattern: "PUSH_VERTICAL",
    primaryMuscle: "Deltoid (Medial)",
    secondaryMuscles: ["Upper Trapezius", "Biceps Brachii", "Supraspinatus"],
    equipmentRequired: "BARBELL",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Hold an EZ-bar with an overhand grip, hands slightly inside shoulder-width.",
      "Pull the bar straight up along the torso, leading with the elbows.",
      "Bring the bar to chin height, elbows above wrists at the top.",
      "Lower under control back to the start."
    ],
    coachingCues: [
      "Lead with elbows — if wrists rise higher than elbows, the motion is off.",
      "EZ-bar reduces wrist strain versus a straight bar.",
      "Avoid excessively narrow grip — it increases shoulder impingement risk."
    ],
    contraindications: ["Shoulder impingement", "Rotator cuff injury", "Wrist injury"]
  },
  {
    canonicalName: "Cable Upright Row",
    aliases: ["Rope Upright Row"],
    movementPattern: "PUSH_VERTICAL",
    primaryMuscle: "Deltoid (Medial)",
    secondaryMuscles: ["Upper Trapezius", "Biceps Brachii"],
    equipmentRequired: "CABLES",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Attach a rope or straight bar to a low pulley.",
      "Stand facing the cable, gripping the attachment shoulder-width.",
      "Pull the attachment up along the torso, elbows flaring high.",
      "Lower under control against cable tension."
    ],
    coachingCues: [
      "Cable tension is constant — smooth and controlled throughout.",
      "Elbows high at the top; wrists stay low.",
      "Wide grip to reduce impingement risk."
    ],
    contraindications: ["Shoulder impingement", "Rotator cuff injury"]
  },
  {
    canonicalName: "Dumbbell Rear Delt Fly (Standing)",
    aliases: ["Bent-Over Rear Delt Raise", "Reverse Dumbbell Fly"],
    movementPattern: "PUSH_VERTICAL",
    primaryMuscle: "Deltoid (Posterior)",
    secondaryMuscles: ["Rhomboids", "Middle Trapezius", "Infraspinatus"],
    equipmentRequired: "DUMBBELLS",
    skillLevel: "BEGINNER",
    instructions: [
      "Stand with feet hip-width apart; hinge forward 45–90° at the hips.",
      "Hold a dumbbell in each hand, arms hanging below the chest.",
      "Raise both arms laterally with a slight elbow bend until they reach shoulder height.",
      "Squeeze the rear delts at the top, then lower under control."
    ],
    coachingCues: [
      "Lead with the elbows — think 'show your armpits'.",
      "Maintain a neutral spine throughout; do not round the back.",
      "Light weight, full control — this is a small muscle group."
    ],
    contraindications: ["Lumbar disc herniation (hinge position)"]
  },

  // ─────────────────────────────────────────────
  // PULL_HORIZONTAL  (20)
  // ─────────────────────────────────────────────
  {
    canonicalName: "Barbell Bent-Over Row",
    aliases: ["Barbell Row", "Overhand Barbell Row"],
    movementPattern: "PULL_HORIZONTAL",
    primaryMuscle: "Latissimus Dorsi",
    secondaryMuscles: ["Rhomboids", "Middle Trapezius", "Biceps Brachii", "Rear Deltoid"],
    equipmentRequired: "BARBELL",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Stand with the barbell over mid-foot; hinge forward 45–60°.",
      "Grip the bar slightly wider than shoulder-width with an overhand grip.",
      "Pull the bar toward the lower chest/upper abdomen, driving elbows past the torso.",
      "Lower under control back to the starting position."
    ],
    coachingCues: [
      "Think 'elbows to the ceiling' — the lats do the rowing, not the biceps.",
      "Keep the torso angle constant — do not stand up as you pull.",
      "Brace the core hard — you are lifting heavy while bent over."
    ],
    contraindications: ["Lumbar disc herniation", "Acute low back pain"]
  },
  {
    canonicalName: "Dumbbell Single-Arm Row",
    aliases: ["Single-Arm Dumbbell Row", "1-Arm DB Row"],
    movementPattern: "PULL_HORIZONTAL",
    primaryMuscle: "Latissimus Dorsi",
    secondaryMuscles: ["Rhomboids", "Biceps Brachii", "Rear Deltoid", "Erector Spinae"],
    equipmentRequired: "DUMBBELLS",
    skillLevel: "BEGINNER",
    instructions: [
      "Place one knee and one hand on a flat bench; hold a dumbbell in the free hand.",
      "Pull the dumbbell up toward the hip, driving the elbow past the torso.",
      "Lower under control until the arm is fully extended.",
      "Complete all reps on one side before switching."
    ],
    coachingCues: [
      "Think of the arm as a hook — the lat does the pulling, not the bicep.",
      "Keep the torso parallel to the floor — do not rotate up.",
      "Full range: arm extended at the bottom, elbow behind the torso at the top."
    ],
    contraindications: ["Elbow tendinopathy", "Lumbar disc herniation"]
  },
  {
    canonicalName: "Pendlay Row",
    aliases: ["Dead-Stop Barbell Row", "Pendlay Barbell Row"],
    movementPattern: "PULL_HORIZONTAL",
    primaryMuscle: "Latissimus Dorsi",
    secondaryMuscles: ["Rhomboids", "Middle Trapezius", "Biceps Brachii", "Erector Spinae"],
    equipmentRequired: "BARBELL",
    skillLevel: "ADVANCED",
    instructions: [
      "Stand with torso nearly parallel to the floor, barbell on the floor.",
      "Grip the bar slightly outside shoulder-width.",
      "Explosively row the bar to the lower chest from a dead stop each rep.",
      "Return the bar completely to the floor before the next rep."
    ],
    coachingCues: [
      "Every rep from a dead stop — no momentum from bouncing.",
      "Explosive pull — this trains rate of force development in the back.",
      "Keep the torso angle strict — the moment you stand up, it becomes a cheat row."
    ],
    contraindications: ["Lumbar disc herniation", "Acute low back pain"]
  },
  {
    canonicalName: "Underhand Barbell Row",
    aliases: ["Reverse Grip Barbell Row", "Supinated Barbell Row"],
    movementPattern: "PULL_HORIZONTAL",
    primaryMuscle: "Latissimus Dorsi",
    secondaryMuscles: ["Biceps Brachii", "Rear Deltoid", "Middle Trapezius"],
    equipmentRequired: "BARBELL",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Hinge forward 45–60° and grip the barbell with a supinated (underhand) grip.",
      "Pull the bar to the lower chest/upper abdomen.",
      "Drive elbows close to the torso — the supinated grip keeps elbows tucked.",
      "Lower under control."
    ],
    coachingCues: [
      "Supinated grip increases bicep contribution and shifts lat emphasis to lower fibers.",
      "Elbows stay close to the sides — do not flare.",
      "Maintain the torso angle throughout."
    ],
    contraindications: ["Wrist injury", "Bicep tendinopathy", "Lumbar disc herniation"]
  },
  {
    canonicalName: "T-Bar Row",
    aliases: ["Landmine Row", "T-Bar Machine Row"],
    movementPattern: "PULL_HORIZONTAL",
    primaryMuscle: "Latissimus Dorsi",
    secondaryMuscles: ["Rhomboids", "Middle Trapezius", "Biceps Brachii"],
    equipmentRequired: "BARBELL",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Straddle the landmine-anchored barbell or use a T-bar row machine.",
      "Grasp the handles and hinge to 45–60° with a flat back.",
      "Pull the weight toward the chest, driving elbows past the torso.",
      "Lower under control to full arm extension."
    ],
    coachingCues: [
      "Wide grip emphasizes rhomboids; narrow grip emphasizes lats.",
      "Full range of motion — feel the lats stretch at the bottom.",
      "Chest pad (if using a machine) reduces lumbar demand — use it if needed."
    ],
    contraindications: ["Lumbar disc herniation"]
  },
  {
    canonicalName: "Seated Cable Row",
    aliases: ["Cable Row", "Seated Low Pulley Row"],
    movementPattern: "PULL_HORIZONTAL",
    primaryMuscle: "Latissimus Dorsi",
    secondaryMuscles: ["Rhomboids", "Middle Trapezius", "Biceps Brachii"],
    equipmentRequired: "CABLES",
    skillLevel: "BEGINNER",
    instructions: [
      "Sit at the cable row station with feet on the foot rests; grab the handle.",
      "Sit upright and pull the handle toward the lower sternum.",
      "Drive the elbows past the torso, squeezing the shoulder blades together.",
      "Return with control, allowing the shoulder blades to protract fully."
    ],
    coachingCues: [
      "Full shoulder blade protraction at the front = maximum lat stretch.",
      "Sit tall — do not lean forward excessively.",
      "Think 'elbows to the floor' as you row in."
    ],
    contraindications: ["Lumbar disc herniation (lean-and-pull pattern)"]
  },
  {
    canonicalName: "Wide-Grip Seated Cable Row",
    aliases: ["Wide-Handle Cable Row", "Lat-Focused Cable Row"],
    movementPattern: "PULL_HORIZONTAL",
    primaryMuscle: "Latissimus Dorsi",
    secondaryMuscles: ["Rear Deltoid", "Middle Trapezius", "Biceps Brachii"],
    equipmentRequired: "CABLES",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Attach a wide-grip bar to the low pulley.",
      "Sit with knees slightly bent and grip the bar at each end.",
      "Pull the bar to the lower sternum, keeping elbows flared to the sides.",
      "Return to full arm extension."
    ],
    coachingCues: [
      "Wide grip with elbows out hits the rear delts and upper back more than a narrow row.",
      "Maintain an upright torso throughout.",
      "Squeeze the shoulder blades at the finish."
    ],
    contraindications: ["Shoulder impingement"]
  },
  {
    canonicalName: "Machine Row",
    aliases: ["Hammer Strength Row", "Chest-Supported Row Machine"],
    movementPattern: "PULL_HORIZONTAL",
    primaryMuscle: "Latissimus Dorsi",
    secondaryMuscles: ["Rhomboids", "Biceps Brachii", "Rear Deltoid"],
    equipmentRequired: "MACHINES",
    skillLevel: "BEGINNER",
    instructions: [
      "Sit at the machine row and place the chest against the pad.",
      "Grip the handles with the preferred grip (neutral, overhand, or underhand).",
      "Pull the handles toward the torso, driving elbows back.",
      "Return under control to full arm extension."
    ],
    coachingCues: [
      "Chest-supported removes spinal load — focus on squeezing the back.",
      "Full protraction at the start and full retraction at the end.",
      "Slow the return — the eccentric is as important as the concentric."
    ],
    contraindications: []
  },
  {
    canonicalName: "Face Pull",
    aliases: ["Cable Face Pull", "Rear Delt Face Pull"],
    movementPattern: "PULL_HORIZONTAL",
    primaryMuscle: "Deltoid (Posterior)",
    secondaryMuscles: ["Rotator Cuff (External Rotators)", "Rhomboids", "Middle Trapezius"],
    equipmentRequired: "CABLES",
    skillLevel: "BEGINNER",
    instructions: [
      "Attach a rope to an upper pulley and grasp each end with palms facing in.",
      "Stand with arms extended toward the cable at face height.",
      "Pull the rope toward the face, flaring elbows wide and externally rotating.",
      "Pause when hands are beside the ears, then return slowly."
    ],
    coachingCues: [
      "Think 'elbows high and wide, hands to ears'.",
      "External rotation at the finish is key — do not neglect it.",
      "Light weight, full range, high reps — excellent for shoulder health."
    ],
    contraindications: ["Rotator cuff tear (severe)"]
  },
  {
    canonicalName: "Band Pull-Apart",
    aliases: ["Resistance Band Pull Apart"],
    movementPattern: "PULL_HORIZONTAL",
    primaryMuscle: "Deltoid (Posterior)",
    secondaryMuscles: ["Rhomboids", "Middle Trapezius", "Infraspinatus"],
    equipmentRequired: "RESISTANCE_BANDS",
    skillLevel: "BEGINNER",
    instructions: [
      "Hold a resistance band with both hands at shoulder height, arms extended in front.",
      "With straight arms, pull the band apart until arms are wide.",
      "Squeeze the shoulder blades together at full extension.",
      "Return slowly to the starting position."
    ],
    coachingCues: [
      "Keep the arms as straight as possible throughout.",
      "Feel the rear delts and rhomboids contract at full extension.",
      "High reps, low rest — a great warm-up and supplemental exercise."
    ],
    contraindications: []
  },
  {
    canonicalName: "Dumbbell Row on Incline Bench",
    aliases: ["Incline Dumbbell Row", "Chest-Supported Dumbbell Row"],
    movementPattern: "PULL_HORIZONTAL",
    primaryMuscle: "Latissimus Dorsi",
    secondaryMuscles: ["Rhomboids", "Biceps Brachii", "Rear Deltoid"],
    equipmentRequired: "DUMBBELLS",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Set an incline bench to 30–45° and lie chest-down, holding a dumbbell in each hand.",
      "Let the arms hang straight toward the floor.",
      "Row both dumbbells up, driving elbows toward the ceiling.",
      "Lower under control to full arm extension."
    ],
    coachingCues: [
      "Chest-supported eliminates cheating — back does all the work.",
      "Feel the full stretch at the bottom; full contraction at the top.",
      "Experiment with elbow angle to target different back muscles."
    ],
    contraindications: ["Lumbar disc herniation (avoided here — chest supported)"]
  },
  {
    canonicalName: "Meadows Row",
    aliases: ["Landmine Single-Arm Row"],
    movementPattern: "PULL_HORIZONTAL",
    primaryMuscle: "Latissimus Dorsi",
    secondaryMuscles: ["Rhomboids", "Rear Deltoid", "Biceps Brachii"],
    equipmentRequired: "BARBELL",
    skillLevel: "ADVANCED",
    instructions: [
      "Anchor one end of a barbell in a landmine attachment.",
      "Stand perpendicular to the bar; hinge at the hip and grasp the collar end of the bar.",
      "Row the bar to the hip, driving the elbow up and back.",
      "Lower under control and repeat before switching sides."
    ],
    coachingCues: [
      "The arcing motion of the bar creates a unique lat stretch at the bottom.",
      "Use an overhand grip and lead with the elbow, not the forearm.",
      "Foot positioning perpendicular to the bar; brace the core."
    ],
    contraindications: ["Lumbar disc herniation", "Acute low back pain"]
  },
  {
    canonicalName: "Machine Rear Delt Fly",
    aliases: ["Pec Deck Rear Delt Fly", "Seated Rear Delt Machine"],
    movementPattern: "PULL_HORIZONTAL",
    primaryMuscle: "Deltoid (Posterior)",
    secondaryMuscles: ["Rhomboids", "Middle Trapezius", "Infraspinatus"],
    equipmentRequired: "MACHINES",
    skillLevel: "BEGINNER",
    instructions: [
      "Sit facing the pad on a pec deck machine; adjust arms to reach handles.",
      "Grip handles with palms facing down (or use the pad on forearms).",
      "Press the handles outward in a wide arc.",
      "Return under control."
    ],
    coachingCues: [
      "Reverse the pec deck for rear delt training — an underrated movement.",
      "Lead with the elbows, not the hands.",
      "Squeeze the rear delts hard at full abduction."
    ],
    contraindications: ["Shoulder impingement"]
  },
  {
    canonicalName: "Renegade Row",
    aliases: ["Plank Row", "Push-Up Row"],
    movementPattern: "PULL_HORIZONTAL",
    primaryMuscle: "Latissimus Dorsi",
    secondaryMuscles: ["Core", "Rear Deltoid", "Rhomboids", "Triceps Brachii"],
    equipmentRequired: "DUMBBELLS",
    skillLevel: "ADVANCED",
    instructions: [
      "Get into a push-up position with hands on dumbbells (hex dumbbells preferred).",
      "Row one dumbbell up to the hip while balancing on the other hand.",
      "Return under control and alternate sides.",
      "Keep the hips level throughout — do not rotate."
    ],
    coachingCues: [
      "Anti-rotation challenge — the core prevents hip twisting.",
      "Feet wider = more stable; feet together = harder.",
      "Squeeze the glutes to stabilize the lower body."
    ],
    contraindications: ["Wrist injury", "Shoulder instability", "Lower back pain"]
  },
  {
    canonicalName: "Barbell Yates Row",
    aliases: ["Reverse Grip Bent-Over Row", "Yates Row"],
    movementPattern: "PULL_HORIZONTAL",
    primaryMuscle: "Latissimus Dorsi",
    secondaryMuscles: ["Biceps Brachii", "Lower Trapezius", "Rear Deltoid"],
    equipmentRequired: "BARBELL",
    skillLevel: "ADVANCED",
    instructions: [
      "Use a supinated grip with hands just inside shoulder-width.",
      "Hinge to a 30–45° torso angle (less forward than a traditional row).",
      "Pull the bar to the lower abdomen, keeping elbows close to the torso.",
      "Lower under control."
    ],
    coachingCues: [
      "More upright torso versus a Pendlay row — the lower lats are targeted.",
      "Supinated grip increases bicep recruitment.",
      "Keep the lower back arched — do not round."
    ],
    contraindications: ["Lumbar disc herniation", "Bicep tendinopathy"]
  },
  {
    canonicalName: "Half-Kneeling Cable Row",
    aliases: ["Kneeling Single-Arm Cable Row"],
    movementPattern: "PULL_HORIZONTAL",
    primaryMuscle: "Latissimus Dorsi",
    secondaryMuscles: ["Rhomboids", "Biceps Brachii", "Core"],
    equipmentRequired: "CABLES",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Set a cable to chest height and attach a D-handle.",
      "Kneel on one knee facing the cable; hold the handle in the opposite hand.",
      "Pull the handle to the lower chest, keeping the torso tall.",
      "Return under control and repeat before switching sides."
    ],
    coachingCues: [
      "Half-kneeling position challenges core anti-rotation and anti-lateral flexion.",
      "Tall spine throughout — do not allow the torso to rock.",
      "Feel the lat contract at the finish of each rep."
    ],
    contraindications: ["Knee pain (kneeling)", "Lumbar instability"]
  },
  {
    canonicalName: "Resistance Band Row",
    aliases: ["Seated Band Row", "Band Bent-Over Row"],
    movementPattern: "PULL_HORIZONTAL",
    primaryMuscle: "Latissimus Dorsi",
    secondaryMuscles: ["Rhomboids", "Biceps Brachii", "Rear Deltoid"],
    equipmentRequired: "RESISTANCE_BANDS",
    skillLevel: "BEGINNER",
    instructions: [
      "Anchor a resistance band at waist height or loop around a sturdy post.",
      "Grasp the band and step back to create tension.",
      "Hinge slightly forward and pull the band to the torso, driving elbows back.",
      "Return with control."
    ],
    coachingCues: [
      "Band accommodates resistance — start easy and increase band tension.",
      "Squeeze the shoulder blades together at the finish.",
      "Maintain a neutral spine throughout."
    ],
    contraindications: []
  },
  {
    canonicalName: "Batwing Row",
    aliases: ["Batwing Dumbbell Row", "Lying Rear Delt Row"],
    movementPattern: "PULL_HORIZONTAL",
    primaryMuscle: "Rhomboids",
    secondaryMuscles: ["Middle Trapezius", "Rear Deltoid", "Latissimus Dorsi"],
    equipmentRequired: "DUMBBELLS",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Set an incline bench to 30–45° and lie chest-down with a dumbbell in each hand.",
      "Row both dumbbells up and hold at the top (elbows at 90°) for 2 seconds.",
      "Squeeze the rhomboids hard at the peak contraction.",
      "Lower and repeat."
    ],
    coachingCues: [
      "The isometric hold at the top is the key — quality over quantity.",
      "Think 'touch shoulder blades together' at the top.",
      "Light weight; focus entirely on the mid-back squeeze."
    ],
    contraindications: []
  },
  {
    canonicalName: "High Cable Row",
    aliases: ["Overhead Cable Row", "Upper Pulley Row"],
    movementPattern: "PULL_HORIZONTAL",
    primaryMuscle: "Latissimus Dorsi",
    secondaryMuscles: ["Rhomboids", "Rear Deltoid", "Biceps Brachii"],
    equipmentRequired: "CABLES",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Set both pulleys to the highest position on a cable crossover.",
      "Grasp a handle in each hand; lean back slightly with feet staggered.",
      "Pull both handles toward the face, driving elbows down and back.",
      "Return under control to fully stretched arms."
    ],
    coachingCues: [
      "Think 'face pull meets row' — elbows drive down and back.",
      "The overhead start creates a large ROM for the lats.",
      "Keep torso still — only the arms move."
    ],
    contraindications: ["Shoulder impingement"]
  },
  {
    canonicalName: "Gorilla Row",
    aliases: ["Bent-Over Kettlebell Row", "KB Renegade Row"],
    movementPattern: "PULL_HORIZONTAL",
    primaryMuscle: "Latissimus Dorsi",
    secondaryMuscles: ["Rhomboids", "Biceps Brachii", "Core"],
    equipmentRequired: "KETTLEBELL",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Place two kettlebells on the floor, shoulder-width apart.",
      "Hinge forward and grasp both handles in a bent-over position.",
      "Row one kettlebell up while the other stays on the floor.",
      "Alternate sides in a controlled, rhythmic pattern."
    ],
    coachingCues: [
      "The standing kettlebell acts as a counterbalance — use it.",
      "Keep the hips square — do not rotate.",
      "Full range: arm extended at the bottom, elbow behind torso at the top."
    ],
    contraindications: ["Lumbar disc herniation", "Acute low back pain"]
  },

  // ─────────────────────────────────────────────
  // PULL_VERTICAL  (20)
  // ─────────────────────────────────────────────
  {
    canonicalName: "Chin-Up",
    aliases: ["Underhand Pull-Up", "Supinated Pull-Up"],
    movementPattern: "PULL_VERTICAL",
    primaryMuscle: "Latissimus Dorsi",
    secondaryMuscles: ["Biceps Brachii", "Brachialis", "Lower Trapezius"],
    equipmentRequired: "PULL_UP_BAR",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Hang from a pull-up bar with a supinated (underhand) grip, hands shoulder-width apart.",
      "Pull yourself up until the chin clears the bar.",
      "Lower under control until arms are fully extended.",
      "Do not swing or kip."
    ],
    coachingCues: [
      "Supinated grip increases bicep activation versus a pull-up.",
      "Think 'elbows to your pockets' — drives the lats.",
      "Full dead-hang at the bottom for each rep."
    ],
    contraindications: ["Elbow tendinopathy", "Shoulder impingement", "Rotator cuff tear"]
  },
  {
    canonicalName: "Neutral-Grip Pull-Up",
    aliases: ["Hammer Grip Pull-Up", "Parallel Grip Pull-Up"],
    movementPattern: "PULL_VERTICAL",
    primaryMuscle: "Latissimus Dorsi",
    secondaryMuscles: ["Biceps Brachii", "Brachioradialis", "Lower Trapezius"],
    equipmentRequired: "PULL_UP_BAR",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Grasp parallel handles with palms facing each other.",
      "Pull yourself up until the chin or chest reaches the bar.",
      "Lower slowly to a full hang.",
      "Maintain a slight forward lean to increase lat engagement."
    ],
    coachingCues: [
      "Neutral grip is the most elbow-friendly pull-up variation.",
      "Feel the lats taking over as you drive elbows to your sides.",
      "No swinging — controlled, strict reps."
    ],
    contraindications: ["Shoulder impingement", "Rotator cuff tear"]
  },
  {
    canonicalName: "Weighted Pull-Up",
    aliases: ["Weighted Chin-Up", "Loaded Pull-Up"],
    movementPattern: "PULL_VERTICAL",
    primaryMuscle: "Latissimus Dorsi",
    secondaryMuscles: ["Biceps Brachii", "Lower Trapezius", "Rhomboids"],
    equipmentRequired: "PULL_UP_BAR",
    skillLevel: "ADVANCED",
    instructions: [
      "Attach a weight belt or hold a dumbbell between crossed ankles.",
      "Hang from a pull-up bar with any grip.",
      "Pull up until the chin clears the bar.",
      "Lower slowly under full control."
    ],
    coachingCues: [
      "Master bodyweight pull-ups before adding load.",
      "The added weight demands even stricter form.",
      "Full dead-hang between reps."
    ],
    contraindications: ["Shoulder instability", "Elbow tendinopathy", "Bicep tendinopathy"]
  },
  {
    canonicalName: "Wide-Grip Pull-Up",
    aliases: ["Wide Overhand Pull-Up"],
    movementPattern: "PULL_VERTICAL",
    primaryMuscle: "Latissimus Dorsi",
    secondaryMuscles: ["Rear Deltoid", "Rhomboids", "Biceps Brachii"],
    equipmentRequired: "PULL_UP_BAR",
    skillLevel: "ADVANCED",
    instructions: [
      "Grasp the bar well outside shoulder-width with an overhand grip.",
      "Pull until the chest touches or comes close to the bar.",
      "Lower under control to full arm extension.",
      "Avoid shrugging at the bottom."
    ],
    coachingCues: [
      "Wide grip shortens the lat's range but maximizes width development.",
      "Think 'elbows to your hips' — drives the outer lats.",
      "Full dead-hang at the bottom for every rep."
    ],
    contraindications: ["Shoulder impingement", "Rotator cuff injury", "Elbow tendinopathy"]
  },
  {
    canonicalName: "Lat Pulldown",
    aliases: ["Cable Lat Pulldown", "Overhand Lat Pulldown"],
    movementPattern: "PULL_VERTICAL",
    primaryMuscle: "Latissimus Dorsi",
    secondaryMuscles: ["Biceps Brachii", "Rhomboids", "Lower Trapezius"],
    equipmentRequired: "CABLES",
    skillLevel: "BEGINNER",
    instructions: [
      "Sit at a lat pulldown machine and secure the thighs under the pads.",
      "Grasp the bar slightly wider than shoulder-width with an overhand grip.",
      "Pull the bar to the upper chest, driving elbows down and back.",
      "Return under control until arms are fully extended."
    ],
    coachingCues: [
      "Lean back slightly — think 'chest up to meet the bar'.",
      "Drive elbows to the floor — the bar is just what your hands are holding.",
      "Protract fully at the top of every rep for maximum lat stretch."
    ],
    contraindications: ["Shoulder impingement", "Rotator cuff tear"]
  },
  {
    canonicalName: "Close-Grip Lat Pulldown",
    aliases: ["Neutral Grip Pulldown", "V-Handle Pulldown"],
    movementPattern: "PULL_VERTICAL",
    primaryMuscle: "Latissimus Dorsi",
    secondaryMuscles: ["Biceps Brachii", "Rhomboids", "Lower Trapezius"],
    equipmentRequired: "CABLES",
    skillLevel: "BEGINNER",
    instructions: [
      "Attach a V-bar handle to the lat pulldown cable.",
      "Sit and secure thighs under the pads; grasp the V-bar with a neutral grip.",
      "Pull the handle to the upper chest, driving elbows down and inward.",
      "Return under control to full arm extension."
    ],
    coachingCues: [
      "Neutral grip allows a fuller range of motion and is elbow-friendly.",
      "Feel the stretch at the top — do not shortcut the range.",
      "Drive the elbows down, not backward."
    ],
    contraindications: ["Shoulder impingement"]
  },
  {
    canonicalName: "Underhand Lat Pulldown",
    aliases: ["Reverse Grip Lat Pulldown", "Supinated Pulldown"],
    movementPattern: "PULL_VERTICAL",
    primaryMuscle: "Latissimus Dorsi",
    secondaryMuscles: ["Biceps Brachii", "Brachialis", "Lower Trapezius"],
    equipmentRequired: "CABLES",
    skillLevel: "BEGINNER",
    instructions: [
      "Grasp the lat pulldown bar with a supinated (underhand) grip, shoulder-width.",
      "Sit and lock thighs under the pads.",
      "Pull the bar to the upper chest, keeping elbows close to the torso.",
      "Return slowly to full extension."
    ],
    coachingCues: [
      "Supinated grip increases bicep recruitment — great for arm development alongside back.",
      "Keep elbows close to the sides throughout the pull.",
      "Full stretch at the top — do not shortcut."
    ],
    contraindications: ["Wrist injury", "Bicep tendinopathy"]
  },
  {
    canonicalName: "Straight-Arm Lat Pulldown",
    aliases: ["Cable Pullover", "Stiff-Arm Pulldown"],
    movementPattern: "PULL_VERTICAL",
    primaryMuscle: "Latissimus Dorsi",
    secondaryMuscles: ["Serratus Anterior", "Teres Major"],
    equipmentRequired: "CABLES",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Attach a straight bar to a high pulley and face the machine.",
      "Grasp the bar with an overhand grip; stand with a slight forward lean.",
      "With straight arms, pull the bar down and back to the thighs in a wide arc.",
      "Return slowly to the starting position."
    ],
    coachingCues: [
      "Arms stay straight — this is a pure lat isolation exercise.",
      "Think 'elbows arc toward your hips'.",
      "Maintain a slight forward lean; brace the core."
    ],
    contraindications: ["Shoulder impingement", "Elbow hyperextension"]
  },
  {
    canonicalName: "Assisted Pull-Up Machine",
    aliases: ["Pull-Up Assist Machine", "Gravitron"],
    movementPattern: "PULL_VERTICAL",
    primaryMuscle: "Latissimus Dorsi",
    secondaryMuscles: ["Biceps Brachii", "Lower Trapezius"],
    equipmentRequired: "MACHINES",
    skillLevel: "BEGINNER",
    instructions: [
      "Set the counterweight on the assisted pull-up machine (higher counterweight = less effort).",
      "Kneel or stand on the platform and grasp the handles.",
      "Pull until the chin clears the handles.",
      "Lower slowly to the starting position."
    ],
    coachingCues: [
      "Use as much assistance as you need — the goal is full range of motion.",
      "Progressively reduce the counterweight over time.",
      "Full dead-hang at the bottom of each rep."
    ],
    contraindications: ["Shoulder impingement (severe)"]
  },
  {
    canonicalName: "Band-Assisted Pull-Up",
    aliases: ["Resistance Band Pull-Up", "Banded Pull-Up"],
    movementPattern: "PULL_VERTICAL",
    primaryMuscle: "Latissimus Dorsi",
    secondaryMuscles: ["Biceps Brachii", "Lower Trapezius"],
    equipmentRequired: "PULL_UP_BAR",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Loop a resistance band over the pull-up bar and place a knee or foot in the loop.",
      "Hang from the bar and use the band's rebound to assist the pull.",
      "Pull until the chin clears the bar.",
      "Lower under control."
    ],
    coachingCues: [
      "Thicker band = more assistance. Progress to thinner bands over time.",
      "The band assists most at the bottom — don't rely on it completely.",
      "Drive the elbows down hard on each rep."
    ],
    contraindications: ["Shoulder instability"]
  },
  {
    canonicalName: "Kipping Pull-Up",
    aliases: ["CrossFit Pull-Up", "Swing Pull-Up"],
    movementPattern: "PULL_VERTICAL",
    primaryMuscle: "Latissimus Dorsi",
    secondaryMuscles: ["Biceps Brachii", "Deltoid", "Core"],
    equipmentRequired: "PULL_UP_BAR",
    skillLevel: "ADVANCED",
    instructions: [
      "Hang from the bar and generate a hollow-body/arch swing.",
      "As the hips swing forward, pull aggressively to bring the chin over the bar.",
      "Push away from the bar to initiate the next swing.",
      "Maintain a consistent rhythm throughout."
    ],
    coachingCues: [
      "The kip is a skill — master strict pull-ups and hollow body holds first.",
      "The power comes from the hip swing, not the arms.",
      "Do not 'chicken wing' — keep the arms symmetrical."
    ],
    contraindications: ["Shoulder instability", "Rotator cuff tear", "Elbow injury"]
  },
  {
    canonicalName: "L-Sit Pull-Up",
    aliases: ["L-Sit Chin-Up"],
    movementPattern: "PULL_VERTICAL",
    primaryMuscle: "Latissimus Dorsi",
    secondaryMuscles: ["Biceps Brachii", "Core", "Hip Flexors"],
    equipmentRequired: "PULL_UP_BAR",
    skillLevel: "ADVANCED",
    instructions: [
      "Hang from a pull-up bar and raise both legs straight out in front (L-sit position).",
      "Maintain the L-sit while pulling yourself up until the chin clears the bar.",
      "Lower under control while holding the L-sit throughout.",
      "Do not let the legs drop between reps."
    ],
    coachingCues: [
      "Build up with L-sit hangs before adding the pull.",
      "Legs straight and toes pointed — maintain the L throughout.",
      "Core must be rock solid — this is a true strength feat."
    ],
    contraindications: ["Hip flexor injury", "Hamstring tightness", "Shoulder instability"]
  },
  {
    canonicalName: "Barbell Shrug",
    aliases: ["Shoulder Shrug", "Trap Shrug"],
    movementPattern: "PULL_VERTICAL",
    primaryMuscle: "Upper Trapezius",
    secondaryMuscles: ["Levator Scapulae", "Rhomboids"],
    equipmentRequired: "BARBELL",
    skillLevel: "BEGINNER",
    instructions: [
      "Hold a barbell at arm's length with an overhand grip, hands shoulder-width apart.",
      "Stand tall and elevate the shoulders straight up as high as possible.",
      "Hold for a brief pause at the top.",
      "Lower the shoulders under control."
    ],
    coachingCues: [
      "Straight up and down — do not roll the shoulders.",
      "Full elevation: ear to shoulder distance should close as much as possible.",
      "No elbow bend — the traps do all the work."
    ],
    contraindications: ["Cervical disc herniation", "Upper trapezius strain"]
  },
  {
    canonicalName: "Dumbbell Shrug",
    aliases: ["DB Shoulder Shrug"],
    movementPattern: "PULL_VERTICAL",
    primaryMuscle: "Upper Trapezius",
    secondaryMuscles: ["Levator Scapulae"],
    equipmentRequired: "DUMBBELLS",
    skillLevel: "BEGINNER",
    instructions: [
      "Hold a dumbbell in each hand at the sides.",
      "Elevate the shoulders straight up as high as possible.",
      "Hold for a 1–2 second pause at the top.",
      "Lower under control."
    ],
    coachingCues: [
      "Dumbbells allow a greater range of motion than a barbell.",
      "Do not let the neck strain — keep the head neutral.",
      "Full elevation every rep."
    ],
    contraindications: ["Cervical disc herniation"]
  },
  {
    canonicalName: "Behind-the-Neck Lat Pulldown",
    aliases: ["Behind Head Pulldown", "BtN Pulldown"],
    movementPattern: "PULL_VERTICAL",
    primaryMuscle: "Latissimus Dorsi",
    secondaryMuscles: ["Rhomboids", "Rear Deltoid", "Biceps Brachii"],
    equipmentRequired: "CABLES",
    skillLevel: "ADVANCED",
    instructions: [
      "Sit at a lat pulldown, facing the machine, and lean slightly forward.",
      "Pull the bar down behind the head to the upper neck.",
      "Return slowly to full arm extension.",
      "Requires significant shoulder external rotation and cervical flexibility."
    ],
    coachingCues: [
      "Only for those with healthy, mobile shoulders and good cervical flexibility.",
      "Light load — safety over weight.",
      "Do not force the bar lower than comfortable."
    ],
    contraindications: ["Shoulder impingement", "Cervical spine pathology", "Rotator cuff injury"]
  },
  {
    canonicalName: "Muscle-Up",
    aliases: ["Pull-Up to Dip", "Bar Muscle-Up"],
    movementPattern: "PULL_VERTICAL",
    primaryMuscle: "Latissimus Dorsi",
    secondaryMuscles: ["Biceps Brachii", "Triceps Brachii", "Anterior Deltoid", "Core"],
    equipmentRequired: "PULL_UP_BAR",
    skillLevel: "ADVANCED",
    instructions: [
      "Hang from a bar with a false (thumbless) grip.",
      "Pull explosively, generating enough momentum to transition above the bar.",
      "As the chest clears the bar, transition into the support position.",
      "Press out of the dip to full lockout."
    ],
    coachingCues: [
      "The transition is the hardest part — practice the sit-up drill on rings.",
      "False grip is mandatory: wrists over the bar from the start.",
      "Explosive pull followed by an aggressive punch-through."
    ],
    contraindications: ["Shoulder instability", "Elbow injury", "Wrist injury"]
  },
  {
    canonicalName: "Resistance Band Lat Pulldown",
    aliases: ["Band Pulldown"],
    movementPattern: "PULL_VERTICAL",
    primaryMuscle: "Latissimus Dorsi",
    secondaryMuscles: ["Biceps Brachii", "Lower Trapezius"],
    equipmentRequired: "RESISTANCE_BANDS",
    skillLevel: "BEGINNER",
    instructions: [
      "Anchor a resistance band overhead (door anchor or rack).",
      "Kneel facing the anchor point and grasp the band handles.",
      "Pull the handles down toward the upper chest.",
      "Return slowly against the band's tension."
    ],
    coachingCues: [
      "Mimics the cable pulldown — good travel workout.",
      "Maintain an upright or slightly inclined torso.",
      "Full stretch at the top of every rep."
    ],
    contraindications: ["Shoulder impingement"]
  },
  {
    canonicalName: "Single-Arm Lat Pulldown",
    aliases: ["One-Arm Pulldown", "Unilateral Pulldown"],
    movementPattern: "PULL_VERTICAL",
    primaryMuscle: "Latissimus Dorsi",
    secondaryMuscles: ["Biceps Brachii", "Core", "Lower Trapezius"],
    equipmentRequired: "CABLES",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Attach a D-handle to the high pulley.",
      "Sit at the station; hold the handle with one hand.",
      "Pull down and toward the hip while keeping the torso upright.",
      "Return under control and complete all reps before switching arms."
    ],
    coachingCues: [
      "Unilateral training corrects side-to-side imbalances.",
      "Brace the core — single-arm loading challenges anti-lateral flexion.",
      "Think 'elbow to hip' rather than 'pull the handle down.'"
    ],
    contraindications: ["Shoulder impingement", "Rotator cuff tear"]
  },
  {
    canonicalName: "Typewriter Pull-Up",
    aliases: ["Lateral Pull-Up", "Windshield Wiper Pull-Up"],
    movementPattern: "PULL_VERTICAL",
    primaryMuscle: "Latissimus Dorsi",
    secondaryMuscles: ["Biceps Brachii", "Core", "Rear Deltoid"],
    equipmentRequired: "PULL_UP_BAR",
    skillLevel: "ADVANCED",
    instructions: [
      "Hang from a wide pull-up bar.",
      "Pull up and shift the chest laterally toward one hand.",
      "Move across the bar, shifting from side to side while staying at bar height.",
      "Lower once you reach the other end, then repeat."
    ],
    coachingCues: [
      "Build up with negative and static holds first.",
      "Keep the chest at or above bar height throughout the traverse.",
      "Control the lateral shift — do not drop between transitions."
    ],
    contraindications: ["Shoulder instability", "Elbow tendinopathy"]
  },
  {
    canonicalName: "Scapular Pull-Up",
    aliases: ["Shoulder Pull-Up", "Dead Hang Shoulder Activation"],
    movementPattern: "PULL_VERTICAL",
    primaryMuscle: "Lower Trapezius",
    secondaryMuscles: ["Serratus Anterior", "Rhomboids"],
    equipmentRequired: "PULL_UP_BAR",
    skillLevel: "BEGINNER",
    instructions: [
      "Hang from a pull-up bar with straight arms.",
      "Without bending the elbows, depress and retract the shoulder blades.",
      "Your body will rise a few inches without any elbow flexion.",
      "Return to the hanging position and repeat."
    ],
    coachingCues: [
      "Think 'shoulders away from ears' and 'squeeze the blades together'.",
      "Elbows completely straight throughout — this is a scapular motion only.",
      "An excellent warm-up and shoulder health exercise before pulling."
    ],
    contraindications: []
  },

  // ─────────────────────────────────────────────
  // CORE  (25)
  // ─────────────────────────────────────────────
  {
    canonicalName: "Plank",
    aliases: ["Forearm Plank", "Front Plank"],
    movementPattern: "CORE",
    primaryMuscle: "Transversus Abdominis",
    secondaryMuscles: ["Rectus Abdominis", "Obliques", "Erector Spinae", "Gluteus Maximus"],
    equipmentRequired: "BODYWEIGHT",
    skillLevel: "BEGINNER",
    instructions: [
      "Get into a forearm plank: elbows under shoulders, body straight from head to heels.",
      "Brace the core by pulling the navel toward the spine.",
      "Squeeze the glutes to protect the lower back.",
      "Hold for the prescribed duration, breathing steadily."
    ],
    coachingCues: [
      "No sagging hips — imagine a glass of water on your lower back.",
      "Push the floor away with the forearms — active, not passive.",
      "Look at the floor to keep a neutral neck."
    ],
    contraindications: ["Acute lower back pain", "Shoulder injury (use hands-down variation)"]
  },
  {
    canonicalName: "Side Plank",
    aliases: ["Lateral Plank", "Side Bridge"],
    movementPattern: "CORE",
    primaryMuscle: "Obliques",
    secondaryMuscles: ["Gluteus Medius", "Transversus Abdominis", "Quadratus Lumborum"],
    equipmentRequired: "BODYWEIGHT",
    skillLevel: "BEGINNER",
    instructions: [
      "Lie on your side with elbow under the shoulder and feet stacked.",
      "Lift the hips off the floor to form a straight line from head to feet.",
      "Hold for the prescribed time, keeping hips elevated.",
      "Lower and repeat on the other side."
    ],
    coachingCues: [
      "Hips fully elevated — do not let them sag or pike.",
      "Top arm on the hip or extended overhead to increase difficulty.",
      "Breathe steadily — do not hold your breath."
    ],
    contraindications: ["Shoulder injury", "Hip pain"]
  },
  {
    canonicalName: "Dead Bug",
    aliases: ["Supine Core Hold"],
    movementPattern: "CORE",
    primaryMuscle: "Transversus Abdominis",
    secondaryMuscles: ["Rectus Abdominis", "Hip Flexors", "Erector Spinae"],
    equipmentRequired: "BODYWEIGHT",
    skillLevel: "BEGINNER",
    instructions: [
      "Lie on your back with arms extended toward the ceiling and knees at 90° above the hips.",
      "Press the lower back into the floor and brace the core.",
      "Extend the right arm overhead and the left leg straight simultaneously.",
      "Return to the start and alternate sides."
    ],
    coachingCues: [
      "Lower back must stay flat on the floor throughout — that is the key cue.",
      "Move slowly and deliberately — quality over quantity.",
      "Breathe out as you extend; in as you return."
    ],
    contraindications: []
  },
  {
    canonicalName: "Bird Dog",
    aliases: ["Quadruped Opposite Arm-Leg Raise"],
    movementPattern: "CORE",
    primaryMuscle: "Erector Spinae",
    secondaryMuscles: ["Transversus Abdominis", "Gluteus Maximus", "Rhomboids"],
    equipmentRequired: "BODYWEIGHT",
    skillLevel: "BEGINNER",
    instructions: [
      "Start on hands and knees in a table-top position, back neutral.",
      "Extend the right arm forward and the left leg back simultaneously.",
      "Hold for 2 seconds, maintaining a stable, level pelvis.",
      "Return and alternate sides."
    ],
    coachingCues: [
      "No rotation of the hips — keep the pelvis level.",
      "Think 'long and tall' — reach in both directions.",
      "Look at the floor to keep the neck neutral."
    ],
    contraindications: ["Wrist pain (use forearms)", "Acute lower back pain"]
  },
  {
    canonicalName: "Hollow Body Hold",
    aliases: ["Hollow Body", "Dish Hold"],
    movementPattern: "CORE",
    primaryMuscle: "Rectus Abdominis",
    secondaryMuscles: ["Transversus Abdominis", "Hip Flexors", "Obliques"],
    equipmentRequired: "BODYWEIGHT",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Lie on your back and press the lower back into the floor.",
      "Extend both legs and both arms overhead, lifting all four limbs off the floor.",
      "Find the lowest point you can hold the arms and legs without the back arching.",
      "Hold for the prescribed time."
    ],
    coachingCues: [
      "Lower back must contact the floor — this is the entire point of the exercise.",
      "Legs lower = harder; bend knees to regress.",
      "Breathe in through the nose, out through pursed lips to maintain pressure."
    ],
    contraindications: ["Hip flexor strain", "Lower back pathology"]
  },
  {
    canonicalName: "Ab Wheel Rollout",
    aliases: ["Ab Roller Rollout", "Wheel Rollout"],
    movementPattern: "CORE",
    primaryMuscle: "Rectus Abdominis",
    secondaryMuscles: ["Transversus Abdominis", "Latissimus Dorsi", "Obliques"],
    equipmentRequired: "FULL_GYM",
    skillLevel: "ADVANCED",
    instructions: [
      "Kneel on a mat and grip the ab wheel handles.",
      "Brace the core and slowly roll the wheel forward, extending the body.",
      "Go as far as you can without the lower back arching.",
      "Contract the abs to roll back to the starting position."
    ],
    coachingCues: [
      "Lead with the hips, not the lower back — do not let it hyperextend.",
      "Full extension only when you can maintain a neutral spine.",
      "Return by pulling from the abs, not from the arms."
    ],
    contraindications: ["Lower back pain", "Shoulder instability"]
  },
  {
    canonicalName: "Pallof Press",
    aliases: ["Cable Anti-Rotation Press", "Core Anti-Rotation Press"],
    movementPattern: "CORE",
    primaryMuscle: "Transversus Abdominis",
    secondaryMuscles: ["Obliques", "Gluteus Medius", "Erector Spinae"],
    equipmentRequired: "CABLES",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Set a cable to chest height; stand sideways to the machine holding the handle at the sternum.",
      "Brace the core and press the handle straight out from the chest.",
      "Hold for 2 seconds with the arms extended, resisting the cable's pull.",
      "Return to the chest and repeat."
    ],
    coachingCues: [
      "The goal is to resist rotation — think 'statue,' not 'rotator'.",
      "Stand tall, feet shoulder-width, slight knee bend.",
      "The farther from the cable stack, the harder the exercise."
    ],
    contraindications: []
  },
  {
    canonicalName: "Cable Woodchop",
    aliases: ["Cable Wood Chop", "High-to-Low Cable Rotation"],
    movementPattern: "CORE",
    primaryMuscle: "Obliques",
    secondaryMuscles: ["Rectus Abdominis", "Gluteus Medius", "Hip Flexors", "Transversus Abdominis"],
    equipmentRequired: "CABLES",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Set the cable to the highest position; attach a D-handle.",
      "Stand sideways to the cable, reaching up to grasp the handle with both hands.",
      "Pull the handle diagonally across the body, rotating the torso from high to low.",
      "Return under control and complete reps before switching sides."
    ],
    coachingCues: [
      "Rotation comes from the thorax — the hips can pivot but do not drive the motion.",
      "Keep arms roughly straight throughout the arc.",
      "Control the return — the eccentric is as important as the concentric."
    ],
    contraindications: ["Lumbar disc herniation", "Acute lower back pain"]
  },
  {
    canonicalName: "Russian Twist",
    aliases: ["Seated Trunk Rotation", "Oblique Twist"],
    movementPattern: "CORE",
    primaryMuscle: "Obliques",
    secondaryMuscles: ["Rectus Abdominis", "Hip Flexors"],
    equipmentRequired: "BODYWEIGHT",
    skillLevel: "BEGINNER",
    instructions: [
      "Sit on the floor with knees bent and feet flat (or elevated for more difficulty).",
      "Lean back slightly to create a V-shape with the torso and thighs.",
      "Clasp hands together and rotate the torso side to side, touching the floor each time.",
      "Add a medicine ball or plate for resistance."
    ],
    coachingCues: [
      "Rotate from the thoracic spine — do not just swing the arms.",
      "Keep the chest tall throughout — do not round the spine.",
      "Feet elevated challenges the hip flexors more."
    ],
    contraindications: ["Lumbar disc herniation", "Hip flexor strain"]
  },
  {
    canonicalName: "Bicycle Crunch",
    aliases: ["Cycling Crunch", "Elbow to Knee Crunch"],
    movementPattern: "CORE",
    primaryMuscle: "Obliques",
    secondaryMuscles: ["Rectus Abdominis", "Hip Flexors"],
    equipmentRequired: "BODYWEIGHT",
    skillLevel: "BEGINNER",
    instructions: [
      "Lie on your back with hands lightly behind the head and knees up.",
      "Crunch and rotate, bringing the right elbow toward the left knee.",
      "Simultaneously extend the right leg.",
      "Alternate sides in a controlled pedaling motion."
    ],
    coachingCues: [
      "Do not yank the head — the hands are there to support, not to pull.",
      "Full rotation — touch elbow to knee.",
      "Slow and controlled yields more than fast and sloppy."
    ],
    contraindications: ["Neck injury", "Hip flexor strain"]
  },
  {
    canonicalName: "Reverse Crunch",
    aliases: ["Hip Curl", "Lower Ab Crunch"],
    movementPattern: "CORE",
    primaryMuscle: "Rectus Abdominis (Lower Fibers)",
    secondaryMuscles: ["Transversus Abdominis", "Hip Flexors"],
    equipmentRequired: "BODYWEIGHT",
    skillLevel: "BEGINNER",
    instructions: [
      "Lie on your back with knees bent and feet off the floor.",
      "Press the lower back into the floor and brace the core.",
      "Curl the knees toward the chest by contracting the lower abs.",
      "Lower slowly — do not let the lower back arch."
    ],
    coachingCues: [
      "Think 'curl the tailbone up' — not just lifting the knees.",
      "Use the abs, not momentum.",
      "Lower back stays imprinted on the floor throughout."
    ],
    contraindications: ["Hip flexor strain", "Lower back pain (acute)"]
  },
  {
    canonicalName: "Hanging Knee Raise",
    aliases: ["Hanging Leg Raise (Bent Knee)", "Dead Hang Knee Raise"],
    movementPattern: "CORE",
    primaryMuscle: "Rectus Abdominis",
    secondaryMuscles: ["Hip Flexors", "Obliques", "Transversus Abdominis"],
    equipmentRequired: "PULL_UP_BAR",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Hang from a pull-up bar with a shoulder-width overhand grip.",
      "Brace the core and curl the knees up toward the chest.",
      "Pause briefly at the top, then lower under control.",
      "Do not swing — control the motion."
    ],
    coachingCues: [
      "Think 'curl the pelvis up' — not just lifting the legs.",
      "Eliminate swinging — start each rep from a dead hang.",
      "Squeeze the abs at the top."
    ],
    contraindications: ["Shoulder instability", "Hip flexor strain"]
  },
  {
    canonicalName: "Hanging Leg Raise",
    aliases: ["Straight-Leg Hanging Raise", "Toes to Bar"],
    movementPattern: "CORE",
    primaryMuscle: "Rectus Abdominis",
    secondaryMuscles: ["Hip Flexors", "Transversus Abdominis", "Obliques"],
    equipmentRequired: "PULL_UP_BAR",
    skillLevel: "ADVANCED",
    instructions: [
      "Hang from a pull-up bar with straight arms.",
      "Keeping legs straight, raise them until they reach bar height (toes to bar).",
      "Lower under control to the dead-hang position.",
      "No swinging."
    ],
    coachingCues: [
      "Posterior pelvic tilt at the top — the lower abs do the work.",
      "Full range: toes to bar, not just parallel.",
      "Crush the bar grip to create whole-body tension."
    ],
    contraindications: ["Hip flexor strain", "Shoulder instability", "Hamstring tightness (severe)"]
  },
  {
    canonicalName: "Dragon Flag",
    aliases: ["Dragon Flag Leg Raise", "Bruce Lee Sit-Up"],
    movementPattern: "CORE",
    primaryMuscle: "Rectus Abdominis",
    secondaryMuscles: ["Transversus Abdominis", "Obliques", "Hip Flexors", "Erector Spinae"],
    equipmentRequired: "BODYWEIGHT",
    skillLevel: "ADVANCED",
    instructions: [
      "Lie on a bench and grasp the top edge firmly with both hands.",
      "Curl the entire body up into a vertical position, supported by the shoulder blades only.",
      "Lower the rigid body slowly toward the bench as a single unit.",
      "Stop before the lower back touches, then raise back to vertical."
    ],
    coachingCues: [
      "The body is a single plank — do not pike or bend at the hips.",
      "Start with negatives only: jump to vertical, then lower slowly.",
      "Grip the bench as hard as possible — this stabilizes everything."
    ],
    contraindications: ["Lower back pain", "Neck injury", "Shoulder instability"]
  },
  {
    canonicalName: "V-Up",
    aliases: ["Jackknife", "Full V-Sit Up"],
    movementPattern: "CORE",
    primaryMuscle: "Rectus Abdominis",
    secondaryMuscles: ["Hip Flexors", "Obliques"],
    equipmentRequired: "BODYWEIGHT",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Lie flat on your back with arms extended overhead.",
      "Simultaneously raise both legs and both arms, reaching your hands toward your toes.",
      "Form a V-shape at the top of the movement.",
      "Lower under control back to the starting position."
    ],
    coachingCues: [
      "Reach toward the toes — spinal flexion combined with hip flexion.",
      "Control the descent — do not collapse to the floor.",
      "Keep the legs straight throughout."
    ],
    contraindications: ["Hip flexor strain", "Lower back pain", "Neck injury"]
  },
  {
    canonicalName: "GHD Sit-Up",
    aliases: ["Glute-Ham Developer Sit-Up", "GHD Ab Sit-Up"],
    movementPattern: "CORE",
    primaryMuscle: "Rectus Abdominis",
    secondaryMuscles: ["Hip Flexors", "Obliques"],
    equipmentRequired: "MACHINES",
    skillLevel: "ADVANCED",
    instructions: [
      "Position yourself on a GHD machine with hips at the edge of the pads.",
      "Lower the torso back until it is fully extended toward the floor.",
      "Drive up with the hips and abs, reaching the hands overhead.",
      "Touch the floor behind you at the bottom for full range."
    ],
    coachingCues: [
      "The largest ROM of any ab exercise — start with partial range.",
      "Avoid this if you have not built adequate core strength.",
      "Control the descent to protect the lower back."
    ],
    contraindications: ["Lower back pain", "Hip flexor injury", "Hamstring proximal tendinopathy"]
  },
  {
    canonicalName: "Decline Bench Sit-Up",
    aliases: ["Incline Sit-Up", "Weighted Decline Sit-Up"],
    movementPattern: "CORE",
    primaryMuscle: "Rectus Abdominis",
    secondaryMuscles: ["Hip Flexors", "Obliques"],
    equipmentRequired: "MACHINES",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Hook feet under the pads of a decline bench and lie back.",
      "Cross arms or hold a weight at the chest.",
      "Curl the torso up until elbows touch the knees.",
      "Lower under control."
    ],
    coachingCues: [
      "Curl up — do not sit straight up with a flat back.",
      "Exhale on the way up, inhale on the way down.",
      "Add weight to progress over time."
    ],
    contraindications: ["Hip flexor strain", "Lower back pain", "Reflux/GERD"]
  },
  {
    canonicalName: "Copenhagen Plank",
    aliases: ["Side Plank Hip Adduction", "Copenhagen Side Plank"],
    movementPattern: "CORE",
    primaryMuscle: "Hip Adductors",
    secondaryMuscles: ["Obliques", "Gluteus Medius", "Transversus Abdominis"],
    equipmentRequired: "BODYWEIGHT",
    skillLevel: "ADVANCED",
    instructions: [
      "Set up in a side plank with the top foot on a bench and the bottom leg hanging free.",
      "Raise the lower leg to meet the top leg, squeezing the adductors.",
      "Hold the top position or lower and raise for reps.",
      "Repeat on the other side."
    ],
    coachingCues: [
      "Adductors are the target — actively squeeze the legs together.",
      "Keep the hips fully elevated — do not sag.",
      "Start with static holds before adding leg lifts."
    ],
    contraindications: ["Groin strain", "Hip adductor injury", "Shoulder injury"]
  },
  {
    canonicalName: "Suitcase Carry",
    aliases: ["Single-Side Farmer Carry", "Offset Farmer Walk"],
    movementPattern: "CORE",
    primaryMuscle: "Quadratus Lumborum",
    secondaryMuscles: ["Obliques", "Upper Trapezius", "Forearm Flexors", "Gluteus Medius"],
    equipmentRequired: "DUMBBELLS",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Hold a heavy dumbbell or kettlebell in one hand at the side.",
      "Stand tall and brace the core against the lateral lean the weight creates.",
      "Walk for the prescribed distance, maintaining a vertical torso.",
      "Switch hands and repeat."
    ],
    coachingCues: [
      "Resist the urge to lean toward the weight.",
      "Think 'tall spine, packed shoulder'.",
      "Slower steps = more challenge; faster = more of a conditioning emphasis."
    ],
    contraindications: ["Lumbar spine pathology (unilateral loading)"]
  },
  {
    canonicalName: "Stir the Pot",
    aliases: ["Plank Ball Stir", "Swiss Ball Plank Circle"],
    movementPattern: "CORE",
    primaryMuscle: "Transversus Abdominis",
    secondaryMuscles: ["Rectus Abdominis", "Obliques", "Erector Spinae"],
    equipmentRequired: "FULL_GYM",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Get into a forearm plank with elbows on a Swiss ball.",
      "Maintaining full body rigidity, make small circles with the elbows.",
      "Complete circles in one direction, then reverse.",
      "Keep the hips level and the core braced throughout."
    ],
    coachingCues: [
      "The unstable surface dramatically increases core demand.",
      "Small circles — it is not how big the circle is, but how rigid you stay.",
      "Squeeze the glutes to protect the lower back."
    ],
    contraindications: ["Lower back pain (acute)", "Shoulder instability"]
  },
  {
    canonicalName: "Windmill",
    aliases: ["Kettlebell Windmill", "Side Bend Windmill"],
    movementPattern: "CORE",
    primaryMuscle: "Obliques",
    secondaryMuscles: ["Gluteus Medius", "Hamstrings", "Erector Spinae", "Rotator Cuff"],
    equipmentRequired: "KETTLEBELL",
    skillLevel: "ADVANCED",
    instructions: [
      "Press a kettlebell overhead in one hand with the arm locked.",
      "Turn both feet 45° away from the pressing arm.",
      "Lower the torso laterally, reaching the free hand down the inside of the front leg.",
      "Return to vertical, keeping the bell locked out overhead throughout."
    ],
    coachingCues: [
      "Eyes on the kettlebell the whole time — this protects the shoulder.",
      "The movement is a lateral hinge, not a forward bend.",
      "Drive the hip of the pressing-side out as you descend."
    ],
    contraindications: ["Shoulder instability", "Rotator cuff injury", "Hip impingement"]
  },
  {
    canonicalName: "Turkish Get-Up",
    aliases: ["TGU", "Kettlebell Get-Up"],
    movementPattern: "CORE",
    primaryMuscle: "Core",
    secondaryMuscles: ["Shoulder Stabilizers", "Gluteus Maximus", "Hip Flexors", "Rotator Cuff"],
    equipmentRequired: "KETTLEBELL",
    skillLevel: "ADVANCED",
    instructions: [
      "Lie on your back holding a kettlebell above one shoulder with the arm locked.",
      "Roll to the elbow, then to the hand, keeping the bell locked overhead.",
      "Drive the hips up and sweep the free leg back to a kneeling position.",
      "Stand tall, then reverse every step back to the floor."
    ],
    coachingCues: [
      "Eyes on the bell at all times.",
      "Every step is deliberate — there are seven distinct steps each direction.",
      "Start with no weight or a shoe balanced on the fist."
    ],
    contraindications: ["Shoulder instability", "Wrist injury", "Hip impingement"]
  },
  {
    canonicalName: "Boat Pose Crunch",
    aliases: ["Seated V-Sit Hold", "Paripurna Navasana"],
    movementPattern: "CORE",
    primaryMuscle: "Rectus Abdominis",
    secondaryMuscles: ["Hip Flexors", "Transversus Abdominis", "Obliques"],
    equipmentRequired: "BODYWEIGHT",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Sit on the floor with knees bent and feet flat.",
      "Lean back and lift both feet off the floor, balancing on the sitting bones.",
      "Hold the position for the prescribed time.",
      "Straighten the legs for a harder variation."
    ],
    coachingCues: [
      "Keep the chest tall — do not round the spine.",
      "Breathe steadily; do not hold your breath.",
      "Think of pulling the navel in toward the spine."
    ],
    contraindications: ["Hip flexor strain", "Lower back pain"]
  },
  {
    canonicalName: "Superman",
    aliases: ["Back Extension Bodyweight", "Prone Cobra"],
    movementPattern: "CORE",
    primaryMuscle: "Erector Spinae",
    secondaryMuscles: ["Gluteus Maximus", "Hamstrings", "Rhomboids"],
    equipmentRequired: "BODYWEIGHT",
    skillLevel: "BEGINNER",
    instructions: [
      "Lie face down with arms extended overhead.",
      "Simultaneously lift arms, chest, and legs off the floor.",
      "Hold for 2 seconds at the top.",
      "Lower under control and repeat."
    ],
    coachingCues: [
      "Squeeze the glutes to protect the lumbar spine.",
      "Think 'long and tall' — reach in both directions.",
      "Look at the floor to keep the neck neutral."
    ],
    contraindications: ["Lumbar disc herniation", "Spinal stenosis"]
  },

  // ─────────────────────────────────────────────
  // ISOLATION  (35)
  // ─────────────────────────────────────────────
  {
    canonicalName: "Barbell Bicep Curl",
    aliases: ["Barbell Curl", "Straight Bar Curl"],
    movementPattern: "ISOLATION",
    primaryMuscle: "Biceps Brachii",
    secondaryMuscles: ["Brachialis", "Brachioradialis"],
    equipmentRequired: "BARBELL",
    skillLevel: "BEGINNER",
    instructions: [
      "Stand with a barbell at arm's length using a supinated grip, hands shoulder-width.",
      "Curl the bar up toward the shoulders, keeping the elbows stationary.",
      "Squeeze the biceps at the top.",
      "Lower under control to full extension."
    ],
    coachingCues: [
      "Elbows stay at the sides — do not swing them forward.",
      "Full range: wrists above elbows at top, full extension at the bottom.",
      "Supinate (turn out) the wrist as you curl for maximum bicep activation."
    ],
    contraindications: ["Bicep tendinopathy", "Wrist injury"]
  },
  {
    canonicalName: "EZ-Bar Curl",
    aliases: ["EZ Bar Bicep Curl", "Cambered Bar Curl"],
    movementPattern: "ISOLATION",
    primaryMuscle: "Biceps Brachii",
    secondaryMuscles: ["Brachialis", "Brachioradialis"],
    equipmentRequired: "BARBELL",
    skillLevel: "BEGINNER",
    instructions: [
      "Grasp an EZ-bar at the innermost grips (semi-supinated), elbows at sides.",
      "Curl the bar up to the front of the shoulders.",
      "Squeeze at the top, then lower under control.",
      "Maintain an upright torso throughout."
    ],
    coachingCues: [
      "EZ-bar is easier on the wrists — good if a straight bar causes discomfort.",
      "Full extension at the bottom.",
      "No body swing — strict movement."
    ],
    contraindications: ["Wrist injury (severe)"]
  },
  {
    canonicalName: "Dumbbell Bicep Curl",
    aliases: ["DB Curl", "Alternating Dumbbell Curl"],
    movementPattern: "ISOLATION",
    primaryMuscle: "Biceps Brachii",
    secondaryMuscles: ["Brachialis", "Brachioradialis"],
    equipmentRequired: "DUMBBELLS",
    skillLevel: "BEGINNER",
    instructions: [
      "Hold a dumbbell in each hand at arm's length, palms facing forward.",
      "Curl one dumbbell up to shoulder height, fully supinating at the top.",
      "Lower under control and curl the other arm.",
      "Alternate for the prescribed reps."
    ],
    coachingCues: [
      "Fully supinate (turn palm up) at the top of each rep.",
      "Keep the elbows pinned at the sides.",
      "Full extension at the bottom before curling the next rep."
    ],
    contraindications: ["Bicep tendinopathy"]
  },
  {
    canonicalName: "Hammer Curl",
    aliases: ["Neutral Grip Curl", "Dumbbell Hammer Curl"],
    movementPattern: "ISOLATION",
    primaryMuscle: "Brachioradialis",
    secondaryMuscles: ["Brachialis", "Biceps Brachii"],
    equipmentRequired: "DUMBBELLS",
    skillLevel: "BEGINNER",
    instructions: [
      "Hold dumbbells at the sides with palms facing each other (neutral grip).",
      "Curl both dumbbells up without rotating the wrists.",
      "Squeeze at the top.",
      "Lower under control."
    ],
    coachingCues: [
      "Thumbs point up throughout the entire range.",
      "Neutral grip emphasizes the brachialis and brachioradialis.",
      "Full range: full extension to shoulder height."
    ],
    contraindications: ["Wrist injury"]
  },
  {
    canonicalName: "Incline Dumbbell Curl",
    aliases: ["Incline Curl", "Stretch Curl"],
    movementPattern: "ISOLATION",
    primaryMuscle: "Biceps Brachii (Long Head)",
    secondaryMuscles: ["Brachialis", "Brachioradialis"],
    equipmentRequired: "DUMBBELLS",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Sit on a bench inclined to 45–60° and hold a dumbbell in each hand, arms hanging straight.",
      "Curl both dumbbells up without letting the elbows swing forward.",
      "Squeeze at the top, then lower under control to full extension.",
      "The incline provides a greater stretch on the long head of the bicep."
    ],
    coachingCues: [
      "Let the arms hang fully — do not let them creep forward.",
      "Full supination at the top.",
      "Feel the long head stretch at the bottom."
    ],
    contraindications: ["Bicipital tendinopathy"]
  },
  {
    canonicalName: "Concentration Curl",
    aliases: ["Seated Concentration Curl"],
    movementPattern: "ISOLATION",
    primaryMuscle: "Biceps Brachii",
    secondaryMuscles: ["Brachialis"],
    equipmentRequired: "DUMBBELLS",
    skillLevel: "BEGINNER",
    instructions: [
      "Sit on a bench with legs apart and rest the working arm's elbow against the inner thigh.",
      "Curl the dumbbell upward, fully supinating the wrist.",
      "Squeeze at full contraction.",
      "Lower under control."
    ],
    coachingCues: [
      "The braced elbow eliminates cheating — strict curl.",
      "Full supination at the top maximizes the peak.",
      "Move only at the elbow — the shoulder is locked."
    ],
    contraindications: ["Elbow injury", "Wrist injury"]
  },
  {
    canonicalName: "Preacher Curl",
    aliases: ["Scott Curl", "EZ-Bar Preacher Curl"],
    movementPattern: "ISOLATION",
    primaryMuscle: "Biceps Brachii (Short Head)",
    secondaryMuscles: ["Brachialis", "Brachioradialis"],
    equipmentRequired: "BARBELL",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Sit at a preacher bench; rest the upper arms on the angled pad.",
      "Hold an EZ-bar with a supinated or semi-supinated grip.",
      "Curl the bar up to full contraction.",
      "Lower under control — do not fully lock out to protect the elbow."
    ],
    coachingCues: [
      "The pad locks the arms in place — no cheating possible.",
      "Stop just short of full extension — keep tension on the bicep.",
      "Feel the short head of the bicep contract at the top."
    ],
    contraindications: ["Distal bicep tendinopathy", "Elbow injury"]
  },
  {
    canonicalName: "Cable Bicep Curl",
    aliases: ["Straight Bar Cable Curl", "Low Pulley Curl"],
    movementPattern: "ISOLATION",
    primaryMuscle: "Biceps Brachii",
    secondaryMuscles: ["Brachialis", "Brachioradialis"],
    equipmentRequired: "CABLES",
    skillLevel: "BEGINNER",
    instructions: [
      "Attach a straight bar or EZ attachment to the low pulley.",
      "Stand facing the cable and curl the bar to shoulder height.",
      "Squeeze at the top, then lower under control against cable tension.",
      "Keep elbows at the sides throughout."
    ],
    coachingCues: [
      "Cable provides constant tension throughout — feel the bicep work the whole range.",
      "No body swing.",
      "Full extension at the bottom."
    ],
    contraindications: ["Bicep tendinopathy"]
  },
  {
    canonicalName: "Spider Curl",
    aliases: ["Incline Bench Spider Curl", "Prone Curl"],
    movementPattern: "ISOLATION",
    primaryMuscle: "Biceps Brachii",
    secondaryMuscles: ["Brachialis"],
    equipmentRequired: "DUMBBELLS",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Set an incline bench to 45° and lie chest-down with arms hanging.",
      "Curl both dumbbells up against gravity with strict elbow position.",
      "Squeeze at full contraction.",
      "Lower under full control."
    ],
    coachingCues: [
      "Gravity assists the stretch — the bottom position is a true full stretch.",
      "Elbows stationary — no swinging.",
      "High peak contraction at the top."
    ],
    contraindications: ["Bicipital tendinopathy"]
  },
  {
    canonicalName: "Tricep Rope Pushdown",
    aliases: ["Cable Rope Tricep Pushdown", "Rope Pressdown"],
    movementPattern: "ISOLATION",
    primaryMuscle: "Triceps Brachii",
    secondaryMuscles: [],
    equipmentRequired: "CABLES",
    skillLevel: "BEGINNER",
    instructions: [
      "Attach a rope to a high pulley and grasp the ends with palms facing each other.",
      "Keep elbows pinned at the sides and push the rope downward.",
      "Flare the ends of the rope outward at the bottom.",
      "Return under control."
    ],
    coachingCues: [
      "Flaring the rope at the bottom maximizes lateral head contraction.",
      "Elbows stay at the sides — do not let them float up.",
      "Full extension at the bottom; controlled return."
    ],
    contraindications: ["Elbow tendinopathy"]
  },
  {
    canonicalName: "Overhead Tricep Extension",
    aliases: ["Dumbbell Skull Crusher Overhead", "French Press"],
    movementPattern: "ISOLATION",
    primaryMuscle: "Triceps Brachii (Long Head)",
    secondaryMuscles: [],
    equipmentRequired: "DUMBBELLS",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Hold a dumbbell with both hands and extend it overhead.",
      "Lower the dumbbell behind the head by bending at the elbows.",
      "Extend back to the top, squeezing the triceps.",
      "Keep the elbows in and upper arms stationary."
    ],
    coachingCues: [
      "The overhead position stretches the long head — the most voluminous tricep head.",
      "Elbows point forward — do not flare to the sides.",
      "Full stretch at the bottom; full extension at the top."
    ],
    contraindications: ["Elbow tendinopathy", "Shoulder impingement"]
  },
  {
    canonicalName: "Skull Crusher",
    aliases: ["Lying Tricep Extension", "EZ Bar Skull Crusher"],
    movementPattern: "ISOLATION",
    primaryMuscle: "Triceps Brachii",
    secondaryMuscles: [],
    equipmentRequired: "BARBELL",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Lie on a flat bench holding an EZ-bar or barbell above the chest.",
      "Keeping elbows pointing up, lower the bar toward the forehead.",
      "Extend the elbows to return the bar to the start.",
      "Do not let the elbows flare wide."
    ],
    coachingCues: [
      "Elbows stationary — only the forearm moves.",
      "Lower to the forehead or just past it for maximum range.",
      "Have a spotter when going heavy."
    ],
    contraindications: ["Elbow tendinopathy", "Shoulder instability (fully extended arms overhead)"]
  },
  {
    canonicalName: "Tricep Dip",
    aliases: ["Bench Dip", "Chair Dip"],
    movementPattern: "ISOLATION",
    primaryMuscle: "Triceps Brachii",
    secondaryMuscles: ["Anterior Deltoid", "Pectoralis Major"],
    equipmentRequired: "BODYWEIGHT",
    skillLevel: "BEGINNER",
    instructions: [
      "Place hands on a bench behind you, fingers forward, with legs extended.",
      "Lower the hips by bending the elbows to 90°.",
      "Press through the palms to return to the start.",
      "Keep the body close to the bench."
    ],
    coachingCues: [
      "The more the torso stays upright, the more tricep emphasis.",
      "Do not let the shoulders shrug up.",
      "Add weight on the lap to progress."
    ],
    contraindications: ["AC joint injury", "Wrist pain", "Shoulder impingement"]
  },
  {
    canonicalName: "Kickback",
    aliases: ["Dumbbell Tricep Kickback", "Cable Kickback"],
    movementPattern: "ISOLATION",
    primaryMuscle: "Triceps Brachii (Lateral Head)",
    secondaryMuscles: [],
    equipmentRequired: "DUMBBELLS",
    skillLevel: "BEGINNER",
    instructions: [
      "Hinge forward at the hip; bring the working upper arm parallel to the torso.",
      "Hold a dumbbell with the elbow bent to 90°.",
      "Extend the elbow fully by pressing the forearm back.",
      "Return under control."
    ],
    coachingCues: [
      "Upper arm must stay parallel to the torso throughout.",
      "Full extension at the back — squeeze the tricep.",
      "Light weight, full range — do not swing."
    ],
    contraindications: ["Elbow tendinopathy", "Lumbar disc herniation (hinge position)"]
  },
  {
    canonicalName: "Standing Calf Raise",
    aliases: ["Gastrocnemius Raise", "Machine Calf Raise"],
    movementPattern: "ISOLATION",
    primaryMuscle: "Gastrocnemius",
    secondaryMuscles: ["Soleus"],
    equipmentRequired: "MACHINES",
    skillLevel: "BEGINNER",
    instructions: [
      "Stand on the calf raise machine with the pad on your shoulders and balls of feet on the edge.",
      "Rise up on the toes as high as possible.",
      "Hold briefly at the top.",
      "Lower heels below the platform for a full stretch."
    ],
    coachingCues: [
      "Full range: maximum plantarflexion to maximum dorsiflexion.",
      "Pause at the top and bottom.",
      "Straight legs emphasize the gastrocnemius."
    ],
    contraindications: ["Achilles tendinopathy", "Ankle sprain (acute)"]
  },
  {
    canonicalName: "Seated Calf Raise",
    aliases: ["Seated Soleus Raise"],
    movementPattern: "ISOLATION",
    primaryMuscle: "Soleus",
    secondaryMuscles: ["Gastrocnemius"],
    equipmentRequired: "MACHINES",
    skillLevel: "BEGINNER",
    instructions: [
      "Sit on a seated calf raise machine with knees at 90° and balls of feet on the platform.",
      "Place the pad on the knees and release the safety.",
      "Rise up as high as possible, then lower for a full stretch.",
      "Bent-knee position targets the soleus more than the gastrocnemius."
    ],
    coachingCues: [
      "Seated (knee bent) = soleus dominant.",
      "Full range every rep — do not shortcut the stretch.",
      "Slow eccentric for hypertrophy."
    ],
    contraindications: ["Achilles tendinopathy"]
  },
  {
    canonicalName: "Single-Leg Calf Raise",
    aliases: ["1-Leg Calf Raise", "Unilateral Calf Raise"],
    movementPattern: "ISOLATION",
    primaryMuscle: "Gastrocnemius",
    secondaryMuscles: ["Soleus"],
    equipmentRequired: "BODYWEIGHT",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Stand on one foot on the edge of a step or platform.",
      "Hold a wall or rail for balance.",
      "Rise up onto the ball of the foot as high as possible.",
      "Lower the heel below the step for a full stretch."
    ],
    coachingCues: [
      "Full range is non-negotiable — depth and height both matter.",
      "Add a dumbbell in the same-side hand to progress.",
      "Slow and controlled — not a quick bounce."
    ],
    contraindications: ["Achilles tendinopathy", "Ankle instability"]
  },
  {
    canonicalName: "Lying Leg Curl",
    aliases: ["Prone Hamstring Curl", "Lying Ham Curl"],
    movementPattern: "ISOLATION",
    primaryMuscle: "Hamstrings",
    secondaryMuscles: ["Gastrocnemius", "Popliteus"],
    equipmentRequired: "MACHINES",
    skillLevel: "BEGINNER",
    instructions: [
      "Lie face down on the leg curl machine, with the pad just above the heels.",
      "Curl the legs up toward the glutes.",
      "Squeeze the hamstrings at the top.",
      "Lower under control to full extension."
    ],
    coachingCues: [
      "Hips stay on the pad — do not arch the lower back as the legs rise.",
      "Full extension at the bottom — do not shortcut the range.",
      "Squeeze hard at peak contraction."
    ],
    contraindications: ["Hamstring tear (acute)", "Knee ligament injury"]
  },
  {
    canonicalName: "Seated Leg Curl",
    aliases: ["Seated Hamstring Curl"],
    movementPattern: "ISOLATION",
    primaryMuscle: "Hamstrings",
    secondaryMuscles: ["Gastrocnemius"],
    equipmentRequired: "MACHINES",
    skillLevel: "BEGINNER",
    instructions: [
      "Sit in the leg curl machine with the pad on the lower leg, just above the ankle.",
      "Adjust the hip pad to fully support the thigh.",
      "Curl the legs downward under the seat.",
      "Return under control."
    ],
    coachingCues: [
      "Seated hip flexion pre-stretches the hamstrings for a greater ROM.",
      "Full range: maximum knee extension to maximum flexion.",
      "No momentum — controlled throughout."
    ],
    contraindications: ["Proximal hamstring tendinopathy", "Knee ligament injury"]
  },
  {
    canonicalName: "Nordic Leg Curl (Machine)",
    aliases: ["Machine Nordic Curl", "Leg Curl Eccentrics"],
    movementPattern: "ISOLATION",
    primaryMuscle: "Hamstrings",
    secondaryMuscles: ["Gluteus Maximus", "Gastrocnemius"],
    equipmentRequired: "MACHINES",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Use a lying leg curl machine with a focus on the eccentric (lowering) phase.",
      "Curl up, then lower the weight as slowly as possible (5–10 seconds).",
      "Use both legs to curl up, then one to lower for a unilateral eccentric.",
      "Repeat for prescribed reps."
    ],
    coachingCues: [
      "The slow eccentric is the stimulus — do not rush the lowering.",
      "Full extension at the bottom for maximum hamstring length under load.",
      "Use this method for hamstring injury prevention and strength."
    ],
    contraindications: ["Hamstring tear (acute)"]
  },
  {
    canonicalName: "Leg Press Calf Raise",
    aliases: ["Sled Calf Raise", "Machine Calf Press"],
    movementPattern: "ISOLATION",
    primaryMuscle: "Gastrocnemius",
    secondaryMuscles: ["Soleus"],
    equipmentRequired: "MACHINES",
    skillLevel: "BEGINNER",
    instructions: [
      "Load a leg press machine and push the sled to the top.",
      "Place only the balls of the feet on the bottom edge of the platform.",
      "Extend the ankles to push the sled away.",
      "Lower by dorsiflexing the ankles for a full stretch."
    ],
    coachingCues: [
      "Full range: maximum plantarflexion to dorsiflexion.",
      "Do not let the knees bend — keep them straight.",
      "Slow and controlled; feel the full calf stretch at the bottom."
    ],
    contraindications: ["Achilles tendinopathy", "Knee instability"]
  },
  {
    canonicalName: "Wrist Curl",
    aliases: ["Barbell Wrist Curl", "Forearm Curl"],
    movementPattern: "ISOLATION",
    primaryMuscle: "Wrist Flexors",
    secondaryMuscles: ["Pronator Teres"],
    equipmentRequired: "BARBELL",
    skillLevel: "BEGINNER",
    instructions: [
      "Sit on a bench and rest forearms on the thighs, wrists just past the knees.",
      "Hold a barbell with an underhand grip.",
      "Let the wrists drop and then curl the bar up by flexing the wrists.",
      "Lower under control."
    ],
    coachingCues: [
      "Forearms stay on the thighs — only the wrist moves.",
      "Full range: maximum wrist extension to maximum flexion.",
      "Light loads — these are small muscles."
    ],
    contraindications: ["Carpal tunnel syndrome", "Wrist injury", "Medial epicondylitis"]
  },
  {
    canonicalName: "Reverse Wrist Curl",
    aliases: ["Wrist Extension", "Forearm Extensor Curl"],
    movementPattern: "ISOLATION",
    primaryMuscle: "Wrist Extensors",
    secondaryMuscles: [],
    equipmentRequired: "BARBELL",
    skillLevel: "BEGINNER",
    instructions: [
      "Sit and rest forearms on the thighs; grasp a barbell with an overhand grip.",
      "Let the wrists flex downward, then extend them upward.",
      "Full range of wrist extension.",
      "Lower under control."
    ],
    coachingCues: [
      "Forearms stay stationary — isolated wrist extension.",
      "Important for elbow health — balances wrist flexor work.",
      "Light weight, high reps."
    ],
    contraindications: ["Wrist injury", "Lateral epicondylitis (severe)"]
  },
  {
    canonicalName: "Machine Leg Extension",
    aliases: ["Quad Extension Machine", "Seated Leg Extension"],
    movementPattern: "ISOLATION",
    primaryMuscle: "Quadriceps",
    secondaryMuscles: [],
    equipmentRequired: "MACHINES",
    skillLevel: "BEGINNER",
    instructions: [
      "Sit in the leg extension machine with the pad on the lower shin.",
      "Extend the legs until they are almost straight.",
      "Squeeze the quads at full extension.",
      "Lower slowly."
    ],
    coachingCues: [
      "Full extension — but stop just short of snapping the knee straight.",
      "Slow eccentric: 3–4 seconds down.",
      "Adjust the range stop if the knee is uncomfortable."
    ],
    contraindications: ["ACL injury", "Patellar tendinopathy", "Knee arthroplasty"]
  },
  {
    canonicalName: "Terminal Knee Extension",
    aliases: ["TKE", "Banded TKE"],
    movementPattern: "ISOLATION",
    primaryMuscle: "Quadriceps (VMO)",
    secondaryMuscles: [],
    equipmentRequired: "RESISTANCE_BANDS",
    skillLevel: "BEGINNER",
    instructions: [
      "Loop a resistance band around a fixed point and step back with the band behind the knee.",
      "Stand with a slight knee bend against band tension.",
      "Extend the knee to full lockout, squeezing the VMO.",
      "Return to slight bend and repeat."
    ],
    coachingCues: [
      "Feel the inner quad (VMO) fire at the end of the range.",
      "Full knee extension — but no hyperextension.",
      "Used in knee rehab to strengthen the VMO without compressive load."
    ],
    contraindications: ["Acute knee injury (use with professional guidance)"]
  },
  {
    canonicalName: "Hip Abductor Machine",
    aliases: ["Seated Hip Abduction Machine", "Abductor Machine"],
    movementPattern: "ISOLATION",
    primaryMuscle: "Gluteus Medius",
    secondaryMuscles: ["Gluteus Minimus", "Tensor Fasciae Latae"],
    equipmentRequired: "MACHINES",
    skillLevel: "BEGINNER",
    instructions: [
      "Sit in the hip abductor machine with the pads on the outer thighs.",
      "Push both legs outward against the pads.",
      "Hold briefly at maximum abduction.",
      "Return slowly to the starting position."
    ],
    coachingCues: [
      "Controlled movement — do not snap the legs out.",
      "Squeeze the outer glutes at maximum abduction.",
      "Full range on every rep."
    ],
    contraindications: ["IT band syndrome", "Hip bursitis"]
  },
  {
    canonicalName: "Hip Adductor Machine",
    aliases: ["Seated Hip Adduction Machine", "Inner Thigh Machine"],
    movementPattern: "ISOLATION",
    primaryMuscle: "Hip Adductors",
    secondaryMuscles: ["Gracilis", "Pectineus"],
    equipmentRequired: "MACHINES",
    skillLevel: "BEGINNER",
    instructions: [
      "Sit in the adductor machine with pads on the inner thighs.",
      "Start with legs apart; squeeze legs together against the pads.",
      "Hold briefly at the closed position.",
      "Return slowly to the start."
    ],
    coachingCues: [
      "Think 'inner thigh squeeze' throughout the movement.",
      "Full adduction — bring the legs as close together as the machine allows.",
      "Slow eccentric return."
    ],
    contraindications: ["Groin strain", "Hip adductor tear"]
  },
  {
    canonicalName: "Neck Flexion",
    aliases: ["Chin Tuck", "Neck Curl"],
    movementPattern: "ISOLATION",
    primaryMuscle: "Sternocleidomastoid",
    secondaryMuscles: ["Deep Cervical Flexors"],
    equipmentRequired: "BODYWEIGHT",
    skillLevel: "BEGINNER",
    instructions: [
      "Lie on your back with a folded towel under the head.",
      "Tuck the chin toward the chest, lifting the head just off the towel.",
      "Hold for 2–3 seconds.",
      "Lower under control."
    ],
    coachingCues: [
      "Think 'chin tuck, not head jerk' — small, controlled movement.",
      "No pain — this should feel like gentle tension only.",
      "Great for cervical stability and posture."
    ],
    contraindications: ["Cervical disc herniation", "Acute neck injury"]
  },
  {
    canonicalName: "Neck Extension",
    aliases: ["Prone Neck Raise", "Head Raise"],
    movementPattern: "ISOLATION",
    primaryMuscle: "Trapezius (Upper)", 
    secondaryMuscles: ["Semispinalis Capitis", "Splenius Capitis"],
    equipmentRequired: "BODYWEIGHT",
    skillLevel: "BEGINNER",
    instructions: [
      "Lie face down on a bench with the head hanging off the edge.",
      "Slowly lower the head forward, then extend back to neutral.",
      "Or use a neck harness with a weight for resistance.",
      "Control the movement throughout."
    ],
    coachingCues: [
      "No pain — if you feel sharp pain, stop immediately.",
      "Slow and controlled — this is not a range-of-motion or strength competition.",
      "Build up gradually — the neck muscles respond well to consistent, gentle loading."
    ],
    contraindications: ["Cervical disc herniation", "Acute neck injury", "Cervical stenosis"]
  },
  {
    canonicalName: "Reverse Fly Machine",
    aliases: ["Machine Rear Delt", "Seated Rear Delt Machine"],
    movementPattern: "ISOLATION",
    primaryMuscle: "Deltoid (Posterior)",
    secondaryMuscles: ["Rhomboids", "Middle Trapezius"],
    equipmentRequired: "MACHINES",
    skillLevel: "BEGINNER",
    instructions: [
      "Adjust the machine; sit facing the pad with arms extended to the handles.",
      "Press handles outward and back in an arc.",
      "Squeeze the rear delts and rhomboids at full abduction.",
      "Return under control."
    ],
    coachingCues: [
      "Lead with the elbows — not the hands.",
      "Squeeze the shoulder blades together at the end of the range.",
      "Full range every rep."
    ],
    contraindications: ["Shoulder impingement"]
  },
  {
    canonicalName: "Forearm Pronation/Supination",
    aliases: ["Rotational Dumbbell", "Wrist Rotation"],
    movementPattern: "ISOLATION",
    primaryMuscle: "Pronator Teres",
    secondaryMuscles: ["Supinator", "Brachioradialis"],
    equipmentRequired: "DUMBBELLS",
    skillLevel: "BEGINNER",
    instructions: [
      "Sit with the forearm resting on the thigh; hold a light dumbbell at one end vertically.",
      "Rotate the forearm to fully pronate (palm down) then fully supinate (palm up).",
      "Move through the complete range of motion slowly.",
      "Complete all reps before switching arms."
    ],
    coachingCues: [
      "The dumbbell acts as a moment arm — even a light weight is challenging.",
      "Full range: thumb fully in and thumb fully out.",
      "Great for elbow health and forearm development."
    ],
    contraindications: ["Lateral or medial epicondylitis (acute)"]
  },

  // ─────────────────────────────────────────────
  // CARRY  (10)
  // ─────────────────────────────────────────────
  {
    canonicalName: "Farmer's Carry",
    aliases: ["Farmer Walk", "Loaded Carry"],
    movementPattern: "CARRY",
    primaryMuscle: "Forearm Flexors",
    secondaryMuscles: ["Upper Trapezius", "Core", "Gluteus Maximus", "Quadriceps"],
    equipmentRequired: "DUMBBELLS",
    skillLevel: "BEGINNER",
    instructions: [
      "Pick up a heavy dumbbell or kettlebell in each hand.",
      "Stand tall with shoulders back and core braced.",
      "Walk for the prescribed distance with controlled, even steps.",
      "Set the weights down with a hip hinge."
    ],
    coachingCues: [
      "Think 'tall and proud' — no lateral lean or upper trap shrug.",
      "Quick, controlled steps — not a shuffle.",
      "Grip the implements as hard as possible to train grip strength."
    ],
    contraindications: ["Lumbar disc herniation (heavy loads)"]
  },
  {
    canonicalName: "Waiter's Carry",
    aliases: ["Overhead Carry", "Single-Arm Overhead Walk"],
    movementPattern: "CARRY",
    primaryMuscle: "Deltoid",
    secondaryMuscles: ["Rotator Cuff", "Core", "Upper Trapezius"],
    equipmentRequired: "DUMBBELLS",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Press a dumbbell or kettlebell overhead in one hand to lockout.",
      "Pack the shoulder (depress and externally rotate).",
      "Walk for the prescribed distance, keeping the bell stable overhead.",
      "Switch arms and repeat."
    ],
    coachingCues: [
      "Keep the arm perfectly vertical — ear between the bicep and forearm.",
      "Resist the urge to lean toward the weight.",
      "Scan for people around you — safety first."
    ],
    contraindications: ["Shoulder instability", "Rotator cuff tear", "Wrist injury"]
  },
  {
    canonicalName: "Front Rack Carry",
    aliases: ["Rack Position Walk", "Kettlebell Rack Walk"],
    movementPattern: "CARRY",
    primaryMuscle: "Core",
    secondaryMuscles: ["Anterior Deltoid", "Biceps Brachii", "Upper Trapezius"],
    equipmentRequired: "KETTLEBELL",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Clean one or two kettlebells to the rack position (bell on forearm, elbow tucked).",
      "Brace the core hard against the anterior load.",
      "Walk for the prescribed distance with a tall, upright posture.",
      "Set down with a controlled reverse clean."
    ],
    coachingCues: [
      "The rack challenges anti-flexion — do not lean forward.",
      "Elbows tucked, wrists straight.",
      "Walk tall — imagine a string pulling the top of your head to the ceiling."
    ],
    contraindications: ["Wrist injury", "Elbow injury"]
  },
  {
    canonicalName: "Bear Hug Carry",
    aliases: ["Sandbag Hug Carry", "Zercher Sandbag Walk"],
    movementPattern: "CARRY",
    primaryMuscle: "Core",
    secondaryMuscles: ["Biceps Brachii", "Erector Spinae", "Upper Trapezius"],
    equipmentRequired: "FULL_GYM",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Pick up a heavy sandbag or atlas stone and hug it to the chest.",
      "Arms wrap under and around the implement.",
      "Walk for the prescribed distance, maintaining an upright torso.",
      "Set down safely by squatting and placing the sandbag on the floor."
    ],
    coachingCues: [
      "Squeeze the sandbag with the arms to prevent slipping.",
      "Brace the core hard — the mass is anterior and unstable.",
      "Short, deliberate steps for control."
    ],
    contraindications: ["Lumbar disc herniation", "Bicep tendinopathy"]
  },
  {
    canonicalName: "Trap Bar Farmer Carry",
    aliases: ["Hex Bar Carry", "Loaded Hex Bar Walk"],
    movementPattern: "CARRY",
    primaryMuscle: "Forearm Flexors",
    secondaryMuscles: ["Upper Trapezius", "Core", "Quadriceps"],
    equipmentRequired: "BARBELL",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Load a trap/hex bar and step inside.",
      "Deadlift the bar using the high or low handles.",
      "Walk for the prescribed distance.",
      "Set down with control."
    ],
    coachingCues: [
      "The neutral grip is easier on the wrists than a straight bar farmer carry.",
      "Stand tall — do not let the weight pull you forward.",
      "Quick steps — keep the momentum going."
    ],
    contraindications: ["Lumbar disc herniation (heavy loads)"]
  },
  {
    canonicalName: "Yoke Carry",
    aliases: ["Yoke Walk", "Yoke Frame Walk"],
    movementPattern: "CARRY",
    primaryMuscle: "Upper Trapezius",
    secondaryMuscles: ["Core", "Quadriceps", "Gluteus Maximus", "Erector Spinae"],
    equipmentRequired: "FULL_GYM",
    skillLevel: "ADVANCED",
    instructions: [
      "Get under the yoke frame, positioning the pad across the upper traps.",
      "Stand with the full load and brace the core.",
      "Walk as fast as possible for the prescribed distance.",
      "Set down by squatting under the yoke crossbar."
    ],
    coachingCues: [
      "Quick steps — slowing down makes the yoke harder to control.",
      "Eyes forward, not down.",
      "Full core brace; squeeze the glutes with every step."
    ],
    contraindications: ["Lumbar disc herniation", "Cervical spine pathology", "Knee injury"]
  },
  {
    canonicalName: "Zercher Carry",
    aliases: ["Zercher Walk"],
    movementPattern: "CARRY",
    primaryMuscle: "Core",
    secondaryMuscles: ["Biceps Brachii", "Erector Spinae", "Upper Trapezius"],
    equipmentRequired: "BARBELL",
    skillLevel: "ADVANCED",
    instructions: [
      "Hold a barbell in the crook of the elbows (Zercher position).",
      "Stand tall and brace the core against the anterior load.",
      "Walk for the prescribed distance.",
      "Return the bar to a rack or set it on safety pins."
    ],
    coachingCues: [
      "The anterior position aggressively challenges anti-flexion.",
      "Keep elbows high to prevent the bar from sliding down.",
      "Walk with intention — deliberate, controlled steps."
    ],
    contraindications: ["Elbow injury", "Lumbar disc herniation"]
  },
  {
    canonicalName: "Overhead Barbell Carry",
    aliases: ["Barbell Overhead Walk", "Overhead Loaded Walk"],
    movementPattern: "CARRY",
    primaryMuscle: "Deltoid",
    secondaryMuscles: ["Core", "Upper Trapezius", "Rotator Cuff", "Triceps Brachii"],
    equipmentRequired: "BARBELL",
    skillLevel: "ADVANCED",
    instructions: [
      "Press a barbell overhead to full lockout.",
      "Pack both shoulders and brace the core.",
      "Walk for the prescribed distance, maintaining the locked-out position.",
      "Lower under control when finished."
    ],
    coachingCues: [
      "Full overhead lockout — arms straight, shoulder packed.",
      "Look forward, not at the bar.",
      "Wider stance = more stable base; use it if needed."
    ],
    contraindications: ["Shoulder instability", "Rotator cuff tear", "Cervical spine pathology"]
  },
  {
    canonicalName: "Bucket Carry",
    aliases: ["Handle Bucket Walk", "Loaded Bucket Walk"],
    movementPattern: "CARRY",
    primaryMuscle: "Forearm Flexors",
    secondaryMuscles: ["Upper Trapezius", "Core"],
    equipmentRequired: "FULL_GYM",
    skillLevel: "BEGINNER",
    instructions: [
      "Fill buckets with sand or use weighted buckets with handles.",
      "Carry one in each hand at the sides.",
      "Walk for the prescribed distance, maintaining an upright posture.",
      "Set down and rest before the next set."
    ],
    coachingCues: [
      "Bucket handles provide a unique grip challenge.",
      "Keep the shoulders level — no lateral lean.",
      "Great for general fitness, rehab, and grip training."
    ],
    contraindications: ["Wrist injury", "Shoulder impingement"]
  },
  {
    canonicalName: "Single-Arm Overhead Kettlebell Carry",
    aliases: ["KB Overhead Walk", "One-Arm Overhead Carry"],
    movementPattern: "CARRY",
    primaryMuscle: "Rotator Cuff",
    secondaryMuscles: ["Deltoid", "Core", "Upper Trapezius"],
    equipmentRequired: "KETTLEBELL",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Press a kettlebell overhead in one hand to full lockout.",
      "Walk for the prescribed distance, keeping the arm vertical and packed.",
      "Switch hands and repeat.",
      "Move at a moderate pace — control is the priority."
    ],
    coachingCues: [
      "Eye contact with the bell at all times.",
      "Resist the lateral lean from the offset load.",
      "Shoulder packed — do not let the shoulder shrug."
    ],
    contraindications: ["Shoulder instability", "Rotator cuff tear", "Wrist injury"]
  },

  // ─────────────────────────────────────────────
  // CARDIO / PLYOMETRIC — SQUAT or CORE pattern  (10)
  // ─────────────────────────────────────────────
  {
    canonicalName: "Box Jump",
    aliases: ["Plyo Box Jump", "Vertical Box Jump"],
    movementPattern: "SQUAT",
    primaryMuscle: "Quadriceps",
    secondaryMuscles: ["Gluteus Maximus", "Hamstrings", "Calves", "Core"],
    equipmentRequired: "FULL_GYM",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Stand in front of a sturdy plyo box, feet shoulder-width apart.",
      "Drop into a quarter squat and explode upward, swinging the arms for momentum.",
      "Land softly on top of the box with both feet, absorbing through hips and knees.",
      "Step or jump down and reset before the next rep."
    ],
    coachingCues: [
      "Soft landing — absorb through the hips, knees, and ankles.",
      "Use arm swing to maximize jump height.",
      "Step down rather than jump down to reduce landing impact."
    ],
    contraindications: ["Patellar tendinopathy", "ACL injury", "Ankle sprain", "Knee arthroplasty"]
  },
  {
    canonicalName: "Broad Jump",
    aliases: ["Horizontal Jump", "Standing Long Jump"],
    movementPattern: "SQUAT",
    primaryMuscle: "Quadriceps",
    secondaryMuscles: ["Gluteus Maximus", "Hamstrings", "Calves"],
    equipmentRequired: "BODYWEIGHT",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Stand with feet hip-width apart; hinge back into a quarter squat.",
      "Swing the arms back and jump forward as far as possible.",
      "Land with both feet simultaneously, absorbing the force.",
      "Walk back and repeat."
    ],
    coachingCues: [
      "Maximize both height and horizontal distance.",
      "Aggressive arm swing drives jump distance.",
      "Soft landing — stick it and hold."
    ],
    contraindications: ["ACL injury", "Patellar tendinopathy", "Ankle sprain"]
  },
  {
    canonicalName: "Depth Jump",
    aliases: ["Shock Method Drop Jump", "Reactive Jump"],
    movementPattern: "SQUAT",
    primaryMuscle: "Quadriceps",
    secondaryMuscles: ["Gluteus Maximus", "Calves", "Hamstrings"],
    equipmentRequired: "FULL_GYM",
    skillLevel: "ADVANCED",
    instructions: [
      "Stand on a plyo box; step off (do not jump) and land with both feet.",
      "Immediately upon landing, jump as high as possible with minimal ground contact time.",
      "Think 'hot coals' — the ground contact is as brief as possible.",
      "Land softly and walk back to the box."
    ],
    coachingCues: [
      "The key is minimal ground contact — do not squat, just react.",
      "Arms drive up aggressively.",
      "Start with a low box height and progress gradually."
    ],
    contraindications: ["ACL injury", "Patellar tendinopathy", "Ankle sprain", "Knee arthroplasty"]
  },
  {
    canonicalName: "Lateral Box Jump",
    aliases: ["Side Box Jump", "Lateral Plyo Jump"],
    movementPattern: "SQUAT",
    primaryMuscle: "Gluteus Medius",
    secondaryMuscles: ["Quadriceps", "Gluteus Maximus", "Calves"],
    equipmentRequired: "FULL_GYM",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Stand to the side of a plyo box.",
      "Drop into a quarter squat and jump laterally onto the box.",
      "Land softly with both feet; hold the landing for a moment.",
      "Step down on the other side and repeat."
    ],
    coachingCues: [
      "Use the arms to assist the lateral push.",
      "Land quietly — absorb with both hips and knees.",
      "Drive off the inside leg to generate lateral power."
    ],
    contraindications: ["ACL injury", "Ankle sprain", "Knee arthroplasty"]
  },
  {
    canonicalName: "Tuck Jump",
    aliases: ["Knee-to-Chest Jump", "High Knee Jump"],
    movementPattern: "SQUAT",
    primaryMuscle: "Quadriceps",
    secondaryMuscles: ["Gluteus Maximus", "Hip Flexors", "Core", "Calves"],
    equipmentRequired: "BODYWEIGHT",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Stand with feet hip-width apart.",
      "Jump as high as possible, tucking the knees toward the chest at the top.",
      "Land softly and immediately spring into the next rep.",
      "Maintain a quick, rhythmic cadence."
    ],
    coachingCues: [
      "Drive the knees up — not just a jump, but a tuck.",
      "Land on the balls of the feet, absorbing softly.",
      "Keep the core engaged throughout."
    ],
    contraindications: ["Patellar tendinopathy", "ACL injury", "Ankle sprain"]
  },
  {
    canonicalName: "Burpee",
    aliases: ["Squat Thrust Burpee", "Full Burpee"],
    movementPattern: "CORE",
    primaryMuscle: "Quadriceps",
    secondaryMuscles: ["Gluteus Maximus", "Pectoralis Major", "Triceps Brachii", "Core", "Calves"],
    equipmentRequired: "BODYWEIGHT",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Stand, then drop into a squat and place hands on the floor.",
      "Jump or walk feet back to a push-up plank position.",
      "Perform a push-up, then jump feet back to squat position.",
      "Jump up explosively with arms overhead."
    ],
    coachingCues: [
      "Full push-up at the bottom — chest to floor.",
      "Explosive jump at the top — full hip extension.",
      "Maintain a consistent pace; quality over speed."
    ],
    contraindications: ["Wrist injury", "Shoulder instability", "ACL injury", "High blood pressure (high intensity)"]
  },
  {
    canonicalName: "Mountain Climber",
    aliases: ["Running Plank", "Plank Mountain Climber"],
    movementPattern: "CORE",
    primaryMuscle: "Core",
    secondaryMuscles: ["Hip Flexors", "Anterior Deltoid", "Quadriceps"],
    equipmentRequired: "BODYWEIGHT",
    skillLevel: "BEGINNER",
    instructions: [
      "Start in a push-up plank with hands under shoulders and body straight.",
      "Drive one knee toward the chest.",
      "Quickly alternate legs in a running motion.",
      "Keep the hips down and the core braced throughout."
    ],
    coachingCues: [
      "Hips level — do not raise them as you drive the knee in.",
      "Faster pace = more cardio; slower = more core focus.",
      "Full knee drive toward the chest on each rep."
    ],
    contraindications: ["Wrist injury", "Hip flexor strain", "Shoulder instability"]
  },
  {
    canonicalName: "Squat Jump",
    aliases: ["Plyo Squat", "Bodyweight Jump Squat"],
    movementPattern: "SQUAT",
    primaryMuscle: "Quadriceps",
    secondaryMuscles: ["Gluteus Maximus", "Hamstrings", "Calves", "Core"],
    equipmentRequired: "BODYWEIGHT",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Stand with feet shoulder-width apart.",
      "Drop into a parallel squat, then explode upward.",
      "Leave the ground and reach arms overhead.",
      "Land softly with bent knees and transition immediately into the next squat."
    ],
    coachingCues: [
      "Full squat depth before the jump — not a quarter squat.",
      "Soft landing — absorb through the whole lower body.",
      "Powerful arm drive amplifies jump height."
    ],
    contraindications: ["Patellar tendinopathy", "ACL injury", "Ankle sprain"]
  },
  {
    canonicalName: "Lateral Bound",
    aliases: ["Skater Jump", "Side-to-Side Bound"],
    movementPattern: "SQUAT",
    primaryMuscle: "Gluteus Medius",
    secondaryMuscles: ["Quadriceps", "Gluteus Maximus", "Adductors", "Calves"],
    equipmentRequired: "BODYWEIGHT",
    skillLevel: "INTERMEDIATE",
    instructions: [
      "Stand on the right foot with a slight knee bend.",
      "Push off the right foot laterally, bounding to the left and landing on the left foot.",
      "Hold the landing for a moment, then bound back to the right.",
      "Mimic a speed skater's movement pattern."
    ],
    coachingCues: [
      "Drive off the outside foot — single-leg power.",
      "Land on a soft, slightly bent knee.",
      "Reach the opposite arm toward the landing foot for balance."
    ],
    contraindications: ["ACL injury", "Ankle sprain", "Groin strain"]
  },
  {
    canonicalName: "Plyo Push-Up to Stand",
    aliases: ["Explosive Push-Up Burpee", "Ground-to-Stand Plyometric"],
    movementPattern: "CORE",
    primaryMuscle: "Pectoralis Major",
    secondaryMuscles: ["Triceps Brachii", "Anterior Deltoid", "Core", "Quadriceps"],
    equipmentRequired: "BODYWEIGHT",
    skillLevel: "ADVANCED",
    instructions: [
      "Start in a push-up position.",
      "Perform an explosive push-up and push hard enough to get the hands off the ground.",
      "Land on the hands, then immediately jump the feet forward into a squat position.",
      "Stand and jump, then return to push-up position."
    ],
    coachingCues: [
      "Explosive push sets up the subsequent movements.",
      "Quick transitions — minimize ground time.",
      "Full hip extension on the jump at the top."
    ],
    contraindications: ["Wrist injury", "Shoulder instability", "Knee injury", "Patellar tendinopathy"]
  }
];
