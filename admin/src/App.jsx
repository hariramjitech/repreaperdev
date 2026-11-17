import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { AdminLayout } from './components/layout/AdminLayout';
import { OverviewPage } from './pages/OverviewPage';
import { BattleArenaPage } from './pages/BattleArenaPage';
import { UsersPage } from './pages/UsersPage';
import { XpControlPage } from './pages/XpControlPage';
import { ModerationPage } from './pages/ModerationPage';
import { AuditTrailPage } from './pages/AuditTrailPage';
import { SystemPage } from './pages/SystemPage';
import { ExercisesPage } from './pages/ExercisesPage';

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
        <Route path="arena" element={<BattleArenaPage />} />
        <Route path="users" element={<UsersPage />} />
        <Route path="xp-control" element={<XpControlPage />} />
        <Route path="moderation" element={<ModerationPage />} />
        <Route path="audit-trail" element={<AuditTrailPage />} />
        <Route path="system" element={<SystemPage />} />
        <Route path="exercises" element={<ExercisesPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
