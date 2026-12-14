import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Dumbbell,
  Swords,
  Weight,
  Plus,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import { adminApi } from '../services/api';
import { PageHeader } from '../components/ui/PageHeader';

export const OverviewPage = () => {
  const [stats, setStats] = useState(null);
  const [exercisesCount, setExercisesCount] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState('');

  const fetchOverview = useCallback(async () => {
    setLoadError('');
    try {
      const [statsRes, exRes] = await Promise.allSettled([
        adminApi.getStats(),
        adminApi.getAdminExercises({ limit: 1 }),
      ]);

      const failures = [];
      if (statsRes.status === 'fulfilled' && statsRes.value?.data?.stats) {
        setStats(statsRes.value.data.stats);
      } else {
        setStats(null);
        failures.push('platform statistics');
      }
      if (exRes.status === 'fulfilled' && Number.isFinite(exRes.value?.data?.pagination?.total)) {
        setExercisesCount(exRes.value.data.pagination.total);
      } else {
        setExercisesCount(null);
        failures.push('exercise catalogue count');
      }
      if (failures.length) setLoadError(`Could not load ${failures.join(' and ')}. Refresh to try again.`);
    } catch (err) {
      setLoadError(err?.message || 'Could not load dashboard metrics.');
      setStats(null);
      setExercisesCount(null);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(fetchOverview);
  }, [fetchOverview]);

  const grossTonnageTons = ((stats?.totalTonnageLiftedKg || 0) / 1000).toFixed(1);

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Operations overview"
        title="Platform Overview"
        description="Manage athletes, catalogs, competitions, and moderation from one console."
        actions={
          <button
            type="button"
            onClick={() => {
              setRefreshing(true);
              fetchOverview();
            }}
            disabled={loading || refreshing}
            className="flex h-9 items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900 px-3 text-xs font-semibold text-zinc-300 transition hover:border-zinc-700 hover:bg-zinc-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading || refreshing ? 'animate-spin text-red-500' : ''}`} />
            <span>{loading || refreshing ? 'Refreshing...' : 'Refresh'}</span>
          </button>
        }
      />

      {loadError && (
        <div className="rounded-xl border border-red-500/30 bg-red-950/30 px-4 py-3 text-sm text-red-200" role="alert">
          {loadError}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link
          to="/users"
          className="p-5 rounded-xl bg-obsidian-panel border border-zinc-800/90 hover:border-zinc-700 transition-all group"
        >
          <div className="flex items-center justify-between text-xs text-zinc-400 mb-2">
            <span>Registered Athletes</span>
            <Users className="w-4 h-4 text-red-400 group-hover:scale-110 transition-transform" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-white tabular-nums">
            {stats?.totalUsers?.toLocaleString() ?? '—'}
          </div>
          <div className="text-[11px] text-zinc-500 mt-2 flex items-center justify-between">
            <span>{stats ? `${stats.totalUsers.toLocaleString()} total users` : 'Metrics unavailable'}</span>
            <span className="text-zinc-400 group-hover:text-white flex items-center gap-0.5">
              View <ArrowRight className="w-3 h-3" />
            </span>
          </div>
        </Link>

        <Link
          to="/exercises"
          className="p-5 rounded-xl bg-obsidian-panel border border-zinc-800/90 hover:border-zinc-700 transition-all group"
        >
          <div className="flex items-center justify-between text-xs text-zinc-400 mb-2">
            <span>Exercise Catalog</span>
            <Dumbbell className="w-4 h-4 text-zinc-300 group-hover:scale-110 transition-transform" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-white tabular-nums">
            {exercisesCount?.toLocaleString() ?? '—'}
          </div>
          <div className="text-[11px] text-zinc-500 mt-2 flex items-center justify-between">
            <span>Cataloged exercises</span>
            <span className="text-zinc-400 group-hover:text-white flex items-center gap-0.5">
              Manage <ArrowRight className="w-3 h-3" />
            </span>
          </div>
        </Link>

        <div className="p-5 rounded-xl bg-obsidian-panel border border-zinc-800/90">
          <div className="flex items-center justify-between text-xs text-zinc-400 mb-2">
            <span>Gross Tonnage Lifted</span>
            <Weight className="w-4 h-4 text-zinc-300" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-white tabular-nums">
            {stats ? `${grossTonnageTons} T` : '—'}
          </div>
          <div className="text-[11px] text-zinc-500 mt-2 tabular-nums">
            {stats ? `${(stats.totalTonnageLiftedKg || 0).toLocaleString()} kg total volume` : 'Metrics unavailable'}
          </div>
        </div>

        <Link
          to="/arena"
          className="p-5 rounded-xl bg-obsidian-panel border border-zinc-800/90 hover:border-zinc-700 transition-all group"
        >
          <div className="flex items-center justify-between text-xs text-zinc-400 mb-2">
            <span>Competitions</span>
            <Swords className="w-4 h-4 text-red-500 group-hover:scale-110 transition-transform" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-white tabular-nums">
            {stats?.totalCompetitions?.toLocaleString() ?? '—'}
          </div>
          <div className="text-[11px] text-zinc-500 mt-2 flex items-center justify-between">
            <span>Managed events</span>
            <span className="text-zinc-400 group-hover:text-white flex items-center gap-0.5">
              Manage <ArrowRight className="w-3 h-3" />
            </span>
          </div>
        </Link>
      </div>

      <div className="p-6 rounded-2xl bg-obsidian-panel border border-zinc-800/90 space-y-4">
        <h2 className="text-xs font-mono font-semibold uppercase tracking-[0.14em] text-zinc-400">
          Quick Actions
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Link
            to="/exercises"
            className="p-4 rounded-xl bg-zinc-900 hover:bg-zinc-800/80 border border-zinc-800/80 hover:border-zinc-600 transition-all flex items-start gap-3"
          >
            <div className="p-2 rounded-lg bg-zinc-800 text-zinc-200 mt-0.5">
              <Plus className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-semibold text-white">Add Exercise</div>
              <p className="text-[11px] text-zinc-500 mt-0.5">
                Create an entry or bulk import from CSV.
              </p>
            </div>
          </Link>

          <Link
            to="/arena"
            className="p-4 rounded-xl bg-zinc-900 hover:bg-zinc-800/80 border border-zinc-800/80 hover:border-red-500/40 transition-all flex items-start gap-3"
          >
            <div className="p-2 rounded-lg bg-red-500/10 text-red-400 mt-0.5">
              <Swords className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-semibold text-white">Create Competition</div>
              <p className="text-[11px] text-zinc-500 mt-0.5">
                Publish an event and review athlete submissions.
              </p>
            </div>
          </Link>

          <Link
            to="/users"
            className="p-4 rounded-xl bg-zinc-900 hover:bg-zinc-800/80 border border-zinc-800/80 hover:border-red-500/40 transition-all flex items-start gap-3"
          >
            <div className="p-2 rounded-lg bg-red-500/10 text-red-400 mt-0.5">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-semibold text-white">Manage Members</div>
              <p className="text-[11px] text-zinc-500 mt-0.5">
                Invite members, adjust progression, and manage roles.
              </p>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
};
