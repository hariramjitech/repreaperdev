export const EQUIPMENT_OPTIONS = [
  { id: 'BARBELL', label: 'Barbell & Plates' },
  { id: 'DUMBBELLS', label: 'Dumbbells' },
  { id: 'FULL_GYM', label: 'Full Commercial Gym' },
  { id: 'CABLES', label: 'Cable Machines' },
  { id: 'MACHINES', label: 'Weight Machines' },
  { id: 'KETTLEBELL', label: 'Kettlebells' },
  { id: 'PULL_UP_BAR', label: 'Pull-up Bar' },
  { id: 'BODYWEIGHT', label: 'Bodyweight / Calisthenics' },
  { id: 'RESISTANCE_BANDS', label: 'Resistance Bands' },
];

export const TRAINING_SPLITS = [
  { id: 'PUSH_PULL_LEGS', label: 'Push / Pull / Legs (PPL)' },
  { id: 'UPPER_LOWER', label: 'Upper / Lower' },
  { id: 'FULL_BODY', label: 'Full Body' },
  { id: 'ARNOLD_SPLIT', label: 'Arnold Split' },
  { id: 'BRO_SPLIT', label: 'Body Part Split' },
  { id: 'POWERLIFTING', label: 'Powerlifting' },
  { id: 'CALISTHENICS', label: 'Calisthenics' },
  { id: 'CUSTOM', label: 'Custom Split' },
];

export const PRIMARY_GOALS = [
  { id: 'STRENGTH', label: 'Strength' },
  { id: 'HYPERTROPHY', label: 'Muscle Growth' },
  { id: 'ENDURANCE', label: 'Endurance & Work Capacity' },
  { id: 'HEALTH', label: 'General Fitness' },
];

export function formatHeight(cm) {
  if (!cm) return '--';
  const totalInches = cm / 2.54;
  const feet = Math.floor(totalInches / 12);
  const inches = Math.round(totalInches % 12);
  return `${cm} cm (${feet}'${inches}")`;
}

export function calculateBMI(weightKg, heightCm) {
  if (!weightKg || !heightCm) return null;
  const heightM = heightCm / 100;
  const bmi = Math.round((weightKg / (heightM * heightM)) * 10) / 10;
  let label = 'Normal';
  let color = 'rr-alert-success';
  if (bmi < 18.5) {
    label = 'Underweight';
    color = 'rr-alert-warn';
  } else if (bmi >= 25 && bmi < 30) {
    label = 'Athletic';
    color = 'rr-alert-info';
  } else if (bmi >= 30) {
    label = 'Heavyweight';
    color = 'rr-alert-danger';
  }
  return { bmi, label, color };
}

export function buildInitialProfileForm(profile, authRole) {
  const isCoachRole =
    profile?.role === 'COACH' ||
    profile?.isCoach ||
    authRole === 'COACH' ||
    authRole === 'ORGANIZER';

  const browserTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

  return {
    displayName: profile?.displayName || '',
    bio: profile?.bio || '',
    role: isCoachRole ? 'COACH' : 'ATHLETE',
    isCoach: Boolean(isCoachRole),
    gymAffiliation: profile?.gymAffiliation || '',
    gymLocation: profile?.gymLocation || '',
    coachSpecialty: profile?.coachSpecialty || '',
    coachBio: profile?.coachBio || '',
    coachingExperienceYears: profile?.coachingExperienceYears || 0,
    height: profile?.height || '',
    weight: profile?.weight || '',
    targetWeight: profile?.targetWeight || '',
    bodyFatPercentage: profile?.bodyFatPercentage || '',
    gender: profile?.gender || '',
    age: profile?.age || '',
    primaryGoal: profile?.primaryGoal || 'STRENGTH',
    trainingSplit: profile?.trainingSplit || 'PUSH_PULL_LEGS',
    trainingDaysPerWeek: profile?.trainingDaysPerWeek || 4,
    activityLevel: profile?.activityLevel || 'MODERATE',
    dietaryPreference: profile?.dietaryPreference || 'STANDARD',
    dailyCalorieTarget: profile?.dailyCalorieTarget || '',
    dailyWaterTargetLiters: profile?.dailyWaterTargetLiters || '',
    equipmentAccess: Array.isArray(profile?.equipmentAccess)
      ? profile.equipmentAccess
      : ['BARBELL', 'DUMBBELLS', 'BODYWEIGHT'],
    injuriesOrLimitations: profile?.injuriesOrLimitations || '',
    privacyVisibility: profile?.privacyVisibility || 'PRIVATE',
    preferredUnits: profile?.preferredUnits || 'METRIC_KG',
    timezone: profile?.timezone || browserTz,
  };
}
