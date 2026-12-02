import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAdminAuth } from '../../context/useAdminAuth';

export const ProtectedRoute = ({ children }) => {
  const { isSignedIn, loading, isAdmin, authError, refreshUser } = useAdminAuth();
  const location = useLocation();

  if (loading) {
    return <div className="p-8 text-center text-sm text-zinc-400" role="status">Checking administrator access…</div>;
  }

  if (!isSignedIn) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (authError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-obsidian p-6 text-zinc-100">
        <div className="max-w-lg space-y-4 text-center">
          <h1 className="text-xl font-bold">Could not verify administrator access</h1>
          <p className="text-sm text-red-300" role="alert">{authError}</p>
          <button type="button" onClick={refreshUser} className="rounded-lg bg-zinc-800 px-4 py-2 text-sm hover:bg-zinc-700 cursor-pointer">
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return <Navigate to="/unauthorized" replace />;
  }

  return children;
};
