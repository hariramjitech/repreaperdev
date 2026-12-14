export const ROLE_LABELS = {
  SUPER_ADMIN: 'Super Admin',
  ADMIN: 'Admin',
  COACH: 'Coach',
  ORGANIZER: 'Organizer',
  ATHLETE: 'Athlete',
  MINOR_ATHLETE: 'Minor Athlete',
  GUEST: 'Guest',
};

export const ROLE_OPTIONS = Object.entries(ROLE_LABELS)
  .filter(([value]) => value !== 'GUEST')
  .map(([value, label]) => ({ value, label }));

export const ENROLLABLE_ROLE_OPTIONS = ['ATHLETE', 'COACH', 'ORGANIZER', 'ADMIN'].map((value) => ({
  value,
  label: ROLE_LABELS[value],
}));

export const STATUS_LABELS = {
  ACTIVE: 'Active',
  SUSPENDED: 'Suspended',
  PENDING_VERIFICATION: 'Pending Verification',
  PENDING_INVITATION: 'Pending Invitation',
  DELETED: 'Deleted',
  PENDING: 'Pending',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  REVIEWED: 'Reviewed',
  ACTION_TAKEN: 'Action Taken',
  DISMISSED: 'Dismissed',
  UPCOMING: 'Upcoming',
  FINALIZING: 'Finalizing',
  COMPLETED: 'Completed',
  ARCHIVED: 'Archived',
};

export const USER_STATUS_OPTIONS = [
  'ACTIVE',
  'SUSPENDED',
  'PENDING_INVITATION',
  'PENDING_VERIFICATION',
  'DELETED',
].map((value) => ({ value, label: STATUS_LABELS[value] }));

export const COMPETITION_STATUS_OPTIONS = [
  'UPCOMING',
  'ACTIVE',
  'FINALIZING',
  'COMPLETED',
  'ARCHIVED',
].map((value) => ({ value, label: STATUS_LABELS[value] }));

export const REPORT_STATUS_OPTIONS = ['PENDING', 'REVIEWED', 'ACTION_TAKEN', 'DISMISSED'].map(
  (value) => ({ value, label: STATUS_LABELS[value] })
);

export const FOOD_CATEGORIES = [
  { label: 'Protein', value: 'PROTEIN' },
  { label: 'Carbs', value: 'CARBS' },
  { label: 'Fats', value: 'FATS' },
  { label: 'Dairy', value: 'DAIRY' },
  { label: 'Fruit', value: 'FRUIT' },
  { label: 'Vegetable', value: 'VEGETABLE' },
  { label: 'Meals', value: 'MEALS' },
  { label: 'Drinks', value: 'DRINKS' },
];

export const SPLIT_TYPES = [
  'FULL_BODY',
  'UPPER_LOWER',
  'PUSH_PULL_LEGS',
  'ARNOLD_SPLIT',
  'BRO_SPLIT',
  'POWERLIFTING',
  'CALISTHENICS',
  'CUSTOM',
];

export const SCORING_MODES = [
  { value: 'VOLUME_LOAD', label: 'Volume Load (Total Kg Lifted)' },
  { value: 'TOTAL_REPS', label: 'Total Reps (Highest Repetitions)' },
  { value: 'SESSION_FREQUENCY', label: 'Workout Frequency (Consistency)' },
  { value: 'RELATIVE_STRENGTH', label: 'Relative Strength' },
];

export function formatEnumLabel(value, map = {}) {
  if (!value) return 'Unknown';
  if (map[value]) return map[value];
  return String(value)
    .toLowerCase()
    .split('_')
    .map((part) => (part ? part.charAt(0).toUpperCase() + part.slice(1) : ''))
    .join(' ');
}
