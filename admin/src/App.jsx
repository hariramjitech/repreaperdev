import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { AdminLayout } from './components/layout/AdminLayout';
import { OverviewPage } from './pages/OverviewPage';
import { ExercisesPage } from './pages/ExercisesPage';
import { BattleArenaPage } from './pages/BattleArenaPage';
import { UsersPage } from './pages/UsersPage';

export default function App() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<OverviewPage />} />
        <Route path="exercises" element={<ExercisesPage />} />
        <Route path="arena" element={<BattleArenaPage />} />
        <Route path="users" element={<UsersPage />} />

        {/* Legacy redirects */}
        <Route path="xp-control" element={<Navigate to="/users" replace />} />
        <Route path="moderation" element={<Navigate to="/users" replace />} />
        <Route path="audit-trail" element={<Navigate to="/" replace />} />
        <Route path="system" element={<Navigate to="/" replace />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
