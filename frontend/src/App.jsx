import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/layout/Navbar';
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
import CompetitionsPage from './features/competitions/pages/CompetitionsPage';
import CompetitionDetailsPage from './features/competitions/pages/CompetitionDetailsPage';
import LeaderboardPage from './features/leaderboard/pages/LeaderboardPage';
import SocialFeedPage from './features/social/pages/SocialFeedPage';
import ProtectedRoute from './routes/ProtectedRoute';
import PublicOnlyRoute from './routes/PublicOnlyRoute';

export function App() {
  return (
    <div className="min-h-screen bg-[#0B0B0B] text-[#FFFFFF] flex flex-col font-sans">
      <Navbar />
      <div className="flex-1">
        <Routes>
          {/* Public Landing Page */}
          <Route path="/" element={<LandingPage />} />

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

          {/* Protected Exercise Codex */}
          <Route
            path="/exercises"
            element={
              <ProtectedRoute>
                <ExerciseCatalogPage />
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

          {/* Catch-all redirect */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </div>
  );
}

export default App;
