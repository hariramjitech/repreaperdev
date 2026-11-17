/**
 * Curated Exercise Seed Dataset for RepReaper
 * Comprehensive anatomical strength and conditioning movements.
 */

const exercisesData = [
  {
    "canonicalName": "Barbell Back Squat",
    "aliases": [
      "Back Squat",
      "High Bar Squat",
      "Barbell Squat"
    ],
    "movementPattern": "SQUAT",
    "primaryMuscle": "Quadriceps",
    "secondaryMuscles": [
      "Gluteus Maximus",
      "Erector Spinae",
      "Adductors"
    ],
    "equipmentRequired": "BARBELL",
    "skillLevel": "INTERMEDIATE",
    "instructions": [
      "Rest the barbell across upper trapezius with hands gripping outside shoulders.",
      "Set feet shoulder-width apart with toes flared 15-30 degrees outward.",
      "Brace core with 360-degree intra-abdominal pressure.",
      "Descend by breaking at hips and knees simultaneously until hip crease passes below knees.",
      "Drive through mid-foot to stand up explosively keeping chest proud."
    ],
    "coachingCues": [
      "Knees track over pinky toes",
      "Brace 360 degrees",
      "Drive floor away through midfoot"
    ],
    "contraindications": [
      "Acute knee inflammation",
      "Severe lumbar disc herniation"
    ]
  },
  {
    "canonicalName": "Low Bar Back Squat",
    "aliases": [
      "Powerlifting Squat",
      "Low Bar Squat"
    ],
    "movementPattern": "SQUAT",
    "primaryMuscle": "Quadriceps",
    "secondaryMuscles": [
      "Gluteus Maximus",
      "Hamstrings",
      "Erector Spinae",
      "Adductors"
    ],
    "equipmentRequired": "BARBELL",
    "skillLevel": "ADVANCED",
    "instructions": [
      "Rest the barbell across posterior deltoids beneath spine of scapula.",
      "Take a slightly wider stance and hinge hips backward with intentional forward torso angle.",
      "Descend to parallel depth utilizing maximum posterior chain tension.",
      "Drive hips up and forward out of the hole."
    ],
    "coachingCues": [
      "Pack lats tight",
      "Drive hips through",
      "Maintain rigid spine angle"
    ],
    "contraindications": [
      "Shoulder internal rotation pain",
      "Severe lower back spasms"
    ]
  },
  {
    "canonicalName": "Front Squat",
    "aliases": [
      "Barbell Front Squat",
      "Clean Grip Squat"
    ],
    "movementPattern": "SQUAT",
    "primaryMuscle": "Quadriceps",
    "secondaryMuscles": [
      "Core",
      "Upper Back",
      "Gluteus Maximus"
    ],
    "equipmentRequired": "BARBELL",
    "skillLevel": "ADVANCED",
    "instructions": [
      "Rack barbell across front deltoids with clean grip or cross-arm grip.",
      "Keep elbows high pointing straight forward throughout.",
      "Descend vertically with an upright torso until hips reach depth.",
      "Drive out of the hole without letting elbows drop."
    ],
    "coachingCues": [
      "Elbows high to the sky",
      "Torso like a pillar",
      "Vertical descent"
    ],
    "contraindications": [
      "Severe wrist impingement",
      "Thoracic kyphosis without mobility"
    ]
  },
  {
    "canonicalName": "Goblet Squat",
    "aliases": [
      "Dumbbell Goblet Squat",
      "Kettlebell Goblet Squat"
    ],
    "movementPattern": "SQUAT",
    "primaryMuscle": "Quadriceps",
    "secondaryMuscles": [
      "Gluteus Maximus",
      "Core",
      "Biceps"
    ],
    "equipmentRequired": "DUMBBELLS",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Hold a dumbbell or kettlebell vertically against your chest under the chin.",
      "Position feet shoulder-width with toes slightly turned out.",
      "Squat down between your knees, keeping torso upright.",
      "Stand back up squeezing glutes at the top."
    ],
    "coachingCues": [
      "Pry hips open with elbows at bottom",
      "Keep bell glued to sternum"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Bulgarian Split Squat",
    "aliases": [
      "Rear Foot Elevated Split Squat",
      "RFESS"
    ],
    "movementPattern": "SQUAT",
    "primaryMuscle": "Quadriceps",
    "secondaryMuscles": [
      "Gluteus Maximus",
      "Hamstrings",
      "Adductors"
    ],
    "equipmentRequired": "DUMBBELLS",
    "skillLevel": "INTERMEDIATE",
    "instructions": [
      "Place top of rear foot laces down on a bench behind you.",
      "Hold dumbbells at sides with front foot 2-3 feet ahead.",
      "Descend until back knee hovers just above the floor.",
      "Press through front heel to return to starting position."
    ],
    "coachingCues": [
      "Slight forward torso lean",
      "90% of weight centered on front foot",
      "Controlled tempo"
    ],
    "contraindications": [
      "Acute patellar tendinitis"
    ]
  },
  {
    "canonicalName": "Leg Press",
    "aliases": [
      "45 Degree Leg Press",
      "Incline Leg Press"
    ],
    "movementPattern": "SQUAT",
    "primaryMuscle": "Quadriceps",
    "secondaryMuscles": [
      "Gluteus Maximus",
      "Hamstrings"
    ],
    "equipmentRequired": "MACHINES",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Sit comfortably with lower back flat against backrest.",
      "Place feet shoulder-width apart on platform.",
      "Disengage safeties and lower platform with control until knees reach 90 degrees.",
      "Press sled up without locking out knees forcefully."
    ],
    "coachingCues": [
      "Do not let lower back round off pad",
      "Controlled 3-second eccentric"
    ],
    "contraindications": [
      "Severe lumbar disc herniation with flexion intolerance"
    ]
  },
  {
    "canonicalName": "Leg Extension",
    "aliases": [
      "Machine Leg Extension",
      "Knee Extension"
    ],
    "movementPattern": "ISOLATION",
    "primaryMuscle": "Quadriceps",
    "secondaryMuscles": [],
    "equipmentRequired": "MACHINES",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Sit with your back supported and position the machine pad above your ankles.",
      "Extend your knees smoothly until your legs are straight without forcefully locking them.",
      "Lower the weight under control to the starting position."
    ],
    "coachingCues": [
      "Keep your hips against the seat",
      "Use a controlled range of motion"
    ],
    "contraindications": [
      "Acute knee pain"
    ]
  },
  {
    "canonicalName": "Hack Squat",
    "aliases": [
      "Machine Hack Squat"
    ],
    "movementPattern": "SQUAT",
    "primaryMuscle": "Quadriceps",
    "secondaryMuscles": [
      "Gluteus Maximus",
      "Calves"
    ],
    "equipmentRequired": "MACHINES",
    "skillLevel": "INTERMEDIATE",
    "instructions": [
      "Position shoulders under pads with back resting flush against support.",
      "Place feet shoulder-width on lower third of platform for maximum quad bias.",
      "Disengage safeties and descend until thighs are parallel or lower.",
      "Press through full foot to reverse motion."
    ],
    "coachingCues": [
      "Full knee flexion stretch",
      "Keep pelvis pinned back"
    ],
    "contraindications": [
      "Severe patellofemoral syndrome"
    ]
  },
  {
    "canonicalName": "Pendulum Squat",
    "aliases": [
      "Counter-Balanced Pendulum Squat"
    ],
    "movementPattern": "SQUAT",
    "primaryMuscle": "Quadriceps",
    "secondaryMuscles": [
      "Gluteus Maximus"
    ],
    "equipmentRequired": "MACHINES",
    "skillLevel": "INTERMEDIATE",
    "instructions": [
      "Step into pendulum cradle with shoulder pads secure.",
      "Squat down following curved pendulum arc allowing deep knee flexion with zero spinal shear.",
      "Drive upward smoothly out of the deep stretch."
    ],
    "coachingCues": [
      "Sink into the bucket",
      "Zero lower back shear"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Zercher Squat",
    "aliases": [
      "Barbell Zercher Squat"
    ],
    "movementPattern": "SQUAT",
    "primaryMuscle": "Quadriceps",
    "secondaryMuscles": [
      "Core",
      "Upper Back",
      "Biceps",
      "Gluteus Maximus"
    ],
    "equipmentRequired": "BARBELL",
    "skillLevel": "ADVANCED",
    "instructions": [
      "Cradle barbell inside the crook of your elbows with hands clasped together.",
      "Stand with shoulder-width stance and brace abs with absolute rigidity.",
      "Squat down until elbows touch inside of thighs.",
      "Stand up driving hips forward."
    ],
    "coachingCues": [
      "Clench fists together",
      "Fight forward collapse",
      "Upper back isometric lock"
    ],
    "contraindications": [
      "Acute elbow joint issues"
    ]
  },
  {
    "canonicalName": "Box Squat",
    "aliases": [
      "Barbell Box Squat",
      "Parallel Box Squat"
    ],
    "movementPattern": "SQUAT",
    "primaryMuscle": "Gluteus Maximus",
    "secondaryMuscles": [
      "Quadriceps",
      "Hamstrings",
      "Erector Spinae"
    ],
    "equipmentRequired": "BARBELL",
    "skillLevel": "INTERMEDIATE",
    "instructions": [
      "Set a sturdy box at parallel height behind you.",
      "Squat back onto box, pausing for 1 second without relaxing core.",
      "Explode off box driving through heels."
    ],
    "coachingCues": [
      "Sit back not down",
      "Pause on box without collapsing",
      "Violent hip extension"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Safety Bar Squat",
    "aliases": [
      "SSB Squat",
      "Safety Squat Bar Squat"
    ],
    "movementPattern": "SQUAT",
    "primaryMuscle": "Quadriceps",
    "secondaryMuscles": [
      "Upper Back",
      "Core",
      "Gluteus Maximus"
    ],
    "equipmentRequired": "BARBELL",
    "skillLevel": "INTERMEDIATE",
    "instructions": [
      "Mount Safety Squat Bar across shoulders holding front handles gently.",
      "Descend maintaining an upright torso against camber pull.",
      "Drive out of the hole without pulling down excessively on handles."
    ],
    "coachingCues": [
      "Shoulder-friendly bar position",
      "Fight the camber forward pull"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Belt Squat",
    "aliases": [
      "Lever Belt Squat",
      "Cable Belt Squat"
    ],
    "movementPattern": "SQUAT",
    "primaryMuscle": "Quadriceps",
    "secondaryMuscles": [
      "Gluteus Maximus"
    ],
    "equipmentRequired": "MACHINES",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Attach dip/squat belt around hips hooked to machine lever arm or low cable.",
      "Stand upright on platform holding stabilizing handles.",
      "Squat deep with zero axial loading on spine or shoulders.",
      "Drive up through quads to full standing extension."
    ],
    "coachingCues": [
      "100% leg drive",
      "Spinal decompression squat"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Bodyweight Air Squat",
    "aliases": [
      "Air Squat",
      "Bodyweight Squat",
      "Unweighted Squat"
    ],
    "movementPattern": "SQUAT",
    "primaryMuscle": "Quadriceps",
    "secondaryMuscles": [
      "Gluteus Maximus",
      "Hamstrings",
      "Calves"
    ],
    "equipmentRequired": "BODYWEIGHT",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Stand with feet shoulder-width apart, arms outstretched or in prayer position.",
      "Hinge hips and bend knees descending until hip crease passes below knees.",
      "Push through full foot to return upright."
    ],
    "coachingCues": [
      "Chest proud",
      "Weight balanced over midfoot",
      "Full depth"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Pistol Squat",
    "aliases": [
      "Single-Leg Squat",
      "Pistol"
    ],
    "movementPattern": "SQUAT",
    "primaryMuscle": "Quadriceps",
    "secondaryMuscles": [
      "Gluteus Maximus",
      "Core",
      "Calves"
    ],
    "equipmentRequired": "BODYWEIGHT",
    "skillLevel": "ADVANCED",
    "instructions": [
      "Stand on one leg with opposite leg extended straight ahead off the floor.",
      "Reach arms forward for counter-balance and squat down on working leg until hamstring touches calf.",
      "Press through the heel and midfoot to ascend cleanly without touching down."
    ],
    "coachingCues": [
      "Dorsiflex ankle hard",
      "Lock extended leg straight",
      "Control the descent"
    ],
    "contraindications": [
      "Meniscus tears",
      "Severe ankle mobility restrictions"
    ]
  },
  {
    "canonicalName": "Sissy Squat",
    "aliases": [
      "Bench Sissy Squat",
      "Bodyweight Sissy Squat"
    ],
    "movementPattern": "SQUAT",
    "primaryMuscle": "Quadriceps",
    "secondaryMuscles": [
      "Hip Flexors",
      "Core"
    ],
    "equipmentRequired": "BODYWEIGHT",
    "skillLevel": "ADVANCED",
    "instructions": [
      "Lock calves into sissy squat apparatus or hold support post.",
      "Lean torso back while pushing knees far forward to isolate rectus femoris.",
      "Descend until thighs and knees achieve maximal flexion stretch.",
      "Contract quads to pull torso back upright."
    ],
    "coachingCues": [
      "Strict quad isolation",
      "Maintain straight torso-to-thigh line"
    ],
    "contraindications": [
      "Patellar tendon injury",
      "Knee ligament instability"
    ]
  },
  {
    "canonicalName": "Walking Lunge",
    "aliases": [
      "Dumbbell Walking Lunge",
      "Barbell Walking Lunge"
    ],
    "movementPattern": "SQUAT",
    "primaryMuscle": "Quadriceps",
    "secondaryMuscles": [
      "Gluteus Maximus",
      "Hamstrings",
      "Calves"
    ],
    "equipmentRequired": "DUMBBELLS",
    "skillLevel": "INTERMEDIATE",
    "instructions": [
      "Hold dumbbells at sides and take an exaggerated step forward.",
      "Lower back knee until it lightly kisses the floor while front knee stays over ankle.",
      "Drive off front heel to step forward directly into the next stride."
    ],
    "coachingCues": [
      "Continuous athletic locomotion",
      "Maintain vertical upright posture"
    ],
    "contraindications": [
      "Acute knee tendon pain"
    ]
  },
  {
    "canonicalName": "Reverse Lunge",
    "aliases": [
      "Dumbbell Reverse Lunge",
      "Barbell Reverse Lunge"
    ],
    "movementPattern": "SQUAT",
    "primaryMuscle": "Quadriceps",
    "secondaryMuscles": [
      "Gluteus Maximus",
      "Hamstrings"
    ],
    "equipmentRequired": "DUMBBELLS",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Stand tall holding weights at sides.",
      "Step backward with one foot and lower rear knee toward floor.",
      "Push off front midfoot and heel to return to original standing stance."
    ],
    "coachingCues": [
      "Knee-friendly alternative to forward lunges",
      "Weight remains on lead foot"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Dumbbell Step-Up",
    "aliases": [
      "Box Step-Up",
      "Dumbbell Bench Step-Up"
    ],
    "movementPattern": "SQUAT",
    "primaryMuscle": "Quadriceps",
    "secondaryMuscles": [
      "Gluteus Maximus",
      "Calves"
    ],
    "equipmentRequired": "DUMBBELLS",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Place entire front foot on an 18-24 inch plyo box or bench holding dumbbells.",
      "Drive exclusively through lead leg to hoist body upright onto platform.",
      "Step back down with controlled cadence without bouncing off floor."
    ],
    "coachingCues": [
      "Do not push off bottom toe",
      "Full hip extension at top"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Cossack Squat",
    "aliases": [
      "Side Lunge Squat",
      "Frontal Plane Squat"
    ],
    "movementPattern": "SQUAT",
    "primaryMuscle": "Quadriceps",
    "secondaryMuscles": [
      "Adductors",
      "Gluteus Medius",
      "Hamstrings"
    ],
    "equipmentRequired": "BODYWEIGHT",
    "skillLevel": "INTERMEDIATE",
    "instructions": [
      "Take a very wide lateral stance with feet pointed slightly outward.",
      "Shift weight entirely to one side descending into deep squat on that leg while extending other leg straight with heel grounded.",
      "Drive through ground to return to center and alternate sides."
    ],
    "coachingCues": [
      "Keep grounded heel flat",
      "Chest tall",
      "Adductor stretch"
    ],
    "contraindications": [
      "Groin strain"
    ]
  },
  {
    "canonicalName": "Jump Squat",
    "aliases": [
      "Plyometric Squat",
      "Explosive Squat"
    ],
    "movementPattern": "SQUAT",
    "primaryMuscle": "Quadriceps",
    "secondaryMuscles": [
      "Calves",
      "Gluteus Maximus"
    ],
    "equipmentRequired": "BODYWEIGHT",
    "skillLevel": "INTERMEDIATE",
    "instructions": [
      "Descend into a quarter or half squat loading hips and ankles.",
      "Explode upward jumping as high as possible into vertical air.",
      "Land softly on balls of feet rolling onto heels to absorb impact."
    ],
    "coachingCues": [
      "Explosive triple extension",
      "Whisper-quiet soft landing"
    ],
    "contraindications": [
      "High joint impact restrictions"
    ]
  },
  {
    "canonicalName": "Wall Sit",
    "aliases": [
      "Isometric Wall Squat"
    ],
    "movementPattern": "SQUAT",
    "primaryMuscle": "Quadriceps",
    "secondaryMuscles": [
      "Gluteus Maximus",
      "Calves"
    ],
    "equipmentRequired": "BODYWEIGHT",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Lean back flat against a wall and slide down until thighs are parallel to floor.",
      "Keep knees at exact 90-degree angle directly over ankles.",
      "Hold position statically for specified duration."
    ],
    "coachingCues": [
      "Hands off thighs",
      "Breathe steadily through diaphragm",
      "Thighs parallel"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Smith Machine Squat",
    "aliases": [
      "Smith Squat"
    ],
    "movementPattern": "SQUAT",
    "primaryMuscle": "Quadriceps",
    "secondaryMuscles": [
      "Gluteus Maximus"
    ],
    "equipmentRequired": "MACHINES",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Place bar across upper traps and position feet 3-6 inches forward of bar path.",
      "Unrack bar and descend into deep squat with vertical torso supported by track.",
      "Drive upward through heels to starting position."
    ],
    "coachingCues": [
      "Lean back into fixed path",
      "Deep quad stretch"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Overhead Squat",
    "aliases": [
      "Snatch Squat",
      "Barbell Overhead Squat"
    ],
    "movementPattern": "SQUAT",
    "primaryMuscle": "Quadriceps",
    "secondaryMuscles": [
      "Shoulders",
      "Core",
      "Upper Back",
      "Gluteus Maximus"
    ],
    "equipmentRequired": "BARBELL",
    "skillLevel": "ADVANCED",
    "instructions": [
      "Lock barbell overhead with wide snatch grip and active shoulders.",
      "Squat down breaking parallel while keeping bar perfectly centered over mid-foot.",
      "Stand up driving through full foot with locked arms."
    ],
    "coachingCues": [
      "Active shoulder shrug into bar",
      "Torso vertical",
      "Extreme thoracic mobility"
    ],
    "contraindications": [
      "Shoulder impingement",
      "Limited thoracic extension"
    ]
  },
  {
    "canonicalName": "Conventional Barbell Deadlift",
    "aliases": [
      "Deadlift",
      "Barbell Deadlift",
      "Conventional Pull"
    ],
    "movementPattern": "HINGE",
    "primaryMuscle": "Erector Spinae",
    "secondaryMuscles": [
      "Gluteus Maximus",
      "Hamstrings",
      "Latissimus Dorsi",
      "Trapezius",
      "Forearms"
    ],
    "equipmentRequired": "BARBELL",
    "skillLevel": "INTERMEDIATE",
    "instructions": [
      "Step to barbell so mid-foot is directly beneath the shaft with feet hip-width apart.",
      "Hinge at hips to grip bar just outside shins with double-overhand or hook grip.",
      "Pull slack out of bar, wedge hips into position, and pack lats.",
      "Drive floor away with legs maintaining rigid spine until standing tall with shoulders back.",
      "Hinge hips back to lower bar under control to floor."
    ],
    "coachingCues": [
      "Pull slack out before lifting",
      "Push floor away",
      "Lock out with glutes not lumbar arch"
    ],
    "contraindications": [
      "Acute lumbar disc herniation",
      "Severe hamstring tears"
    ]
  },
  {
    "canonicalName": "Sumo Deadlift",
    "aliases": [
      "Sumo Pull",
      "Wide Stance Deadlift"
    ],
    "movementPattern": "HINGE",
    "primaryMuscle": "Gluteus Maximus",
    "secondaryMuscles": [
      "Quadriceps",
      "Adductors",
      "Erector Spinae",
      "Trapezius"
    ],
    "equipmentRequired": "BARBELL",
    "skillLevel": "ADVANCED",
    "instructions": [
      "Assume wide stance with toes pointed outward toward weight plates.",
      "Grip bar with arms hanging straight down inside knees.",
      "Open hips wide, spread floor with feet, and pull chest tall.",
      "Drive through midfoot and lock out hips violently."
    ],
    "coachingCues": [
      "Open groin and spread the floor",
      "Bar glued to shins",
      "Shortest vertical bar path"
    ],
    "contraindications": [
      "Severe adductor strains",
      "Hip labral tears"
    ]
  },
  {
    "canonicalName": "Romanian Deadlift",
    "aliases": [
      "RDL",
      "Barbell Romanian Deadlift"
    ],
    "movementPattern": "HINGE",
    "primaryMuscle": "Hamstrings",
    "secondaryMuscles": [
      "Gluteus Maximus",
      "Erector Spinae",
      "Forearms"
    ],
    "equipmentRequired": "BARBELL",
    "skillLevel": "INTERMEDIATE",
    "instructions": [
      "Stand holding barbell with overhand grip at hip height.",
      "Keep slight unlock in knees and hinge backward pushing hips toward wall behind you.",
      "Lower bar down shins until full hamstring tension is reached just below kneecaps.",
      "Drive hips forward to return upright contracting glutes."
    ],
    "coachingCues": [
      "Hips reach back to touch wall",
      "Knees stay soft but static",
      "Bar skims shins"
    ],
    "contraindications": [
      "Acute low-back pain"
    ]
  },
  {
    "canonicalName": "Dumbbell Romanian Deadlift",
    "aliases": [
      "DB RDL",
      "Dumbbell RDL"
    ],
    "movementPattern": "HINGE",
    "primaryMuscle": "Hamstrings",
    "secondaryMuscles": [
      "Gluteus Maximus",
      "Erector Spinae"
    ],
    "equipmentRequired": "DUMBBELLS",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Hold dumbbells in front of thighs with neutral or overhand grip.",
      "Hinge hips backward letting dumbbells travel down front of legs.",
      "Feel massive hamstring stretch then reverse by thrusting hips forward."
    ],
    "coachingCues": [
      "Keep dumbbells close to legs",
      "Flat back",
      "Squeeze glutes at lockout"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Trap Bar Deadlift",
    "aliases": [
      "Hex Bar Deadlift",
      "High Handle Trap Bar Pull"
    ],
    "movementPattern": "HINGE",
    "primaryMuscle": "Quadriceps",
    "secondaryMuscles": [
      "Gluteus Maximus",
      "Erector Spinae",
      "Trapezius"
    ],
    "equipmentRequired": "BARBELL",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Stand centered inside hex bar with feet hip-width apart.",
      "Squat-hinge down to grab neutral side handles.",
      "Flatten spine, pull slack out of bar, and drive floor away.",
      "Lock out hips and knees simultaneously."
    ],
    "coachingCues": [
      "Neutral grip saves shoulders",
      "More upright torso than conventional"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Single-Leg Romanian Deadlift",
    "aliases": [
      "Single-Leg RDL",
      "SL RDL",
      "Dumbbell Single Leg Deadlift"
    ],
    "movementPattern": "HINGE",
    "primaryMuscle": "Hamstrings",
    "secondaryMuscles": [
      "Gluteus Medius",
      "Gluteus Maximus",
      "Core"
    ],
    "equipmentRequired": "DUMBBELLS",
    "skillLevel": "INTERMEDIATE",
    "instructions": [
      "Balance on one foot holding a dumbbell in opposite or both hands.",
      "Hinge forward extending non-working leg straight behind you in line with torso.",
      "Lower weight toward mid-shin then contract working glute and hamstring to stand."
    ],
    "coachingCues": [
      "Square hips to floor",
      "Rear leg acts as counterweight",
      "Soft standing knee"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Stiff-Legged Deadlift",
    "aliases": [
      "SLDL",
      "Stiff Leg Deadlift"
    ],
    "movementPattern": "HINGE",
    "primaryMuscle": "Hamstrings",
    "secondaryMuscles": [
      "Erector Spinae",
      "Gluteus Maximus"
    ],
    "equipmentRequired": "BARBELL",
    "skillLevel": "ADVANCED",
    "instructions": [
      "Set up with higher hip position and nearly straight knees compared to conventional deadlift.",
      "Pull bar from floor using pure hamstring and posterior chain contraction.",
      "Lower smoothly back to dead stop on floor."
    ],
    "coachingCues": [
      "Hips stay elevated",
      "Pure hamstring tension",
      "Spine neutral"
    ],
    "contraindications": [
      "Lumbar disc pathology"
    ]
  },
  {
    "canonicalName": "Deficit Deadlift",
    "aliases": [
      "Deficit Barbell Deadlift"
    ],
    "movementPattern": "HINGE",
    "primaryMuscle": "Erector Spinae",
    "secondaryMuscles": [
      "Hamstrings",
      "Gluteus Maximus",
      "Quadriceps"
    ],
    "equipmentRequired": "BARBELL",
    "skillLevel": "ADVANCED",
    "instructions": [
      "Stand on a 1-to-3 inch elevated platform or bumper plate.",
      "Perform conventional deadlift with increased range of motion from bottom.",
      "Drive through floor breaking inertia with supreme quad and back tension."
    ],
    "coachingCues": [
      "Forces speed off the floor",
      "Do not let lumbar round"
    ],
    "contraindications": [
      "Lack of hamstring flexibility",
      "Acute lower back inflammation"
    ]
  },
  {
    "canonicalName": "Rack Pull",
    "aliases": [
      "Block Pull",
      "Above Knee Rack Pull"
    ],
    "movementPattern": "HINGE",
    "primaryMuscle": "Trapezius",
    "secondaryMuscles": [
      "Erector Spinae",
      "Gluteus Maximus",
      "Forearms"
    ],
    "equipmentRequired": "BARBELL",
    "skillLevel": "INTERMEDIATE",
    "instructions": [
      "Set safety pins in power rack so barbell rests just below or at knee height.",
      "Assume deadlift grip, brace core, and lock out heavy weight driving hips through.",
      "Lower bar to pins under control."
    ],
    "coachingCues": [
      "Upper back density overload",
      "Lock out hips cleanly"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Barbell Good Morning",
    "aliases": [
      "Good Mornings",
      "Barbell Good Mornings"
    ],
    "movementPattern": "HINGE",
    "primaryMuscle": "Hamstrings",
    "secondaryMuscles": [
      "Erector Spinae",
      "Gluteus Maximus"
    ],
    "equipmentRequired": "BARBELL",
    "skillLevel": "ADVANCED",
    "instructions": [
      "Rest barbell across upper trapezius as in back squat.",
      "Hinge hips backward with soft knees until torso is near parallel to floor.",
      "Contract glutes and hamstrings to return upright."
    ],
    "coachingCues": [
      "Hips travel back",
      "Never round lumbar spine",
      "Start with light weight"
    ],
    "contraindications": [
      "Herniated discs",
      "Weak core stabilizers"
    ]
  },
  {
    "canonicalName": "Barbell Hip Thrust",
    "aliases": [
      "Hip Thrust",
      "Bench Hip Thrust"
    ],
    "movementPattern": "HINGE",
    "primaryMuscle": "Gluteus Maximus",
    "secondaryMuscles": [
      "Hamstrings",
      "Quadriceps",
      "Core"
    ],
    "equipmentRequired": "BARBELL",
    "skillLevel": "INTERMEDIATE",
    "instructions": [
      "Sit on floor with upper back against bench and padded barbell over hip crease.",
      "Plant feet flat shoulder-width apart with shins vertical at top of movement.",
      "Drive through heels elevating hips until pelvis is fully locked out parallel to floor.",
      "Pause for 1 second squeezing glutes hard, then lower under control."
    ],
    "coachingCues": [
      "Chin tucked to chest",
      "Ribs down",
      "Shins vertical at top lockout"
    ],
    "contraindications": [
      "Hip flexor impingement"
    ]
  },
  {
    "canonicalName": "Dumbbell Hip Thrust",
    "aliases": [
      "Single-Leg Dumbbell Hip Thrust",
      "DB Hip Thrust"
    ],
    "movementPattern": "HINGE",
    "primaryMuscle": "Gluteus Maximus",
    "secondaryMuscles": [
      "Hamstrings",
      "Core"
    ],
    "equipmentRequired": "DUMBBELLS",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Position shoulders across bench with a heavy dumbbell rested on hips.",
      "Drive hips up to full horizontal extension squeezing glute peak.",
      "Lower with smooth cadence."
    ],
    "coachingCues": [
      "Posterior pelvic tilt at apex",
      "Drive through heels"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Glute Bridge",
    "aliases": [
      "Floor Glute Bridge",
      "Bodyweight Glute Bridge"
    ],
    "movementPattern": "HINGE",
    "primaryMuscle": "Gluteus Maximus",
    "secondaryMuscles": [
      "Hamstrings",
      "Core"
    ],
    "equipmentRequired": "BODYWEIGHT",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Lie supine on floor with knees bent and feet flat on ground near hips.",
      "Drive through heels elevating pelvis until body forms a straight line from knees to shoulders.",
      "Squeeze glutes at top and lower slowly."
    ],
    "coachingCues": [
      "Tuck tailbone",
      "Do not arch lower back",
      "Squeeze glutes"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Cable Pull-Through",
    "aliases": [
      "Cable Hip Hinge",
      "Pull Through"
    ],
    "movementPattern": "HINGE",
    "primaryMuscle": "Gluteus Maximus",
    "secondaryMuscles": [
      "Hamstrings",
      "Erector Spinae"
    ],
    "equipmentRequired": "CABLES",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Attach rope to low pulley and straddle cable facing away from stack.",
      "Reach hands between legs holding rope handles.",
      "Hinge backward at hips feeling hamstring stretch, then snap hips forward to stand."
    ],
    "coachingCues": [
      "Snap hips into rope",
      "Lock glutes out hard at standing"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Kettlebell Swing",
    "aliases": [
      "Russian Kettlebell Swing",
      "KB Swing"
    ],
    "movementPattern": "HINGE",
    "primaryMuscle": "Gluteus Maximus",
    "secondaryMuscles": [
      "Hamstrings",
      "Core",
      "Latissimus Dorsi",
      "Forearms"
    ],
    "equipmentRequired": "KETTLEBELL",
    "skillLevel": "INTERMEDIATE",
    "instructions": [
      "Hike kettlebell backward between legs like a football center hike.",
      "Snap hips forward violently with triple extension sending bell floating to chest height.",
      "Let bell guide back down into hip hinge crease without squatting."
    ],
    "coachingCues": [
      "Hinge not squat",
      "Bell floats from hip power not shoulder raise",
      "Glute snap"
    ],
    "contraindications": [
      "Acute lumbar disc inflammation"
    ]
  },
  {
    "canonicalName": "Single-Arm Kettlebell Swing",
    "aliases": [
      "One-Arm KB Swing"
    ],
    "movementPattern": "HINGE",
    "primaryMuscle": "Gluteus Maximus",
    "secondaryMuscles": [
      "Hamstrings",
      "Obliques",
      "Forearms"
    ],
    "equipmentRequired": "KETTLEBELL",
    "skillLevel": "INTERMEDIATE",
    "instructions": [
      "Perform kettlebell hip hinge swing holding bell in one hand.",
      "Resist torso rotation with anti-rotational core bracing.",
      "Switch hands at peak float position if desired."
    ],
    "coachingCues": [
      "Keep shoulders square",
      "Explosive hip snap"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Kettlebell Clean",
    "aliases": [
      "KB Clean",
      "Single Kettlebell Clean"
    ],
    "movementPattern": "HINGE",
    "primaryMuscle": "Gluteus Maximus",
    "secondaryMuscles": [
      "Hamstrings",
      "Upper Back",
      "Biceps",
      "Forearms"
    ],
    "equipmentRequired": "KETTLEBELL",
    "skillLevel": "ADVANCED",
    "instructions": [
      "Hike bell between legs and drive through hips.",
      "Keep bell tight to body and smoothly rotate hand around handle into rack position.",
      "Absorb smoothly without banging wrist."
    ],
    "coachingCues": [
      "Tame the arc",
      "Gentle rack insertion against forearm"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Kettlebell Snatch",
    "aliases": [
      "KB Snatch"
    ],
    "movementPattern": "HINGE",
    "primaryMuscle": "Gluteus Maximus",
    "secondaryMuscles": [
      "Hamstrings",
      "Shoulders",
      "Core",
      "Forearms"
    ],
    "equipmentRequired": "KETTLEBELL",
    "skillLevel": "ADVANCED",
    "instructions": [
      "Swing bell between legs and launch overhead in one fluid trajectory.",
      "Punch through handle at top to receive bell softly overhead.",
      "Guide back down into backswing."
    ],
    "coachingCues": [
      "Punch the ceiling at apex",
      "Continuous hip power"
    ],
    "contraindications": [
      "Shoulder instability"
    ]
  },
  {
    "canonicalName": "Back Extension",
    "aliases": [
      "Hyperextension",
      "45 Degree Back Extension"
    ],
    "movementPattern": "HINGE",
    "primaryMuscle": "Erector Spinae",
    "secondaryMuscles": [
      "Hamstrings",
      "Gluteus Maximus"
    ],
    "equipmentRequired": "BODYWEIGHT",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Position yourself in 45-degree hyperextension bench with hips resting on upper pad.",
      "Hinge forward lowering torso toward floor.",
      "Contract erectors, hamstrings, and glutes to raise torso back into alignment."
    ],
    "coachingCues": [
      "Do not hyperextend at top",
      "Controlled rhythm"
    ],
    "contraindications": [
      "Acute disc protrusion"
    ]
  },
  {
    "canonicalName": "Glute-Ham Raise",
    "aliases": [
      "GHR",
      "Glute Ham Developer"
    ],
    "movementPattern": "HINGE",
    "primaryMuscle": "Hamstrings",
    "secondaryMuscles": [
      "Gluteus Maximus",
      "Calves",
      "Erector Spinae"
    ],
    "equipmentRequired": "MACHINES",
    "skillLevel": "ADVANCED",
    "instructions": [
      "Set knees on GHD crescent pad with ankles locked behind rollers.",
      "Lower torso forward horizontally until body forms a straight plank.",
      "Pull through hamstrings and calves flexing knees to bring body back upright."
    ],
    "coachingCues": [
      "Direct knee flexion against bodyweight",
      "Keep glutes clenched"
    ],
    "contraindications": [
      "Severe knee tendon inflammation"
    ]
  },
  {
    "canonicalName": "Nordic Hamstring Curl",
    "aliases": [
      "Nordic Curl",
      "Nordic Hamstring Drop"
    ],
    "movementPattern": "HINGE",
    "primaryMuscle": "Hamstrings",
    "secondaryMuscles": [
      "Calves",
      "Gluteus Maximus"
    ],
    "equipmentRequired": "BODYWEIGHT",
    "skillLevel": "ADVANCED",
    "instructions": [
      "Kneel on padded floor with partner anchoring ankles or feet secured under bar.",
      "Resist gravity as torso lowers forward toward floor purely through eccentric hamstring strength.",
      "Catch yourself lightly with hands on floor and push back up to repeat."
    ],
    "coachingCues": [
      "Gold standard eccentric hamstring bulletproofing",
      "Resist fall as long as possible"
    ],
    "contraindications": [
      "Acute hamstring pull or strain"
    ]
  },
  {
    "canonicalName": "Seated Leg Curl",
    "aliases": [
      "Machine Seated Leg Curl",
      "Seated Hamstring Curl"
    ],
    "movementPattern": "ISOLATION",
    "primaryMuscle": "Hamstrings",
    "secondaryMuscles": [],
    "equipmentRequired": "MACHINES",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Adjust the seat and leg pad so your knees align with the machine pivot.",
      "Position the lower pad just above your heels and secure the thigh restraint.",
      "Curl your heels down and back under the seat, then return the weight with control."
    ],
    "coachingCues": [
      "Keep your hips against the seat",
      "Avoid bouncing at the bottom"
    ],
    "contraindications": [
      "Acute hamstring strain"
    ]
  },
  {
    "canonicalName": "Snatch Grip Deadlift",
    "aliases": [
      "Wide Grip Deadlift"
    ],
    "movementPattern": "HINGE",
    "primaryMuscle": "Upper Back",
    "secondaryMuscles": [
      "Hamstrings",
      "Gluteus Maximus",
      "Erector Spinae",
      "Trapezius"
    ],
    "equipmentRequired": "BARBELL",
    "skillLevel": "ADVANCED",
    "instructions": [
      "Take a collar-to-collar wide snatch grip on barbell.",
      "Set hips lower than conventional deadlift due to wide hand placement.",
      "Drive floor away keeping chest proud and upper back locked.",
      "Stand tall and return to dead stop."
    ],
    "coachingCues": [
      "Extremely deep starting hip position",
      "Upper back endurance"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Barbell Bench Press",
    "aliases": [
      "Bench Press",
      "Flat Barbell Bench",
      "Chest Press"
    ],
    "movementPattern": "PUSH_HORIZONTAL",
    "primaryMuscle": "Pectoralis Major",
    "secondaryMuscles": [
      "Anterior Deltoids",
      "Triceps Brachii"
    ],
    "equipmentRequired": "BARBELL",
    "skillLevel": "INTERMEDIATE",
    "instructions": [
      "Lie on flat bench with eyes directly under racked barbell.",
      "Grip bar slightly wider than shoulder-width with wrists stacked above elbows.",
      "Plant feet flat into floor, arch upper back, and retract scapulae firmly.",
      "Unrack bar, lower smoothly to mid-sternum with elbows tucked at 45-70 degrees.",
      "Press explosively back up along slight J-curve path to lockout."
    ],
    "coachingCues": [
      "Bend the bar in half",
      "Drive heels through the floor",
      "Bar touches sternum with control"
    ],
    "contraindications": [
      "Acute rotator cuff tear",
      "Shoulder impingement in external rotation"
    ]
  },
  {
    "canonicalName": "Incline Barbell Bench Press",
    "aliases": [
      "Incline Bench",
      "Incline Barbell Press"
    ],
    "movementPattern": "PUSH_HORIZONTAL",
    "primaryMuscle": "Pectoralis Major",
    "secondaryMuscles": [
      "Anterior Deltoids",
      "Triceps Brachii"
    ],
    "equipmentRequired": "BARBELL",
    "skillLevel": "INTERMEDIATE",
    "instructions": [
      "Lie on incline bench set to 30 to 45 degrees.",
      "Grip bar shoulder-width, unrack, and lower to upper clavicular chest.",
      "Press upward to full arm extension without shrugging shoulders forward."
    ],
    "coachingCues": [
      "Touch upper chest/clavicle",
      "Keep shoulder blades glued to pad"
    ],
    "contraindications": [
      "Anterior shoulder pain"
    ]
  },
  {
    "canonicalName": "Decline Barbell Bench Press",
    "aliases": [
      "Decline Bench Press"
    ],
    "movementPattern": "PUSH_HORIZONTAL",
    "primaryMuscle": "Pectoralis Major",
    "secondaryMuscles": [
      "Triceps Brachii",
      "Anterior Deltoids"
    ],
    "equipmentRequired": "BARBELL",
    "skillLevel": "INTERMEDIATE",
    "instructions": [
      "Lock shins under decline bench roller pads and lie back.",
      "Lower bar to lower chest line under sternum.",
      "Press upward vertically to arm extension."
    ],
    "coachingCues": [
      "Short range of motion with high lower pec recruitment",
      "Controlled descent"
    ],
    "contraindications": [
      "High blood pressure / glaucoma risk during inversion"
    ]
  },
  {
    "canonicalName": "Close-Grip Barbell Bench Press",
    "aliases": [
      "Close Grip Bench",
      "CGBP"
    ],
    "movementPattern": "PUSH_HORIZONTAL",
    "primaryMuscle": "Triceps Brachii",
    "secondaryMuscles": [
      "Pectoralis Major",
      "Anterior Deltoids"
    ],
    "equipmentRequired": "BARBELL",
    "skillLevel": "INTERMEDIATE",
    "instructions": [
      "Lie on flat bench and grip barbell shoulder-width apart.",
      "Lower bar to lower chest keeping elbows tightly tucked into sides.",
      "Drive upward through triceps extension to lockout."
    ],
    "coachingCues": [
      "Tuck elbows to ribs",
      "Do not place hands too close together to save wrists"
    ],
    "contraindications": [
      "Wrist sprains / TFCC tear"
    ]
  },
  {
    "canonicalName": "Flat Dumbbell Bench Press",
    "aliases": [
      "Dumbbell Bench Press",
      "DB Bench Press"
    ],
    "movementPattern": "PUSH_HORIZONTAL",
    "primaryMuscle": "Pectoralis Major",
    "secondaryMuscles": [
      "Anterior Deltoids",
      "Triceps Brachii"
    ],
    "equipmentRequired": "DUMBBELLS",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Sit on flat bench with dumbbells resting on thighs.",
      "Kick dumbbells up to chest as you lie back on bench.",
      "Lower dumbbells with elbows at 45 degrees until deep chest stretch is achieved.",
      "Press dumbbells together in converging arc to top lockout."
    ],
    "coachingCues": [
      "Deep stretch at bottom",
      "Converging arc at top without clinking bells"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Incline Dumbbell Bench Press",
    "aliases": [
      "Incline DB Press",
      "Incline Dumbbell Press"
    ],
    "movementPattern": "PUSH_HORIZONTAL",
    "primaryMuscle": "Pectoralis Major",
    "secondaryMuscles": [
      "Anterior Deltoids",
      "Triceps Brachii"
    ],
    "equipmentRequired": "DUMBBELLS",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Set bench to 30-degree incline and lie back holding dumbbells at shoulder level.",
      "Lower weights until chest muscles feel full elastic stretch.",
      "Press smoothly upward and slightly inward overhead."
    ],
    "coachingCues": [
      "30 degrees ideal to bias upper pec over front delts",
      "Controlled tempo"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Decline Dumbbell Bench Press",
    "aliases": [
      "Decline DB Press"
    ],
    "movementPattern": "PUSH_HORIZONTAL",
    "primaryMuscle": "Pectoralis Major",
    "secondaryMuscles": [
      "Triceps Brachii"
    ],
    "equipmentRequired": "DUMBBELLS",
    "skillLevel": "INTERMEDIATE",
    "instructions": [
      "Anchor legs on decline bench with dumbbells resting on chest.",
      "Press weights straight up over lower pecs.",
      "Lower under control to deep stretch."
    ],
    "coachingCues": [
      "Lower chest emphasis",
      "Keep wrists straight"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Dumbbell Floor Press",
    "aliases": [
      "Floor Press",
      "DB Floor Press"
    ],
    "movementPattern": "PUSH_HORIZONTAL",
    "primaryMuscle": "Triceps Brachii",
    "secondaryMuscles": [
      "Pectoralis Major",
      "Anterior Deltoids"
    ],
    "equipmentRequired": "DUMBBELLS",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Lie flat on floor with knees bent and feet flat on ground.",
      "Lower dumbbells until upper arms and triceps rest gently on floor at 90 degrees.",
      "Pause for 1 second eliminating bounce, then press explosively upward."
    ],
    "coachingCues": [
      "Shoulder-safe pressing variation",
      "Dead-stop on floor before pressing"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Dumbbell Hex Press",
    "aliases": [
      "Squeeze Press",
      "DB Squeeze Press"
    ],
    "movementPattern": "PUSH_HORIZONTAL",
    "primaryMuscle": "Pectoralis Major",
    "secondaryMuscles": [
      "Triceps Brachii"
    ],
    "equipmentRequired": "DUMBBELLS",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Lie on flat or incline bench pressing two dumbbells flat against each other over chest.",
      "Keep bells pressed together with maximum isometric force as you lower to chest.",
      "Press upward maintaining crush force."
    ],
    "coachingCues": [
      "Crush dumbbells together throughout entire rep",
      "Continuous isometric tension"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Standard Push-up",
    "aliases": [
      "Push-Up",
      "Floor Push-Up",
      "Pushup"
    ],
    "movementPattern": "PUSH_HORIZONTAL",
    "primaryMuscle": "Pectoralis Major",
    "secondaryMuscles": [
      "Triceps Brachii",
      "Anterior Deltoids",
      "Core"
    ],
    "equipmentRequired": "BODYWEIGHT",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Assume high plank position with hands slightly outside shoulders and toes planted.",
      "Keep core braced and body in rigid straight line from crown of head to heels.",
      "Lower chest until it hovers 1 inch off floor with elbows at 45 degrees.",
      "Push floor away returning to top plank with full shoulder protraction."
    ],
    "coachingCues": [
      "Elbows at 45 degrees",
      "Plank like steel",
      "Touch chest to floor"
    ],
    "contraindications": [
      "Acute wrist tendinitis"
    ]
  },
  {
    "canonicalName": "Incline Push-up",
    "aliases": [
      "Hands Elevated Push-Up"
    ],
    "movementPattern": "PUSH_HORIZONTAL",
    "primaryMuscle": "Pectoralis Major",
    "secondaryMuscles": [
      "Triceps Brachii",
      "Anterior Deltoids"
    ],
    "equipmentRequired": "BODYWEIGHT",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Place hands on an elevated bench or sturdy bar.",
      "Perform push-ups maintaining rigid plank alignment.",
      "Great regression for building upper body pressing strength."
    ],
    "coachingCues": [
      "Regression for standard push-up",
      "Solid core brace"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Decline Push-up",
    "aliases": [
      "Feet Elevated Push-Up"
    ],
    "movementPattern": "PUSH_HORIZONTAL",
    "primaryMuscle": "Pectoralis Major",
    "secondaryMuscles": [
      "Anterior Deltoids",
      "Triceps Brachii"
    ],
    "equipmentRequired": "BODYWEIGHT",
    "skillLevel": "INTERMEDIATE",
    "instructions": [
      "Place feet on bench or plyo box with hands on floor in push-up stance.",
      "Lower chest to floor feeling heavy upper chest and shoulder loading.",
      "Press back up to lockout."
    ],
    "coachingCues": [
      "Upper pec overload",
      "Prevent hips from sagging"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Diamond Push-up",
    "aliases": [
      "Close-Grip Push-Up"
    ],
    "movementPattern": "PUSH_HORIZONTAL",
    "primaryMuscle": "Triceps Brachii",
    "secondaryMuscles": [
      "Pectoralis Major",
      "Anterior Deltoids"
    ],
    "equipmentRequired": "BODYWEIGHT",
    "skillLevel": "INTERMEDIATE",
    "instructions": [
      "Form a triangle or diamond shape with thumbs and index fingers under chest.",
      "Lower chest to touch hands keeping elbows tucked.",
      "Drive upward through triceps."
    ],
    "coachingCues": [
      "Triceps mass builder",
      "Elbows tuck close to ribcage"
    ],
    "contraindications": [
      "Wrist pain"
    ]
  },
  {
    "canonicalName": "Deficit Push-up",
    "aliases": [
      "Handles Push-Up",
      "Deep Push-Up"
    ],
    "movementPattern": "PUSH_HORIZONTAL",
    "primaryMuscle": "Pectoralis Major",
    "secondaryMuscles": [
      "Triceps Brachii",
      "Anterior Deltoids"
    ],
    "equipmentRequired": "BODYWEIGHT",
    "skillLevel": "INTERMEDIATE",
    "instructions": [
      "Place hands on parallettes, weight plates, or push-up handles.",
      "Lower chest deep below the plane of hands for extreme stretch.",
      "Press out of bottom stretch."
    ],
    "coachingCues": [
      "Maximal pectoral stretch",
      "Controlled cadence"
    ],
    "contraindications": [
      "Shoulder hyper-mobility or anterior instability"
    ]
  },
  {
    "canonicalName": "Parallel Bar Dips",
    "aliases": [
      "Chest Dips",
      "Dips",
      "Bodyweight Dips"
    ],
    "movementPattern": "PUSH_HORIZONTAL",
    "primaryMuscle": "Pectoralis Major",
    "secondaryMuscles": [
      "Triceps Brachii",
      "Anterior Deltoids"
    ],
    "equipmentRequired": "BODYWEIGHT",
    "skillLevel": "INTERMEDIATE",
    "instructions": [
      "Mount parallel dip bars and support bodyweight with straight arms.",
      "Lean torso 15-30 degrees forward and flare elbows slightly to bias chest.",
      "Lower body until shoulders descend below elbows.",
      "Press through palms returning to top support."
    ],
    "coachingCues": [
      "Lean forward for chest emphasis",
      "Full range of motion below 90 degrees"
    ],
    "contraindications": [
      "Sternoclavicular joint pain",
      "Rotator cuff tears"
    ]
  },
  {
    "canonicalName": "Cable Chest Fly",
    "aliases": [
      "Cable Crossover",
      "Standing Cable Fly"
    ],
    "movementPattern": "PUSH_HORIZONTAL",
    "primaryMuscle": "Pectoralis Major",
    "secondaryMuscles": [
      "Anterior Deltoids"
    ],
    "equipmentRequired": "CABLES",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Set pulleys to chest height and grab D-handles with slight elbow bend.",
      "Step forward into staggered stance for balance.",
      "Bring hands together in wide hugging arc squeezing pecs hard at midline.",
      "Return smoothly feeling continuous eccentric cable tension."
    ],
    "coachingCues": [
      "Hug a giant tree barrel",
      "Keep soft elbow bend static",
      "Peak squeeze at front"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Incline Cable Fly",
    "aliases": [
      "Low to High Cable Fly",
      "Low Pulley Cable Fly"
    ],
    "movementPattern": "PUSH_HORIZONTAL",
    "primaryMuscle": "Pectoralis Major",
    "secondaryMuscles": [
      "Anterior Deltoids"
    ],
    "equipmentRequired": "CABLES",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Set pulleys to lowest position.",
      "Pull handles upward and inward in scooping arc ending at eye level.",
      "Squeeze upper pecs firmly at top."
    ],
    "coachingCues": [
      "Scoop upward and inward",
      "Upper chest focus"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Pec Deck Machine Fly",
    "aliases": [
      "Machine Flye",
      "Pec Fly Machine"
    ],
    "movementPattern": "PUSH_HORIZONTAL",
    "primaryMuscle": "Pectoralis Major",
    "secondaryMuscles": [
      "Anterior Deltoids"
    ],
    "equipmentRequired": "MACHINES",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Adjust seat so handles are aligned with mid-chest.",
      "Keep elbows slightly bent and bring machine arms together in front of sternum.",
      "Pause for 1 second squeezing pecs, then allow weights to stretch pecs back."
    ],
    "coachingCues": [
      "Chest proud against back pad",
      "Pure isolated pectoral tension"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Machine Chest Press",
    "aliases": [
      "Seated Machine Press",
      "Converging Chest Press"
    ],
    "movementPattern": "PUSH_HORIZONTAL",
    "primaryMuscle": "Pectoralis Major",
    "secondaryMuscles": [
      "Triceps Brachii",
      "Anterior Deltoids"
    ],
    "equipmentRequired": "MACHINES",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Adjust seat so handles align with mid-chest.",
      "Grip handles and press weight smoothly forward to near lockout.",
      "Control return to full pectoral stretch."
    ],
    "coachingCues": [
      "Keep shoulder blades back into pad",
      "Smooth cadence"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Standing Overhead Press",
    "aliases": [
      "OHP",
      "Military Press",
      "Barbell Overhead Press",
      "Strict Press"
    ],
    "movementPattern": "PUSH_VERTICAL",
    "primaryMuscle": "Anterior Deltoids",
    "secondaryMuscles": [
      "Lateral Deltoids",
      "Triceps Brachii",
      "Core",
      "Pectoralis Major"
    ],
    "equipmentRequired": "BARBELL",
    "skillLevel": "INTERMEDIATE",
    "instructions": [
      "Rest barbell across anterior deltoids and clavicles with hands just outside shoulders.",
      "Squeeze glutes and abs tight, tilt head back slightly to clear chin.",
      "Press barbell vertically straight up; once bar clears forehead, push head forward under the bar.",
      "Lock out overhead with arms fully extended and shrug traps up.",
      "Lower under control to collarbone."
    ],
    "coachingCues": [
      "Glutes clenched like iron",
      "Head through window at lockout",
      "Straight vertical bar path"
    ],
    "contraindications": [
      "Subacromial impingement",
      "Lumbar extension intolerance"
    ]
  },
  {
    "canonicalName": "Push Press",
    "aliases": [
      "Barbell Push Press"
    ],
    "movementPattern": "PUSH_VERTICAL",
    "primaryMuscle": "Anterior Deltoids",
    "secondaryMuscles": [
      "Triceps Brachii",
      "Quadriceps",
      "Gluteus Maximus",
      "Core"
    ],
    "equipmentRequired": "BARBELL",
    "skillLevel": "ADVANCED",
    "instructions": [
      "Rack bar across shoulders in standing athletic position.",
      "Dip knees 2-4 inches with vertical torso.",
      "Drive explosively through legs transferring momentum into upper body overhead press.",
      "Lock out bar overhead powerfully."
    ],
    "coachingCues": [
      "Dip and drive",
      "Leg power launches the bar"
    ],
    "contraindications": [
      "Knee ligament instability",
      "Shoulder impingement"
    ]
  },
  {
    "canonicalName": "Seated Dumbbell Shoulder Press",
    "aliases": [
      "Seated DB Press",
      "Dumbbell Overhead Press"
    ],
    "movementPattern": "PUSH_VERTICAL",
    "primaryMuscle": "Anterior Deltoids",
    "secondaryMuscles": [
      "Lateral Deltoids",
      "Triceps Brachii"
    ],
    "equipmentRequired": "DUMBBELLS",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Sit on high-back bench holding dumbbells at shoulder level with palms facing forward.",
      "Press dumbbells overhead until arms are extended above crown.",
      "Lower weights smoothly to ear level."
    ],
    "coachingCues": [
      "Back flat against bench",
      "Do not clank bells together at apex"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Standing Dumbbell Shoulder Press",
    "aliases": [
      "Standing DB Press"
    ],
    "movementPattern": "PUSH_VERTICAL",
    "primaryMuscle": "Anterior Deltoids",
    "secondaryMuscles": [
      "Lateral Deltoids",
      "Triceps Brachii",
      "Core"
    ],
    "equipmentRequired": "DUMBBELLS",
    "skillLevel": "INTERMEDIATE",
    "instructions": [
      "Stand tall holding dumbbells at shoulder level.",
      "Press overhead in synchronized motion without arching back.",
      "Lower under control."
    ],
    "coachingCues": [
      "Brace core",
      "Squeeze glutes to protect spine"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Arnold Press",
    "aliases": [
      "Dumbbell Arnold Press"
    ],
    "movementPattern": "PUSH_VERTICAL",
    "primaryMuscle": "Anterior Deltoids",
    "secondaryMuscles": [
      "Lateral Deltoids",
      "Triceps Brachii",
      "Rotator Cuff"
    ],
    "equipmentRequired": "DUMBBELLS",
    "skillLevel": "INTERMEDIATE",
    "instructions": [
      "Hold dumbbells in front of shoulders with palms facing body in chin-up position.",
      "As you press upward, rotate wrists 180 degrees so palms face forward at lockout.",
      "Reverse rotation smoothly as you descend back to starting posture."
    ],
    "coachingCues": [
      "Smooth continuous rotation throughout movement",
      "Targets all 3 delt heads"
    ],
    "contraindications": [
      "Active shoulder impingement"
    ]
  },
  {
    "canonicalName": "Handstand Push-up",
    "aliases": [
      "HSPU",
      "Wall Handstand Push-Up"
    ],
    "movementPattern": "PUSH_VERTICAL",
    "primaryMuscle": "Anterior Deltoids",
    "secondaryMuscles": [
      "Triceps Brachii",
      "Lateral Deltoids",
      "Core"
    ],
    "equipmentRequired": "BODYWEIGHT",
    "skillLevel": "ADVANCED",
    "instructions": [
      "Kick up into handstand against a wall with hands placed 6-12 inches away.",
      "Lower crown of head smoothly to touch the floor or mat forming a tripod with hands.",
      "Press upward violently pushing floor away to full arm lockout."
    ],
    "coachingCues": [
      "Tuck elbows 45 degrees",
      "Tripod head placement",
      "Body rigid as arrow"
    ],
    "contraindications": [
      "Cervical spine injuries",
      "High blood pressure"
    ]
  },
  {
    "canonicalName": "Pike Push-up",
    "aliases": [
      "Elevated Pike Push-Up"
    ],
    "movementPattern": "PUSH_VERTICAL",
    "primaryMuscle": "Anterior Deltoids",
    "secondaryMuscles": [
      "Triceps Brachii",
      "Pectoralis Major"
    ],
    "equipmentRequired": "BODYWEIGHT",
    "skillLevel": "INTERMEDIATE",
    "instructions": [
      "Assume push-up position and walk feet forward elevating hips into inverted V shape.",
      "Lower head forward diagonally toward floor between hands.",
      "Press back and up pushing head through shoulders."
    ],
    "coachingCues": [
      "Handstand push-up regression",
      "Look back toward toes"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Machine Shoulder Press",
    "aliases": [
      "Seated Machine Overhead Press"
    ],
    "movementPattern": "PUSH_VERTICAL",
    "primaryMuscle": "Anterior Deltoids",
    "secondaryMuscles": [
      "Triceps Brachii"
    ],
    "equipmentRequired": "MACHINES",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Adjust seat so handles are at shoulder height.",
      "Press handles overhead smoothly along fixed track.",
      "Lower with control without letting stack slam."
    ],
    "coachingCues": [
      "Elbows tracking forward",
      "Safe overload for delts"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Standing Dumbbell Lateral Raise",
    "aliases": [
      "Side Lateral Raise",
      "Dumbbell Lateral Raise",
      "Lateral Raise"
    ],
    "movementPattern": "PUSH_VERTICAL",
    "primaryMuscle": "Lateral Deltoids",
    "secondaryMuscles": [
      "Trapezius",
      "Anterior Deltoids"
    ],
    "equipmentRequired": "DUMBBELLS",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Stand holding dumbbells at sides with slight forward torso lean (10-15 degrees).",
      "Raise dumbbells out to sides in scapular plane with soft bend in elbows.",
      "Lift until arms are parallel to floor with pinkies slightly higher than thumbs.",
      "Lower with controlled 2-second eccentric cadence."
    ],
    "coachingCues": [
      "Lead with elbows in scapular plane",
      "Pour water out of pitcher at top",
      "No shrugging"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Cable Lateral Raise",
    "aliases": [
      "Low Pulley Side Raise",
      "Behind the Back Cable Lateral"
    ],
    "movementPattern": "PUSH_VERTICAL",
    "primaryMuscle": "Lateral Deltoids",
    "secondaryMuscles": [
      "Trapezius"
    ],
    "equipmentRequired": "CABLES",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Set cable pulley to lowest position or hip height.",
      "Hold D-handle and raise arm laterally out to shoulder height.",
      "Feel constant tension from bottom of stretch through peak contraction."
    ],
    "coachingCues": [
      "Constant tension profile",
      "Control the descent"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Machine Lateral Raise",
    "aliases": [
      "Lever Lateral Raise"
    ],
    "movementPattern": "PUSH_VERTICAL",
    "primaryMuscle": "Lateral Deltoids",
    "secondaryMuscles": [
      "Trapezius"
    ],
    "equipmentRequired": "MACHINES",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Sit on machine and place forearms/elbows against padded lever arms.",
      "Abduct arms laterally raising pads to shoulder level.",
      "Hold contraction for 1 second and lower slowly."
    ],
    "coachingCues": [
      "Pure lateral delt isolation",
      "Drive into elbow pads"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Dumbbell Front Raise",
    "aliases": [
      "Front Delt Raise"
    ],
    "movementPattern": "PUSH_VERTICAL",
    "primaryMuscle": "Anterior Deltoids",
    "secondaryMuscles": [
      "Pectoralis Major"
    ],
    "equipmentRequired": "DUMBBELLS",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Stand holding dumbbells in front of thighs with overhand grip.",
      "Raise arms forward to eye height keeping elbows straight.",
      "Lower with control."
    ],
    "coachingCues": [
      "Lift to eye level",
      "Control the negative"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Face Pull",
    "aliases": [
      "Cable Face Pull",
      "Rope Face Pull"
    ],
    "movementPattern": "PUSH_VERTICAL",
    "primaryMuscle": "Rear Deltoids",
    "secondaryMuscles": [
      "Rotator Cuff",
      "Rhomboids",
      "Trapezius"
    ],
    "equipmentRequired": "CABLES",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Attach rope handle to cable at eye height.",
      "Grip rope with thumbs pointed toward you.",
      "Pull rope towards bridge of nose while externally rotating shoulders so knuckles face ceiling.",
      "Squeeze rear deltoids and scapular retractors for 1 second before extending arms."
    ],
    "coachingCues": [
      "Double biceps pose at peak",
      "Thumbs backward",
      "Essential posture & shoulder health builder"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Dumbbell Rear Delt Fly",
    "aliases": [
      "Bent-Over Rear Delt Fly",
      "Reverse DB Fly"
    ],
    "movementPattern": "PUSH_VERTICAL",
    "primaryMuscle": "Rear Deltoids",
    "secondaryMuscles": [
      "Rhomboids",
      "Trapezius"
    ],
    "equipmentRequired": "DUMBBELLS",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Hinge hips back until torso is near parallel to floor holding light dumbbells.",
      "Raise arms laterally out to sides leading with elbows.",
      "Squeeze rear deltoids at top and lower smoothly."
    ],
    "coachingCues": [
      "Lead with elbows",
      "Do not use heavy momentum swing"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Reverse Pec Deck Fly",
    "aliases": [
      "Machine Rear Delt Fly"
    ],
    "movementPattern": "PUSH_VERTICAL",
    "primaryMuscle": "Rear Deltoids",
    "secondaryMuscles": [
      "Rhomboids",
      "Trapezius"
    ],
    "equipmentRequired": "MACHINES",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Sit facing machine with chest firmly against pad.",
      "Grip handles with arms outstretched.",
      "Sweep handles outward in wide arc squeezing back of shoulders.",
      "Return smoothly under control."
    ],
    "coachingCues": [
      "Chest flat against pad",
      "Pull with rear delts"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Bent-Over Barbell Row",
    "aliases": [
      "Barbell Row",
      "Bent Over Row",
      "Pendlay Row"
    ],
    "movementPattern": "PULL_HORIZONTAL",
    "primaryMuscle": "Latissimus Dorsi",
    "secondaryMuscles": [
      "Rhomboids",
      "Trapezius",
      "Biceps Brachii",
      "Erector Spinae"
    ],
    "equipmentRequired": "BARBELL",
    "skillLevel": "INTERMEDIATE",
    "instructions": [
      "Hinge forward at hips at a 45-degree angle holding barbell with overhand grip.",
      "Keep spine neutral and core braced.",
      "Drive elbows backward pulling bar into lower ribcage or belly button.",
      "Pause at top contraction squeezing shoulder blades together, then lower smoothly."
    ],
    "coachingCues": [
      "Pull elbows into hip pockets",
      "Do not jerk torso upward",
      "Squeeze mid-back"
    ],
    "contraindications": [
      "Acute lumbar disc pain"
    ]
  },
  {
    "canonicalName": "Pendlay Row",
    "aliases": [
      "Dead Stop Barbell Row"
    ],
    "movementPattern": "PULL_HORIZONTAL",
    "primaryMuscle": "Latissimus Dorsi",
    "secondaryMuscles": [
      "Upper Back",
      "Rhomboids",
      "Erector Spinae"
    ],
    "equipmentRequired": "BARBELL",
    "skillLevel": "ADVANCED",
    "instructions": [
      "Bend over with torso strictly parallel to floor holding bar rested on ground.",
      "Explosively row bar to sternum without raising torso angle.",
      "Return bar to dead stop on floor before initiating next rep."
    ],
    "coachingCues": [
      "Bar returns to dead stop on floor each rep",
      "Torso stays 100% parallel to ground"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Single-Arm Dumbbell Row",
    "aliases": [
      "One-Arm DB Row",
      "Lawnmower Row",
      "Kroc Row"
    ],
    "movementPattern": "PULL_HORIZONTAL",
    "primaryMuscle": "Latissimus Dorsi",
    "secondaryMuscles": [
      "Rhomboids",
      "Biceps Brachii",
      "Forearms"
    ],
    "equipmentRequired": "DUMBBELLS",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Place one knee and hand on flat bench for support with spine parallel to floor.",
      "Hold dumbbell in opposite hand hanging straight down.",
      "Pull dumbbell up in slight J-curve toward hip crease keeping elbow close to side.",
      "Lower weight to full lat stretch at bottom."
    ],
    "coachingCues": [
      "Pull to the hip not the chest",
      "Full lat stretch at bottom",
      "No torso twisting"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Seated Cable Row",
    "aliases": [
      "Cable Row",
      "Low Cable Row",
      "Seated Row"
    ],
    "movementPattern": "PULL_HORIZONTAL",
    "primaryMuscle": "Rhomboids",
    "secondaryMuscles": [
      "Latissimus Dorsi",
      "Trapezius",
      "Biceps Brachii"
    ],
    "equipmentRequired": "CABLES",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Sit with feet braced on footrests holding V-bar attachment.",
      "Sit upright with chest proud and slight natural arch in lower back.",
      "Pull handles to abdomen driving elbows backward and retracting scapulae.",
      "Extend arms forward allowing lats to stretch without rounding lower back."
    ],
    "coachingCues": [
      "Chest proud",
      "Drive elbows back",
      "Controlled stretch"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Chest-Supported Incline Row",
    "aliases": [
      "Incline DB Row",
      "Seal Row",
      "Prone Incline Row"
    ],
    "movementPattern": "PULL_HORIZONTAL",
    "primaryMuscle": "Trapezius",
    "secondaryMuscles": [
      "Rhomboids",
      "Latissimus Dorsi",
      "Rear Deltoids",
      "Biceps Brachii"
    ],
    "equipmentRequired": "DUMBBELLS",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Lie face down on incline bench set to 30 to 45 degrees holding dumbbells.",
      "Allow arms to hang straight down with palms facing each other.",
      "Row dumbbells up squeezing shoulder blades together at apex.",
      "Lower weights to full stretch."
    ],
    "coachingCues": [
      "Zero lower back stress",
      "Pure upper back hypertrophy",
      "Pause at contraction"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "T-Bar Row",
    "aliases": [
      "Barbell T-Bar Row",
      "Chest Supported T-Bar"
    ],
    "movementPattern": "PULL_HORIZONTAL",
    "primaryMuscle": "Latissimus Dorsi",
    "secondaryMuscles": [
      "Rhomboids",
      "Trapezius",
      "Biceps Brachii"
    ],
    "equipmentRequired": "BARBELL",
    "skillLevel": "INTERMEDIATE",
    "instructions": [
      "Straddle landmine T-bar holding handles with neutral grip.",
      "Hinge hips back at 45 degrees with solid lumbar arch.",
      "Row bar to upper abdomen squeezing mid-back.",
      "Lower under control to full stretch."
    ],
    "coachingCues": [
      "Heavy mid-back builder",
      "Keep core braced tight"
    ],
    "contraindications": [
      "Lower back pain"
    ]
  },
  {
    "canonicalName": "Inverted Row",
    "aliases": [
      "Bodyweight Row",
      "Australian Pull-Up"
    ],
    "movementPattern": "PULL_HORIZONTAL",
    "primaryMuscle": "Rhomboids",
    "secondaryMuscles": [
      "Latissimus Dorsi",
      "Biceps Brachii",
      "Core"
    ],
    "equipmentRequired": "BODYWEIGHT",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Lie under a smith bar or suspension straps racked at waist height.",
      "Grip bar wider than shoulders and hang with body in straight rigid plank.",
      "Pull chest up to touch the bar driving elbows back.",
      "Lower body smoothly back to arms-extended position."
    ],
    "coachingCues": [
      "Plank straight as steel",
      "Touch chest to bar"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Meadows Row",
    "aliases": [
      "Landmine Row Single Arm"
    ],
    "movementPattern": "PULL_HORIZONTAL",
    "primaryMuscle": "Latissimus Dorsi",
    "secondaryMuscles": [
      "Upper Back",
      "Teres Major"
    ],
    "equipmentRequired": "BARBELL",
    "skillLevel": "INTERMEDIATE",
    "instructions": [
      "Stand perpendicular to loaded barbell sleeve in landmine base.",
      "Hinge forward holding thick collar with overhand grip.",
      "Row elbow up and back in wide arc.",
      "Lower to full deep stretch."
    ],
    "coachingCues": [
      "Overhand grip perpendicular to landmine collar",
      "Flare elbow out for lat & upper back sweep"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Machine Chest-Supported Row",
    "aliases": [
      "Iso-Lateral Machine Row"
    ],
    "movementPattern": "PULL_HORIZONTAL",
    "primaryMuscle": "Latissimus Dorsi",
    "secondaryMuscles": [
      "Rhomboids",
      "Trapezius"
    ],
    "equipmentRequired": "MACHINES",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Sit with chest braced against pad and adjust height so handles align with lower ribcage.",
      "Pull handles back squeezing shoulder blades.",
      "Return smoothly under control."
    ],
    "coachingCues": [
      "Brace chest against pad",
      "Full scapular protraction and retraction"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Overhand Pull-up",
    "aliases": [
      "Pull-Up",
      "Wide-Grip Pull-Up",
      "Strict Pull-Up"
    ],
    "movementPattern": "PULL_VERTICAL",
    "primaryMuscle": "Latissimus Dorsi",
    "secondaryMuscles": [
      "Biceps Brachii",
      "Rhomboids",
      "Teres Major",
      "Forearms"
    ],
    "equipmentRequired": "BODYWEIGHT",
    "skillLevel": "INTERMEDIATE",
    "instructions": [
      "Hang from horizontal pull-up bar with overhand grip wider than shoulders.",
      "Start from full dead hang with active depressed scapulae.",
      "Drive elbows down and back pulling body vertically until chin clears above bar.",
      "Lower under control through a 2-second eccentric cadence back to full dead hang."
    ],
    "coachingCues": [
      "Pull elbows down into pockets",
      "No kipping or leg swinging",
      "Chin fully above bar"
    ],
    "contraindications": [
      "Acute shoulder labrum tear",
      "Severe biceps tendinitis"
    ]
  },
  {
    "canonicalName": "Chin-up",
    "aliases": [
      "Underhand Pull-Up",
      "Close Grip Chin-Up"
    ],
    "movementPattern": "PULL_VERTICAL",
    "primaryMuscle": "Latissimus Dorsi",
    "secondaryMuscles": [
      "Biceps Brachii",
      "Pectoralis Major",
      "Forearms"
    ],
    "equipmentRequired": "BODYWEIGHT",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Hang from bar with supinated underhand grip shoulder-width apart.",
      "Pull chest upward toward bar using intense biceps and lat flexion.",
      "Clear chin over bar and lower under control."
    ],
    "coachingCues": [
      "Superior biceps recruitment",
      "Control full extension at bottom"
    ],
    "contraindications": [
      "Inner elbow medial epicondylitis (golfer\u2019s elbow)"
    ]
  },
  {
    "canonicalName": "Lat Pulldown",
    "aliases": [
      "Cable Lat Pulldown",
      "Wide Grip Lat Pulldown"
    ],
    "movementPattern": "PULL_VERTICAL",
    "primaryMuscle": "Latissimus Dorsi",
    "secondaryMuscles": [
      "Biceps Brachii",
      "Teres Major",
      "Rhomboids"
    ],
    "equipmentRequired": "CABLES",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Sit comfortably on lat machine with thigh pads locked down snugly.",
      "Grip bar with wide overhand grip.",
      "Lean back 10-15 degrees and pull bar down to upper clavicle squeezing lats.",
      "Allow bar to ascend with control back to full lat stretch overhead."
    ],
    "coachingCues": [
      "Pull with elbows not hands",
      "Do not lean back excessively"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Neutral Grip Pull-Up",
    "aliases": [
      "Parallel Grip Pull-Up"
    ],
    "movementPattern": "PULL_VERTICAL",
    "primaryMuscle": "Latissimus Dorsi",
    "secondaryMuscles": [
      "Brachialis",
      "Biceps Brachii"
    ],
    "equipmentRequired": "BODYWEIGHT",
    "skillLevel": "INTERMEDIATE",
    "instructions": [
      "Hang from parallel handles with palms facing each other.",
      "Pull vertically bringing chest to handle height.",
      "Lower under control."
    ],
    "coachingCues": [
      "Most shoulder-friendly pull-up variation",
      "Full dead-hang stretch"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Straight-Arm Cable Pulldown",
    "aliases": [
      "Cable Lat Pushdown",
      "Straight Arm Pulldown"
    ],
    "movementPattern": "PULL_VERTICAL",
    "primaryMuscle": "Latissimus Dorsi",
    "secondaryMuscles": [
      "Teres Major",
      "Triceps Brachii",
      "Core"
    ],
    "equipmentRequired": "CABLES",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Stand facing high cable stack holding straight bar with overhand grip.",
      "With slight forward torso lean and locked soft elbows, sweep bar down to thighs in an arc.",
      "Squeeze lats intensely at bottom and return bar to eye level."
    ],
    "coachingCues": [
      "Lock elbows static",
      "Isolates lats without bicep involvement"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Dumbbell Pullover",
    "aliases": [
      "Cross Bench DB Pullover"
    ],
    "movementPattern": "PULL_VERTICAL",
    "primaryMuscle": "Latissimus Dorsi",
    "secondaryMuscles": [
      "Pectoralis Major",
      "Triceps Brachii"
    ],
    "equipmentRequired": "DUMBBELLS",
    "skillLevel": "INTERMEDIATE",
    "instructions": [
      "Lie perpendicular across a flat bench with upper back supported and hips low.",
      "Hold single dumbbell by inner plate cup above chest.",
      "Lower dumbbell back in an arc over head feeling immense lat and ribcage stretch.",
      "Pull dumbbell back over chest using lats."
    ],
    "coachingCues": [
      "Keep hips dropped",
      "Deep lat stretch overhead"
    ],
    "contraindications": [
      "Shoulder hyper-laxity"
    ]
  },
  {
    "canonicalName": "Muscle-Up",
    "aliases": [
      "Bar Muscle-Up",
      "Ring Muscle-Up"
    ],
    "movementPattern": "PULL_VERTICAL",
    "primaryMuscle": "Latissimus Dorsi",
    "secondaryMuscles": [
      "Triceps Brachii",
      "Pectoralis Major",
      "Core"
    ],
    "equipmentRequired": "BODYWEIGHT",
    "skillLevel": "ADVANCED",
    "instructions": [
      "Hang with false grip or suicide grip on bar/rings.",
      "Pull explosively downward bringing sternum or hips toward bar.",
      "Transition shoulders forward over the bar into the bottom dip position.",
      "Press up to complete arm lockout."
    ],
    "coachingCues": [
      "Explosive pull to chest level",
      "Violent torso forward transition over bar"
    ],
    "contraindications": [
      "Shoulder impingement",
      "Rotator cuff tears"
    ]
  },
  {
    "canonicalName": "Close-Grip V-Bar Pulldown",
    "aliases": [
      "V Bar Lat Pulldown"
    ],
    "movementPattern": "PULL_VERTICAL",
    "primaryMuscle": "Latissimus Dorsi",
    "secondaryMuscles": [
      "Biceps Brachii",
      "Brachialis"
    ],
    "equipmentRequired": "CABLES",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Attach V-bar to lat machine and sit down.",
      "Pull handle down to mid-sternum pulling elbows in tight to ribs.",
      "Extend arms overhead to full stretch."
    ],
    "coachingCues": [
      "Deep stretch at top",
      "Pull handle to upper chest"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Barbell Bicep Curl",
    "aliases": [
      "Barbell Curl",
      "Standing Biceps Curl"
    ],
    "movementPattern": "ISOLATION",
    "primaryMuscle": "Biceps Brachii",
    "secondaryMuscles": [
      "Brachialis",
      "Forearms"
    ],
    "equipmentRequired": "BARBELL",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Stand tall holding barbell with shoulder-width underhand grip.",
      "Pin elbows to sides and curl bar upward in an arc toward shoulders.",
      "Squeeze biceps hard at top contraction without letting elbows drift forward.",
      "Lower bar through a 2-second eccentric cadence."
    ],
    "coachingCues": [
      "Elbows pinned to ribcage",
      "Zero body swinging or hip thrusting",
      "Full range of motion"
    ],
    "contraindications": [
      "Biceps tendon rupture risk"
    ]
  },
  {
    "canonicalName": "EZ-Bar Bicep Curl",
    "aliases": [
      "EZ Bar Curl"
    ],
    "movementPattern": "ISOLATION",
    "primaryMuscle": "Biceps Brachii",
    "secondaryMuscles": [
      "Brachialis",
      "Forearms"
    ],
    "equipmentRequired": "BARBELL",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Hold EZ-curl bar on undulating grips that reduce wrist strain.",
      "Curl upward to full contraction and lower smoothly."
    ],
    "coachingCues": [
      "Wrist-safe curl alternative",
      "Squeeze at top"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Incline Dumbbell Curl",
    "aliases": [
      "Incline DB Curl",
      "Incline Bicep Curl"
    ],
    "movementPattern": "ISOLATION",
    "primaryMuscle": "Biceps Brachii",
    "secondaryMuscles": [
      "Brachialis"
    ],
    "equipmentRequired": "DUMBBELLS",
    "skillLevel": "INTERMEDIATE",
    "instructions": [
      "Sit back on bench set to 45 to 60 degrees holding dumbbells with arms hanging vertically.",
      "Curl dumbbells upward while supinating wrists aggressively.",
      "Lower weights to extreme stretch at the bottom."
    ],
    "coachingCues": [
      "Biceps long head builder",
      "Keep upper arms perpendicular to floor throughout"
    ],
    "contraindications": [
      "Anterior shoulder pain"
    ]
  },
  {
    "canonicalName": "Dumbbell Hammer Curl",
    "aliases": [
      "Hammer Curl",
      "Neutral Grip DB Curl"
    ],
    "movementPattern": "ISOLATION",
    "primaryMuscle": "Brachialis",
    "secondaryMuscles": [
      "Biceps Brachii",
      "Forearms"
    ],
    "equipmentRequired": "DUMBBELLS",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Hold dumbbells at sides with palms facing each other (neutral grip).",
      "Curl weights upward without rotating wrists.",
      "Squeeze brachialis and forearms at top."
    ],
    "coachingCues": [
      "Builds upper arm thickness & forearm mass",
      "Strict elbow position"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Preacher Curl",
    "aliases": [
      "Barbell Preacher Curl",
      "Dumbbell Preacher Curl"
    ],
    "movementPattern": "ISOLATION",
    "primaryMuscle": "Biceps Brachii",
    "secondaryMuscles": [
      "Brachialis"
    ],
    "equipmentRequired": "BARBELL",
    "skillLevel": "INTERMEDIATE",
    "instructions": [
      "Sit at preacher bench with armpits snug against top pad and triceps rested flat.",
      "Grip bar with palms up and curl upward to 90 degrees.",
      "Lower smoothly without violently snapping elbows into hyperextension."
    ],
    "coachingCues": [
      "Isolates short head peak",
      "Never hyperextend elbows at bottom"
    ],
    "contraindications": [
      "Distal biceps tendon sensitivity"
    ]
  },
  {
    "canonicalName": "Dumbbell Concentration Curl",
    "aliases": [
      "Concentration Curl"
    ],
    "movementPattern": "ISOLATION",
    "primaryMuscle": "Biceps Brachii",
    "secondaryMuscles": [
      "Brachialis"
    ],
    "equipmentRequired": "DUMBBELLS",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Sit on bench with legs spread and brace back of upper arm against inner thigh.",
      "Curl dumbbell up toward face squeezing bicep peak.",
      "Lower with control."
    ],
    "coachingCues": [
      "Elbow braced against inner thigh",
      "Pure isolated peak contraction"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Spider Curl",
    "aliases": [
      "Prone Incline Curl"
    ],
    "movementPattern": "ISOLATION",
    "primaryMuscle": "Biceps Brachii",
    "secondaryMuscles": [
      "Brachialis"
    ],
    "equipmentRequired": "DUMBBELLS",
    "skillLevel": "INTERMEDIATE",
    "instructions": [
      "Lie face down on incline bench with arms hanging vertically off top edge.",
      "Curl dumbbells or EZ-bar upward toward forehead.",
      "Lower with control."
    ],
    "coachingCues": [
      "Zero momentum possible",
      "Peak short-head contraction"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Cable Bicep Curl",
    "aliases": [
      "Cable Curl",
      "High Cable Curl"
    ],
    "movementPattern": "ISOLATION",
    "primaryMuscle": "Biceps Brachii",
    "secondaryMuscles": [
      "Forearms"
    ],
    "equipmentRequired": "CABLES",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Attach straight bar or handles to low pulley.",
      "Curl upward to shoulders and lower smoothly."
    ],
    "coachingCues": [
      "Constant tension curve",
      "Smooth peak squeeze"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Reverse Barbell Curl",
    "aliases": [
      "Forearm Curl",
      "Overhand Barbell Curl"
    ],
    "movementPattern": "ISOLATION",
    "primaryMuscle": "Forearms",
    "secondaryMuscles": [
      "Brachialis",
      "Biceps Brachii"
    ],
    "equipmentRequired": "BARBELL",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Hold barbell with overhand (pronated) grip shoulder-width apart.",
      "Curl bar upward keeping wrists locked in line with forearms.",
      "Lower under control."
    ],
    "coachingCues": [
      "Overhand grip builds massive forearm extensor size",
      "Keep wrists neutral"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Zottman Curl",
    "aliases": [
      "Dumbbell Zottman Curl"
    ],
    "movementPattern": "ISOLATION",
    "primaryMuscle": "Biceps Brachii",
    "secondaryMuscles": [
      "Forearms",
      "Brachialis"
    ],
    "equipmentRequired": "DUMBBELLS",
    "skillLevel": "INTERMEDIATE",
    "instructions": [
      "Curl dumbbells upward with palms facing up.",
      "At top of curl, rotate wrists 180 degrees so palms face downward.",
      "Lower dumbbells slowly with overhand grip to work forearms."
    ],
    "coachingCues": [
      "Supinate on the way up, pronate on the way down",
      "Complete arm builder"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Triceps Rope Pushdown",
    "aliases": [
      "Cable Triceps Pushdown",
      "Rope Pushdown"
    ],
    "movementPattern": "ISOLATION",
    "primaryMuscle": "Triceps Brachii",
    "secondaryMuscles": [
      "Forearms"
    ],
    "equipmentRequired": "CABLES",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Attach rope to high cable and grip ends with thumbs facing up.",
      "Pin elbows to sides and push rope down extending arms fully.",
      "Spread rope ends apart at bottom lockout for peak lateral head contraction.",
      "Return to 90 degrees elbow flexion."
    ],
    "coachingCues": [
      "Elbows pinned to sides",
      "Spread rope wide at bottom",
      "Full triceps squeeze"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Straight-Bar Triceps Pushdown",
    "aliases": [
      "Bar Triceps Pushdown"
    ],
    "movementPattern": "ISOLATION",
    "primaryMuscle": "Triceps Brachii",
    "secondaryMuscles": [],
    "equipmentRequired": "CABLES",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Attach straight bar to high cable.",
      "Push bar straight down until arms are locked out.",
      "Control return to 90 degrees."
    ],
    "coachingCues": [
      "Heavy overload pushdown",
      "Keep elbows locked in place"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Lying Triceps Extension (Skullcrusher)",
    "aliases": [
      "Skullcrusher",
      "EZ Bar Skullcrusher",
      "Lying Triceps Extension"
    ],
    "movementPattern": "ISOLATION",
    "primaryMuscle": "Triceps Brachii",
    "secondaryMuscles": [],
    "equipmentRequired": "BARBELL",
    "skillLevel": "INTERMEDIATE",
    "instructions": [
      "Lie supine on flat bench holding EZ-bar above chest with narrow overhand grip.",
      "Keep upper arms angled slightly backward past vertical.",
      "Bend elbows lowering bar towards forehead or crown of head.",
      "Extend elbows pressing bar back to starting position."
    ],
    "coachingCues": [
      "Keep elbows pointed up",
      "Control descent to protect forehead",
      "Long head stretch"
    ],
    "contraindications": [
      "Elbow tendinitis (triceps tendinopathy)"
    ]
  },
  {
    "canonicalName": "Overhead Dumbbell Triceps Extension",
    "aliases": [
      "French Press",
      "Overhead DB Extension"
    ],
    "movementPattern": "ISOLATION",
    "primaryMuscle": "Triceps Brachii",
    "secondaryMuscles": [],
    "equipmentRequired": "DUMBBELLS",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Sit upright holding a dumbbell overhead with both hands cupping the upper plate.",
      "Lower dumbbell behind head flexing elbows fully.",
      "Press dumbbell back overhead to lockout."
    ],
    "coachingCues": [
      "Deep long-head triceps stretch",
      "Keep ribcage pulled down"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Cable Overhead Triceps Extension",
    "aliases": [
      "Rope Overhead Extension"
    ],
    "movementPattern": "ISOLATION",
    "primaryMuscle": "Triceps Brachii",
    "secondaryMuscles": [],
    "equipmentRequired": "CABLES",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Face away from high cable pulley holding rope over head.",
      "Extend arms forward overhead to full triceps lockout.",
      "Control return back behind head."
    ],
    "coachingCues": [
      "Constant overhead stretch",
      "Keep elbows high"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Triceps Kickback",
    "aliases": [
      "Dumbbell Kickback",
      "Cable Kickback"
    ],
    "movementPattern": "ISOLATION",
    "primaryMuscle": "Triceps Brachii",
    "secondaryMuscles": [],
    "equipmentRequired": "DUMBBELLS",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Hinge forward at 45 degrees holding dumbbell with upper arm pinned to torso.",
      "Extend elbow backward until arm is completely straight.",
      "Pause and squeeze, then return to 90 degrees."
    ],
    "coachingCues": [
      "Pin upper arm parallel to floor",
      "Squeeze triceps at top lockout"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Standing Calf Raise",
    "aliases": [
      "Machine Calf Raise",
      "Barbell Calf Raise"
    ],
    "movementPattern": "ISOLATION",
    "primaryMuscle": "Gastrocnemius",
    "secondaryMuscles": [
      "Soleus"
    ],
    "equipmentRequired": "MACHINES",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Place balls of feet on platform with heels hanging off edge.",
      "Lower heels deep below step feeling full calf stretch.",
      "Drive up onto big toes as high as possible holding peak contraction for 1 second.",
      "Lower with strict 3-second negative."
    ],
    "coachingCues": [
      "Pause 2 seconds at full bottom stretch",
      "Explosive drive onto big toe"
    ],
    "contraindications": [
      "Achilles tendinopathy"
    ]
  },
  {
    "canonicalName": "Seated Calf Raise",
    "aliases": [
      "Machine Seated Calf"
    ],
    "movementPattern": "ISOLATION",
    "primaryMuscle": "Soleus",
    "secondaryMuscles": [
      "Gastrocnemius"
    ],
    "equipmentRequired": "MACHINES",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Sit in machine with knees bent at 90 degrees and pad locked across thighs.",
      "Lower heels into deep stretch and drive up onto balls of feet."
    ],
    "coachingCues": [
      "Bypasses gastrocnemius to isolate soleus depth",
      "Full stretch and peak squeeze"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Tibialis Raise",
    "aliases": [
      "Toe Raise",
      "Tibialis Anterior Raise"
    ],
    "movementPattern": "ISOLATION",
    "primaryMuscle": "Calves",
    "secondaryMuscles": [],
    "equipmentRequired": "BODYWEIGHT",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Lean back against a wall with heels 1-2 feet away on floor.",
      "Lift toes as high as possible toward shins flexing tibialis anterior.",
      "Lower under control."
    ],
    "coachingCues": [
      "Anterior shin bulletproofing",
      "Full ankle dorsiflexion"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Barbell Shrug",
    "aliases": [
      "Barbell Trap Shrug"
    ],
    "movementPattern": "ISOLATION",
    "primaryMuscle": "Trapezius",
    "secondaryMuscles": [
      "Forearms"
    ],
    "equipmentRequired": "BARBELL",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Hold barbell at thighs with overhand grip.",
      "Elevate shoulders straight up toward ears with maximal trap contraction.",
      "Hold at apex for 1 second and lower smoothly."
    ],
    "coachingCues": [
      "Shrug straight up to ears",
      "Do not roll shoulders"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Dumbbell Shrug",
    "aliases": [
      "DB Shrug"
    ],
    "movementPattern": "ISOLATION",
    "primaryMuscle": "Trapezius",
    "secondaryMuscles": [
      "Forearms"
    ],
    "equipmentRequired": "DUMBBELLS",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Hold heavy dumbbells at your sides.",
      "Shrug shoulders straight up toward ears.",
      "Lower under control."
    ],
    "coachingCues": [
      "Neutral hand position at sides",
      "Straight vertical shrug"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Hanging Leg Raise",
    "aliases": [
      "Toes to Bar",
      "Hanging Knee Raise"
    ],
    "movementPattern": "CORE",
    "primaryMuscle": "Rectus Abdominis",
    "secondaryMuscles": [
      "Hip Flexors",
      "Obliques",
      "Forearms"
    ],
    "equipmentRequired": "PULL_UP_BAR",
    "skillLevel": "INTERMEDIATE",
    "instructions": [
      "Hang from pull-up bar with overhand grip and active depressed shoulders.",
      "Brace abs and curl pelvis upward, bringing feet all the way to bar height.",
      "Lower legs slowly without swinging body."
    ],
    "coachingCues": [
      "Roll pelvis upward",
      "Zero momentum swinging",
      "Full abdominal contraction"
    ],
    "contraindications": [
      "Acute lumbar disc herniation"
    ]
  },
  {
    "canonicalName": "Hanging Knee Raise",
    "aliases": [
      "Captain's Chair Knee Raise"
    ],
    "movementPattern": "CORE",
    "primaryMuscle": "Rectus Abdominis",
    "secondaryMuscles": [
      "Hip Flexors"
    ],
    "equipmentRequired": "PULL_UP_BAR",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Hang from bar or mount captain's chair station.",
      "Drive knees upward toward sternum curling pelvis.",
      "Lower slowly."
    ],
    "coachingCues": [
      "Curl knees into chest",
      "Regression for straight leg raise"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Kneeling Cable Crunch",
    "aliases": [
      "Cable Ab Crunch",
      "Cable Crunch"
    ],
    "movementPattern": "CORE",
    "primaryMuscle": "Rectus Abdominis",
    "secondaryMuscles": [
      "Obliques"
    ],
    "equipmentRequired": "CABLES",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Kneel facing cable stack holding rope handles beside ears.",
      "Flex spine curling elbows down into knees like an accordion.",
      "Uncurl back to starting position maintaining abdominal tension."
    ],
    "coachingCues": [
      "Crunch your abs like an accordion",
      "Do not sit back on heels"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Ab Wheel Rollout",
    "aliases": [
      "Ab Rollout",
      "Wheel Rollout"
    ],
    "movementPattern": "CORE",
    "primaryMuscle": "Rectus Abdominis",
    "secondaryMuscles": [
      "Latissimus Dorsi",
      "Shoulders",
      "Hip Flexors"
    ],
    "equipmentRequired": "BODYWEIGHT",
    "skillLevel": "ADVANCED",
    "instructions": [
      "Kneel on pad holding ab roller handles with arms extended below shoulders.",
      "Roll wheel forward extending hips and torso until body hovers just above floor.",
      "Pull through abs and lats to return to starting position."
    ],
    "coachingCues": [
      "Posterior pelvic tilt",
      "Do not let lower back sag or arch"
    ],
    "contraindications": [
      "Lower back instability"
    ]
  },
  {
    "canonicalName": "Cable Woodchopper",
    "aliases": [
      "Woodchopper",
      "High to Low Cable Chop"
    ],
    "movementPattern": "CORE",
    "primaryMuscle": "Obliques",
    "secondaryMuscles": [
      "Rectus Abdominis",
      "Shoulders"
    ],
    "equipmentRequired": "CABLES",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Stand sideways to cable stack holding handle with both hands high.",
      "Rotate torso diagonally downward across body pivoting on rear foot.",
      "Control return to starting height."
    ],
    "coachingCues": [
      "Rotational core power",
      "Pivot rear foot"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Forearm Plank",
    "aliases": [
      "Plank",
      "Standard Plank"
    ],
    "movementPattern": "CORE",
    "primaryMuscle": "Rectus Abdominis",
    "secondaryMuscles": [
      "Transverse Abdominis",
      "Gluteus Maximus",
      "Shoulders"
    ],
    "equipmentRequired": "BODYWEIGHT",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Support bodyweight on forearms and toes in a flat horizontal line.",
      "Squeeze glutes, brace abs, and hold position statically."
    ],
    "coachingCues": [
      "Pull elbows toward toes isometrically",
      "Breathe through brace"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Side Plank",
    "aliases": [
      "Lateral Plank"
    ],
    "movementPattern": "CORE",
    "primaryMuscle": "Obliques",
    "secondaryMuscles": [
      "Gluteus Medius",
      "Transverse Abdominis"
    ],
    "equipmentRequired": "BODYWEIGHT",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Lie on side supported on one forearm and stacked feet.",
      "Raise hips until body forms a straight diagonal line.",
      "Hold statically for prescribed time."
    ],
    "coachingCues": [
      "Elevate hip high",
      "Straight line from head to ankle"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Dragon Flag",
    "aliases": [
      "Bruce Lee Dragon Flag"
    ],
    "movementPattern": "CORE",
    "primaryMuscle": "Rectus Abdominis",
    "secondaryMuscles": [
      "Core",
      "Latissimus Dorsi"
    ],
    "equipmentRequired": "BODYWEIGHT",
    "skillLevel": "ADVANCED",
    "instructions": [
      "Lie on flat bench gripping handles or bench edges behind head.",
      "Raise entire torso and legs straight up toward ceiling supported only on shoulders.",
      "Lower body slowly toward bench maintaining rigid straight line from toes to shoulders.",
      "Stop 1 inch above bench and raise back up."
    ],
    "coachingCues": [
      "Pivot only at upper back",
      "Body remains as stiff as a board"
    ],
    "contraindications": [
      "Severe lower back weakness"
    ]
  },
  {
    "canonicalName": "L-Sit",
    "aliases": [
      "Parallette L-Sit",
      "Floor L-Sit"
    ],
    "movementPattern": "CORE",
    "primaryMuscle": "Rectus Abdominis",
    "secondaryMuscles": [
      "Hip Flexors",
      "Triceps Brachii"
    ],
    "equipmentRequired": "BODYWEIGHT",
    "skillLevel": "ADVANCED",
    "instructions": [
      "Support bodyweight on parallettes, dip bars, or floor with arms locked straight.",
      "Lift legs straight ahead parallel to floor creating an L shape.",
      "Hold position statically."
    ],
    "coachingCues": [
      "Lock knees completely straight",
      "Depress shoulders hard"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Russian Twist",
    "aliases": [
      "Weighted Russian Twist"
    ],
    "movementPattern": "CORE",
    "primaryMuscle": "Obliques",
    "secondaryMuscles": [
      "Rectus Abdominis"
    ],
    "equipmentRequired": "BODYWEIGHT",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Sit on floor with knees bent, leaning torso back at 45 degrees.",
      "Rotate shoulders and arms from side to side tapping weight on floor beside hips."
    ],
    "coachingCues": [
      "Rotate from ribcage not just arms",
      "Elevate feet for added resistance"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Pallof Press",
    "aliases": [
      "Cable Anti-Rotation Press"
    ],
    "movementPattern": "CORE",
    "primaryMuscle": "Transverse Abdominis",
    "secondaryMuscles": [
      "Obliques"
    ],
    "equipmentRequired": "CABLES",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Stand perpendicular to cable pulley holding handle at center of sternum.",
      "Press arms straight out ahead resisting cable rotation.",
      "Hold for 2 seconds and bring hands back to chest."
    ],
    "coachingCues": [
      "Anti-rotation gold standard",
      "Resist the cable twist"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Decline Weighted Sit-Up",
    "aliases": [
      "Decline Sit-Up"
    ],
    "movementPattern": "CORE",
    "primaryMuscle": "Rectus Abdominis",
    "secondaryMuscles": [
      "Hip Flexors"
    ],
    "equipmentRequired": "BODYWEIGHT",
    "skillLevel": "INTERMEDIATE",
    "instructions": [
      "Lock legs into decline bench holding weight plate to chest.",
      "Lower torso under control and flex abdominals to sit up."
    ],
    "coachingCues": [
      "Curl spine vertebra by vertebra",
      "Hold weight plate against chest"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Farmers Walk",
    "aliases": [
      "Farmers Carry",
      "Heavy Dumbbell Carry",
      "Trap Bar Carry"
    ],
    "movementPattern": "CARRY",
    "primaryMuscle": "Trapezius",
    "secondaryMuscles": [
      "Forearms",
      "Core",
      "Gluteus Maximus",
      "Calves"
    ],
    "equipmentRequired": "DUMBBELLS",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Deadlift heavy dumbbells or trap bar to hip height.",
      "Walk forward with upright posture and short, controlled strides.",
      "Keep core braced and shoulders packed down."
    ],
    "coachingCues": [
      "Walk like you own the room",
      "Crush the handles with grip",
      "Zero lateral sway"
    ],
    "contraindications": [
      "Acute wrist or grip injury"
    ]
  },
  {
    "canonicalName": "Suitcase Carry",
    "aliases": [
      "Unilateral Farmer Carry"
    ],
    "movementPattern": "CARRY",
    "primaryMuscle": "Obliques",
    "secondaryMuscles": [
      "Forearms",
      "Trapezius",
      "Gluteus Medius"
    ],
    "equipmentRequired": "DUMBBELLS",
    "skillLevel": "INTERMEDIATE",
    "instructions": [
      "Hold a heavy dumbbell in one hand only with torso perfectly upright.",
      "Walk forward resisting lateral flexion."
    ],
    "coachingCues": [
      "Anti-lateral flexion core stability",
      "Keep shoulders square and level"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Overhead Waiter Carry",
    "aliases": [
      "Single Arm Overhead Carry"
    ],
    "movementPattern": "CARRY",
    "primaryMuscle": "Shoulders",
    "secondaryMuscles": [
      "Core",
      "Trapezius"
    ],
    "equipmentRequired": "DUMBBELLS",
    "skillLevel": "INTERMEDIATE",
    "instructions": [
      "Press dumbbell or kettlebell overhead to complete arm lockout.",
      "Walk forward with steady strides keeping bell stable overhead."
    ],
    "coachingCues": [
      "Lock elbow straight",
      "Ribs pulled down"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Sandbag Bear Hug Carry",
    "aliases": [
      "Sandbag Carry",
      "Chest Carry"
    ],
    "movementPattern": "CARRY",
    "primaryMuscle": "Upper Back",
    "secondaryMuscles": [
      "Core",
      "Biceps",
      "Erector Spinae"
    ],
    "equipmentRequired": "BODYWEIGHT",
    "skillLevel": "INTERMEDIATE",
    "instructions": [
      "Lap heavy sandbag and wrap arms tightly around its center.",
      "Stand tall and carry for distance or time with short powerful strides."
    ],
    "coachingCues": [
      "Bear hug sandbag tight to chest",
      "Lean slightly back into heavy load"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Heavy Sled Push",
    "aliases": [
      "Prowler Push"
    ],
    "movementPattern": "CARRY",
    "primaryMuscle": "Quadriceps",
    "secondaryMuscles": [
      "Gluteus Maximus",
      "Calves",
      "Core"
    ],
    "equipmentRequired": "MACHINES",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Grip high or low handles of weighted sled with arms locked.",
      "Drive legs aggressively pushing sled forward across turf."
    ],
    "coachingCues": [
      "Drive knees high",
      "Triple extension through ankles, knees and hips"
    ],
    "contraindications": []
  },
  {
    "canonicalName": "Sled Drag",
    "aliases": [
      "Reverse Sled Pull",
      "Backward Sled Drag"
    ],
    "movementPattern": "CARRY",
    "primaryMuscle": "Quadriceps",
    "secondaryMuscles": [
      "Knee Stabilizers",
      "Calves"
    ],
    "equipmentRequired": "MACHINES",
    "skillLevel": "BEGINNER",
    "instructions": [
      "Attach strap around waist facing sled.",
      "Walk backward with powerful quad contractions dragging sled."
    ],
    "coachingCues": [
      "Knee rehab and VMO quad builder",
      "Step backward heel to toe"
    ],
    "contraindications": []
  }
];

module.exports = exercisesData;
