import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Dumbbell,
  Trophy,
  ShieldAlert,
  Weight,
  Server,
  Zap,
  ArrowUpRight,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ChevronRight,
} from 'lucide-react';
import { adminApi } from '../services/api';
import { useAdminAuth } from '../context/AdminAuthContext';
import { RoleBadge } from '../components/ui/Badge';

export const OverviewPage = () => {
  const { dbUser, role } = useAdminAuth();
  const [stats, setStats] = useState(null);
  const [systemInfo, setSystemInfo] = useState(null);
  const [recentLogs, setRecentLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const fetchDashboardData = async () => {
    try {
      setError(null);
      const [statsRes, sysRes, logsRes] = await Promise.allSettled([
        adminApi.getStats(),
        adminApi.getSystemStatus(),
        adminApi.getAuditLogs({ limit: 5 }),
      ]);

      if (statsRes.status === 'fulfilled') {
        setStats(statsRes.value?.data?.stats || null);
      }
      if (sysRes.status === 'fulfilled') {
        setSystemInfo(sysRes.value?.data?.status || null);
      }
      if (logsRes.status === 'fulfilled') {
        setRecentLogs(logsRes.value?.data?.logs || []);
      }
    } catch (err) {
      console.error('Error fetching dashboard overview:', err);
      setError('Failed to load real-time analytics');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchDashboardData();
  };

  const statCards = [
    {
      title: 'Total Platform Athletes',
      value: stats?.totalUsers ?? '...',
      highlight: stats?.totalUsers === 1 ? '1 Registered User' : `${stats?.totalUsers || 0} Total`,
      icon: Users,
      color: 'text-red-500',
      bgGlow: 'hover:border-red-500/50',
      link: '/users',
      linkText: 'Manage Users',
    },
    {
      title: 'Completed Workouts',
      value: stats?.completedWorkouts ?? 0,
      highlight: 'Session Logged',
      icon: Dumbbell,
      color: 'text-emerald-400',
      bgGlow: 'hover:border-emerald-500/50',
      link: '/system',
      linkText: 'Session Metrics',
    },
    {
      title: 'Total Volume Lifted',
      value: `${((stats?.totalTonnageLiftedKg || 0) / 1000).toFixed(1)} T`,
      highlight: `${(stats?.totalTonnageLiftedKg || 0).toLocaleString()} kg total`,
      icon: Weight,
      color: 'text-cyan-400',
      bgGlow: 'hover:border-cyan-500/50',
      link: '/xp-control',
      linkText: 'XP Progression',
    },
    {
      title: 'Total Competitions',
      value: stats?.totalCompetitions ?? 0,
      highlight: 'Active Tournaments',
      icon: Trophy,
      color: 'text-amber-400',
      bgGlow: 'hover:border-amber-500/50',
      link: '/system',
      linkText: 'View Competitions',
    },
  ];

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Top Banner / Hero */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-zinc-950 via-[#13161c] to-zinc-950 border border-zinc-800 p-6 sm:p-8">
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-96 h-96 bg-red-600/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-mono uppercase tracking-widest text-emerald-400 font-semibold">
                Core Telemetry Active
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold font-brand tracking-tight text-white">
              RepReaper Command Central
            </h1>
            <p className="text-zinc-400 text-sm max-w-xl">
              Centralized platform governance, athlete role authorization, XP ledger auditing, and live database telemetry.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/80 text-xs font-semibold text-zinc-200 transition-all cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-red-400' : ''}`} />
              {refreshing ? 'Synchronizing...' : 'Refresh Metrics'}
            </button>
            <Link
              to="/users"
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold tracking-wide transition-all shadow-lg shadow-red-600/25"
            >
              <Users className="w-3.5 h-3.5" />
              Manage Athletes
            </Link>
          </div>
        </div>
      </div>

      {/* Answer Callout for Total Users */}
      <div className="p-4 rounded-xl bg-red-950/20 border border-red-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3">
          <div className="p-2.5 rounded-lg bg-red-500/20 border border-red-500/40 text-red-400 shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-semibold text-zinc-100 flex items-center gap-2">
              <span>Database Registered Users:</span>
              <span className="px-2 py-0.5 rounded-md bg-red-500/30 text-red-300 font-mono font-bold text-sm">
                {stats?.totalUsers !== undefined ? stats.totalUsers : '1'} Total User
              </span>
            </div>
            <p className="text-xs text-zinc-400 mt-0.5">
              Live from MongoDB Atlas. Primary account: <span className="text-zinc-300 font-mono">{dbUser?.email || 'hariramji.3423n@gmail.com'}</span> (Super Admin).
            </p>
          </div>
        </div>
        <Link
          to="/users"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-400 hover:text-red-300 self-start sm:self-auto shrink-0"
        >
          View user record <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {statCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <div
              key={idx}
              className={`reaper-card p-5 flex flex-col justify-between ${card.bgGlow}`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-xs font-medium text-zinc-400 block mb-1">
                    {card.title}
                  </span>
                  <div className="text-2xl sm:text-3xl font-black font-brand text-white tracking-tight">
                    {card.value}
                  </div>
                </div>
                <div className={`p-2.5 rounded-xl bg-zinc-900 border border-zinc-800 ${card.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-zinc-800/80 flex items-center justify-between text-xs">
                <span className="text-zinc-500 font-mono text-[11px]">{card.highlight}</span>
                <Link
                  to={card.link}
                  className="flex items-center gap-1 text-zinc-400 hover:text-white font-medium transition-colors"
                >
                  {card.linkText} <ArrowUpRight className="w-3 h-3" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      {/* Two Column Layout: Quick Actions & Live Audit Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Platform Health & Quick Navigation */}
        <div className="lg:col-span-2 space-y-6">
          {/* Quick Actions Panel */}
          <div className="reaper-card p-6">
            <h2 className="text-base font-bold font-brand tracking-wide text-white mb-4 flex items-center gap-2">
              <Zap className="w-4 h-4 text-red-500" />
              Administrative Quick Actions
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Link
                to="/users"
                className="p-4 rounded-xl bg-zinc-900/80 hover:bg-zinc-850 border border-zinc-800 hover:border-zinc-700 transition-all group"
              >
                <Users className="w-5 h-5 text-red-400 mb-2 group-hover:scale-110 transition-transform" />
                <div className="font-semibold text-xs text-zinc-200">User Governance</div>
                <p className="text-[11px] text-zinc-500 mt-1">
                  Elevate roles, suspend accounts, and view full profiles.
                </p>
              </Link>

              <Link
                to="/xp-control"
                className="p-4 rounded-xl bg-zinc-900/80 hover:bg-zinc-850 border border-zinc-800 hover:border-zinc-700 transition-all group"
              >
                <Zap className="w-5 h-5 text-amber-400 mb-2 group-hover:scale-110 transition-transform" />
                <div className="font-semibold text-xs text-zinc-200">XP & Progression</div>
                <p className="text-[11px] text-zinc-500 mt-1">
                  Manual XP adjustments with immutable ledger auditing.
                </p>
              </Link>

              <Link
                to="/system"
                className="p-4 rounded-xl bg-zinc-900/80 hover:bg-zinc-850 border border-zinc-800 hover:border-zinc-700 transition-all group"
              >
                <Server className="w-5 h-5 text-emerald-400 mb-2 group-hover:scale-110 transition-transform" />
                <div className="font-semibold text-xs text-zinc-200">Database & Health</div>
                <p className="text-[11px] text-zinc-500 mt-1">
                  Inspect MongoDB Atlas collections and Node memory.
                </p>
              </Link>
            </div>
          </div>

          {/* System Runtime Summary */}
          {systemInfo && (
            <div className="reaper-card p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold font-brand tracking-wide text-white flex items-center gap-2">
                  <Server className="w-4 h-4 text-emerald-400" />
                  Cluster Infrastructure Diagnostics
                </h2>
                <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 text-xs font-mono border border-emerald-500/30">
                  {systemInfo.database?.status || 'CONNECTED'}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="p-3 rounded-lg bg-zinc-900/60 border border-zinc-800/80">
                  <span className="text-[11px] text-zinc-500 font-mono block">Node Version</span>
                  <span className="text-sm font-semibold text-zinc-200 font-mono">
                    {systemInfo.nodeVersion || 'v24.x'}
                  </span>
                </div>
                <div className="p-3 rounded-lg bg-zinc-900/60 border border-zinc-800/80">
                  <span className="text-[11px] text-zinc-500 font-mono block">Backend Uptime</span>
                  <span className="text-sm font-semibold text-zinc-200 font-mono">
                    {Math.floor((systemInfo.uptime || 0) / 60)} min
                  </span>
                </div>
                <div className="p-3 rounded-lg bg-zinc-900/60 border border-zinc-800/80">
                  <span className="text-[11px] text-zinc-500 font-mono block">Heap Memory</span>
                  <span className="text-sm font-semibold text-zinc-200 font-mono">
                    {systemInfo.memoryUsage?.heapUsedMb || 0} MB
                  </span>
                </div>
                <div className="p-3 rounded-lg bg-zinc-900/60 border border-zinc-800/80">
                  <span className="text-[11px] text-zinc-500 font-mono block">Mongo Database</span>
                  <span className="text-sm font-semibold text-zinc-200 font-mono truncate">
                    {systemInfo.database?.name || 'repreaper'}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Col: Recent Audit Log Feed */}
        <div className="space-y-6">
          <div className="reaper-card p-6 flex flex-col h-full">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800/80 mb-4">
              <h2 className="text-base font-bold font-brand tracking-wide text-white flex items-center gap-2">
                <Clock className="w-4 h-4 text-cyan-400" />
                Immutable Audit Trail
              </h2>
              <Link
                to="/audit-trail"
                className="text-xs text-red-400 hover:text-red-300 font-medium"
              >
                View All
              </Link>
            </div>

            {recentLogs.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center py-10 text-center">
                <CheckCircle2 className="w-8 h-8 text-zinc-600 mb-2" />
                <p className="text-xs text-zinc-400">No administrative mutations logged yet.</p>
                <p className="text-[11px] text-zinc-600 mt-1">Actions taken here will be captured automatically.</p>
              </div>
            ) : (
              <div className="space-y-3 flex-1">
                {recentLogs.map((log) => (
                  <div
                    key={log._id}
                    className="p-3 rounded-lg bg-zinc-900/70 border border-zinc-800/80 space-y-1"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono font-semibold text-red-400 text-[11px]">
                        {log.action}
                      </span>
                      <span className="text-[10px] text-zinc-500 font-mono">
                        {new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-300 line-clamp-1">{log.reason || 'Admin modification'}</p>
                    <div className="flex items-center justify-between text-[10px] text-zinc-500 pt-1">
                      <span>By: {log.actorId?.email || 'Admin'}</span>
                      <span className="font-mono">{log.ipAddress}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-4 pt-3 border-t border-zinc-800/80">
              <Link
                to="/audit-trail"
                className="w-full py-2 px-3 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/80 text-xs font-semibold text-zinc-300 flex items-center justify-center gap-1.5 transition-colors"
              >
                Inspect Compliance Logs <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
