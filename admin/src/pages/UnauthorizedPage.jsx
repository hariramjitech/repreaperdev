import React from 'react';
import { Navigate } from 'react-router-dom';
import { ShieldAlert, LogOut, ExternalLink } from 'lucide-react';
import { useAdminAuth } from '../context/useAdminAuth';
import { ATHLETE_APP_URL } from '../config/env';
import { RoleBadge } from '../components/ui/Badge';

export const UnauthorizedPage = () => {
  const { role, dbUser, clerkUser, signOut, isAdmin, loading } = useAdminAuth();

  if (!loading && isAdmin) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-obsidian text-zinc-100 font-sans">
      <div className="w-full max-w-md p-8 rounded-2xl bg-obsidian-card border border-zinc-800 text-center space-y-6">
        <div className="w-12 h-12 rounded-xl bg-red-600/10 border border-red-500/30 text-red-400 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-6 h-6" />
        </div>

        <div className="space-y-2">
          <h1 className="text-xl font-bold font-display text-white">
            Admin access required
          </h1>
          <p className="text-xs text-zinc-400 leading-relaxed">
            You are signed in as <strong className="text-zinc-200">{clerkUser?.primaryEmailAddress?.emailAddress || dbUser?.email || 'your account'}</strong>, which does not have permission to open the admin workspace.
          </p>
        </div>

        <div className="p-3 rounded-xl bg-zinc-900 border border-zinc-800 text-xs flex items-center justify-between">
          <span className="text-zinc-400">Assigned role</span>
          <RoleBadge role={role} />
        </div>

        <div className="text-[11px] text-zinc-500 leading-relaxed">
          Contact a Super Admin to assign <code className="text-red-400 font-mono">SUPER_ADMIN</code> access to this account.
        </div>

        <div className="flex flex-col gap-2 pt-2">
          <button
            onClick={signOut}
            className="w-full py-2.5 px-4 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-200 flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Sign Out / Switch Account
          </button>

          {ATHLETE_APP_URL && ATHLETE_APP_URL !== '/' && (
            <a
              href={ATHLETE_APP_URL}
              className="w-full py-2.5 px-4 rounded-xl bg-transparent hover:bg-zinc-900 border border-zinc-800 text-xs font-medium text-zinc-400 hover:text-white flex items-center justify-center gap-1.5 transition-colors"
            >
              Return to Athlete Platform <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
};
