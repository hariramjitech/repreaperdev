import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { workoutService, aiService } from '../../../services/api';
import { useAuthContext } from '../../auth/context/AuthContext';
import { formatKg, formatDate, formatNumber } from '../../../utils/formatters';
import {
  Flame,
  CheckCircle2,
  Trophy,
  ArrowLeft,
  AlertCircle,
  Skull,
  Loader2,
  Edit3,
  Trash2,
  Play,
  X,
  Plus,
  Save,
  Dumbbell,
} from 'lucide-react';

function renderInlineMarkdown(text) {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g).map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={index} className="text-ink font-semibold">{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return <code key={index} className="rounded bg-surface-2 px-1 py-0.5 font-mono text-brand-ink text-[11px] border border-line">{part.slice(1, -1)}</code>;
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return <em key={index} className="text-ink-2 italic">{part.slice(1, -1)}</em>;
    }
    return part;
  });
}

function MarkdownContent({ content }) {
  const lines = (content || '').split(/\r?\n/);
  const blocks = [];

  for (let index = 0; index < lines.length;) {
    const line = lines[index].trim();
    if (!line) {
      index += 1;
      continue;
    }

    const heading = line.match(/^(#{1,6})\s+(.+)$/);
    if (heading) {
      const HeadingTag = `h${Math.min(4, heading[1].length)}`;
      blocks.push(
        <HeadingTag key={`heading-${index}`} className="font-brand font-bold text-ink text-sm sm:text-base mt-3 mb-1">
          {renderInlineMarkdown(heading[2])}
        </HeadingTag>
      );
      index += 1;
      continue;
    }

    if (/^[-*]\s+/.test(line)) {
      const items = [];
      while (index < lines.length && /^[-*]\s+/.test(lines[index].trim())) {
        items.push(lines[index].trim().replace(/^[-*]\s+/, ''));
        index += 1;
      }
      blocks.push(
        <ul key={`list-${index}`} className="list-disc space-y-1 pl-5 text-xs sm:text-sm text-ink-2">
          {items.map((item, itemIndex) => <li key={itemIndex}>{renderInlineMarkdown(item)}</li>)}
        </ul>
      );
      continue;
    }

    const paragraph = [line];
    index += 1;
    while (
      index < lines.length &&
      lines[index].trim() &&
      !/^#{1,6}\s+/.test(lines[index].trim()) &&
      !/^[-*]\s+/.test(lines[index].trim())
    ) {
      paragraph.push(lines[index].trim());
      index += 1;
    }
    blocks.push(
      <p key={`paragraph-${index}`} className="leading-relaxed text-xs sm:text-sm text-ink-2">
        {renderInlineMarkdown(paragraph.join(' '))}
      </p>
    );
  }

  return <div className="space-y-2.5">{blocks}</div>;
}

export const WorkoutSummaryPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { refetchProfile } = useAuthContext();
  const [workout, setWorkout] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [aiVerdict, setAiVerdict] = useState(null);
  const [aiVerdictUnavailable, setAiVerdictUnavailable] = useState(false);
  const [loadingVerdict, setLoadingVerdict] = useState(false);

  // Edit Modal State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState('');
  const [editForm, setEditForm] = useState({
    title: '',
    notes: '',
    perceivedRpe: 8,
    durationMinutes: 30,
    exercises: [],
  });

  // Delete Modal State
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const fetchVerdict = useCallback(async (sessionData) => {
    setLoadingVerdict(true);
    setAiVerdictUnavailable(false);
    try {
      const vRes = await aiService.analyzeWorkout(sessionData);
      const text = vRes?.data?.verdict || vRes?.verdict;
      if (text) {
        setAiVerdict(text);
      } else {
        setAiVerdict(null);
        setAiVerdictUnavailable(true);
      }
    } catch (vErr) {
      console.warn('Workout AI feedback unavailable:', vErr);
      setAiVerdict(null);
      setAiVerdictUnavailable(true);
    } finally {
      setLoadingVerdict(false);
    }
  }, []);

  const fetchWorkout = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await workoutService.getById(id);
      const wData = res?.data?.workout || res?.workout || res?.data;

      if (wData) {
        setWorkout(wData);
        fetchVerdict(wData);
      } else {
        throw new Error('The server returned no workout details for this session.');
      }
    } catch (err) {
      setError(err?.message || 'Could not load workout details.');
    } finally {
      setLoading(false);
    }
  }, [id, fetchVerdict]);

  useEffect(() => {
    fetchWorkout();
  }, [fetchWorkout]);

  // Open Edit Modal
  const handleOpenEditModal = () => {
    if (!workout) return;
    setEditForm({
      title: workout.title || '',
      notes: workout.notes || '',
      perceivedRpe: workout.perceivedRpe ?? 8,
      durationMinutes: Math.max(1, Math.round((workout.durationSeconds || 0) / 60)),
      exercises: (workout.exercises || []).map((ex) => ({
        exerciseId: ex.exerciseId || ex.id,
        exerciseName: ex.exerciseName || ex.name || 'Exercise',
        sets: (ex.sets || []).map((s, idx) => ({
          setId: s.setId || s.id || `set-${Date.now()}-${idx}`,
          setNumber: s.setNumber || idx + 1,
          setType: s.setType || 'WORKING',
          weightKg: Number(s.weightKg) || 0,
          repsCompleted: Number(s.repsCompleted ?? s.reps ?? 0),
          rpe: s.rpe ?? 8,
          isCompleted: s.isCompleted !== false,
        })),
      })),
    });
    setEditError('');
    setIsEditModalOpen(true);
  };

  // Edit Set Handlers
  const handleUpdateSet = (exIdx, sIdx, field, val) => {
    setEditForm((prev) => {
      const copy = { ...prev, exercises: [...prev.exercises] };
      const ex = { ...copy.exercises[exIdx], sets: [...copy.exercises[exIdx].sets] };
      ex.sets[sIdx] = { ...ex.sets[sIdx], [field]: val };
      copy.exercises[exIdx] = ex;
      return copy;
    });
  };

  const handleAddSet = (exIdx) => {
    setEditForm((prev) => {
      const copy = { ...prev, exercises: [...prev.exercises] };
      const ex = { ...copy.exercises[exIdx], sets: [...copy.exercises[exIdx].sets] };
      const lastSet = ex.sets[ex.sets.length - 1];
      ex.sets.push({
        setId: `set-${Date.now()}-${ex.sets.length}`,
        setNumber: ex.sets.length + 1,
        setType: 'WORKING',
        weightKg: lastSet ? lastSet.weightKg : 0,
        repsCompleted: lastSet ? lastSet.repsCompleted : 10,
        rpe: 8,
        isCompleted: true,
      });
      copy.exercises[exIdx] = ex;
      return copy;
    });
  };

  const handleRemoveSet = (exIdx, sIdx) => {
    setEditForm((prev) => {
      const copy = { ...prev, exercises: [...prev.exercises] };
      const ex = { ...copy.exercises[exIdx], sets: copy.exercises[exIdx].sets.filter((_, i) => i !== sIdx) };
      copy.exercises[exIdx] = ex;
      return copy;
    });
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setSavingEdit(true);
    setEditError('');

    try {
      const flattenedSets = (editForm.exercises || []).flatMap((ex) =>
        ex.sets.map((s, idx) => ({
          setId: s.setId,
          exerciseId: String(ex.exerciseId || '000000000000000000000000'),
          exerciseName: ex.exerciseName,
          setNumber: idx + 1,
          setType: s.setType || 'WORKING',
          weightKg: Number(s.weightKg) || 0,
          repsCompleted: Number(s.repsCompleted) || 0,
          rpe: s.rpe !== '' && s.rpe !== null && s.rpe !== undefined ? Number(s.rpe) : null,
          isCompleted: Boolean(s.isCompleted),
        }))
      );

      const payload = {
        title: editForm.title.trim() || 'Iron Session',
        notes: editForm.notes,
        perceivedRpe: editForm.perceivedRpe ? Number(editForm.perceivedRpe) : null,
        durationSeconds: Math.max(0, Math.round(Number(editForm.durationMinutes || 0) * 60)),
        sets: flattenedSets,
      };

      const res = await workoutService.update(workout._id, payload);
      const updated = res?.data?.workout || res?.workout || res?.data;
      if (updated) {
        setWorkout(updated);
        fetchVerdict(updated);
      }
      if (refetchProfile) refetchProfile();
      setIsEditModalOpen(false);
    } catch (err) {
      setEditError(err?.message || 'Failed to update workout');
    } finally {
      setSavingEdit(false);
    }
  };

  // Delete Handler
  const handleDeleteWorkout = async () => {
    setDeleting(true);
    setDeleteError('');
    try {
      await workoutService.delete(workout._id);
      if (refetchProfile) refetchProfile();
      navigate('/workouts', { replace: true });
    } catch (err) {
      setDeleteError(err?.message || 'Failed to delete workout session');
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-app text-ink py-12 px-4 max-w-4xl mx-auto space-y-6">
        <div className="h-6 skeleton w-1/4" />
        <div className="h-40 skeleton" />
        <div className="space-y-4">
          <div className="h-28 skeleton" />
          <div className="h-28 skeleton" />
        </div>
      </div>
    );
  }

  if (error || !workout) {
    return (
      <div className="min-h-screen bg-app text-ink py-16 px-4 max-w-md mx-auto text-center space-y-4">
        <AlertCircle className="w-10 h-10 text-brand mx-auto" />
        <h2 className="text-xl font-bold font-brand text-ink">Workout not found</h2>
        <p className="text-sm text-ink-2">{error || 'Unable to load this workout.'}</p>
        <Link
          to="/workouts"
          className="inline-flex items-center gap-2 min-h-[42px] px-5 py-2 bg-surface-2 hover:bg-surface-3 border border-line text-ink rounded-lg text-sm font-medium transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Workouts</span>
        </Link>
      </div>
    );
  }

  const durationMin = Math.round((workout.durationSeconds || 0) / 60);
  const isInProgress = workout.status === 'IN_PROGRESS';
  const isDiscarded = workout.status === 'DISCARDED';

  return (
    <div className="min-h-screen bg-app text-ink py-6 sm:py-8 px-4 sm:px-6 lg:px-8 pb-32 font-sans">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Navigation & Actions */}
        <div className="flex flex-col xs:flex-row xs:items-center justify-between gap-3 border-b border-line pb-4">
          <button
            onClick={() => navigate('/workouts')}
            className="min-h-[40px] px-2 text-xs font-medium text-ink-2 hover:text-ink flex items-center gap-2 transition-colors cursor-pointer self-start"
          >
            <ArrowLeft className="w-4 h-4 text-brand" />
            <span>Back to Workouts</span>
          </button>

          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-mono text-muted mr-2 hidden sm:inline">
              {formatDate(workout.startedAt || workout.createdAt)}
            </span>

            {isInProgress && (
              <button
                onClick={() => navigate(`/workouts/active?id=${workout._id}`)}
                className="min-h-[40px] px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Resume</span>
              </button>
            )}

            {!isDiscarded && (
              <button
                onClick={handleOpenEditModal}
                className="min-h-[40px] px-3.5 py-1.5 bg-surface-2 hover:bg-surface-3 border border-line text-ink rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5 text-brand" />
                <span>Edit</span>
              </button>
            )}

            <button
              onClick={() => setIsDeleteModalOpen(true)}
              aria-label="Delete workout"
              className="min-h-[40px] px-3.5 py-1.5 rr-alert-danger hover:bg-brand hover:text-white rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete</span>
            </button>
          </div>
        </div>

        {isInProgress && (
          <div className="rr-alert-warn rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <div>
                <p className="text-xs sm:text-sm font-semibold">Workout in progress</p>
                <p className="text-xs opacity-90">
                  Resume logging sets, edit details, or finish this workout.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => navigate(`/workouts/active?id=${workout._id}`)}
                className="min-h-[38px] px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Resume</span>
              </button>
              <button
                onClick={() => setIsDeleteModalOpen(true)}
                className="min-h-[38px] px-3 py-1.5 rr-alert-danger text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            </div>
          </div>
        )}

        {/* Summary Card */}
        <div className="bg-surface border border-line rounded-xl p-5 sm:p-7 space-y-5 shadow-[var(--shadow-card)]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Flame className="w-4 h-4 text-brand" />
                <span className="text-xs font-medium text-brand-ink">
                  {isInProgress ? 'In progress' : 'Completed workout'}
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-brand font-bold text-ink">
                {workout.title || 'Workout Session'}
              </h1>
              {workout.notes && (
                <p className="text-xs text-ink-2 mt-1.5 italic">"{workout.notes}"</p>
              )}
            </div>

            <div className={`flex items-center gap-2.5 bg-surface-2 px-4 py-2.5 rounded-xl shrink-0 border ${
              (workout.bloodAwarded > 0 || workout.completionResult?.bloodAwarded > 0)
                ? 'border-brand/40'
                : 'border-emerald-500/35'
            }`}>
              <Trophy className={`w-5 h-5 ${(workout.bloodAwarded > 0 || workout.completionResult?.bloodAwarded > 0) ? 'text-brand' : 'text-emerald-500'}`} />
              <div>
                <div className="text-[11px] text-muted">Earned</div>
                <div className={`text-base sm:text-lg font-bold font-mono tabular-nums ${(workout.bloodAwarded > 0 || workout.completionResult?.bloodAwarded > 0) ? 'text-brand' : 'text-emerald-500'}`}>
                  {(workout.bloodAwarded > 0 || workout.completionResult?.bloodAwarded > 0)
                    ? `+${formatNumber(workout.bloodAwarded || workout.completionResult?.bloodAwarded)} Blood`
                    : `+${formatNumber(workout.xpAwarded ?? 0)} XP`}
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-line">
            <div className="bg-surface-2 border border-line rounded-lg p-3.5">
              <div className="text-xs text-muted">Volume</div>
              <div className="text-base sm:text-lg font-bold font-mono text-ink mt-1 tabular-nums">
                {formatKg(workout.totalVolumeKg)}
              </div>
            </div>

            <div className="bg-surface-2 border border-line rounded-lg p-3.5">
              <div className="text-xs text-muted">Duration</div>
              <div className="text-base sm:text-lg font-bold font-mono text-ink mt-1 tabular-nums">
                {durationMin}m
              </div>
            </div>

            <div className="bg-surface-2 border border-line rounded-lg p-3.5">
              <div className="text-xs text-muted">Exercises</div>
              <div className="text-base sm:text-lg font-bold font-mono text-ink mt-1 tabular-nums">
                {workout.exercises?.length || 0}
              </div>
            </div>

            <div className="bg-surface-2 border border-line rounded-lg p-3.5">
              <div className="text-xs text-muted">RPE</div>
              <div className="text-base sm:text-lg font-bold font-mono text-ink mt-1 tabular-nums">
                {workout.perceivedRpe ? `RPE ${workout.perceivedRpe}` : '—'}
              </div>
            </div>
          </div>
        </div>

        {/* Workout Feedback */}
        <div className="bg-surface border border-line rounded-xl p-5 sm:p-6 space-y-4 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between border-b border-line pb-3.5">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg rr-alert-danger flex items-center justify-center shrink-0">
                <Skull className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-brand font-bold text-ink text-sm sm:text-base">
                  Workout feedback
                </h3>
                <p className="text-xs text-muted">
                  Automated summary based on your sets and volume
                </p>
              </div>
            </div>
          </div>

          {loadingVerdict ? (
            <div className="py-5 flex items-center gap-3 text-sm text-ink-2">
              <Loader2 className="w-4 h-4 animate-spin text-brand" />
              <span>Reviewing your session...</span>
            </div>
          ) : aiVerdictUnavailable ? (
            <div className="py-3 flex flex-wrap items-center justify-between gap-3 text-sm text-ink-2">
              <p role="status">Feedback is unavailable right now.</p>
              <button
                type="button"
                onClick={() => fetchVerdict(workout)}
                className="min-h-[38px] rounded-lg border border-line px-3 text-xs font-medium text-ink hover:bg-surface-2 cursor-pointer"
              >
                Try again
              </button>
            </div>
          ) : (
            <div className="text-ink-2 text-xs sm:text-sm">
              <MarkdownContent content={aiVerdict} />
            </div>
          )}
        </div>

        {/* Exercises Breakdown */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base sm:text-lg font-bold font-brand text-ink">
              Exercises
            </h2>
            <button
              onClick={handleOpenEditModal}
              className="text-xs text-brand-ink hover:underline font-medium flex items-center gap-1 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit sets</span>
            </button>
          </div>

          <div className="space-y-3">
            {workout.exercises?.length ? (
              workout.exercises.map((ex, idx) => (
                <div
                  key={idx}
                  className="bg-surface border border-line rounded-xl p-4 sm:p-5 space-y-3 shadow-[var(--shadow-card)]"
                >
                  <div className="flex items-center justify-between border-b border-line pb-2.5">
                    <div className="font-semibold text-ink text-sm sm:text-base">{ex.exerciseName}</div>
                    <div className="text-xs font-mono text-muted">
                      {ex.sets?.length || 0} sets
                    </div>
                  </div>

                  <div className="divide-y divide-line">
                    {ex.sets?.map((set, sIdx) => (
                      <div
                        key={sIdx}
                        className="py-2.5 flex items-center justify-between text-xs font-mono"
                      >
                        <div className="flex items-center gap-3">
                          <span className="w-6 h-6 rounded-md bg-surface-2 border border-line inline-flex items-center justify-center text-[11px] text-ink">
                            {set.setNumber || sIdx + 1}
                          </span>
                          <span className="text-ink font-semibold tabular-nums">
                            {set.weightKg} kg × {set.repsCompleted ?? set.reps ?? 0} reps
                          </span>
                        </div>

                        <div className="flex items-center gap-3 text-muted">
                          {set.rpe && <span>RPE {set.rpe}</span>}
                          {set.isCompleted && (
                            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            ) : (
              <p className="rounded-xl border border-line bg-surface p-5 text-sm text-ink-2">
                No sets were saved for this workout.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Edit Modal */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 rr-modal-backdrop flex items-center justify-center p-4">
          <div className="rr-modal w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-line flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Edit3 className="w-4 h-4 text-brand shrink-0" />
                <h2 className="text-base sm:text-lg font-bold text-ink font-brand truncate">Edit workout</h2>
              </div>
              <button
                onClick={() => setIsEditModalOpen(false)}
                aria-label="Close modal"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center text-muted hover:text-ink rounded-lg transition-colors cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1">
              {editError && (
                <div className="p-3 rr-alert-danger rounded-lg text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{editError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-ink-2 mb-1">
                    Title
                  </label>
                  <input
                    type="text"
                    value={editForm.title}
                    onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                    required
                    maxLength={80}
                    className="w-full min-h-[42px] bg-input border border-line-strong rounded-lg px-3.5 text-sm text-ink focus:outline-none focus:border-brand"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-ink-2 mb-1">
                    Duration (minutes)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="1440"
                    value={editForm.durationMinutes}
                    onChange={(e) => setEditForm({ ...editForm, durationMinutes: e.target.value })}
                    className="w-full min-h-[42px] bg-input border border-line-strong rounded-lg px-3.5 text-sm text-ink focus:outline-none focus:border-brand"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-ink-2 mb-1">
                    Session RPE (1-10)
                  </label>
                  <select
                    value={editForm.perceivedRpe || 8}
                    onChange={(e) => setEditForm({ ...editForm, perceivedRpe: Number(e.target.value) })}
                    className="w-full min-h-[42px] bg-input border border-line-strong rounded-lg px-3.5 text-sm text-ink focus:outline-none focus:border-brand"
                  >
                    {[6, 7, 8, 9, 10].map((r) => (
                      <option key={r} value={r}>
                        RPE {r} {r === 8 ? '(Moderate)' : r === 9 ? '(Hard)' : r === 10 ? '(Max)' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-ink-2 mb-1">
                    Notes
                  </label>
                  <input
                    type="text"
                    placeholder="Optional notes..."
                    value={editForm.notes}
                    onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                    maxLength={1000}
                    className="w-full min-h-[42px] bg-input border border-line-strong rounded-lg px-3.5 text-sm text-ink focus:outline-none focus:border-brand"
                  />
                </div>
              </div>

              <div className="space-y-4 pt-2 border-t border-line">
                <h3 className="text-xs font-semibold text-ink flex items-center gap-2">
                  <Dumbbell className="w-4 h-4 text-brand" />
                  Exercises &amp; Sets
                </h3>

                {editForm.exercises.length === 0 ? (
                  <p className="text-xs text-ink-2 bg-surface-2 p-4 rounded-lg border border-line">
                    No exercises logged in this workout.
                  </p>
                ) : (
                  editForm.exercises.map((ex, exIdx) => (
                    <div
                      key={exIdx}
                      className="bg-surface-2 border border-line rounded-xl p-3.5 sm:p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-xs sm:text-sm text-ink">{ex.exerciseName}</span>
                        <button
                          type="button"
                          onClick={() => handleAddSet(exIdx)}
                          className="min-h-[34px] px-2 text-xs text-emerald-500 hover:underline flex items-center gap-1 font-medium cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add set</span>
                        </button>
                      </div>

                      <div className="space-y-2">
                        {ex.sets.map((set, sIdx) => (
                          <div
                            key={sIdx}
                            className="flex flex-wrap items-center gap-2 bg-surface p-2.5 rounded-lg border border-line"
                          >
                            <span className="w-6 text-center text-xs font-mono font-semibold text-muted">
                              #{sIdx + 1}
                            </span>

                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                min="0"
                                max="500"
                                step="0.5"
                                value={set.weightKg}
                                onChange={(e) => handleUpdateSet(exIdx, sIdx, 'weightKg', e.target.value)}
                                className="w-20 min-h-[36px] bg-input border border-line-strong rounded-md px-2 py-1 text-xs text-ink text-center font-mono"
                              />
                              <span className="text-xs text-muted">kg</span>
                            </div>

                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                min="0"
                                max="100"
                                value={set.repsCompleted}
                                onChange={(e) => handleUpdateSet(exIdx, sIdx, 'repsCompleted', e.target.value)}
                                className="w-16 min-h-[36px] bg-input border border-line-strong rounded-md px-2 py-1 text-xs text-ink text-center font-mono"
                              />
                              <span className="text-xs text-muted">reps</span>
                            </div>

                            <div className="flex items-center gap-1">
                              <select
                                value={set.rpe ?? 8}
                                onChange={(e) => handleUpdateSet(exIdx, sIdx, 'rpe', e.target.value)}
                                className="min-h-[36px] bg-input border border-line-strong rounded-md px-2 py-1 text-xs text-ink font-mono"
                              >
                                {[6, 7, 8, 9, 10].map((r) => (
                                  <option key={r} value={r}>
                                    RPE {r}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <label className="flex items-center gap-1.5 text-xs text-ink-2 cursor-pointer ml-auto min-h-[36px] px-1">
                              <input
                                type="checkbox"
                                checked={set.isCompleted}
                                onChange={(e) => handleUpdateSet(exIdx, sIdx, 'isCompleted', e.target.checked)}
                                className="accent-emerald-500 rounded w-4 h-4"
                              />
                              <span>Done</span>
                            </label>

                            <button
                              type="button"
                              onClick={() => handleRemoveSet(exIdx, sIdx)}
                              className="min-h-[36px] min-w-[36px] flex items-center justify-center text-muted hover:text-brand-ink p-1 cursor-pointer"
                              title="Remove set"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="pt-4 border-t border-line flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="w-full sm:w-auto min-h-[42px] px-4 py-2 bg-surface-2 hover:bg-surface-3 border border-line rounded-lg text-xs font-semibold text-ink transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="w-full sm:w-auto min-h-[42px] px-5 py-2 bg-brand hover:bg-brand-hover disabled:opacity-50 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  {savingEdit ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-3.5 h-3.5" />
                      <span>Save changes</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-50 rr-modal-backdrop flex items-center justify-center p-4">
          <div className="rr-modal w-full max-w-md p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg rr-alert-danger flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-ink font-brand">
                  Delete workout?
                </h3>
                <p className="text-xs text-muted">This cannot be undone.</p>
              </div>
            </div>

            <div className="p-4 rr-alert-danger rounded-xl space-y-2 text-xs leading-relaxed">
              <p className="font-semibold">
                Delete "{workout.title || 'Workout Session'}"?
              </p>
              <ul className="list-disc pl-4 space-y-1">
                <li>This workout will be permanently removed from your history.</li>
                {workout.xpAwarded > 0 && (
                  <li>
                    <strong>+{workout.xpAwarded} XP</strong> earned from this workout will be deducted.
                  </li>
                )}
                <li>Personal records from this workout will be recalculated.</li>
              </ul>
            </div>

            {deleteError && (
              <p className="text-xs rr-alert-danger p-2.5 rounded-lg">
                {deleteError}
              </p>
            )}

            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setIsDeleteModalOpen(false)}
                disabled={deleting}
                className="w-full sm:w-auto min-h-[42px] px-4 py-2 bg-surface-2 hover:bg-surface-3 border border-line rounded-lg text-xs font-semibold text-ink transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteWorkout}
                disabled={deleting}
                className="w-full sm:w-auto min-h-[42px] px-5 py-2 bg-brand hover:bg-brand-hover disabled:opacity-50 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {deleting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default WorkoutSummaryPage;
