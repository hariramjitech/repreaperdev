import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { AdminLayout } from './components/layout/AdminLayout';
import { OverviewPage } from './pages/OverviewPage';
import { ExercisesPage } from './pages/ExercisesPage';
import { FoodsPage } from './pages/FoodsPage';
import { TemplatesPage } from './pages/TemplatesPage';
import { BattleArenaPage } from './pages/BattleArenaPage';
import { UsersPage } from './pages/UsersPage';
import { GovernancePage } from './pages/GovernancePage';
import { LoginPage } from './pages/LoginPage';
import { UnauthorizedPage } from './pages/UnauthorizedPage';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/unauthorized" element={<UnauthorizedPage />} />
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
        <Route path="foods" element={<FoodsPage />} />
        <Route path="templates" element={<TemplatesPage />} />
        <Route path="arena" element={<BattleArenaPage />} />
        <Route path="users" element={<UsersPage />} />
        <Route path="governance" element={<GovernancePage />} />

        {/* Legacy redirects */}
        <Route path="catalog" element={<Navigate to="/foods" replace />} />
        <Route path="xp-control" element={<Navigate to="/users" replace />} />
        <Route path="moderation" element={<Navigate to="/governance" replace />} />
        <Route path="audit-trail" element={<Navigate to="/governance" replace />} />
        <Route path="system" element={<Navigate to="/" replace />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
