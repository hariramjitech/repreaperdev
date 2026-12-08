import React, { useState, useEffect, useCallback } from 'react';
import {
  Swords,
  Plus,
  Calendar,
  Users,
  Trash2,
  RefreshCw,
  Check,
  ClipboardCheck,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Search,
  X,
} from 'lucide-react';
import { adminApi } from '../services/api';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { StatusBadge } from '../components/ui/Badge';

const SCORING_MODES = [
  { value: 'VOLUME_LOAD', label: 'Volume Load (Total Kg Lifted)' },
  { value: 'TOTAL_REPS', label: 'Total Reps (Highest Repetitions)' },
  { value: 'SESSION_FREQUENCY', label: 'Workout Frequency (Consistency)' },
  { value: 'RELATIVE_STRENGTH', label: 'Relative Strength' },
];

function toLocalDateTimeInput(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function createDefaultCompetitionForm() {
  const defaultStart = toLocalDateTimeInput(new Date(Date.now() + 86400000));
  const defaultEnd = toLocalDateTimeInput(new Date(Date.now() + 86400000 * 14));
  const defaultDeadline = toLocalDateTimeInput(new Date(Date.now() + 86400000 * 3));
  return {
    title: '',
    description: '',
    scoringMode: 'VOLUME_LOAD',
    startAt: defaultStart,
    endAt: defaultEnd,
    registrationDeadline: defaultDeadline,
    participantLimit: 500,
    rulesInput: 'Full lockout required on every rep.\nVideo proof mandatory for verification.',
  };
}

export const BattleArenaPage = () => {
  const [competitions, setCompetitions] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [scoringFilter, setScoringFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [modalError, setModalError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState(null);

  const [form, setForm] = useState(createDefaultCompetitionForm);
  const [reviewArena, setReviewArena] = useState(null);
  const [reviewQueue, setReviewQueue] = useState([]);
  const [loadingQueue, setLoadingQueue] = useState(false);
  const [reviewingId, setReviewingId] = useState(null);
  const [reviewError, setReviewError] = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const openReviewQueue = async (comp) => {
    setReviewArena(comp);
    setReviewQueue([]);
    setReviewError('');
    setLoadingQueue(true);
    try {
      const res = await adminApi.getReviewQueue(comp._id);
      setReviewQueue(res?.data?.submissions || []);
    } catch (err) {
      setReviewError(err?.message || 'Failed to load submission review queue.');
    } finally {
      setLoadingQueue(false);
    }
  };

  const handleReviewSubmission = async (subId, status) => {
    if (!reviewArena) return;
    setReviewingId(subId);
    setReviewError('');
    try {
      await adminApi.reviewSubmission(reviewArena._id, subId, { status });
      setReviewQueue((prev) => prev.filter((s) => s._id !== subId));
      showToast(`Submission ${status.toLowerCase()}`);
    } catch (err) {
      setReviewError(err?.message || 'Failed to submit review decision.');
    } finally {
      setReviewingId(null);
    }
  };

  const fetchCompetitions = useCallback(async () => {
    setLoading(true);
    setFetchError('');
    try {
      const res = await adminApi.getCompetitions({ limit: 50, includePrivate: true });
      if (res?.data) {
        setCompetitions(res.data.competitions || []);
      }
    } catch (err) {
      console.error(err);
      setFetchError(err?.message || 'Failed to load competitions.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(fetchCompetitions);
  }, [fetchCompetitions]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setModalError('');
    if (form.title.trim().length < 3) {
      setModalError('Tournament title must be at least 3 characters.');
      return;
    }
    if (form.description.trim().length < 10) {
      setModalError('Description must be at least 10 characters.');
      return;
    }

    setSubmitting(true);

    try {
      const rules = form.rulesInput.split('\n').map((r) => r.trim()).filter(Boolean);
      const startDate = new Date(form.startAt);
      const endDate = new Date(form.endAt);
      const regDate = form.registrationDeadline ? new Date(form.registrationDeadline) : endDate;
      if (
        !Number.isFinite(startDate.getTime()) ||
        !Number.isFinite(endDate.getTime()) ||
        !Number.isFinite(regDate.getTime())
      ) {
        setModalError('Please enter valid start, end, and registration deadline dates.');
        setSubmitting(false);
        return;
      }
      if (endDate <= startDate) {
        setModalError('End date must be after start date.');
        setSubmitting(false);
        return;
      }
      if (regDate > endDate) {
        setModalError('Registration deadline must be on or before the end date.');
        setSubmitting(false);
        return;
      }
      const startIso = startDate.toISOString();
      const endIso = endDate.toISOString();
      const regIso = regDate.toISOString();

      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        scoringMode: form.scoringMode,
        startAt: startIso,
        endAt: endIso,
        registrationDeadline: regIso,
        participantLimit: Number(form.participantLimit) || 500,
        rules,
      };

      await adminApi.createCompetition(payload);
      showToast(`Competition "${form.title}" created.`);
      setCreateModalOpen(false);
      setForm(createDefaultCompetitionForm());
      fetchCompetitions();
    } catch (err) {
      setModalError(err?.message || 'Failed to create competition.');
    } finally {
      setSubmitting(false);
    }
  };

  const [confirmDeleteComp, setConfirmDeleteComp] = useState(null);
  const [confirmCompError, setConfirmCompError] = useState('');
  const [deletingComp, setDeletingComp] = useState(false);

  const handleDelete = (comp) => {
    setConfirmCompError('');
    setConfirmDeleteComp(comp);
  };

  const confirmDeleteArena = async () => {
    if (!confirmDeleteComp) return;
    setDeletingComp(true);
    setConfirmCompError('');
    try {
      await adminApi.deleteCompetition(confirmDeleteComp._id);
      showToast('Competition deleted.');
      setConfirmDeleteComp(null);
      fetchCompetitions();
    } catch (err) {
      setConfirmCompError(err?.message || 'Failed to delete competition.');
    } finally {
      setDeletingComp(false);
    }
  };

  const filteredCompetitions = competitions.filter((comp) => {
    const matchesStatus = !statusFilter || comp.status === statusFilter;
    const matchesScoring = !scoringFilter || comp.scoringMode === scoringFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (comp.title && comp.title.toLowerCase().includes(q)) ||
      (comp.description && comp.description.toLowerCase().includes(q));
    return matchesStatus && matchesScoring && matchesSearch;
  });

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-20 lg:bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-white text-xs font-semibold shadow-2xl animate-fade">
          <Check className="w-4 h-4 text-red-500" />
          <span>{toast}</span>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-800/80">
        <div>
          <h1 className="text-xl sm:text-2xl font-display font-bold text-white tracking-tight flex items-center gap-2">
            <Swords className="w-5 h-5 text-red-500" />
            Competitions
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 mt-0.5">
            Create strength competitions, configure scoring rules, and verify athlete entries.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={fetchCompetitions}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-red-500' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setModalError('');
              setCreateModalOpen(true);
            }}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Competition</span>
          </button>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-zinc-500" />
          <input
            type="text"
            placeholder="Search competitions..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-9 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-xs sm:text-sm text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-red-500 transition-colors"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-2.5 text-zinc-500 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-zinc-300 focus:outline-none focus:border-red-500"
          >
            <option value="">All Statuses</option>
            <option value="UPCOMING">Upcoming</option>
            <option value="ACTIVE">Active</option>
            <option value="FINALIZING">Finalizing</option>
            <option value="COMPLETED">Completed</option>
            <option value="ARCHIVED">Archived</option>
          </select>

          <select
            aria-label="Filter by scoring mode"
            value={scoringFilter}
            onChange={(e) => setScoringFilter(e.target.value)}
            className="px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-zinc-300 focus:outline-none focus:border-red-500"
          >
            <option value="">All Scoring Modes</option>
            {SCORING_MODES.map((m) => (
              <option key={m.value} value={m.value}>
                {m.value.replace(/_/g, ' ')}
              </option>
            ))}
          </select>

          {(search || statusFilter || scoringFilter) && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setStatusFilter('');
                setScoringFilter('');
              }}
              className="px-3 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs text-zinc-400 hover:text-white transition-colors cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {fetchError && (
        <div className="p-4 rounded-xl bg-red-950/30 border border-red-500/30 text-red-200 text-xs flex items-center justify-between gap-4" role="alert">
          <span>{fetchError}</span>
          <button
            type="button"
            onClick={fetchCompetitions}
            className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-white font-semibold cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Arenas Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading && competitions.length === 0 ? (
          <div className="col-span-full py-16 text-center text-zinc-500 text-xs">
            <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-red-500" />
            Loading competitions...
          </div>
        ) : filteredCompetitions.length === 0 ? (
          <div className="col-span-full p-12 text-center rounded-2xl bg-obsidian-panel border border-zinc-800 text-zinc-400 text-xs space-y-3">
            <Swords className="w-8 h-8 text-zinc-600 mx-auto" />
            <div>
              {search || statusFilter || scoringFilter
                ? 'No competitions match the current filters.'
                : 'No competitions created yet.'}
            </div>
            {(search || statusFilter || scoringFilter) && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setStatusFilter('');
                  setScoringFilter('');
                }}
                className="px-3.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-semibold transition-colors cursor-pointer"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          filteredCompetitions.map((comp) => (
            <div
              key={comp._id}
              className="p-5 rounded-xl bg-obsidian-panel border border-zinc-800/90 hover:border-zinc-700 transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <StatusBadge status={comp.status} />
                  <span className="text-[10px] font-mono text-zinc-400 px-2 py-0.5 rounded bg-zinc-800">
                    {comp.scoringMode}
                  </span>
                </div>

                <h3 className="font-bold text-base text-white line-clamp-1">{comp.title}</h3>
                <p className="text-xs text-zinc-400 mt-1.5 line-clamp-2">{comp.description}</p>

                <div className="mt-4 pt-3 border-t border-zinc-800/80 space-y-1.5 text-xs text-zinc-400">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-zinc-500">
                      <Calendar className="w-3.5 h-3.5 text-red-400" /> Window:
                    </span>
                    <span className="font-mono text-zinc-300 text-[11px]">
                      {new Date(comp.startAt).toLocaleDateString()} — {new Date(comp.endAt).toLocaleDateString()}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-zinc-500">
                      <Users className="w-3.5 h-3.5 text-zinc-400" /> Athletes:
                    </span>
                    <span className="font-mono text-zinc-300 text-[11px]">
                      {comp.participantsCount || 0} / {comp.participantLimit || 500}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-zinc-800/80 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => openReviewQueue(comp)}
                  className="px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-xs font-semibold text-zinc-200 flex items-center gap-1.5 cursor-pointer"
                >
                  <ClipboardCheck className="w-3.5 h-3.5 text-red-400" />
                  <span>Review Queue</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(comp)}
                  title="Delete competition"
                  aria-label={`Delete ${comp.title}`}
                  className="p-1.5 rounded hover:bg-red-950/50 text-zinc-400 hover:text-red-400 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modal: Create Competition */}
      <Modal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title="Create Competition"
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">
              Competition Title:
            </label>
            <input
              type="text"
              required
              minLength={3}
              maxLength={100}
              placeholder="e.g. Summer Strength Challenge"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-xs sm:text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-red-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">
              Description:
            </label>
            <textarea
              required
              minLength={10}
              maxLength={2000}
              rows={3}
              placeholder="Describe the competition format, eligibility, and scoring criteria."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-red-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                Scoring Mode:
              </label>
              <select
                value={form.scoringMode}
                onChange={(e) => setForm({ ...form, scoringMode: e.target.value })}
                className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-xs text-zinc-100 focus:outline-none focus:border-red-500"
              >
                {SCORING_MODES.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                Max Athletes:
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                Start Date:
              </label>
              <input
                type="datetime-local"
                required
                value={form.startAt}
                onChange={(e) => setForm({ ...form, startAt: e.target.value })}
                className="w-full px-2.5 py-1.5 bg-zinc-900 border border-zinc-700 rounded-lg text-xs text-zinc-200"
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
                className="w-full px-2.5 py-1.5 bg-zinc-900 border border-zinc-700 rounded-lg text-xs text-zinc-200"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">
              Registration Deadline:
            </label>
            <input
              type="datetime-local"
              value={form.registrationDeadline}
              onChange={(e) => setForm({ ...form, registrationDeadline: e.target.value })}
              className="w-full px-2.5 py-1.5 bg-zinc-900 border border-zinc-700 rounded-lg text-xs text-zinc-200"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">
              Rules (One per line):
            </label>
            <textarea
              rows={2}
              value={form.rulesInput}
              onChange={(e) => setForm({ ...form, rulesInput: e.target.value })}
              className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-xs text-zinc-100 placeholder-zinc-500"
            />
          </div>

          {modalError && (
            <div className="p-2.5 rounded-lg bg-red-950/40 border border-red-500/40 text-red-200 text-xs" role="alert">
              {modalError}
            </div>
          )}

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
              className="px-5 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              {submitting ? 'Creating...' : 'Create Competition'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={Boolean(reviewArena)}
        onClose={() => setReviewArena(null)}
        title={`Review Queue: ${reviewArena?.title || ''}`}
        maxWidth="max-w-2xl"
      >
        <div className="space-y-3">
          {reviewError && (
            <div className="p-3 rounded-lg bg-red-950/40 border border-red-500/40 text-red-200 text-xs" role="alert">
              {reviewError}
            </div>
          )}

          {loadingQueue ? (
            <div className="py-10 text-center text-xs text-zinc-400">Loading pending submissions...</div>
          ) : reviewQueue.length === 0 ? (
            <div className="py-10 text-center text-xs text-zinc-400">
              All pending submissions for this competition have been reviewed.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[60vh] overflow-y-auto pr-1">
              {reviewQueue.map((sub) => (
                <div
                  key={sub._id}
                  className="p-3.5 rounded-xl bg-zinc-900 border border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 text-xs">
                    <div className="font-semibold text-white">
                      {sub.userId?.email || `${sub.userId?.firstName || ''} ${sub.userId?.lastName || ''}`.trim() || 'Athlete'}
                    </div>
                    <div className="text-zinc-400 font-mono">
                      Score: <strong className="text-white">{sub.scoreCalculated}</strong> ·{' '}
                      {sub.workoutSessionId?.title || 'Workout'} ({sub.workoutSessionId?.totalVolumeKg || 0} kg)
                    </div>
                    {sub.proofNotes && <div className="text-zinc-300">Note: {sub.proofNotes}</div>}
                    {sub.proofVideoUrl && (
                      <a
                        href={sub.proofVideoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-red-400 hover:text-red-300 underline"
                      >
                        <span>Watch proof video</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={reviewingId === sub._id}
                      onClick={() => handleReviewSubmission(sub._id, 'APPROVED')}
                      className="px-3 py-1.5 rounded-lg bg-white hover:bg-zinc-200 text-zinc-950 text-xs font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Approve</span>
                    </button>
                    <button
                      type="button"
                      disabled={reviewingId === sub._id}
                      onClick={() => handleReviewSubmission(sub._id, 'REJECTED')}
                      className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer disabled:opacity-50"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Reject</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(confirmDeleteComp)}
        onClose={() => {
          setConfirmCompError('');
          setConfirmDeleteComp(null);
        }}
        onConfirm={confirmDeleteArena}
        isLoading={deletingComp}
        error={confirmCompError}
        title="Delete Competition"
        description={`Delete competition "${confirmDeleteComp?.title || ''}"? This action cannot be undone.`}
        confirmLabel="Delete Competition"
      />
    </div>
  );
};
