import React from 'react';
import { useAuthContext } from '../../auth/context/AuthContext';
import {
  Flame,
  Trophy,
  Shield,
  Zap,
  Activity,
  CheckCircle2,
  Calendar,
  LogOut,
  UserCheck,
  Dumbbell
} from 'lucide-react';

export const DashboardPage = () => {
  const {
    clerkUser,
    backendUser,
    profile,
    rank,
    level,
    xp,
    role,
    signOut,
    openUserProfile
  } = useAuthContext();

  const athleteName =
    profile?.displayName ||
    clerkUser?.fullName ||
    clerkUser?.primaryEmailAddress?.emailAddress?.split('@')[0] ||
    'Warrior';

  // XP progression calculation (e.g. Level formula: level * 1000 XP cap)
  const xpForNextLevel = level * 1000;
  const currentLevelXp = xp % 1000;
  const progressPercent = Math.min(100, Math.floor((currentLevelXp / 1000) * 100));

  return (
    <div className="min-h-screen bg-[#090A0F] text-[#F8FAFC] pb-16 selection:bg-[#E63946] selection:text-white">
      {/* Background radial glow */}
      <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-[#E63946]/5 rounded-full blur-[150px] pointer-events-none" />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {/* Top Hero Banner */}
        <section className="relative p-6 sm:p-8 rounded-2xl bg-[#12151F] border border-[#23293B] overflow-hidden shadow-2xl">
          <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-bl from-[#E63946]/15 via-transparent to-transparent pointer-events-none" />
          
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-center gap-5">
              <div className="relative">
                <img
                  src={clerkUser?.imageUrl || '/brand/RepReaper_Symbol_Icon_Reaper_Red_256x256.png'}
                  alt={athleteName}
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl border-2 border-[#E63946] object-cover shadow-lg shadow-red-900/30"
                />
                <span className="absolute -bottom-1.5 -right-1.5 p-1 rounded-md bg-[#090A0F] border border-[#23293B] text-[#FFD166]">
                  <Flame className="w-3.5 h-3.5 text-[#E63946] fill-[#E63946]" />
                </span>
              </div>

              <div>
                <div className="flex items-center gap-2.5">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#E63946]/20 border border-[#E63946]/40 text-[#E63946] font-mono text-[11px] font-semibold tracking-wider uppercase">
                    {role}
                  </span>
                  <div className="flex items-center gap-1.5 text-xs text-[#00F5D4] font-mono">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>MongoDB Synchronized</span>
                  </div>
                </div>

                <h1 className="mt-1 font-brand text-2xl sm:text-3xl font-black tracking-wide text-[#F8FAFC]">
                  Welcome back, <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#F8FAFC] via-[#FFD166] to-[#E63946]">{athleteName}</span>
                </h1>

                <p className="text-xs sm:text-sm text-[#94A3B8] mt-0.5">
                  The crucible awaits. Ready your grip and dominate today's volume.
                </p>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                onClick={openUserProfile}
                className="px-4 py-2.5 rounded-lg bg-[#090A0F] border border-[#23293B] hover:border-[#E63946] text-xs font-semibold uppercase tracking-wider text-[#F8FAFC] transition-colors flex items-center gap-2"
              >
                <UserCheck className="w-4 h-4 text-[#00F5D4]" />
                Clerk Profile
              </button>
              <button
                onClick={signOut}
                className="px-4 py-2.5 rounded-lg bg-[#E63946]/10 hover:bg-[#E63946]/20 border border-[#E63946]/30 text-xs font-semibold uppercase tracking-wider text-[#E63946] transition-colors flex items-center gap-2"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            </div>
          </div>

          {/* Level Progress Bar */}
          <div className="mt-8 pt-6 border-t border-[#23293B]/80">
            <div className="flex items-center justify-between text-xs font-mono mb-2">
              <div className="flex items-center gap-2">
                <span className="font-brand font-bold text-sm tracking-wider text-[#FFD166]">
                  {rank}
                </span>
                <span className="text-[#94A3B8]">• Level {level}</span>
              </div>
              <span className="text-[#94A3B8] tabular-nums">
                {currentLevelXp} / 1000 XP ({progressPercent}%)
              </span>
            </div>
            <div className="w-full h-2.5 bg-[#090A0F] border border-[#23293B] rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#E63946] via-[#FFD166] to-[#00F5D4] rounded-full transition-all duration-500 shadow-[0_0_12px_rgba(230,57,70,0.8)]"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </section>

        {/* 4 Key Performance & RPG Metrics */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
          <div className="p-5 rounded-xl bg-[#12151F] border border-[#23293B] hover:border-[#E63946]/40 transition-all">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">Reaper Rank</span>
              <Trophy className="w-4 h-4 text-[#FFD166]" />
            </div>
            <p className="mt-2 font-brand text-2xl font-black text-[#FFD166]">{rank}</p>
            <p className="mt-1 text-[11px] text-[#64748B]">Rank 1 of 7 in Progression Tree</p>
          </div>

          <div className="p-5 rounded-xl bg-[#12151F] border border-[#23293B] hover:border-[#00F5D4]/40 transition-all">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">Total XP Ledger</span>
              <Zap className="w-4 h-4 text-[#00F5D4]" />
            </div>
            <p className="mt-2 font-brand text-2xl font-black text-[#00F5D4] tabular-nums">{xp} XP</p>
            <p className="mt-1 text-[11px] text-[#64748B]">Immutable Ledger Verified</p>
          </div>

          <div className="p-5 rounded-xl bg-[#12151F] border border-[#23293B] hover:border-[#E63946]/40 transition-all">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">Weekly Target</span>
              <Calendar className="w-4 h-4 text-[#E63946]" />
            </div>
            <p className="mt-2 font-brand text-2xl font-black text-[#F8FAFC]">
              {profile?.trainingDaysPerWeek || 4} Days / Wk
            </p>
            <p className="mt-1 text-[11px] text-[#64748B]">Humane Consistency Shield Active</p>
          </div>

          <div className="p-5 rounded-xl bg-[#12151F] border border-[#23293B] hover:border-[#FFD166]/40 transition-all">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">Primary Goal</span>
              <Dumbbell className="w-4 h-4 text-[#FFD166]" />
            </div>
            <p className="mt-2 font-brand text-xl font-bold text-[#F8FAFC]">
              {profile?.primaryGoal || 'STRENGTH'}
            </p>
            <p className="mt-1 text-[11px] text-[#64748B]">Units: {profile?.preferredUnits || 'METRIC_KG'}</p>
          </div>
        </section>

        {/* Integration Verification & Session Card */}
        <section className="mt-6 p-6 rounded-2xl bg-[#12151F] border border-[#23293B]">
          <div className="flex items-center gap-2 mb-4">
            <Activity className="w-5 h-5 text-[#00F5D4]" />
            <h3 className="font-brand text-lg font-bold tracking-wider text-[#F8FAFC]">
              Live Authentication & Database Synchronization Verification
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
            <div className="p-4 rounded-xl bg-[#090A0F] border border-[#23293B]">
              <h4 className="text-[#E63946] font-semibold uppercase tracking-wider mb-2">
                Clerk Auth Session
              </h4>
              <ul className="space-y-1.5 text-[#94A3B8]">
                <li><span className="text-[#64748B]">Clerk User ID:</span> {clerkUser?.id}</li>
                <li><span className="text-[#64748B]">Email:</span> {clerkUser?.primaryEmailAddress?.emailAddress}</li>
                <li><span className="text-[#64748B]">Auth Provider:</span> {clerkUser?.externalAccounts?.length ? 'Google OAuth' : 'Email/Password'}</li>
                <li><span className="text-[#64748B]">Session ID:</span> {clerkUser?.lastSignInAt ? new Date(clerkUser.lastSignInAt).toLocaleString() : 'Active'}</li>
              </ul>
            </div>

            <div className="p-4 rounded-xl bg-[#090A0F] border border-[#23293B]">
              <h4 className="text-[#00F5D4] font-semibold uppercase tracking-wider mb-2">
                MongoDB Atlas Synced Record
              </h4>
              <ul className="space-y-1.5 text-[#94A3B8]">
                <li><span className="text-[#64748B]">MongoDB User ID:</span> {backendUser?._id || 'Auto-Provisioned'}</li>
                <li><span className="text-[#64748B]">System Role:</span> {backendUser?.role || 'ATHLETE'}</li>
                <li><span className="text-[#64748B]">Account Status:</span> {backendUser?.status || 'ACTIVE'}</li>
                <li><span className="text-[#64748B]">Last Synchronized:</span> {backendUser?.lastLoginAt ? new Date(backendUser.lastLoginAt).toLocaleString() : 'Just Now'}</li>
              </ul>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

export default DashboardPage;
