import React, { Suspense, lazy, useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Navbar from './components/layout/Navbar';
import MobileBottomNav from './components/layout/MobileBottomNav';
import ErrorBoundary from './components/shared/ErrorBoundary';
import BrandLoadingScreen from './components/shared/BrandLoadingScreen';
import ToastContainer from './components/shared/ToastContainer';
import { useAuthContext } from './features/auth/context/useAuthContext';
import ProtectedRoute from './routes/ProtectedRoute';
import PublicOnlyRoute from './routes/PublicOnlyRoute';

const LandingPage = lazy(() => import('./features/landing/pages/LandingPage'));
const LoginPage = lazy(() => import('./features/auth/pages/LoginPage'));
const RegisterPage = lazy(() => import('./features/auth/pages/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('./features/auth/pages/ForgotPasswordPage'));
const OnboardingPage = lazy(() => import('./features/onboarding/pages/OnboardingPage'));
const DashboardPage = lazy(() => import('./features/dashboard/pages/DashboardPage'));
const RoutinesPage = lazy(() => import('./features/workouts/pages/RoutinesPage'));
const ActiveWorkoutPage = lazy(() => import('./features/workouts/pages/ActiveWorkoutPage'));
const WorkoutSummaryPage = lazy(() => import('./features/workouts/pages/WorkoutSummaryPage'));
const ExerciseCatalogPage = lazy(() => import('./features/exercises/pages/ExerciseCatalogPage'));
const NutritionPage = lazy(() => import('./features/nutrition/pages/NutritionPage'));
const CatalogManagementPage = lazy(() => import('./features/admin/pages/CatalogManagementPage'));
const CompetitionsPage = lazy(() => import('./features/competitions/pages/CompetitionsPage'));
const CompetitionDetailsPage = lazy(() => import('./features/competitions/pages/CompetitionDetailsPage'));
const SocialFeedPage = lazy(() => import('./features/social/pages/SocialFeedPage'));
const ProfilePage = lazy(() => import('./features/profile/pages/ProfilePage'));
const ProgressiveOverloadPage = lazy(() => import('./features/workouts/pages/ProgressiveOverloadPage'));
const NutritionAnalyticsPage = lazy(() => import('./features/nutrition/pages/NutritionAnalyticsPage'));
const TermsPage = lazy(() => import('./features/legal/pages/TermsPage'));
const PrivacyPage = lazy(() => import('./features/legal/pages/PrivacyPage'));
const AboutPage = lazy(() => import('./features/legal/pages/AboutPage'));

export function App() {
  const { isSignedIn, syncError, refetchProfile } = useAuthContext();
  const location = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [location.pathname]);
  const noSidebarRoutes = ['/', '/login', '/register', '/forgot-password', '/onboarding', '/terms', '/privacy-policy', '/about'];
  const showSidebar = isSignedIn && !noSidebarRoutes.some((r) => (r === '/' ? location.pathname === '/' : location.pathname.startsWith(r)));

  return (
    <div className="min-h-screen bg-app text-ink flex flex-col font-sans relative">
        <ToastContainer />
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2.5 focus:bg-brand focus:text-white focus:rounded-lg focus:font-semibold focus:shadow-lg focus:ring-2 focus:ring-white transition-all"
        >
          Skip to main content
        </a>
        <Navbar />
        <main id="main-content" tabIndex={-1} className={`flex-1 outline-none w-full min-w-0 ${showSidebar ? 'lg:pl-64' : ''}`}>
          {isSignedIn && syncError && (
            <div
              role="alert"
              className="mx-4 mt-4 sm:mx-6 lg:mx-8 rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-ink flex flex-wrap items-center justify-between gap-3"
            >
              <span>
                Unable to reach the RepReaper API ({syncError}). Offline workout drafts remain saved locally.
              </span>
              <button
                type="button"
                onClick={refetchProfile}
                className="px-3 py-1 rounded-md bg-surface border border-line text-xs font-semibold text-ink hover:bg-surface-2 transition-colors cursor-pointer"
              >
                Retry connection
              </button>
            </div>
          )}
          <ErrorBoundary>
            <Suspense fallback={<BrandLoadingScreen />}>
              <Routes>
          {/* Public Landing Page */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/privacy-policy" element={<PrivacyPage />} />
          <Route path="/privacy" element={<Navigate to="/privacy-policy" replace />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/history" element={<Navigate to="/workouts?tab=history" replace />} />

          {/* Public Auth Routes */}
          <Route
            path="/login/*"
            element={
              <PublicOnlyRoute>
                <LoginPage />
              </PublicOnlyRoute>
            }
          />
          <Route
            path="/register/*"
            element={
              <PublicOnlyRoute>
                <RegisterPage />
              </PublicOnlyRoute>
            }
          />
          <Route
            path="/forgot-password"
            element={
              <PublicOnlyRoute>
                <ForgotPasswordPage />
              </PublicOnlyRoute>
            }
          />

          {/* Protected Onboarding Wizard */}
          <Route
            path="/onboarding"
            element={
              <ProtectedRoute>
                <OnboardingPage />
              </ProtectedRoute>
            }
          />

          {/* Protected Athlete Dashboard */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />

          {/* Protected Workouts & Routines */}
          <Route
            path="/workouts"
            element={
              <ProtectedRoute>
                <RoutinesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/workouts/active"
            element={
              <ProtectedRoute>
                <ActiveWorkoutPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/workouts/:id"
            element={
              <ProtectedRoute>
                <WorkoutSummaryPage />
              </ProtectedRoute>
            }
          />

          {/* Protected Progressive Overload Analytics */}
          <Route
            path="/overload"
            element={
              <ProtectedRoute>
                <ProgressiveOverloadPage />
              </ProtectedRoute>
            }
          />

          {/* Protected Exercise Codex */}
          <Route
            path="/exercises"
            element={
              <ProtectedRoute>
                <ExerciseCatalogPage />
              </ProtectedRoute>
            }
          />

          {/* Protected Nutrition Page */}
          <Route
            path="/nutrition"
            element={
              <ProtectedRoute>
                <NutritionPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/nutrition/analytics"
            element={
              <ProtectedRoute>
                <NutritionAnalyticsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/catalog"
            element={
              <ProtectedRoute requiredRole="ADMIN">
                <CatalogManagementPage />
              </ProtectedRoute>
            }
          />

          {/* Protected Competitions & Arena */}
          <Route
            path="/competitions"
            element={
              <ProtectedRoute>
                <CompetitionsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/competitions/:id"
            element={
              <ProtectedRoute>
                <CompetitionDetailsPage />
              </ProtectedRoute>
            }
          />

          {/* Protected Leaderboard -> unified inside Competitions */}
          <Route path="/leaderboards" element={<Navigate to="/competitions?tab=leaderboards" replace />} />

          {/* Protected Social Feed */}
          <Route
            path="/feed"
            element={
              <ProtectedRoute>
                <SocialFeedPage />
              </ProtectedRoute>
            }
          />

          {/* Protected Athlete & Gym Coach Profile */}
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile/:userId"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />

          {/* Catch-all redirect */}
          <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </ErrorBoundary>
    </main>
    <MobileBottomNav />
    </div>
  );
}

export default App;
