import React, { Suspense, lazy, useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Navbar from './components/layout/Navbar';
import MobileBottomNav from './components/layout/MobileBottomNav';
import ErrorBoundary from './components/shared/ErrorBoundary';
import RouteLoadingSkeleton from './components/shared/RouteLoadingSkeleton';
import ToastContainer from './components/shared/ToastContainer';
import { useAuthContext } from './features/auth/context/useAuthContext';
import ProtectedRoute from './routes/ProtectedRoute';
import PublicOnlyRoute from './routes/PublicOnlyRoute';
import { routeLoaders, preloadCoreRoutes } from './routes/routeLoaders';

const LandingPage = lazy(routeLoaders.LandingPage);
const LoginPage = lazy(routeLoaders.LoginPage);
const RegisterPage = lazy(routeLoaders.RegisterPage);
const ForgotPasswordPage = lazy(routeLoaders.ForgotPasswordPage);
const OnboardingPage = lazy(routeLoaders.OnboardingPage);
const DashboardPage = lazy(routeLoaders.DashboardPage);
const RoutinesPage = lazy(routeLoaders.RoutinesPage);
const ActiveWorkoutPage = lazy(routeLoaders.ActiveWorkoutPage);
const WorkoutSummaryPage = lazy(routeLoaders.WorkoutSummaryPage);
const ExerciseCatalogPage = lazy(routeLoaders.ExerciseCatalogPage);
const NutritionPage = lazy(routeLoaders.NutritionPage);
const CatalogManagementPage = lazy(routeLoaders.CatalogManagementPage);
const CompetitionsPage = lazy(routeLoaders.CompetitionsPage);
const CompetitionDetailsPage = lazy(routeLoaders.CompetitionDetailsPage);
const SocialFeedPage = lazy(routeLoaders.SocialFeedPage);
const ProfilePage = lazy(routeLoaders.ProfilePage);
const ProgressiveOverloadPage = lazy(routeLoaders.ProgressiveOverloadPage);
const NutritionAnalyticsPage = lazy(routeLoaders.NutritionAnalyticsPage);
const TermsPage = lazy(routeLoaders.TermsPage);
const PrivacyPage = lazy(routeLoaders.PrivacyPage);
const AboutPage = lazy(routeLoaders.AboutPage);

export function App() {
  const { isSignedIn, syncError, refetchProfile } = useAuthContext();
  const location = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [location.pathname]);

  useEffect(() => {
    if (!isSignedIn) return undefined;
    if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(() => preloadCoreRoutes(), { timeout: 2500 });
      return () => window.cancelIdleCallback?.(id);
    }
    const timer = setTimeout(() => preloadCoreRoutes(), 1200);
    return () => clearTimeout(timer);
  }, [isSignedIn]);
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
            <Suspense fallback={<RouteLoadingSkeleton />}>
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
