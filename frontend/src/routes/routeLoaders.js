export const routeLoaders = {
  LandingPage: () => import('../features/landing/pages/LandingPage'),
  LoginPage: () => import('../features/auth/pages/LoginPage'),
  RegisterPage: () => import('../features/auth/pages/RegisterPage'),
  ForgotPasswordPage: () => import('../features/auth/pages/ForgotPasswordPage'),
  OnboardingPage: () => import('../features/onboarding/pages/OnboardingPage'),
  DashboardPage: () => import('../features/dashboard/pages/DashboardPage'),
  RoutinesPage: () => import('../features/workouts/pages/RoutinesPage'),
  ActiveWorkoutPage: () => import('../features/workouts/pages/ActiveWorkoutPage'),
  WorkoutSummaryPage: () => import('../features/workouts/pages/WorkoutSummaryPage'),
  ExerciseCatalogPage: () => import('../features/exercises/pages/ExerciseCatalogPage'),
  NutritionPage: () => import('../features/nutrition/pages/NutritionPage'),
  CatalogManagementPage: () => import('../features/admin/pages/CatalogManagementPage'),
  CompetitionsPage: () => import('../features/competitions/pages/CompetitionsPage'),
  CompetitionDetailsPage: () => import('../features/competitions/pages/CompetitionDetailsPage'),
  SocialFeedPage: () => import('../features/social/pages/SocialFeedPage'),
  ProfilePage: () => import('../features/profile/pages/ProfilePage'),
  ProgressiveOverloadPage: () => import('../features/workouts/pages/ProgressiveOverloadPage'),
  NutritionAnalyticsPage: () => import('../features/nutrition/pages/NutritionAnalyticsPage'),
  TermsPage: () => import('../features/legal/pages/TermsPage'),
  PrivacyPage: () => import('../features/legal/pages/PrivacyPage'),
  AboutPage: () => import('../features/legal/pages/AboutPage'),
};

const pathToLoaderKey = [
  ['/dashboard', 'DashboardPage'],
  ['/workouts/active', 'ActiveWorkoutPage'],
  ['/workouts', 'RoutinesPage'],
  ['/nutrition/analytics', 'NutritionAnalyticsPage'],
  ['/nutrition', 'NutritionPage'],
  ['/exercises', 'ExerciseCatalogPage'],
  ['/competitions', 'CompetitionsPage'],
  ['/overload', 'ProgressiveOverloadPage'],
  ['/feed', 'SocialFeedPage'],
  ['/profile', 'ProfilePage'],
  ['/admin', 'CatalogManagementPage'],
  ['/onboarding', 'OnboardingPage'],
];

const preloadedKeys = new Set();

export function preloadRouteByKey(key) {
  const loader = routeLoaders[key];
  if (!loader || preloadedKeys.has(key)) return;
  preloadedKeys.add(key);
  loader().catch(() => {
    preloadedKeys.delete(key);
  });
}

export function preloadRoute(path) {
  if (!path || typeof path !== 'string') return;
  const cleanPath = path.split('?')[0];
  const match = pathToLoaderKey.find(([prefix]) =>
    prefix === '/workouts/active'
      ? cleanPath.startsWith('/workouts/active')
      : cleanPath === prefix || cleanPath.startsWith(`${prefix}/`)
  );
  if (match) {
    preloadRouteByKey(match[1]);
  }
}

export function preloadCoreRoutes() {
  const coreKeys = [
    'DashboardPage',
    'RoutinesPage',
    'ActiveWorkoutPage',
    'NutritionPage',
    'ExerciseCatalogPage',
    'CompetitionsPage',
    'ProgressiveOverloadPage',
    'SocialFeedPage',
    'ProfilePage',
  ];
  for (const key of coreKeys) {
    preloadRouteByKey(key);
  }
}
