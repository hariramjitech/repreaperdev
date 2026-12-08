import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAdminAuth } from '../../context/useAdminAuth';

export const ProtectedRoute = ({ children }) => {
  const { isSignedIn, loading, isAdmin, authError, refreshUser, signOut } = useAdminAuth();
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
          <div className="flex items-center justify-center gap-2.5">
            <button type="button" onClick={refreshUser} className="rounded-lg bg-zinc-800 px-4 py-2 text-sm hover:bg-zinc-700 cursor-pointer">
              Retry
            </button>
            <button
              type="button"
              onClick={() => signOut?.()}
              className="rounded-lg border border-zinc-700 px-4 py-2 text-sm text-zinc-300 hover:bg-zinc-800 cursor-pointer"
            >
              Sign out
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return <Navigate to="/unauthorized" replace />;
  }

  return children;
};
