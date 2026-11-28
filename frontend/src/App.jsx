import React from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Navbar from './components/layout/Navbar';
import MobileBottomNav from './components/layout/MobileBottomNav';
import ErrorBoundary from './components/shared/ErrorBoundary';
import ToastContainer from './components/shared/ToastContainer';
import { useAuthContext } from './features/auth/context/AuthContext';
import LandingPage from './features/landing/pages/LandingPage';
import LoginPage from './features/auth/pages/LoginPage';
import RegisterPage from './features/auth/pages/RegisterPage';
import ForgotPasswordPage from './features/auth/pages/ForgotPasswordPage';
import OnboardingPage from './features/onboarding/pages/OnboardingPage';
import DashboardPage from './features/dashboard/pages/DashboardPage';
import RoutinesPage from './features/workouts/pages/RoutinesPage';
import ActiveWorkoutPage from './features/workouts/pages/ActiveWorkoutPage';
import WorkoutSummaryPage from './features/workouts/pages/WorkoutSummaryPage';
import ExerciseCatalogPage from './features/exercises/pages/ExerciseCatalogPage';
import NutritionPage from './features/nutrition/pages/NutritionPage';
import CatalogManagementPage from './features/admin/pages/CatalogManagementPage';
import CompetitionsPage from './features/competitions/pages/CompetitionsPage';
import CompetitionDetailsPage from './features/competitions/pages/CompetitionDetailsPage';
import LeaderboardPage from './features/leaderboard/pages/LeaderboardPage';
import SocialFeedPage from './features/social/pages/SocialFeedPage';
import ProfilePage from './features/profile/pages/ProfilePage';
import ProgressiveOverloadPage from './features/workouts/pages/ProgressiveOverloadPage';
import NutritionAnalyticsPage from './features/nutrition/pages/NutritionAnalyticsPage';
import TermsPage from './features/legal/pages/TermsPage';
import PrivacyPage from './features/legal/pages/PrivacyPage';
import AboutPage from './features/legal/pages/AboutPage';
import ProtectedRoute from './routes/ProtectedRoute';
import PublicOnlyRoute from './routes/PublicOnlyRoute';

export function App() {
  const { isSignedIn } = useAuthContext();
  const location = useLocation();
  const noSidebarRoutes = ['/', '/login', '/register', '/forgot-password', '/onboarding', '/terms', '/privacy-policy', '/about'];
  const showSidebar = isSignedIn && !noSidebarRoutes.some((r) => (r === '/' ? location.pathname === '/' : location.pathname.startsWith(r)));

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-[#FFFFFF] flex flex-col font-sans selection:bg-[#E10600] selection:text-white relative">
        <ToastContainer />
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2.5 focus:bg-[#E10600] focus:text-white focus:rounded-lg focus:font-bold focus:shadow-2xl focus:ring-2 focus:ring-white transition-all"
        >
          Skip to main content
        </a>
        <Navbar />
        <main id="main-content" tabIndex={-1} className={`flex-1 outline-none w-full ${showSidebar ? 'lg:pl-64' : ''}`}>
          <ErrorBoundary>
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

          {/* Protected Leaderboard */}
          <Route
            path="/leaderboards"
            element={
              <ProtectedRoute>
                <LeaderboardPage />
              </ProtectedRoute>
            }
          />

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
      </ErrorBoundary>
    </main>
    <MobileBottomNav />
    </div>
  );
}

export default App;
