import React, { useState, useEffect } from 'react';
import {
  Swords,
  Plus,
  Calendar,
  Users,
  Trophy,
  Trash2,
  CheckCircle,
  XCircle,
  Eye,
  RefreshCw,
  Clock,
  Shield,
  ExternalLink,
  Flame,
  Check,
  Award,
  Medal,
  Sparkles,
} from 'lucide-react';
import { adminApi } from '../services/api';
import { Modal } from '../components/ui/Modal';
import { StatusBadge } from '../components/ui/Badge';

const SCORING_MODES = [
  { value: 'VOLUME_LOAD', label: 'Volume Load (Total Kg Lifted)', desc: 'Total accumulated tonnage across sets' },
  { value: 'TOTAL_REPS', label: 'Total Reps (Highest Repetitions)', desc: 'Maximum valid completed reps' },
  { value: 'SESSION_FREQUENCY', label: 'Workout Frequency (Consistency)', desc: 'Total sessions completed within tournament window' },
  { value: 'RELATIVE_STRENGTH', label: 'Relative Strength (Strength-to-Weight)', desc: 'Score normalized by bodyweight' },
];

const PRESET_ARENAS = [
  {
    title: 'SLAM 100-TON HEAVYWEIGHT CHALLENGE',
    description: 'Franchise-wide volume war. Accumulate the highest total tonnage on Squat, Bench, and Deadlift over 14 days.',
    scoringMode: 'VOLUME_LOAD',
    durationDays: 14,
  },
  {
    title: 'COLOSSEUM OF IRON: DEADLIFT WARS',
    description: 'Max effort deadlift accumulation. Full hip lockout required on every rep. Video proof mandatory for podium.',
    scoringMode: 'VOLUME_LOAD',
    durationDays: 7,
  },
  {
    title: 'PULL-UP PERFECTION: MAX REPS SHOWDOWN',
    description: 'Strict chin-over-bar pull-ups. No kipping allowed. Validated by official SLAM referees.',
    scoringMode: 'TOTAL_REPS',
    durationDays: 5,
  },
];

