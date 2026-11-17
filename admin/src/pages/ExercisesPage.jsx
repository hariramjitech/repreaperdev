import React, { useState, useEffect } from 'react';
import {
  Dumbbell,
  Search,
  Filter,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Flame,
} from 'lucide-react';
import { adminApi } from '../services/api';

export const ExercisesPage = () => {
  const [exercises, setExercises] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 12, total: 0, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchExercises = async (page = 1) => {
    setLoading(true);
    try {
      const res = await adminApi.getExercises({
        page,
        limit: pagination.limit,
        search: search.trim() || undefined,
        category: category || undefined,
      });

      if (res?.data) {
        setExercises(res.data.exercises || []);
        if (res.data.pagination) setPagination(res.data.pagination);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExercises(1);
  }, [category]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchExercises(1);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black font-brand tracking-wide text-white flex items-center gap-2">
            <Dumbbell className="w-6 h-6 text-red-500" />
            Exercise Movement Catalog
          </h1>
          <p className="text-zinc-400 text-xs sm:text-sm mt-0.5">
            Platform exercise database repository for workout logs, progression analytics, and PR tracking.
          </p>
        </div>

        <button
          onClick={() => fetchExercises(pagination.page)}
          className="p-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-red-500' : ''}`} />
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-xl bg-[#12161c] border border-zinc-800/80">
        <form onSubmit={handleSearch} className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-zinc-500" />
            <input
              type="text"
              placeholder="Search exercise by movement name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-xs sm:text-sm text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-red-500"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-zinc-300 focus:outline-none focus:border-red-500"
            >
              <option value="">All Categories</option>
              <option value="BARBELL">BARBELL</option>
              <option value="DUMBBELL">DUMBBELL</option>
              <option value="BODYWEIGHT">BODYWEIGHT</option>
              <option value="CABLE">CABLE</option>
              <option value="MACHINE">MACHINE</option>
            </select>

            <button
              type="submit"
              className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-lg text-xs font-semibold"
            >
              Search
            </button>
          </div>
        </form>
      </div>

      {/* Exercises Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading && exercises.length === 0 ? (
          <div className="col-span-full py-12 text-center text-zinc-500 text-xs">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-red-500" />
            Loading platform exercises...
          </div>
        ) : exercises.length === 0 ? (
          <div className="col-span-full py-12 text-center text-zinc-400 text-xs">
            No exercises match your search criteria.
          </div>
        ) : (
          exercises.map((ex) => (
            <div
              key={ex._id}
              className="reaper-card p-4 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="px-2 py-0.5 rounded bg-zinc-800 text-zinc-400 text-[10px] font-mono font-bold">
                    {ex.category || 'GENERAL'}
                  </span>
                  <span className="text-[11px] font-mono text-zinc-500 uppercase">
                    {ex.difficulty || 'INTERMEDIATE'}
                  </span>
                </div>
                <h3 className="font-bold text-sm text-zinc-100 line-clamp-1">{ex.name}</h3>
                <p className="text-xs text-zinc-400 mt-1 line-clamp-2">
                  {ex.instructions || 'Standard compound or isolation movement targeting muscle groups.'}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-zinc-800/80 flex items-center justify-between text-[11px] font-mono text-zinc-400">
                <span>Muscle: <strong className="text-zinc-200">{ex.primaryMuscle || 'Full Body'}</strong></span>
                <span className="text-red-400 font-bold">{ex.tierMultiplier ? `${ex.tierMultiplier}x Multiplier` : '1.0x'}</span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Pagination */}
      <div className="py-3 px-4 bg-zinc-900/60 rounded-xl border border-zinc-800 flex items-center justify-between text-xs text-zinc-400">
        <div>Showing {exercises.length} of {pagination.total} cataloged movements</div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => fetchExercises(pagination.page - 1)}
            disabled={pagination.page <= 1 || loading}
            className="p-1 rounded bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 text-zinc-300"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="font-mono text-zinc-300">
            Page {pagination.page} / {pagination.totalPages || 1}
          </span>
          <button
            onClick={() => fetchExercises(pagination.page + 1)}
            disabled={pagination.page >= pagination.totalPages || loading}
            className="p-1 rounded bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 text-zinc-300"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
