/**
 * Curated Pre-Built Workout Routine Templates for RepReaper
 * Contains 10 world-renowned training splits and workout templates.
 */

const routinesSeedData = [
  // 1. PUSH / PULL / LEGS (6-DAY)
  {
    name: 'Reaper Push-Pull-Legs (PPL) - Hypertrophy Mastery',
    description: 'The world-standard 6-day hypertrophy protocol. High frequency, optimal volume distribution, and maximum recovery pacing.',
    splitType: 'PUSH_PULL_LEGS',
    daysPerWeek: 6,
    isTemplate: true,
    schedule: [
      {
        dayNumber: 1,
        dayName: 'Push A (Chest Focus & Shoulders)',
        targetMuscleGroups: ['Chest', 'Anterior Deltoids', 'Triceps'],
        isRestDay: false,
        exercises: [
          { exerciseName: 'Barbell Bench Press', orderIndex: 0, targetSets: 4, targetRepsMin: 6, targetRepsMax: 8, targetRpe: 8, restSeconds: 120, notes: 'Heavy compound chest anchor' },
          { exerciseName: 'Incline Dumbbell Bench Press', orderIndex: 1, targetSets: 3, targetRepsMin: 8, targetRepsMax: 10, targetRpe: 8, restSeconds: 90, notes: 'Upper clavicular head focus' },
          { exerciseName: 'Seated Dumbbell Shoulder Press', orderIndex: 2, targetSets: 3, targetRepsMin: 8, targetRepsMax: 12, targetRpe: 8, restSeconds: 90, notes: 'Vertical pressing volume' },
          { exerciseName: 'Standing Dumbbell Lateral Raise', orderIndex: 3, targetSets: 4, targetRepsMin: 12, targetRepsMax: 15, targetRpe: 9, restSeconds: 60, notes: 'Side delt cap isolation' },
          { exerciseName: 'Triceps Rope Pushdown', orderIndex: 4, targetSets: 3, targetRepsMin: 10, targetRepsMax: 12, targetRpe: 9, restSeconds: 60, notes: 'Lateral tricep horseshoe' },
          { exerciseName: 'Parallel Bar Dips', orderIndex: 5, targetSets: 3, targetRepsMin: 8, targetRepsMax: 12, targetRpe: 8, restSeconds: 90, notes: 'Lower pec & tricep finisher' },
        ],
      },
      {
        dayNumber: 2,
        dayName: 'Pull A (Lat Width & Upper Back)',
        targetMuscleGroups: ['Lats', 'Upper Back', 'Rear Deltoids', 'Biceps'],
        isRestDay: false,
        exercises: [
          { exerciseName: 'Overhand Pull-up', orderIndex: 0, targetSets: 4, targetRepsMin: 6, targetRepsMax: 10, targetRpe: 8, restSeconds: 120, notes: 'Strict vertical pull anchor' },
          { exerciseName: 'Bent-Over Barbell Row', orderIndex: 1, targetSets: 4, targetRepsMin: 6, targetRepsMax: 8, targetRpe: 8, restSeconds: 120, notes: 'Torso hinge mid-back density' },
          { exerciseName: 'Seated Cable Row', orderIndex: 2, targetSets: 3, targetRepsMin: 10, targetRepsMax: 12, targetRpe: 8, restSeconds: 90, notes: 'Close-grip rhomboid squeeze' },
          { exerciseName: 'Face Pull', orderIndex: 3, targetSets: 4, targetRepsMin: 15, targetRepsMax: 20, targetRpe: 8, restSeconds: 60, notes: 'Rotator cuff & rear delts' },
          { exerciseName: 'Barbell Bicep Curl', orderIndex: 4, targetSets: 3, targetRepsMin: 8, targetRepsMax: 10, targetRpe: 8, restSeconds: 75, notes: 'Supinated heavy arm builder' },
          { exerciseName: 'Dumbbell Hammer Curl', orderIndex: 5, targetSets: 3, targetRepsMin: 10, targetRepsMax: 12, targetRpe: 9, restSeconds: 60, notes: 'Brachialis & forearm thickness' },
        ],
      },
      {
        dayNumber: 3,
        dayName: 'Legs A (Quad Drive & Calves)',
        targetMuscleGroups: ['Quadriceps', 'Gluteus Maximus', 'Calves', 'Core'],
        isRestDay: false,
        exercises: [
          { exerciseName: 'Barbell Back Squat', orderIndex: 0, targetSets: 4, targetRepsMin: 6, targetRepsMax: 8, targetRpe: 8, restSeconds: 150, notes: 'Primary quad king' },
          { exerciseName: 'Leg Press', orderIndex: 1, targetSets: 3, targetRepsMin: 10, targetRepsMax: 12, targetRpe: 8, restSeconds: 90, notes: 'Controlled quad overload' },
          { exerciseName: 'Bulgarian Split Squat', orderIndex: 2, targetSets: 3, targetRepsMin: 8, targetRepsMax: 10, targetRpe: 9, restSeconds: 90, notes: 'Unilateral quad & glute depth' },
          { exerciseName: 'Leg Extension', orderIndex: 3, targetSets: 3, targetRepsMin: 12, targetRepsMax: 15, targetRpe: 9, restSeconds: 60, notes: 'Rectus femoris peak contraction' },
          { exerciseName: 'Standing Calf Raise', orderIndex: 4, targetSets: 4, targetRepsMin: 12, targetRepsMax: 15, targetRpe: 9, restSeconds: 60, notes: 'Gastrocnemius full stretch' },
          { exerciseName: 'Hanging Leg Raise', orderIndex: 5, targetSets: 3, targetRepsMin: 12, targetRepsMax: 15, targetRpe: 8, restSeconds: 60, notes: 'Lower abs & hip flexor control' },
        ],
      },
      {
        dayNumber: 4,
        dayName: 'Push B (Overhead Power & Upper Pecs)',
        targetMuscleGroups: ['Shoulders', 'Upper Chest', 'Triceps'],
        isRestDay: false,
        exercises: [
          { exerciseName: 'Standing Overhead Press', orderIndex: 0, targetSets: 4, targetRepsMin: 5, targetRepsMax: 8, targetRpe: 8, restSeconds: 120, notes: 'Strict vertical press anchor' },
          { exerciseName: 'Flat Dumbbell Bench Press', orderIndex: 1, targetSets: 3, targetRepsMin: 8, targetRepsMax: 10, targetRpe: 8, restSeconds: 90, notes: 'Deep chest stretch' },
          { exerciseName: 'Arnold Press', orderIndex: 2, targetSets: 3, targetRepsMin: 10, targetRepsMax: 12, targetRpe: 8, restSeconds: 75, notes: 'Multi-angle delt rotation' },
          { exerciseName: 'Cable Chest Fly', orderIndex: 3, targetSets: 3, targetRepsMin: 12, targetRepsMax: 15, targetRpe: 9, restSeconds: 60, notes: 'Constant tension chest squeeze' },
          { exerciseName: 'Lying Triceps Extension (Skullcrusher)', orderIndex: 4, targetSets: 3, targetRepsMin: 8, targetRepsMax: 12, targetRpe: 8, restSeconds: 75, notes: 'Triceps long head overload' },
        ],
      },
      {
        dayNumber: 5,
        dayName: 'Pull B (Deadlift & Posterior Chain Thickness)',
        targetMuscleGroups: ['Hamstrings', 'Erector Spinae', 'Lats', 'Biceps'],
        isRestDay: false,
        exercises: [
          { exerciseName: 'Conventional Barbell Deadlift', orderIndex: 0, targetSets: 3, targetRepsMin: 5, targetRepsMax: 5, targetRpe: 8, restSeconds: 180, notes: 'Total body posterior chain titan' },
          { exerciseName: 'Lat Pulldown', orderIndex: 1, targetSets: 4, targetRepsMin: 8, targetRepsMax: 12, targetRpe: 8, restSeconds: 90, notes: 'Wide grip lat wing focus' },
          { exerciseName: 'Single-Arm Dumbbell Row', orderIndex: 2, targetSets: 3, targetRepsMin: 8, targetRepsMax: 10, targetRpe: 8, restSeconds: 90, notes: 'Heavy unilateral lat pull' },
          { exerciseName: 'Chest-Supported Incline Row', orderIndex: 3, targetSets: 3, targetRepsMin: 10, targetRepsMax: 12, targetRpe: 8, restSeconds: 75, notes: 'Mid-trapezius & upper back' },
          { exerciseName: 'Incline Dumbbell Curl', orderIndex: 4, targetSets: 3, targetRepsMin: 10, targetRepsMax: 12, targetRpe: 9, restSeconds: 60, notes: 'Biceps long head peak' },
        ],
      },
      {
        dayNumber: 6,
        dayName: 'Legs B (Hamstrings & Glute Dominance)',
        targetMuscleGroups: ['Hamstrings', 'Glutes', 'Calves', 'Core'],
        isRestDay: false,
        exercises: [
          { exerciseName: 'Romanian Deadlift', orderIndex: 0, targetSets: 4, targetRepsMin: 8, targetRepsMax: 10, targetRpe: 8, restSeconds: 120, notes: 'Deep hamstring hinge stretch' },
          { exerciseName: 'Barbell Hip Thrust', orderIndex: 1, targetSets: 4, targetRepsMin: 8, targetRepsMax: 12, targetRpe: 8, restSeconds: 90, notes: 'Gluteus maximus peak torque' },
          { exerciseName: 'Hack Squat', orderIndex: 2, targetSets: 3, targetRepsMin: 10, targetRepsMax: 12, targetRpe: 8, restSeconds: 90, notes: 'Deep knee flexion quad load' },
          { exerciseName: 'Seated Leg Curl', orderIndex: 3, targetSets: 3, targetRepsMin: 12, targetRepsMax: 15, targetRpe: 9, restSeconds: 60, notes: 'Hamstrings isolation in hip flexion' },
          { exerciseName: 'Farmers Walk', orderIndex: 4, targetSets: 4, targetRepsMin: 40, targetRepsMax: 60, targetRpe: 8, restSeconds: 90, notes: 'Heavy trap, core & grip carry' },
          { exerciseName: 'Kneeling Cable Crunch', orderIndex: 5, targetSets: 3, targetRepsMin: 12, targetRepsMax: 15, targetRpe: 8, restSeconds: 60, notes: 'Spinal flexion ab loading' },
        ],
      },
    ],
  },

  // 2. UPPER / LOWER POWER & HYPERTROPHY (4-DAY)
  {
    name: 'Upper / Lower Strength & Hypertrophy (PHUL Protocol)',
    description: 'The premier 4-day hybrid split blending pure neural strength progression with high-volume metabolic hypertrophy.',
    splitType: 'UPPER_LOWER',
    daysPerWeek: 4,
    isTemplate: true,
    schedule: [
      {
        dayNumber: 1,
        dayName: 'Upper Body Power',
        targetMuscleGroups: ['Chest', 'Back', 'Shoulders', 'Arms'],
        isRestDay: false,
        exercises: [
          { exerciseName: 'Barbell Bench Press', orderIndex: 0, targetSets: 4, targetRepsMin: 3, targetRepsMax: 5, targetRpe: 8, restSeconds: 180, notes: 'Heavy power pressing' },
          { exerciseName: 'Bent-Over Barbell Row', orderIndex: 1, targetSets: 4, targetRepsMin: 4, targetRepsMax: 6, targetRpe: 8, restSeconds: 150, notes: 'Heavy power pull' },
          { exerciseName: 'Standing Overhead Press', orderIndex: 2, targetSets: 3, targetRepsMin: 5, targetRepsMax: 6, targetRpe: 8, restSeconds: 120, notes: 'Overhead strength' },
          { exerciseName: 'Overhand Pull-up', orderIndex: 3, targetSets: 3, targetRepsMin: 6, targetRepsMax: 8, targetRpe: 8, restSeconds: 120, notes: 'Weighted or strict bodyweight' },
          { exerciseName: 'Barbell Bicep Curl', orderIndex: 4, targetSets: 3, targetRepsMin: 6, targetRepsMax: 8, targetRpe: 8, restSeconds: 90, notes: 'Arm power' },
          { exerciseName: 'Parallel Bar Dips', orderIndex: 5, targetSets: 3, targetRepsMin: 6, targetRepsMax: 8, targetRpe: 8, restSeconds: 90, notes: 'Triceps power' },
        ],
      },
      {
        dayNumber: 2,
        dayName: 'Lower Body Power',
        targetMuscleGroups: ['Quadriceps', 'Hamstrings', 'Glutes', 'Calves'],
        isRestDay: false,
        exercises: [
          { exerciseName: 'Barbell Back Squat', orderIndex: 0, targetSets: 4, targetRepsMin: 3, targetRepsMax: 5, targetRpe: 8, restSeconds: 180, notes: 'Heavy squat anchor' },
          { exerciseName: 'Conventional Barbell Deadlift', orderIndex: 1, targetSets: 3, targetRepsMin: 3, targetRepsMax: 5, targetRpe: 8, restSeconds: 180, notes: 'Maximal deadlift pull' },
          { exerciseName: 'Leg Press', orderIndex: 2, targetSets: 3, targetRepsMin: 8, targetRepsMax: 10, targetRpe: 8, restSeconds: 120, notes: 'Secondary leg power' },
          { exerciseName: 'Standing Calf Raise', orderIndex: 3, targetSets: 4, targetRepsMin: 8, targetRepsMax: 10, targetRpe: 9, restSeconds: 75, notes: 'Heavy calf drive' },
          { exerciseName: 'Hanging Leg Raise', orderIndex: 4, targetSets: 3, targetRepsMin: 10, targetRepsMax: 12, targetRpe: 8, restSeconds: 60, notes: 'Core stabilization' },
        ],
      },
      {
        dayNumber: 3,
        dayName: 'Upper Body Hypertrophy',
        targetMuscleGroups: ['Chest', 'Back', 'Deltoids', 'Arms'],
        isRestDay: false,
        exercises: [
          { exerciseName: 'Incline Dumbbell Bench Press', orderIndex: 0, targetSets: 4, targetRepsMin: 8, targetRepsMax: 12, targetRpe: 8, restSeconds: 90, notes: 'Upper chest volume' },
          { exerciseName: 'Lat Pulldown', orderIndex: 1, targetSets: 4, targetRepsMin: 8, targetRepsMax: 12, targetRpe: 8, restSeconds: 90, notes: 'Lat flare focus' },
          { exerciseName: 'Seated Cable Row', orderIndex: 2, targetSets: 3, targetRepsMin: 10, targetRepsMax: 12, targetRpe: 8, restSeconds: 75, notes: 'Mid-back contraction' },
          { exerciseName: 'Standing Dumbbell Lateral Raise', orderIndex: 3, targetSets: 4, targetRepsMin: 12, targetRepsMax: 15, targetRpe: 9, restSeconds: 60, notes: 'Side delt pump' },
          { exerciseName: 'Incline Dumbbell Curl', orderIndex: 4, targetSets: 3, targetRepsMin: 10, targetRepsMax: 12, targetRpe: 9, restSeconds: 60, notes: 'Bicep stretch' },
          { exerciseName: 'Triceps Rope Pushdown', orderIndex: 5, targetSets: 3, targetRepsMin: 10, targetRepsMax: 12, targetRpe: 9, restSeconds: 60, notes: 'Triceps pump' },
        ],
      },
      {
        dayNumber: 4,
        dayName: 'Lower Body Hypertrophy',
        targetMuscleGroups: ['Quadriceps', 'Hamstrings', 'Glutes', 'Calves', 'Core'],
        isRestDay: false,
        exercises: [
          { exerciseName: 'Romanian Deadlift', orderIndex: 0, targetSets: 4, targetRepsMin: 8, targetRepsMax: 12, targetRpe: 8, restSeconds: 120, notes: 'Hamstrings volume' },
          { exerciseName: 'Bulgarian Split Squat', orderIndex: 1, targetSets: 3, targetRepsMin: 10, targetRepsMax: 12, targetRpe: 8, restSeconds: 90, notes: 'Unilateral quad overload' },
          { exerciseName: 'Leg Extension', orderIndex: 2, targetSets: 3, targetRepsMin: 12, targetRepsMax: 15, targetRpe: 9, restSeconds: 60, notes: 'Quad pump' },
          { exerciseName: 'Seated Leg Curl', orderIndex: 3, targetSets: 3, targetRepsMin: 12, targetRepsMax: 15, targetRpe: 9, restSeconds: 60, notes: 'Hamstrings squeeze' },
          { exerciseName: 'Kneeling Cable Crunch', orderIndex: 4, targetSets: 3, targetRepsMin: 12, targetRepsMax: 15, targetRpe: 8, restSeconds: 60, notes: 'Core overload' },
        ],
      },
    ],
  },

  // 3. FULL BODY IRON CRUCIBLE (3-DAY)
  {
    name: 'Total Body Iron Crucible (3-Day Full Body)',
    description: 'The golden standard 3-day frequency system for athletes, professionals, and lifters demanding maximum physiological efficiency.',
    splitType: 'FULL_BODY',
    daysPerWeek: 3,
    isTemplate: true,
    schedule: [
      {
        dayNumber: 1,
        dayName: 'Full Body A (Squat & Horizontal Focus)',
        targetMuscleGroups: ['Quads', 'Chest', 'Upper Back', 'Shoulders', 'Core'],
        isRestDay: false,
        exercises: [
          { exerciseName: 'Barbell Back Squat', orderIndex: 0, targetSets: 4, targetRepsMin: 6, targetRepsMax: 8, targetRpe: 8, restSeconds: 150, notes: 'Heavy quad anchor' },
          { exerciseName: 'Barbell Bench Press', orderIndex: 1, targetSets: 4, targetRepsMin: 6, targetRepsMax: 8, targetRpe: 8, restSeconds: 120, notes: 'Heavy chest push' },
          { exerciseName: 'Bent-Over Barbell Row', orderIndex: 2, targetSets: 3, targetRepsMin: 8, targetRepsMax: 10, targetRpe: 8, restSeconds: 90, notes: 'Mid-back horizontal row' },
          { exerciseName: 'Standing Dumbbell Lateral Raise', orderIndex: 3, targetSets: 3, targetRepsMin: 12, targetRepsMax: 15, targetRpe: 9, restSeconds: 60, notes: 'Deltoid width' },
          { exerciseName: 'Hanging Leg Raise', orderIndex: 4, targetSets: 3, targetRepsMin: 10, targetRepsMax: 15, targetRpe: 8, restSeconds: 60, notes: 'Core flexion' },
        ],
      },
      {
        dayNumber: 2,
        dayName: 'Full Body B (Deadlift & Vertical Focus)',
        targetMuscleGroups: ['Hamstrings', 'Glutes', 'Lats', 'Shoulders', 'Arms'],
        isRestDay: false,
        exercises: [
          { exerciseName: 'Conventional Barbell Deadlift', orderIndex: 0, targetSets: 3, targetRepsMin: 5, targetRepsMax: 5, targetRpe: 8, restSeconds: 180, notes: 'Posterior chain king' },
          { exerciseName: 'Standing Overhead Press', orderIndex: 1, targetSets: 4, targetRepsMin: 6, targetRepsMax: 8, targetRpe: 8, restSeconds: 120, notes: 'Vertical pressing' },
          { exerciseName: 'Overhand Pull-up', orderIndex: 2, targetSets: 4, targetRepsMin: 6, targetRepsMax: 10, targetRpe: 8, restSeconds: 120, notes: 'Vertical back pull' },
          { exerciseName: 'Barbell Hip Thrust', orderIndex: 3, targetSets: 3, targetRepsMin: 8, targetRepsMax: 12, targetRpe: 8, restSeconds: 90, notes: 'Glute torque' },
          { exerciseName: 'Triceps Rope Pushdown', orderIndex: 4, targetSets: 3, targetRepsMin: 10, targetRepsMax: 12, targetRpe: 9, restSeconds: 60, notes: 'Triceps isolation' },
        ],
      },
      {
        dayNumber: 3,
        dayName: 'Full Body C (Unilateral & Hypertrophy Focus)',
        targetMuscleGroups: ['Quads', 'Hamstrings', 'Chest', 'Lats', 'Arms'],
        isRestDay: false,
        exercises: [
          { exerciseName: 'Romanian Deadlift', orderIndex: 0, targetSets: 3, targetRepsMin: 8, targetRepsMax: 10, targetRpe: 8, restSeconds: 120, notes: 'Hamstrings hinge' },
          { exerciseName: 'Incline Dumbbell Bench Press', orderIndex: 1, targetSets: 3, targetRepsMin: 8, targetRepsMax: 10, targetRpe: 8, restSeconds: 90, notes: 'Upper chest angle' },
          { exerciseName: 'Bulgarian Split Squat', orderIndex: 2, targetSets: 3, targetRepsMin: 10, targetRepsMax: 12, targetRpe: 8, restSeconds: 90, notes: 'Single-leg quad drive' },
          { exerciseName: 'Seated Cable Row', orderIndex: 3, targetSets: 3, targetRepsMin: 10, targetRepsMax: 12, targetRpe: 8, restSeconds: 75, notes: 'Back density' },
          { exerciseName: 'Incline Dumbbell Curl', orderIndex: 4, targetSets: 3, targetRepsMin: 10, targetRepsMax: 12, targetRpe: 9, restSeconds: 60, notes: 'Bicep hypertrophy' },
          { exerciseName: 'Farmers Walk', orderIndex: 5, targetSets: 3, targetRepsMin: 30, targetRepsMax: 45, targetRpe: 8, restSeconds: 90, notes: 'Full body finisher' },
        ],
      },
    ],
  },

  // 4. ARNOLD GOLDEN ERA SPLIT (6-DAY)
  {
    name: 'Arnold Golden Era Aesthetic Split',
    description: 'The legendary 6-day split made iconic in the 1970s. Pairs antagonist muscle groups (Chest + Back, Shoulders + Arms) for immense skin-splitting pumps.',
    splitType: 'ARNOLD_SPLIT',
    daysPerWeek: 6,
    isTemplate: true,
    schedule: [
      {
        dayNumber: 1,
        dayName: 'Chest & Back Antagonist Supersets',
        targetMuscleGroups: ['Chest', 'Lats', 'Upper Back'],
        isRestDay: false,
        exercises: [
          { exerciseName: 'Barbell Bench Press', orderIndex: 0, targetSets: 4, targetRepsMin: 6, targetRepsMax: 10, targetRpe: 8, restSeconds: 90, notes: 'Paired with wide pull-ups' },
          { exerciseName: 'Overhand Pull-up', orderIndex: 1, targetSets: 4, targetRepsMin: 8, targetRepsMax: 12, targetRpe: 8, restSeconds: 90, notes: 'Wide lat flare' },
          { exerciseName: 'Incline Dumbbell Bench Press', orderIndex: 2, targetSets: 4, targetRepsMin: 8, targetRepsMax: 12, targetRpe: 8, restSeconds: 90, notes: 'Upper chest thickness' },
          { exerciseName: 'Bent-Over Barbell Row', orderIndex: 3, targetSets: 4, targetRepsMin: 8, targetRepsMax: 10, targetRpe: 8, restSeconds: 90, notes: 'Rhomboid contraction' },
          { exerciseName: 'Cable Chest Fly', orderIndex: 4, targetSets: 3, targetRepsMin: 12, targetRepsMax: 15, targetRpe: 9, restSeconds: 60, notes: 'Chest finisher' },
          { exerciseName: 'Seated Cable Row', orderIndex: 5, targetSets: 3, targetRepsMin: 10, targetRepsMax: 12, targetRpe: 9, restSeconds: 60, notes: 'Back stretch' },
        ],
      },
      {
        dayNumber: 2,
        dayName: 'Shoulders & Arms Gun Citadel',
        targetMuscleGroups: ['Shoulders', 'Biceps', 'Triceps', 'Forearms'],
        isRestDay: false,
        exercises: [
          { exerciseName: 'Standing Overhead Press', orderIndex: 0, targetSets: 4, targetRepsMin: 6, targetRepsMax: 8, targetRpe: 8, restSeconds: 120, notes: 'Military press foundation' },
          { exerciseName: 'Arnold Press', orderIndex: 1, targetSets: 3, targetRepsMin: 10, targetRepsMax: 12, targetRpe: 8, restSeconds: 75, notes: 'Signature rotational delt press' },
          { exerciseName: 'Standing Dumbbell Lateral Raise', orderIndex: 2, targetSets: 4, targetRepsMin: 12, targetRepsMax: 15, targetRpe: 9, restSeconds: 60, notes: 'Boulder shoulder caps' },
          { exerciseName: 'Barbell Bicep Curl', orderIndex: 3, targetSets: 4, targetRepsMin: 8, targetRepsMax: 10, targetRpe: 8, restSeconds: 75, notes: 'Bicep mass' },
          { exerciseName: 'Lying Triceps Extension (Skullcrusher)', orderIndex: 4, targetSets: 4, targetRepsMin: 8, targetRepsMax: 12, targetRpe: 8, restSeconds: 75, notes: 'Triceps mass' },
          { exerciseName: 'Incline Dumbbell Curl', orderIndex: 5, targetSets: 3, targetRepsMin: 10, targetRepsMax: 12, targetRpe: 9, restSeconds: 60, notes: 'Long head peak' },
          { exerciseName: 'Triceps Rope Pushdown', orderIndex: 6, targetSets: 3, targetRepsMin: 12, targetRepsMax: 15, targetRpe: 9, restSeconds: 60, notes: 'Horseshoe burn' },
        ],
      },
      {
        dayNumber: 3,
        dayName: 'Legs, Calves & Abs',
        targetMuscleGroups: ['Quads', 'Hamstrings', 'Calves', 'Abs'],
        isRestDay: false,
        exercises: [
          { exerciseName: 'Barbell Back Squat', orderIndex: 0, targetSets: 5, targetRepsMin: 6, targetRepsMax: 10, targetRpe: 8, restSeconds: 150, notes: 'Deep squat volume' },
          { exerciseName: 'Romanian Deadlift', orderIndex: 1, targetSets: 4, targetRepsMin: 8, targetRepsMax: 10, targetRpe: 8, restSeconds: 120, notes: 'Posterior chain load' },
          { exerciseName: 'Leg Press', orderIndex: 2, targetSets: 3, targetRepsMin: 10, targetRepsMax: 15, targetRpe: 8, restSeconds: 90, notes: 'Quad pump' },
          { exerciseName: 'Seated Leg Curl', orderIndex: 3, targetSets: 3, targetRepsMin: 12, targetRepsMax: 15, targetRpe: 9, restSeconds: 60, notes: 'Hamstrings isolation' },
          { exerciseName: 'Standing Calf Raise', orderIndex: 4, targetSets: 5, targetRepsMin: 15, targetRepsMax: 20, targetRpe: 9, restSeconds: 45, notes: 'High volume calf burn' },
          { exerciseName: 'Hanging Leg Raise', orderIndex: 5, targetSets: 4, targetRepsMin: 15, targetRepsMax: 20, targetRpe: 8, restSeconds: 60, notes: 'Abdominal vacuum and definition' },
        ],
      },
      {
        dayNumber: 4,
        dayName: 'Chest & Back Repeat',
        targetMuscleGroups: ['Chest', 'Back'],
        isRestDay: false,
        exercises: [
          { exerciseName: 'Flat Dumbbell Bench Press', orderIndex: 0, targetSets: 4, targetRepsMin: 8, targetRepsMax: 12, targetRpe: 8, restSeconds: 90, notes: 'Deep chest stretch' },
          { exerciseName: 'Lat Pulldown', orderIndex: 1, targetSets: 4, targetRepsMin: 8, targetRepsMax: 12, targetRpe: 8, restSeconds: 90, notes: 'Lat width' },
          { exerciseName: 'Parallel Bar Dips', orderIndex: 2, targetSets: 3, targetRepsMin: 8, targetRepsMax: 12, targetRpe: 8, restSeconds: 75, notes: 'Lower chest flare' },
          { exerciseName: 'Single-Arm Dumbbell Row', orderIndex: 3, targetSets: 3, targetRepsMin: 8, targetRepsMax: 10, targetRpe: 8, restSeconds: 75, notes: 'Unilateral thickness' },
        ],
      },
      {
        dayNumber: 5,
        dayName: 'Shoulders & Arms Repeat',
        targetMuscleGroups: ['Shoulders', 'Arms'],
        isRestDay: false,
        exercises: [
          { exerciseName: 'Seated Dumbbell Shoulder Press', orderIndex: 0, targetSets: 4, targetRepsMin: 8, targetRepsMax: 10, targetRpe: 8, restSeconds: 90, notes: 'Deltoid overload' },
          { exerciseName: 'Standing Dumbbell Lateral Raise', orderIndex: 1, targetSets: 4, targetRepsMin: 12, targetRepsMax: 15, targetRpe: 9, restSeconds: 60, notes: 'Lateral caps' },
          { exerciseName: 'Face Pull', orderIndex: 2, targetSets: 3, targetRepsMin: 15, targetRepsMax: 20, targetRpe: 8, restSeconds: 60, notes: 'Rear delts' },
          { exerciseName: 'Dumbbell Hammer Curl', orderIndex: 3, targetSets: 3, targetRepsMin: 10, targetRepsMax: 12, targetRpe: 9, restSeconds: 60, notes: 'Brachialis' },
          { exerciseName: 'Triceps Rope Pushdown', orderIndex: 4, targetSets: 3, targetRepsMin: 10, targetRepsMax: 12, targetRpe: 9, restSeconds: 60, notes: 'Triceps isolation' },
        ],
      },
      {
        dayNumber: 6,
        dayName: 'Legs & Calves Repeat',
        targetMuscleGroups: ['Legs', 'Calves'],
        isRestDay: false,
        exercises: [
          { exerciseName: 'Front Squat', orderIndex: 0, targetSets: 4, targetRepsMin: 6, targetRepsMax: 8, targetRpe: 8, restSeconds: 120, notes: 'Upright quad focus' },
          { exerciseName: 'Barbell Hip Thrust', orderIndex: 1, targetSets: 4, targetRepsMin: 8, targetRepsMax: 12, targetRpe: 8, restSeconds: 90, notes: 'Glute burn' },
          { exerciseName: 'Leg Extension', orderIndex: 2, targetSets: 3, targetRepsMin: 12, targetRepsMax: 15, targetRpe: 9, restSeconds: 60, notes: 'Quad pump' },
          { exerciseName: 'Standing Calf Raise', orderIndex: 3, targetSets: 4, targetRepsMin: 15, targetRepsMax: 20, targetRpe: 9, restSeconds: 45, notes: 'Calves' },
        ],
      },
    ],
  },

  // 5. THE BRO SPLIT (5-DAY BODY PART CITADEL)
  {
    name: 'The Bro Split - 5-Day Body Part Citadel',
    description: 'One body part crushed per day with high volume, intense local pump, and 7 full days of recovery between sessions.',
    splitType: 'BRO_SPLIT',
    daysPerWeek: 5,
    isTemplate: true,
    schedule: [
      {
        dayNumber: 1,
        dayName: 'Day 1: Chest Destruction',
        targetMuscleGroups: ['Chest'],
        isRestDay: false,
        exercises: [
          { exerciseName: 'Barbell Bench Press', orderIndex: 0, targetSets: 4, targetRepsMin: 6, targetRepsMax: 8, targetRpe: 8, restSeconds: 120, notes: 'Heavy horizontal press' },
          { exerciseName: 'Incline Dumbbell Bench Press', orderIndex: 1, targetSets: 4, targetRepsMin: 8, targetRepsMax: 10, targetRpe: 8, restSeconds: 90, notes: 'Incline angle' },
          { exerciseName: 'Parallel Bar Dips', orderIndex: 2, targetSets: 3, targetRepsMin: 8, targetRepsMax: 12, targetRpe: 8, restSeconds: 90, notes: 'Chest dip lean' },
          { exerciseName: 'Cable Chest Fly', orderIndex: 3, targetSets: 3, targetRepsMin: 12, targetRepsMax: 15, targetRpe: 9, restSeconds: 60, notes: 'Squeeze & pump' },
          { exerciseName: 'Standard Push-up', orderIndex: 4, targetSets: 2, targetRepsMin: 15, targetRepsMax: 25, targetRpe: 10, restSeconds: 60, notes: 'Burnout to failure' },
        ],
      },
      {
        dayNumber: 2,
        dayName: 'Day 2: Back & Lat Wing Width',
        targetMuscleGroups: ['Lats', 'Upper Back', 'Erectors'],
        isRestDay: false,
        exercises: [
          { exerciseName: 'Conventional Barbell Deadlift', orderIndex: 0, targetSets: 3, targetRepsMin: 5, targetRepsMax: 5, targetRpe: 8, restSeconds: 180, notes: 'Back thickness anchor' },
          { exerciseName: 'Overhand Pull-up', orderIndex: 1, targetSets: 4, targetRepsMin: 6, targetRepsMax: 10, targetRpe: 8, restSeconds: 120, notes: 'Wide lat sweep' },
          { exerciseName: 'Bent-Over Barbell Row', orderIndex: 2, targetSets: 4, targetRepsMin: 8, targetRepsMax: 10, targetRpe: 8, restSeconds: 90, notes: 'Mid-back thickness' },
          { exerciseName: 'Seated Cable Row', orderIndex: 3, targetSets: 3, targetRepsMin: 10, targetRepsMax: 12, targetRpe: 8, restSeconds: 75, notes: 'Rhomboid squeeze' },
          { exerciseName: 'Face Pull', orderIndex: 4, targetSets: 3, targetRepsMin: 15, targetRepsMax: 20, targetRpe: 8, restSeconds: 60, notes: 'Rear delts & traps' },
        ],
      },
      {
        dayNumber: 3,
        dayName: 'Day 3: Boulder Shoulders & Traps',
        targetMuscleGroups: ['Shoulders', 'Trapezius'],
        isRestDay: false,
        exercises: [
          { exerciseName: 'Standing Overhead Press', orderIndex: 0, targetSets: 4, targetRepsMin: 6, targetRepsMax: 8, targetRpe: 8, restSeconds: 120, notes: 'Strict OHP' },
          { exerciseName: 'Arnold Press', orderIndex: 1, targetSets: 3, targetRepsMin: 8, targetRepsMax: 12, targetRpe: 8, restSeconds: 75, notes: 'Rotational delt press' },
          { exerciseName: 'Standing Dumbbell Lateral Raise', orderIndex: 2, targetSets: 4, targetRepsMin: 12, targetRepsMax: 15, targetRpe: 9, restSeconds: 60, notes: 'Side delt caps' },
          { exerciseName: 'Farmers Walk', orderIndex: 3, targetSets: 4, targetRepsMin: 45, targetRepsMax: 60, targetRpe: 9, restSeconds: 90, notes: 'Trap overload' },
        ],
      },
      {
        dayNumber: 4,
        dayName: 'Day 4: Leg Day Annihilation',
        targetMuscleGroups: ['Quads', 'Hamstrings', 'Glutes', 'Calves'],
        isRestDay: false,
        exercises: [
          { exerciseName: 'Barbell Back Squat', orderIndex: 0, targetSets: 4, targetRepsMin: 6, targetRepsMax: 8, targetRpe: 8, restSeconds: 150, notes: 'King of leg movements' },
          { exerciseName: 'Romanian Deadlift', orderIndex: 1, targetSets: 3, targetRepsMin: 8, targetRepsMax: 10, targetRpe: 8, restSeconds: 120, notes: 'Hamstrings & glutes' },
          { exerciseName: 'Leg Press', orderIndex: 2, targetSets: 3, targetRepsMin: 10, targetRepsMax: 12, targetRpe: 8, restSeconds: 90, notes: 'Quad drive' },
          { exerciseName: 'Bulgarian Split Squat', orderIndex: 3, targetSets: 3, targetRepsMin: 10, targetRepsMax: 12, targetRpe: 9, restSeconds: 90, notes: 'Single-leg burnout' },
          { exerciseName: 'Standing Calf Raise', orderIndex: 4, targetSets: 4, targetRepsMin: 12, targetRepsMax: 15, targetRpe: 9, restSeconds: 60, notes: 'Calves' },
        ],
      },
      {
        dayNumber: 5,
        dayName: 'Day 5: Arm Citadel (Biceps & Triceps)',
        targetMuscleGroups: ['Biceps', 'Triceps', 'Forearms'],
        isRestDay: false,
        exercises: [
          { exerciseName: 'Barbell Bicep Curl', orderIndex: 0, targetSets: 4, targetRepsMin: 8, targetRepsMax: 10, targetRpe: 8, restSeconds: 75, notes: 'Bicep mass' },
          { exerciseName: 'Lying Triceps Extension (Skullcrusher)', orderIndex: 1, targetSets: 4, targetRepsMin: 8, targetRepsMax: 12, targetRpe: 8, restSeconds: 75, notes: 'Triceps mass' },
          { exerciseName: 'Incline Dumbbell Curl', orderIndex: 2, targetSets: 3, targetRepsMin: 10, targetRepsMax: 12, targetRpe: 9, restSeconds: 60, notes: 'Peak contraction' },
          { exerciseName: 'Triceps Rope Pushdown', orderIndex: 3, targetSets: 3, targetRepsMin: 10, targetRepsMax: 12, targetRpe: 9, restSeconds: 60, notes: 'Horseshoe pump' },
          { exerciseName: 'Dumbbell Hammer Curl', orderIndex: 4, targetSets: 3, targetRepsMin: 10, targetRepsMax: 12, targetRpe: 9, restSeconds: 60, notes: 'Brachialis & grip' },
        ],
      },
    ],
  },

  // 6. POWERLIFTING BIG 3 PEAKING PROTOCOL (4-DAY)
  {
    name: 'Powerlifting Big 3 Peaking Protocol',
    description: 'Designed specifically for competitive lifters targeting maximal 1RM on the Squat, Bench Press, and Deadlift via periodized RPE loading.',
    splitType: 'POWERLIFTING',
    daysPerWeek: 4,
    isTemplate: true,
    schedule: [
      {
        dayNumber: 1,
        dayName: 'Competition Squat & Bench Accessories',
        targetMuscleGroups: ['Quadriceps', 'Chest', 'Triceps', 'Core'],
        isRestDay: false,
        exercises: [
          { exerciseName: 'Barbell Back Squat', orderIndex: 0, targetSets: 5, targetRepsMin: 3, targetRepsMax: 5, targetRpe: 8, restSeconds: 180, notes: 'Competition depth & pause' },
          { exerciseName: 'Flat Dumbbell Bench Press', orderIndex: 1, targetSets: 4, targetRepsMin: 6, targetRepsMax: 8, targetRpe: 8, restSeconds: 120, notes: 'Hypertrophy accessory' },
          { exerciseName: 'Bulgarian Split Squat', orderIndex: 2, targetSets: 3, targetRepsMin: 8, targetRepsMax: 8, targetRpe: 8, restSeconds: 90, notes: 'Unilateral knee stability' },
          { exerciseName: 'Parallel Bar Dips', orderIndex: 3, targetSets: 3, targetRepsMin: 8, targetRepsMax: 10, targetRpe: 8, restSeconds: 90, notes: 'Triceps lockout power' },
        ],
      },
      {
        dayNumber: 2,
        dayName: 'Competition Bench Press & Squat Accessories',
        targetMuscleGroups: ['Chest', 'Triceps', 'Upper Back'],
        isRestDay: false,
        exercises: [
          { exerciseName: 'Barbell Bench Press', orderIndex: 0, targetSets: 5, targetRepsMin: 3, targetRepsMax: 5, targetRpe: 8, restSeconds: 180, notes: 'Arch, leg drive, paused on chest' },
          { exerciseName: 'Front Squat', orderIndex: 1, targetSets: 3, targetRepsMin: 5, targetRepsMax: 6, targetRpe: 8, restSeconds: 120, notes: 'Core & quad anterior brace' },
          { exerciseName: 'Bent-Over Barbell Row', orderIndex: 2, targetSets: 4, targetRepsMin: 6, targetRepsMax: 8, targetRpe: 8, restSeconds: 90, notes: 'Scapular stability for bench' },
          { exerciseName: 'Face Pull', orderIndex: 3, targetSets: 3, targetRepsMin: 15, targetRepsMax: 20, targetRpe: 8, restSeconds: 60, notes: 'Rear cuff health' },
        ],
      },
      {
        dayNumber: 3,
        dayName: 'Competition Deadlift & Posterior Accessories',
        targetMuscleGroups: ['Hamstrings', 'Glutes', 'Erectors', 'Lats'],
        isRestDay: false,
        exercises: [
          { exerciseName: 'Conventional Barbell Deadlift', orderIndex: 0, targetSets: 4, targetRepsMin: 2, targetRepsMax: 4, targetRpe: 8, restSeconds: 240, notes: 'Pull slack out, drive mid-foot' },
          { exerciseName: 'Romanian Deadlift', orderIndex: 1, targetSets: 3, targetRepsMin: 6, targetRepsMax: 8, targetRpe: 8, restSeconds: 120, notes: 'Hinge mechanics' },
          { exerciseName: 'Overhand Pull-up', orderIndex: 2, targetSets: 3, targetRepsMin: 6, targetRepsMax: 8, targetRpe: 8, restSeconds: 90, notes: 'Lat engagement for deadlift bar path' },
          { exerciseName: 'Hanging Leg Raise', orderIndex: 3, targetSets: 3, targetRepsMin: 10, targetRepsMax: 12, targetRpe: 8, restSeconds: 60, notes: 'Intra-abdominal bracing' },
        ],
      },
      {
        dayNumber: 4,
        dayName: 'Overhead Power & Hypertrophy Deload',
        targetMuscleGroups: ['Shoulders', 'Upper Back', 'Arms'],
        isRestDay: false,
        exercises: [
          { exerciseName: 'Standing Overhead Press', orderIndex: 0, targetSets: 4, targetRepsMin: 4, targetRepsMax: 6, targetRpe: 8, restSeconds: 150, notes: 'Strict shoulder drive' },
          { exerciseName: 'Seated Cable Row', orderIndex: 1, targetSets: 3, targetRepsMin: 8, targetRepsMax: 10, targetRpe: 8, restSeconds: 75, notes: 'Horizontal volume' },
          { exerciseName: 'Standing Dumbbell Lateral Raise', orderIndex: 2, targetSets: 3, targetRepsMin: 12, targetRepsMax: 15, targetRpe: 8, restSeconds: 60, notes: 'Side delts' },
          { exerciseName: 'Barbell Bicep Curl', orderIndex: 3, targetSets: 3, targetRepsMin: 8, targetRepsMax: 10, targetRpe: 8, restSeconds: 60, notes: 'Elbow flexion health' },
        ],
      },
    ],
  },

  // 7. CALISTHENICS & BODYWEIGHT DOMINANCE (4-DAY)
  {
    name: 'Calisthenics & Bodyweight Dominance',
    description: 'Master gravity and build a lean, athletic physique requiring minimal gear. Elite relative strength and gymnastic control.',
    splitType: 'CALISTHENICS',
    daysPerWeek: 4,
    isTemplate: true,
    schedule: [
      {
        dayNumber: 1,
        dayName: 'Upper Calisthenics Strength (Push & Pull)',
        targetMuscleGroups: ['Chest', 'Lats', 'Triceps', 'Core'],
        isRestDay: false,
        exercises: [
          { exerciseName: 'Overhand Pull-up', orderIndex: 0, targetSets: 4, targetRepsMin: 6, targetRepsMax: 10, targetRpe: 8, restSeconds: 120, notes: 'Strict dead-hang pull-ups' },
          { exerciseName: 'Parallel Bar Dips', orderIndex: 1, targetSets: 4, targetRepsMin: 8, targetRepsMax: 12, targetRpe: 8, restSeconds: 90, notes: 'Full depth tricep & chest dip' },
          { exerciseName: 'Chin-up', orderIndex: 2, targetSets: 3, targetRepsMin: 6, targetRepsMax: 8, targetRpe: 8, restSeconds: 90, notes: 'Underhand arm & lat overload' },
          { exerciseName: 'Standard Push-up', orderIndex: 3, targetSets: 3, targetRepsMin: 15, targetRepsMax: 25, targetRpe: 9, restSeconds: 60, notes: 'Strict plank form push-up' },
          { exerciseName: 'Hanging Leg Raise', orderIndex: 4, targetSets: 3, targetRepsMin: 10, targetRepsMax: 15, targetRpe: 8, restSeconds: 60, notes: 'Toes to bar height' },
        ],
      },
      {
        dayNumber: 2,
        dayName: 'Lower Body Calisthenics & Pistol Squats',
        targetMuscleGroups: ['Quads', 'Hamstrings', 'Glutes', 'Calves'],
        isRestDay: false,
        exercises: [
          { exerciseName: 'Pistol Squat', orderIndex: 0, targetSets: 4, targetRepsMin: 5, targetRepsMax: 8, targetRpe: 8, restSeconds: 90, notes: 'Single leg balance & depth' },
          { exerciseName: 'Bulgarian Split Squat', orderIndex: 1, targetSets: 3, targetRepsMin: 12, targetRepsMax: 15, targetRpe: 8, restSeconds: 75, notes: 'Bodyweight tempo burn' },
          { exerciseName: 'Bodyweight Air Squat', orderIndex: 2, targetSets: 3, targetRepsMin: 20, targetRepsMax: 30, targetRpe: 8, restSeconds: 60, notes: 'Endurance & depth' },
          { exerciseName: 'Standing Calf Raise', orderIndex: 3, targetSets: 4, targetRepsMin: 20, targetRepsMax: 25, targetRpe: 9, restSeconds: 45, notes: 'Single leg calf drive' },
        ],
      },
      {
        dayNumber: 3,
        dayName: 'Vertical Inversion & Shoulder Strength',
        targetMuscleGroups: ['Shoulders', 'Triceps', 'Upper Back', 'Core'],
        isRestDay: false,
        exercises: [
          { exerciseName: 'Handstand Push-up', orderIndex: 0, targetSets: 4, targetRepsMin: 4, targetRepsMax: 8, targetRpe: 8, restSeconds: 120, notes: 'Wall-supported or strict' },
          { exerciseName: 'Overhand Pull-up', orderIndex: 1, targetSets: 3, targetRepsMin: 6, targetRepsMax: 10, targetRpe: 8, restSeconds: 90, notes: 'Explosive chest to bar' },
          { exerciseName: 'Parallel Bar Dips', orderIndex: 2, targetSets: 3, targetRepsMin: 10, targetRepsMax: 15, targetRpe: 9, restSeconds: 75, notes: 'Triceps lockout' },
          { exerciseName: 'Hanging Leg Raise', orderIndex: 3, targetSets: 4, targetRepsMin: 12, targetRepsMax: 15, targetRpe: 9, restSeconds: 60, notes: 'Strict compression' },
        ],
      },
      {
        dayNumber: 4,
        dayName: 'Full Body Athletic Conditioning',
        targetMuscleGroups: ['Full Body', 'Cardio', 'Core'],
        isRestDay: false,
        exercises: [
          { exerciseName: 'Chin-up', orderIndex: 0, targetSets: 3, targetRepsMin: 8, targetRepsMax: 12, targetRpe: 8, restSeconds: 90, notes: 'Strict chin-up' },
          { exerciseName: 'Standard Push-up', orderIndex: 1, targetSets: 4, targetRepsMin: 15, targetRepsMax: 20, targetRpe: 8, restSeconds: 60, notes: 'Diamond or deficit' },
          { exerciseName: 'Bodyweight Air Squat', orderIndex: 2, targetSets: 4, targetRepsMin: 25, targetRepsMax: 30, targetRpe: 8, restSeconds: 60, notes: 'Continuous rhythm' },
          { exerciseName: 'Pistol Squat', orderIndex: 3, targetSets: 3, targetRepsMin: 5, targetRepsMax: 6, targetRpe: 8, restSeconds: 75, notes: 'Unilateral leg strength' },
        ],
      },
    ],
  },

  // 8. DUMBBELL-ONLY HOME GYM WARRIOR (3-DAY)
  {
    name: 'Dumbbell-Only Home Sanctuary',
    description: '100% dumbbell training crafted for home gyms, apartments, or hotel travel without missing an ounce of hypertrophy.',
    splitType: 'FULL_BODY',
    daysPerWeek: 3,
    isTemplate: true,
    schedule: [
      {
        dayNumber: 1,
        dayName: 'Dumbbell Full Body Alpha',
        targetMuscleGroups: ['Quads', 'Chest', 'Upper Back', 'Arms'],
        isRestDay: false,
        exercises: [
          { exerciseName: 'Goblet Squat', orderIndex: 0, targetSets: 4, targetRepsMin: 8, targetRepsMax: 12, targetRpe: 8, restSeconds: 90, notes: 'Heavy bell to chest' },
          { exerciseName: 'Flat Dumbbell Bench Press', orderIndex: 1, targetSets: 4, targetRepsMin: 8, targetRepsMax: 10, targetRpe: 8, restSeconds: 90, notes: 'Deep chest stretch' },
          { exerciseName: 'Single-Arm Dumbbell Row', orderIndex: 2, targetSets: 3, targetRepsMin: 8, targetRepsMax: 12, targetRpe: 8, restSeconds: 75, notes: 'Unilateral back thickness' },
          { exerciseName: 'Standing Dumbbell Lateral Raise', orderIndex: 3, targetSets: 3, targetRepsMin: 12, targetRepsMax: 15, targetRpe: 9, restSeconds: 60, notes: 'Delt pump' },
          { exerciseName: 'Dumbbell Hammer Curl', orderIndex: 4, targetSets: 3, targetRepsMin: 10, targetRepsMax: 12, targetRpe: 9, restSeconds: 60, notes: 'Bicep & forearm' },
        ],
      },
      {
        dayNumber: 2,
        dayName: 'Dumbbell Full Body Bravo (Posterior Focus)',
        targetMuscleGroups: ['Hamstrings', 'Shoulders', 'Lats', 'Triceps'],
        isRestDay: false,
        exercises: [
          { exerciseName: 'Dumbbell Romanian Deadlift', orderIndex: 0, targetSets: 4, targetRepsMin: 8, targetRepsMax: 12, targetRpe: 8, restSeconds: 90, notes: 'Hamstrings hinge' },
          { exerciseName: 'Seated Dumbbell Shoulder Press', orderIndex: 1, targetSets: 4, targetRepsMin: 8, targetRepsMax: 10, targetRpe: 8, restSeconds: 90, notes: 'Vertical pressing' },
          { exerciseName: 'Chest-Supported Incline Row', orderIndex: 2, targetSets: 3, targetRepsMin: 10, targetRepsMax: 12, targetRpe: 8, restSeconds: 75, notes: 'Back density' },
          { exerciseName: 'Bulgarian Split Squat', orderIndex: 3, targetSets: 3, targetRepsMin: 8, targetRepsMax: 10, targetRpe: 9, restSeconds: 90, notes: 'Unilateral quad overload' },
          { exerciseName: 'Farmers Walk', orderIndex: 4, targetSets: 3, targetRepsMin: 45, targetRepsMax: 60, targetRpe: 9, restSeconds: 75, notes: 'Grip & core carry' },
        ],
      },
      {
        dayNumber: 3,
        dayName: 'Dumbbell Full Body Charlie (Hypertrophy Burn)',
        targetMuscleGroups: ['Chest', 'Back', 'Arms', 'Legs', 'Core'],
        isRestDay: false,
        exercises: [
          { exerciseName: 'Incline Dumbbell Bench Press', orderIndex: 0, targetSets: 4, targetRepsMin: 8, targetRepsMax: 12, targetRpe: 8, restSeconds: 90, notes: 'Upper chest' },
          { exerciseName: 'Arnold Press', orderIndex: 1, targetSets: 3, targetRepsMin: 10, targetRepsMax: 12, targetRpe: 8, restSeconds: 75, notes: 'Delt rotation' },
          { exerciseName: 'Goblet Squat', orderIndex: 2, targetSets: 3, targetRepsMin: 12, targetRepsMax: 15, targetRpe: 8, restSeconds: 75, notes: 'Quad burnout' },
          { exerciseName: 'Incline Dumbbell Curl', orderIndex: 3, targetSets: 3, targetRepsMin: 10, targetRepsMax: 12, targetRpe: 9, restSeconds: 60, notes: 'Bicep stretch' },
          { exerciseName: 'Standard Push-up', orderIndex: 4, targetSets: 3, targetRepsMin: 15, targetRepsMax: 20, targetRpe: 9, restSeconds: 60, notes: 'Finishing push volume' },
        ],
      },
    ],
  },

  // 9. GLUTE GODDESS & POSTERIOR SCULPT (4-DAY)
  {
    name: 'Glute Goddess & Lower Body Sculpting',
    description: 'Specialized high-frequency lower body hypertrophy program targeting the gluteus maximus, hamstrings, and quad sweep with balanced upper accessories.',
    splitType: 'UPPER_LOWER',
    daysPerWeek: 4,
    isTemplate: true,
    schedule: [
      {
        dayNumber: 1,
        dayName: 'Glute & Hamstring Dominance',
        targetMuscleGroups: ['Glutes', 'Hamstrings', 'Calves'],
        isRestDay: false,
        exercises: [
          { exerciseName: 'Barbell Hip Thrust', orderIndex: 0, targetSets: 4, targetRepsMin: 8, targetRepsMax: 12, targetRpe: 8, restSeconds: 120, notes: 'Heavy paused lockout at top' },
          { exerciseName: 'Romanian Deadlift', orderIndex: 1, targetSets: 4, targetRepsMin: 8, targetRepsMax: 10, targetRpe: 8, restSeconds: 120, notes: 'Deep hamstring stretch' },
          { exerciseName: 'Bulgarian Split Squat', orderIndex: 2, targetSets: 3, targetRepsMin: 10, targetRepsMax: 12, targetRpe: 8, restSeconds: 90, notes: 'Forward torso lean to bias glutes' },
          { exerciseName: 'Seated Leg Curl', orderIndex: 3, targetSets: 3, targetRepsMin: 12, targetRepsMax: 15, targetRpe: 9, restSeconds: 60, notes: 'Hamstrings isolation' },
          { exerciseName: 'Standing Calf Raise', orderIndex: 4, targetSets: 3, targetRepsMin: 15, targetRepsMax: 20, targetRpe: 9, restSeconds: 45, notes: 'Calves' },
        ],
      },
      {
        dayNumber: 2,
        dayName: 'Upper Body Hourglass Shape',
        targetMuscleGroups: ['Lats', 'Shoulders', 'Triceps'],
        isRestDay: false,
        exercises: [
          { exerciseName: 'Lat Pulldown', orderIndex: 0, targetSets: 4, targetRepsMin: 8, targetRepsMax: 12, targetRpe: 8, restSeconds: 90, notes: 'Builds tapering V-taper lat width' },
          { exerciseName: 'Standing Dumbbell Lateral Raise', orderIndex: 1, targetSets: 4, targetRepsMin: 12, targetRepsMax: 15, targetRpe: 9, restSeconds: 60, notes: 'Deltoid shoulder capping' },
          { exerciseName: 'Incline Dumbbell Bench Press', orderIndex: 2, targetSets: 3, targetRepsMin: 8, targetRepsMax: 12, targetRpe: 8, restSeconds: 75, notes: 'Upper chest posture' },
          { exerciseName: 'Face Pull', orderIndex: 3, targetSets: 3, targetRepsMin: 15, targetRepsMax: 20, targetRpe: 8, restSeconds: 60, notes: 'Posture & rotator cuff' },
          { exerciseName: 'Triceps Rope Pushdown', orderIndex: 4, targetSets: 3, targetRepsMin: 10, targetRepsMax: 12, targetRpe: 9, restSeconds: 60, notes: 'Toned arms' },
        ],
      },
      {
        dayNumber: 3,
        dayName: 'Quad Sweep & Glute Pump',
        targetMuscleGroups: ['Quadriceps', 'Glutes', 'Core'],
        isRestDay: false,
        exercises: [
          { exerciseName: 'Barbell Back Squat', orderIndex: 0, targetSets: 4, targetRepsMin: 6, targetRepsMax: 8, targetRpe: 8, restSeconds: 150, notes: 'Full depth knee flexion' },
          { exerciseName: 'Leg Press', orderIndex: 1, targetSets: 3, targetRepsMin: 10, targetRepsMax: 12, targetRpe: 8, restSeconds: 90, notes: 'High foot placement for glutes' },
          { exerciseName: 'Leg Extension', orderIndex: 2, targetSets: 3, targetRepsMin: 12, targetRepsMax: 15, targetRpe: 9, restSeconds: 60, notes: 'Quad teardrop pump' },
          { exerciseName: 'Barbell Hip Thrust', orderIndex: 3, targetSets: 3, targetRepsMin: 12, targetRepsMax: 15, targetRpe: 9, restSeconds: 90, notes: 'Metabolic glute burnout' },
          { exerciseName: 'Kneeling Cable Crunch', orderIndex: 4, targetSets: 3, targetRepsMin: 12, targetRepsMax: 15, targetRpe: 8, restSeconds: 60, notes: 'Core waist cinching' },
        ],
      },
      {
        dayNumber: 4,
        dayName: 'Upper & Core Finishing Polish',
        targetMuscleGroups: ['Back', 'Shoulders', 'Arms', 'Core'],
        isRestDay: false,
        exercises: [
          { exerciseName: 'Seated Cable Row', orderIndex: 0, targetSets: 3, targetRepsMin: 10, targetRepsMax: 12, targetRpe: 8, restSeconds: 75, notes: 'Mid-back row' },
          { exerciseName: 'Seated Dumbbell Shoulder Press', orderIndex: 1, targetSets: 3, targetRepsMin: 8, targetRepsMax: 10, targetRpe: 8, restSeconds: 75, notes: 'Overhead strength' },
          { exerciseName: 'Incline Dumbbell Curl', orderIndex: 2, targetSets: 3, targetRepsMin: 10, targetRepsMax: 12, targetRpe: 9, restSeconds: 60, notes: 'Biceps definition' },
          { exerciseName: 'Hanging Leg Raise', orderIndex: 3, targetSets: 3, targetRepsMin: 12, targetRepsMax: 15, targetRpe: 8, restSeconds: 60, notes: 'Lower abs' },
        ],
      },
    ],
  },

  // 10. KETTLEBELL SAVAGE FUNCTIONAL CONDITIONING (3-DAY)
  {
    name: 'Kettlebell Savage Functional Conditioning',
    description: 'Dynamic ballistic power, cardiovascular endurance, hip hinge explosiveness, and relentless grip endurance utilizing kettlebells.',
    splitType: 'FULL_BODY',
    daysPerWeek: 3,
    isTemplate: true,
    schedule: [
      {
        dayNumber: 1,
        dayName: 'Ballistic Hip Hinge & Overhead Grind',
        targetMuscleGroups: ['Hamstrings', 'Glutes', 'Shoulders', 'Core'],
        isRestDay: false,
        exercises: [
          { exerciseName: 'Kettlebell Swing', orderIndex: 0, targetSets: 5, targetRepsMin: 15, targetRepsMax: 20, targetRpe: 8, restSeconds: 60, notes: 'Explosive hip snap' },
          { exerciseName: 'Goblet Squat', orderIndex: 1, targetSets: 4, targetRepsMin: 8, targetRepsMax: 12, targetRpe: 8, restSeconds: 75, notes: 'Pry hips open at bottom' },
          { exerciseName: 'Standing Overhead Press', orderIndex: 2, targetSets: 4, targetRepsMin: 6, targetRepsMax: 8, targetRpe: 8, restSeconds: 90, notes: 'Single or double bell press' },
          { exerciseName: 'Farmers Walk', orderIndex: 3, targetSets: 4, targetRepsMin: 60, targetRepsMax: 90, targetRpe: 8, restSeconds: 75, notes: 'Heavy kettlebell carry' },
        ],
      },
      {
        dayNumber: 2,
        dayName: 'Total Body Flow & Core Fortification',
        targetMuscleGroups: ['Full Body', 'Core', 'Lats'],
        isRestDay: false,
        exercises: [
          { exerciseName: 'Kettlebell Swing', orderIndex: 0, targetSets: 4, targetRepsMin: 15, targetRepsMax: 20, targetRpe: 8, restSeconds: 60, notes: 'Single-arm alternating swings' },
          { exerciseName: 'Overhand Pull-up', orderIndex: 1, targetSets: 4, targetRepsMin: 6, targetRepsMax: 8, targetRpe: 8, restSeconds: 90, notes: 'Strict dead-hang pull' },
          { exerciseName: 'Standard Push-up', orderIndex: 2, targetSets: 4, targetRepsMin: 15, targetRepsMax: 25, targetRpe: 8, restSeconds: 60, notes: 'Push-up tempo control' },
          { exerciseName: 'Hanging Leg Raise', orderIndex: 3, targetSets: 3, targetRepsMin: 10, targetRepsMax: 15, targetRpe: 8, restSeconds: 60, notes: 'Strict core hold' },
        ],
      },
      {
        dayNumber: 3,
        dayName: 'The Kettlebell Armor Building Crucible',
        targetMuscleGroups: ['Full Body', 'Cardio', 'Power'],
        isRestDay: false,
        exercises: [
          { exerciseName: 'Goblet Squat', orderIndex: 0, targetSets: 4, targetRepsMin: 10, targetRepsMax: 12, targetRpe: 8, restSeconds: 75, notes: 'Quad drive' },
          { exerciseName: 'Kettlebell Swing', orderIndex: 1, targetSets: 5, targetRepsMin: 20, targetRepsMax: 25, targetRpe: 9, restSeconds: 60, notes: 'High rep conditioning burner' },
          { exerciseName: 'Parallel Bar Dips', orderIndex: 2, targetSets: 3, targetRepsMin: 8, targetRepsMax: 12, targetRpe: 8, restSeconds: 75, notes: 'Upper pressing volume' },
          { exerciseName: 'Farmers Walk', orderIndex: 3, targetSets: 3, targetRepsMin: 60, targetRepsMax: 90, targetRpe: 9, restSeconds: 60, notes: 'Grip test to fatigue' },
        ],
      },
    ],
  },
];

module.exports = routinesSeedData;
