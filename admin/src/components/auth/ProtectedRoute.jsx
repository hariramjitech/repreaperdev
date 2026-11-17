import React from 'react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { LoginPage } from '../../pages/LoginPage';
import { UnauthorizedPage } from '../../pages/UnauthorizedPage';
import { RefreshCw } from 'lucide-react';

export const ProtectedRoute = ({ children }) => {
  const { isSignedIn, isAdmin, loading, authError } = useAdminAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#08090a] text-zinc-100 font-sans">
        <RefreshCw className="w-8 h-8 animate-spin text-red-500 mb-3" />
        <span className="font-brand font-bold text-sm tracking-wider text-zinc-300">
          INITIALIZING COMMAND CORE
        </span>
        <span className="text-xs font-mono text-zinc-500 mt-1">Verifying cryptographic clearance...</span>
      </div>
    );
  }

  if (!isSignedIn) {
    return <LoginPage />;
  }

  if (!isAdmin) {
    return <UnauthorizedPage />;
  }

  return children;
};
