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
  Swords,
  Flame,
  Award,
  Plus,
  FileSpreadsheet,
} from 'lucide-react';
import { adminApi } from '../services/api';
import { useAdminAuth } from '../context/AdminAuthContext';
import { RoleBadge } from '../components/ui/Badge';

export const OverviewPage = () => {
  const { dbUser, role } = useAdminAuth();
  const [stats, setStats] = useState(null);
  const [systemInfo, setSystemInfo] = useState(null);
  const [recentLogs, setRecentLogs] = useState([]);
  const [topArena, setTopArena] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchDashboardData = async () => {
    try {
      const [statsRes, sysRes, logsRes, arenaRes] = await Promise.allSettled([
        adminApi.getStats(),
        adminApi.getSystemStatus(),
        adminApi.getAuditLogs({ limit: 6 }),
        adminApi.getCompetitions({ limit: 1, status: 'ACTIVE' }),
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
      if (arenaRes.status === 'fulfilled') {
        const comps = arenaRes.value?.data?.competitions || [];
        setTopArena(comps[0] || null);
      }
    } catch (err) {
      console.error('Error fetching dashboard overview:', err);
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

  const grossTonnageTons = ((stats?.totalTonnageLiftedKg || 0) / 1000).toFixed(2);

  const statCards = [
    {
      title: 'Enrolled Athletes & Members',
      value: stats?.totalUsers !== undefined ? stats.totalUsers.toLocaleString() : '...',
      highlight: stats?.totalUsers === 1 ? '1 Active Account' : `${stats?.totalUsers || 0} Registered Members`,
      icon: Users,
      color: 'text-red-400',
      bgGlow: 'hover:border-red-500/40',
      link: '/users',
      linkText: 'Member Roster',
    },
    {
      title: 'Gross Floor Tonnage',
      value: `${grossTonnageTons} T`,
      highlight: `${(stats?.totalTonnageLiftedKg || 0).toLocaleString()} kg lifted on gym floors`,
      icon: Weight,
      color: 'text-cyan-400',
      bgGlow: 'hover:border-cyan-500/40',
      link: '/xp-control',
      linkText: 'XP Progression',
    },
    {
      title: 'Completed Training Sessions',
      value: stats?.completedWorkouts !== undefined ? stats.completedWorkouts.toLocaleString() : '...',
      highlight: 'Validated Working Sets',
      icon: Dumbbell,
      color: 'text-emerald-400',
      bgGlow: 'hover:border-emerald-500/40',
      link: '/exercises',
      linkText: 'Movement Arsenal',
    },
    {
      title: 'Battle Arenas & Tournaments',
      value: stats?.totalCompetitions !== undefined ? stats.totalCompetitions : '...',
      highlight: topArena ? 'Live Challenge Ongoing' : 'Championship Challenges',
      icon: Swords,
      color: 'text-amber-400',
      bgGlow: 'hover:border-amber-500/40',
      link: '/arena',
      linkText: 'Arena Operations',
    },
  ];

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Executive Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0d1017] via-[#121620] to-[#0d1017] border border-zinc-800/80 p-6 sm:p-8">
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-96 h-96 bg-red-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[11px] font-mono uppercase tracking-widest text-emerald-400 font-bold">
                Franchise Telemetry Live • Production Node
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold font-brand tracking-tight text-white">
              Executive Athletics Dashboard
            </h1>
            <p className="text-zinc-400 text-xs sm:text-sm max-w-xl">
              Commercial strength franchise operations, athlete progression auditing, live tournament verification, and database diagnostics.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/80 text-xs font-semibold text-zinc-200 transition-all cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin text-red-400' : ''}`} />
              {refreshing ? 'Syncing...' : 'Refresh Metrics'}
            </button>

            <Link
              to="/arena"
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold tracking-wide transition-all shadow-lg shadow-red-600/25"
            >
              <Swords className="w-3.5 h-3.5" />
              Battle Arena
            </Link>
          </div>
        </div>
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
                <span className="text-zinc-500 font-mono text-[11px] truncate">{card.highlight}</span>
                <Link
                  to={card.link}
                  className="flex items-center gap-1 text-zinc-400 hover:text-white font-medium transition-colors shrink-0 ml-2"
                >
                  {card.linkText} <ArrowUpRight className="w-3 h-3" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      {/* Spotlight: Active Battle Arena */}
      {topArena ? (
        <div className="p-6 rounded-2xl bg-gradient-to-r from-red-950/30 via-zinc-900 to-zinc-900 border border-red-500/30 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="p-3.5 rounded-2xl bg-red-600/20 border border-red-500/40 text-red-400 shrink-0">
              <Trophy className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-full bg-red-500/20 text-red-400 text-[10px] font-mono font-bold tracking-wider uppercase border border-red-500/30">
                  Featured Championship Arena
                </span>
                <span className="text-xs text-zinc-500 font-mono">
                  {topArena.scoringMode}
                </span>
              </div>
              <h2 className="text-lg font-bold font-brand text-white">{topArena.title}</h2>
              <p className="text-xs text-zinc-400 max-w-xl line-clamp-1">{topArena.description}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/arena"
              className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition-all shadow-md shadow-red-600/20"
            >
              Manage Tournament
            </Link>
          </div>
        </div>
      ) : null}

      {/* Main Operations & Live Feed Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Franchise Management Hub */}
        <div className="lg:col-span-2 space-y-6">
          {/* Quick Actions Panel */}
          <div className="reaper-card p-6">
            <h2 className="text-sm font-bold font-brand tracking-wider text-white uppercase mb-4 flex items-center gap-2">
              <Zap className="w-4 h-4 text-red-500" />
              Franchise Operations Console
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Link
                to="/users"
                className="p-4 rounded-xl bg-zinc-900/80 hover:bg-zinc-850 border border-zinc-800 hover:border-red-500/30 transition-all group"
              >
                <Users className="w-5 h-5 text-red-400 mb-2 group-hover:scale-110 transition-transform" />
                <div className="font-semibold text-xs text-zinc-200">Member Enrollment</div>
                <p className="text-[11px] text-zinc-500 mt-1">
                  Onboard athletes, assign coach credentials, and inspect dossiers.
                </p>
              </Link>

              <Link
                to="/arena"
                className="p-4 rounded-xl bg-zinc-900/80 hover:bg-zinc-850 border border-zinc-800 hover:border-amber-500/30 transition-all group"
              >
                <Swords className="w-5 h-5 text-amber-400 mb-2 group-hover:scale-110 transition-transform" />
                <div className="font-semibold text-xs text-zinc-200">Battle Arenas</div>
                <p className="text-[11px] text-zinc-500 mt-1">
                  Configure volume and rep showdowns with video proof verification.
                </p>
              </Link>

              <Link
                to="/exercises"
                className="p-4 rounded-xl bg-zinc-900/80 hover:bg-zinc-850 border border-zinc-800 hover:border-emerald-500/30 transition-all group"
              >
                <FileSpreadsheet className="w-5 h-5 text-emerald-400 mb-2 group-hover:scale-110 transition-transform" />
                <div className="font-semibold text-xs text-zinc-200">Movement Arsenal</div>
                <p className="text-[11px] text-zinc-500 mt-1">
                  Import exercises via Excel/CSV or catalog custom gym apparatus.
                </p>
              </Link>
            </div>
          </div>

          {/* Infrastructure Health */}
          {systemInfo && (
            <div className="reaper-card p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-sm font-bold font-brand tracking-wider text-white uppercase flex items-center gap-2">
                  <Server className="w-4 h-4 text-emerald-400" />
                  Cluster Telemetry & MongoDB Atlas
                </h2>
                <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 text-xs font-mono font-semibold border border-emerald-500/30">
                  {systemInfo.database?.status || 'CONNECTED'}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-xl bg-zinc-900/60 border border-zinc-800/80">
                  <span className="text-[10px] text-zinc-500 font-mono block">Node Runtime</span>
                  <span className="text-xs font-semibold text-zinc-200 font-mono">
                    {systemInfo.nodeVersion || 'v24.x'}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-zinc-900/60 border border-zinc-800/80">
                  <span className="text-[10px] text-zinc-500 font-mono block">Process Uptime</span>
                  <span className="text-xs font-semibold text-zinc-200 font-mono">
                    {Math.floor((systemInfo.uptime || 0) / 60)} min {Math.floor((systemInfo.uptime || 0) % 60)}s
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-zinc-900/60 border border-zinc-800/80">
                  <span className="text-[10px] text-zinc-500 font-mono block">Heap Memory</span>
                  <span className="text-xs font-semibold text-zinc-200 font-mono">
                    {systemInfo.memoryUsage?.heapUsedMb || 0} MB
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-zinc-900/60 border border-zinc-800/80">
                  <span className="text-[10px] text-zinc-500 font-mono block">Atlas Database</span>
                  <span className="text-xs font-semibold text-zinc-200 font-mono truncate">
                    {systemInfo.database?.name || 'repreaper'}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Col: Statutory Audit Feed */}
        <div className="reaper-card p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800/80 mb-4">
              <h2 className="text-sm font-bold font-brand tracking-wider text-white uppercase flex items-center gap-2">
                <Clock className="w-4 h-4 text-cyan-400" />
                Statutory Audit Ledger
              </h2>
              <Link to="/audit-trail" className="text-xs text-red-400 hover:text-red-300 font-medium">
                View Ledger
              </Link>
            </div>

            {recentLogs.length === 0 ? (
              <div className="py-12 text-center text-xs text-zinc-500">
                <CheckCircle2 className="w-8 h-8 text-zinc-600 mx-auto mb-2 opacity-50" />
                No administrative mutations registered yet.
              </div>
            ) : (
              <div className="space-y-3">
                {recentLogs.map((log) => (
                  <div
                    key={log._id}
                    className="p-3 rounded-xl bg-zinc-900/70 border border-zinc-800/80 space-y-1"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono font-bold text-cyan-400 text-[11px]">
                        {log.action}
                      </span>
                      <span className="text-[10px] text-zinc-500 font-mono">
                        {new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-300 line-clamp-1">{log.reason || 'Admin modification'}</p>
                    <div className="flex items-center justify-between text-[10px] text-zinc-500 pt-1">
                      <span>{log.actorId?.email || 'Admin'}</span>
                      <span className="font-mono">{log.ipAddress}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-zinc-800/80">
            <Link
              to="/audit-trail"
              className="w-full py-2 px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700/80 text-xs font-semibold text-zinc-300 flex items-center justify-center gap-1.5 transition-colors"
            >
              Inspect Compliance Audit Packets <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
