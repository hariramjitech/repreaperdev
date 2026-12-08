import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { ClerkProvider } from '@clerk/react';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from '../../lib/queryClient';
import { ThemeProvider } from '../../context/ThemeContext';
import { AuthProvider } from '../../features/auth/context/AuthContext';
import { ToastContext, useToastProvider } from '../../hooks/useToast';
import App from '../../App.jsx';

const CLERK_PUBLISHABLE_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

if (!CLERK_PUBLISHABLE_KEY) {
  console.error('Missing required environment variable: VITE_CLERK_PUBLISHABLE_KEY.');
}

function AppWithToast() {
  const toastValue = useToastProvider();
  return (
    <ToastContext.Provider value={toastValue}>
      <App />
    </ToastContext.Provider>
  );
}

export function AppProviders() {
  if (!CLERK_PUBLISHABLE_KEY) {
    return (
      <div
        role="alert"
        className="min-h-screen bg-[#0B0B0B] text-zinc-100 flex items-center justify-center p-6 font-sans"
      >
        <div className="max-w-md w-full rounded-xl border border-zinc-800 bg-zinc-950 p-6 text-center space-y-2">
          <h1 className="text-lg font-semibold text-white">Application configuration required</h1>
          <p className="text-sm text-zinc-400">
            Authentication is not configured for this deployment. Set{' '}
            <code className="text-zinc-200 font-mono text-xs">VITE_CLERK_PUBLISHABLE_KEY</code> in
            the frontend environment and redeploy.
          </p>
        </div>
      </div>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <ClerkProvider publishableKey={CLERK_PUBLISHABLE_KEY} afterSignOutUrl="/">
          <BrowserRouter>
            <AuthProvider>
              <AppWithToast />
            </AuthProvider>
          </BrowserRouter>
        </ClerkProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default AppProviders;