export const BattleArenaPage = () => {
  const [competitions, setCompetitions] = useState([]);
  const [exercises, setExercises] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState(null);

  // Review Queue state
  const [selectedArena, setSelectedArena] = useState(null);
  const [reviewSubmissions, setReviewSubmissions] = useState([]);
  const [loadingQueue, setLoadingQueue] = useState(false);
  const [reviewActionModal, setReviewActionModal] = useState(null);
  const [reviewVerdict, setReviewVerdict] = useState('APPROVED');
  const [reviewNotes, setReviewNotes] = useState('');

  // Leaderboard Modal state
  const [leaderboardArena, setLeaderboardArena] = useState(null);
  const [leaderboardRows, setLeaderboardRows] = useState([]);
  const [loadingLeaderboard, setLoadingLeaderboard] = useState(false);

  // Form State
  const defaultStartDate = new Date(Date.now() + 86400000).toISOString().slice(0, 16);
  const defaultEndDate = new Date(Date.now() + 86400000 * 14).toISOString().slice(0, 16);
  const defaultDeadline = new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 16);

  const [form, setForm] = useState({
    title: '',
    description: '',
    scoringMode: 'VOLUME_LOAD',
    startAt: defaultStartDate,
    endAt: defaultEndDate,
    registrationDeadline: defaultDeadline,
    participantLimit: 500,
    isPrivate: false,
    passcode: '',
    rulesInput: 'Full lockout required on every rep.\nVideo proof mandatory for podium verification.\nSubmissions close strictly at deadline.',
    selectedExerciseIds: [],
  });

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const fetchCompetitions = async () => {
    setLoading(true);
    try {
      const res = await adminApi.getCompetitions({
        status: statusFilter || undefined,
        limit: 50,
      });
      if (res?.data) {
        setCompetitions(res.data.competitions || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchExercises = async () => {
    try {
      const res = await adminApi.getExercises({ limit: 100 });
      if (res?.data?.exercises) {
        setExercises(res.data.exercises);
      }
    } catch (err) {
      console.warn('Exercises fetch warning:', err);
    }
  };

  useEffect(() => {
    fetchCompetitions();
    fetchExercises();
  }, [statusFilter]);

  // Apply Preset
  const handleApplyPreset = (preset) => {
    const start = new Date(Date.now() + 86400000);
    const end = new Date(Date.now() + 86400000 * (preset.durationDays + 1));
    const deadline = new Date(Date.now() + 86400000 * 3);

    setForm({
      ...form,
      title: preset.title,
      description: preset.description,
      scoringMode: preset.scoringMode,
      startAt: start.toISOString().slice(0, 16),
      endAt: end.toISOString().slice(0, 16),
      registrationDeadline: deadline.toISOString().slice(0, 16),
    });
    setCreateModalOpen(true);
  };

  // Create Battle Arena
  const handleCreateArena = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const rules = form.rulesInput
        .split('\n')
        .map((r) => r.trim())
        .filter(Boolean);

      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        scoringMode: form.scoringMode,
        startAt: new Date(form.startAt).toISOString(),
        endAt: new Date(form.endAt).toISOString(),
        registrationDeadline: new Date(form.registrationDeadline).toISOString(),
        participantLimit: Number(form.participantLimit) || 500,
        isPrivate: form.isPrivate,
        passcode: form.isPrivate && form.passcode ? form.passcode.trim() : undefined,
        rules,
        targetExerciseIds: form.selectedExerciseIds,
      };

      await adminApi.createCompetition(payload);
      showToast(`Battle Arena "${form.title}" launched!`);
      setCreateModalOpen(false);
      setForm({
        title: '',
        description: '',
        scoringMode: 'VOLUME_LOAD',
        startAt: defaultStartDate,
        endAt: defaultEndDate,
        registrationDeadline: defaultDeadline,
        participantLimit: 500,
        isPrivate: false,
        passcode: '',
        rulesInput: 'Full lockout required on every rep.\nVideo proof mandatory for podium verification.',
        selectedExerciseIds: [],
      });
      fetchCompetitions();
    } catch (err) {
      alert(err.message || 'Failed to create battle arena');
    } finally {
      setSubmitting(false);
    }
  };

  // Delete Arena
  const handleDeleteArena = async (arena) => {
    if (!confirm(`Terminate Battle Arena "${arena.title}"? This cannot be undone.`)) return;
    try {
      await adminApi.deleteCompetition(arena._id);
      showToast(`Arena "${arena.title}" terminated.`);
      fetchCompetitions();
    } catch (err) {
      alert(err.message || 'Failed to delete arena');
    }
  };

  // Open Review Queue
  const handleOpenQueue = async (arena) => {
    setSelectedArena(arena);
    setLoadingQueue(true);
    try {
      const res = await adminApi.getReviewQueue(arena._id);
      if (res?.data?.submissions) {
        setReviewSubmissions(res.data.submissions);
      }
    } catch (err) {
      alert(err.message || 'Failed to fetch review queue');
    } finally {
      setLoadingQueue(false);
    }
  };

  // Open Leaderboard
  const handleOpenLeaderboard = async (arena) => {
    setLeaderboardArena(arena);
    setLoadingLeaderboard(true);
    try {
      const res = await adminApi.getCompetitionLeaderboard(arena._id);
      if (res?.data?.leaderboard) {
        setLeaderboardRows(res.data.leaderboard);
      }
    } catch (err) {
      alert(err.message || 'Failed to load leaderboard');
    } finally {
      setLoadingLeaderboard(false);
    }
  };

  // Submit Review
  const handleReviewSubmission = async (e) => {
    e.preventDefault();
    if (!selectedArena || !reviewActionModal) return;

    try {
      await adminApi.reviewSubmission(selectedArena._id, reviewActionModal._id, {
        status: reviewVerdict,
        reviewNotes: reviewNotes.trim() || 'Reviewed by admin referee',
      });
      showToast(`Submission marked as ${reviewVerdict}`);
      setReviewActionModal(null);
      setReviewNotes('');
      handleOpenQueue(selectedArena);
    } catch (err) {
      alert(err.message || 'Failed to review submission');
    }
  };

  const toggleExerciseSelection = (id) => {
    setForm((prev) => {
      const exists = prev.selectedExerciseIds.includes(id);
      return {
        ...prev,
        selectedExerciseIds: exists
          ? prev.selectedExerciseIds.filter((item) => item !== id)
          : [...prev.selectedExerciseIds, id],
      };
    });
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-3 rounded-xl bg-emerald-950 border border-emerald-500/50 text-emerald-300 text-sm shadow-xl shadow-black/60">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black font-brand tracking-wide text-white flex items-center gap-2">
            <Swords className="w-6 h-6 text-red-500" />
            Battle Arena & Tournament Operations
          </h1>
          <p className="text-zinc-400 text-xs sm:text-sm mt-0.5">
            Franchise strength challenges, inter-branch tournaments, and referee verification queues.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-zinc-300 focus:outline-none focus:border-red-500"
          >
            <option value="">All Tournament Arenas</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="UPCOMING">UPCOMING</option>
            <option value="COMPLETED">COMPLETED</option>
          </select>

          <button
            onClick={() => {
              setForm({
                title: '',
                description: '',
                scoringMode: 'VOLUME_LOAD',
                startAt: defaultStartDate,
                endAt: defaultEndDate,
                registrationDeadline: defaultDeadline,
                participantLimit: 500,
                isPrivate: false,
                passcode: '',
                rulesInput: 'Full lockout required on every rep.\nVideo proof mandatory for podium verification.',
                selectedExerciseIds: [],
              });
              setCreateModalOpen(true);
            }}
            className="flex items-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-lg text-xs font-bold tracking-wide transition-all shadow-lg shadow-red-600/25 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Launch Battle Arena
          </button>
        </div>
      </div>

      {/* 1-Click Challenge Presets Banner */}
      <div className="reaper-card p-5">
        <div className="flex items-center gap-2 mb-3">
          <Flame className="w-4 h-4 text-amber-500" />
          <span className="text-xs font-bold font-brand tracking-wider uppercase text-zinc-200">
            Rapid Launch Franchise Challenge Templates
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {PRESET_ARENAS.map((preset, idx) => (
            <button
              key={idx}
              onClick={() => handleApplyPreset(preset)}
              className="p-3.5 rounded-xl bg-zinc-900/80 hover:bg-zinc-850 border border-zinc-800 hover:border-red-500/40 text-left transition-all group cursor-pointer"
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-bold text-xs text-zinc-100 group-hover:text-red-400 transition-colors line-clamp-1">
                  {preset.title}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-zinc-800 text-[9px] font-mono text-zinc-400">
                  {preset.durationDays}D
                </span>
              </div>
              <p className="text-[11px] text-zinc-400 line-clamp-2">{preset.description}</p>
              <div className="mt-2 text-[10px] font-mono text-amber-400 flex items-center gap-1">
                <span>{preset.scoringMode}</span> • <span>Click to Launch</span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Arenas Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading && competitions.length === 0 ? (
          <div className="col-span-full py-12 text-center text-zinc-500 text-xs">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-red-500" />
            Loading tournament catalog...
          </div>
        ) : competitions.length === 0 ? (
          <div className="col-span-full p-12 text-center reaper-card">
            <Swords className="w-12 h-12 text-zinc-600 mx-auto mb-3 opacity-60" />
            <h3 className="text-base font-bold text-zinc-200">No Battle Arenas Currently Active</h3>
            <p className="text-xs text-zinc-500 mt-1 max-w-sm mx-auto">
              Choose one of the templates above or launch a custom challenge to let athletes compete.
            </p>
          </div>
        ) : (
          competitions.map((arena) => (
            <div
              key={arena._id}
              className="reaper-card p-5 flex flex-col justify-between hover:border-red-500/40 transition-all"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <StatusBadge status={arena.status} />
                  <span className="px-2 py-0.5 rounded bg-zinc-800 text-[10px] font-mono text-zinc-400">
                    {arena.scoringMode}
                  </span>
                </div>

                <h3 className="font-bold font-brand text-base text-zinc-100 line-clamp-1">
                  {arena.title}
                </h3>
                <p className="text-xs text-zinc-400 mt-1.5 line-clamp-2">
                  {arena.description}
                </p>

                <div className="mt-4 space-y-2 text-xs text-zinc-400 border-t border-zinc-800/80 pt-3">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-zinc-500">
                      <Calendar className="w-3.5 h-3.5 text-red-400" /> Dates:
                    </span>
                    <span className="font-mono text-zinc-300 text-[11px]">
                      {new Date(arena.startAt).toLocaleDateString()} — {new Date(arena.endAt).toLocaleDateString()}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-zinc-500">
                      <Users className="w-3.5 h-3.5 text-cyan-400" /> Athletes:
                    </span>
                    <span className="font-mono text-zinc-300 text-[11px]">
                      {arena.participantsCount || 0} / {arena.participantLimit || 500} Max
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-zinc-800/80 flex items-center justify-between gap-2">
                <button
                  onClick={() => handleOpenLeaderboard(arena)}
                  className="py-1.5 px-3 rounded-lg bg-zinc-800 hover:bg-zinc-750 text-xs font-semibold text-amber-400 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Trophy className="w-3.5 h-3.5" />
                  Podium
                </button>

                <button
                  onClick={() => handleOpenQueue(arena)}
                  className="flex-1 py-1.5 px-3 rounded-lg bg-zinc-800 hover:bg-zinc-750 text-xs font-semibold text-zinc-200 flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5 text-cyan-400" />
                  Referee Queue
                </button>

                <button
                  onClick={() => handleDeleteArena(arena)}
                  title="Terminate Arena"
                  className="p-1.5 rounded-lg bg-zinc-800/60 hover:bg-rose-950/60 hover:text-rose-400 text-zinc-400 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modal 1: Create Custom Battle Arena */}
      <Modal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title="Forge New Battle Arena"
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleCreateArena} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">
              Arena Tournament Title:
            </label>
            <input
              type="text"
              required
              placeholder="e.g. SLAM 100-TON HEAVYWEIGHT CHALLENGE"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-red-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">
              Arena Challenge Description:
            </label>
            <textarea
              required
              rows={3}
              placeholder="Describe tournament criteria, rules, and podium prestige..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-red-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                Scoring Engine Mode:
              </label>
              <select
                value={form.scoringMode}
                onChange={(e) => setForm({ ...form, scoringMode: e.target.value })}
                className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-xs text-zinc-100 focus:outline-none focus:border-red-500"
              >
                {SCORING_MODES.map((mode) => (
                  <option key={mode.value} value={mode.value}>
                    {mode.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                Max Participant Limit:
              </label>
              <input
                type="number"
                min={2}
                max={10000}
                value={form.participantLimit}
                onChange={(e) => setForm({ ...form, participantLimit: e.target.value })}
                className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-xs text-zinc-100 focus:outline-none focus:border-red-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                Start Date:
              </label>
              <input
                type="datetime-local"
                required
                value={form.startAt}
                onChange={(e) => setForm({ ...form, startAt: e.target.value })}
                className="w-full px-2.5 py-1.5 bg-zinc-900 border border-zinc-700 rounded-lg text-xs text-zinc-200 focus:outline-none focus:border-red-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                End Date:
              </label>
              <input
                type="datetime-local"
                required
                value={form.endAt}
                onChange={(e) => setForm({ ...form, endAt: e.target.value })}
                className="w-full px-2.5 py-1.5 bg-zinc-900 border border-zinc-700 rounded-lg text-xs text-zinc-200 focus:outline-none focus:border-red-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                Registration Deadline:
              </label>
              <input
                type="datetime-local"
                required
                value={form.registrationDeadline}
                onChange={(e) => setForm({ ...form, registrationDeadline: e.target.value })}
                className="w-full px-2.5 py-1.5 bg-zinc-900 border border-zinc-700 rounded-lg text-xs text-zinc-200 focus:outline-none focus:border-red-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">
              Select Target Movements (Restrict competition to chosen exercises):
            </label>
            <div className="max-h-28 overflow-y-auto p-2 bg-zinc-900 border border-zinc-700 rounded-lg space-y-1">
              {exercises.map((ex) => {
                const checked = form.selectedExerciseIds.includes(ex._id);
                return (
                  <label
                    key={ex._id}
                    className={`flex items-center gap-2 p-1.5 rounded text-xs cursor-pointer ${
                      checked ? 'bg-red-950/40 text-red-200' : 'text-zinc-300 hover:bg-zinc-800'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleExerciseSelection(ex._id)}
                      className="rounded bg-zinc-800 border-zinc-600 text-red-600"
                    />
                    <span>{ex.name}</span>
                    <span className="text-[10px] text-zinc-500 font-mono">({ex.equipmentRequired})</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">
              Arena Rules (One per line):
            </label>
            <textarea
              rows={3}
              value={form.rulesInput}
              onChange={(e) => setForm({ ...form, rulesInput: e.target.value })}
              className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-red-500"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCreateModalOpen(false)}
              className="px-4 py-2 rounded-lg bg-zinc-800 text-zinc-300 text-xs font-medium cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold shadow-lg shadow-red-600/30 cursor-pointer"
            >
              {submitting ? 'Launching...' : 'Launch Battle Arena'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal 2: Live Leaderboard Podium */}
      <Modal
        isOpen={!!leaderboardArena}
        onClose={() => setLeaderboardArena(null)}
        title={`Championship Leaderboard — ${leaderboardArena?.title || 'Arena'}`}
        maxWidth="max-w-3xl"
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Official verified tournament rankings</span>
            <span className="font-mono text-zinc-300">
              Scoring Mode: <strong>{leaderboardArena?.scoringMode}</strong>
            </span>
          </div>

          {loadingLeaderboard ? (
            <div className="py-12 text-center text-xs text-zinc-500">
              <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-amber-500" />
              Calculating standings...
            </div>
          ) : leaderboardRows.length === 0 ? (
            <div className="py-8 text-center text-xs text-zinc-400 bg-zinc-900 rounded-xl border border-zinc-800">
              No registered participants logged for this arena yet.
            </div>
          ) : (
            <div className="rounded-xl border border-zinc-800 bg-zinc-950/80 overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-zinc-900 border-b border-zinc-800 text-zinc-400 font-mono text-[11px] uppercase">
                    <th className="py-3 px-4">Rank</th>
                    <th className="py-3 px-4">Athlete</th>
                    <th className="py-3 px-4">Official Score</th>
                    <th className="py-3 px-4">Verified Submissions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-850">
                  {leaderboardRows.map((entry) => {
                    const isPodium1 = entry.rank === 1;
                    const isPodium2 = entry.rank === 2;
                    const isPodium3 = entry.rank === 3;

                    return (
                      <tr key={entry._id} className="hover:bg-zinc-900/50">
                        <td className="py-3 px-4 font-mono font-bold">
                          {isPodium1 ? (
                            <span className="inline-flex items-center gap-1 text-amber-400">
                              <Medal className="w-4 h-4" /> #1
                            </span>
                          ) : isPodium2 ? (
                            <span className="inline-flex items-center gap-1 text-zinc-300">
                              <Medal className="w-4 h-4 text-zinc-400" /> #2
                            </span>
                          ) : isPodium3 ? (
                            <span className="inline-flex items-center gap-1 text-amber-600">
                              <Medal className="w-4 h-4 text-amber-700" /> #3
                            </span>
                          ) : (
                            <span className="text-zinc-500">#{entry.rank}</span>
                          )}
                        </td>

                        <td className="py-3 px-4 font-semibold text-zinc-100">
                          {entry.userId?.firstName} {entry.userId?.lastName}
                          <span className="text-zinc-500 font-mono text-[11px] ml-1.5">
                            ({entry.userId?.email})
                          </span>
                        </td>

                        <td className="py-3 px-4 font-mono font-bold text-amber-400 text-sm">
                          {entry.currentScore.toLocaleString()} {leaderboardArena?.scoringMode === 'VOLUME_LOAD' ? 'kg' : 'pts'}
                        </td>

                        <td className="py-3 px-4 font-mono text-zinc-400">
                          {entry.approvedSubmissionsCount} verified
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </Modal>

      {/* Modal 3: Referee Review Queue */}
      <Modal
        isOpen={!!selectedArena}
        onClose={() => setSelectedArena(null)}
        title={`Referee Verification — ${selectedArena?.title || 'Arena'}`}
        maxWidth="max-w-3xl"
      >
        <div className="space-y-4">
          <div className="text-xs text-zinc-400">
            Review workout logs and video links submitted by competing athletes for official referee verification.
          </div>

          {loadingQueue ? (
            <div className="py-12 text-center text-xs text-zinc-500">
              <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-cyan-400" />
              Loading submissions...
            </div>
          ) : reviewSubmissions.length === 0 ? (
            <div className="py-8 text-center text-xs text-zinc-400 bg-zinc-900 rounded-xl border border-zinc-800">
              No submissions currently waiting for referee verification.
            </div>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {reviewSubmissions.map((sub) => (
                <div
                  key={sub._id}
                  className="p-3.5 rounded-xl bg-zinc-900 border border-zinc-800 flex items-center justify-between gap-4"
                >
                  <div>
                    <div className="font-semibold text-xs text-zinc-200">
                      {sub.userId?.firstName} {sub.userId?.lastName} ({sub.userId?.email})
                    </div>
                    <div className="text-[11px] font-mono text-zinc-400 mt-0.5">
                      Session Volume: <strong className="text-white">{sub.workoutSessionId?.totalVolumeKg || 0} kg</strong> • Sets: {sub.workoutSessionId?.totalSetsCount || 0}
                    </div>
                    {sub.proofVideoUrl && (
                      <a
                        href={sub.proofVideoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] text-cyan-400 hover:underline mt-1"
                      >
                        <ExternalLink className="w-3 h-3" /> View Video Proof
                      </a>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <StatusBadge status={sub.status} />
                    {sub.status === 'PENDING_VERIFICATION' && (
                      <button
                        onClick={() => {
                          setReviewActionModal(sub);
                          setReviewVerdict('APPROVED');
                          setReviewNotes('');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold cursor-pointer"
                      >
                        Referee
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </Modal>

      {/* Modal 4: Referee Verdict Form */}
      <Modal
        isOpen={!!reviewActionModal}
        onClose={() => setReviewActionModal(null)}
        title="Referee Verification Verdict"
      >
        <form onSubmit={handleReviewSubmission} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">
              Verdict:
            </label>
            <select
              value={reviewVerdict}
              onChange={(e) => setReviewVerdict(e.target.value)}
              className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-sm text-zinc-100"
            >
              <option value="APPROVED">APPROVED (Add score to championship leaderboard)</option>
              <option value="REJECTED">REJECTED (Disqualify entry for invalid form/proof)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">
              Referee Notes / Reason:
            </label>
            <textarea
              required
              rows={3}
              value={reviewNotes}
              onChange={(e) => setReviewNotes(e.target.value)}
              placeholder="e.g. Valid lockout on bench press confirmed via video..."
              className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-xs text-zinc-100 placeholder-zinc-500"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setReviewActionModal(null)}
              className="px-4 py-2 rounded-lg bg-zinc-800 text-zinc-300 text-xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold cursor-pointer"
            >
              Confirm Verdict
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
