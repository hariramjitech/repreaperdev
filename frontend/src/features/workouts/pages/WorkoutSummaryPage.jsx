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
      return <strong key={index} className="text-white font-bold">{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return <code key={index} className="rounded bg-black/60 px-1 py-0.5 font-mono text-red-300 text-[11px] border border-white/10">{part.slice(1, -1)}</code>;
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return <em key={index} className="text-neutral-300 italic">{part.slice(1, -1)}</em>;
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
        <HeadingTag key={`heading-${index}`} className="font-brand font-bold text-white text-sm sm:text-base tracking-wide mt-3 mb-1">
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
        <ul key={`list-${index}`} className="list-disc space-y-1 pl-5 text-xs sm:text-sm text-neutral-300">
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
      <p key={`paragraph-${index}`} className="leading-relaxed text-xs sm:text-sm text-neutral-300">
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
      <div className="min-h-screen bg-[#0B0B0B] text-white py-12 px-4 max-w-4xl mx-auto space-y-6">
        <div className="h-6 bg-[#141414] rounded-lg w-1/4 animate-pulse" />
        <div className="h-40 bg-[#141414] border border-white/5 rounded-3xl animate-pulse" />
        <div className="space-y-4">
          <div className="h-28 bg-[#141414] border border-white/5 rounded-2xl animate-pulse" />
          <div className="h-28 bg-[#141414] border border-white/5 rounded-2xl animate-pulse" />
        </div>
      </div>
    );
  }

  if (error || !workout) {
    return (
      <div className="min-h-screen bg-[#0B0B0B] text-white py-16 px-4 max-w-md mx-auto text-center space-y-4">
        <AlertCircle className="w-12 h-12 text-[#E10600] mx-auto" />
        <h2 className="text-xl font-bold font-brand">Workout Record Not Found</h2>
        <p className="text-xs text-neutral-400">{error || 'Unable to retrieve this session from the ledger.'}</p>
        <Link
          to="/workouts"
          className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 bg-[#141414] hover:bg-[#1E1E1E] border border-white/10 text-white rounded-xl text-xs font-bold uppercase transition-all"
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
    <div className="min-h-screen bg-[#0B0B0B] text-white py-6 sm:py-8 px-3.5 sm:px-6 lg:px-8 pb-36 font-sans">
      <div className="max-w-4xl mx-auto space-y-6">
        
        {/* Navigation Breadcrumb & Actions */}
        <div className="flex flex-col xs:flex-row xs:items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
          <button
            onClick={() => navigate('/workouts')}
            className="min-h-[44px] px-2 text-xs font-semibold uppercase text-neutral-400 hover:text-white flex items-center gap-2 transition-colors cursor-pointer self-start"
          >
            <ArrowLeft className="w-4 h-4 text-[#E10600]" />
            <span>Back to Armory</span>
          </button>

          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-mono text-neutral-400 mr-2 hidden sm:inline">
              {formatDate(workout.startedAt || workout.createdAt)}
            </span>

            {isInProgress && (
              <button
                onClick={() => navigate(`/workouts/active?id=${workout._id}`)}
                className="min-h-[44px] px-3.5 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-black rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all shadow-md shadow-emerald-950/40 cursor-pointer active:scale-95"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Resume Session</span>
              </button>
            )}

            {!isDiscarded && (
              <button
                onClick={handleOpenEditModal}
                className="min-h-[44px] px-3.5 py-1.5 bg-[#141414] hover:bg-[#1E1E1E] border border-white/10 hover:border-white/20 text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer active:scale-95"
              >
                <Edit3 className="w-3.5 h-3.5 text-[#E10600]" />
                <span>Edit</span>
              </button>
            )}

            <button
              onClick={() => setIsDeleteModalOpen(true)}
              aria-label="Delete Session"
              className="min-h-[44px] px-3.5 py-1.5 bg-red-950/30 hover:bg-red-950/60 border border-red-900/40 hover:border-red-500/50 text-red-300 hover:text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer active:scale-95"
            >
              <Trash2 className="w-3.5 h-3.5 text-red-400" />
              <span>Delete</span>
            </button>
          </div>
        </div>

        {/* In-Progress Alert Banner */}
        {isInProgress && (
          <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg">
            <div className="flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-amber-400 shrink-0" />
              <div>
                <p className="text-xs sm:text-sm font-bold text-amber-300">Session Currently IN PROGRESS</p>
                <p className="text-[11px] text-amber-200/80">
                  You can resume logging sets, edit its parameters, or finalize it into your ledger.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => navigate(`/workouts/active?id=${workout._id}`)}
                className="min-h-[38px] px-4 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs uppercase rounded-xl flex items-center gap-1.5 transition-all cursor-pointer active:scale-95"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Resume Now</span>
              </button>
              <button
                onClick={() => setIsDeleteModalOpen(true)}
                className="min-h-[38px] px-3 py-1.5 bg-red-950/60 hover:bg-red-900 border border-red-500/40 text-red-200 text-xs font-bold uppercase rounded-xl flex items-center gap-1.5 transition-all cursor-pointer active:scale-95"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            </div>
          </div>
        )}

        {/* Hero Card */}
        <div className="bg-[#141414] border border-white/[0.08] rounded-3xl p-5 sm:p-7 space-y-6 shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-72 h-72 pointer-events-none bg-[radial-gradient(circle_at_top_right,rgba(225,6,0,0.06),transparent_70%)]" />

          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <Flame className="w-4 h-4 text-[#E10600]" />
                <span className="text-[11px] font-mono uppercase tracking-widest text-[#E10600] font-bold">
                  {isInProgress ? 'Active Crucible Session' : 'Completed Crucible Archive'}
                </span>
                {isInProgress && (
                  <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-mono font-bold uppercase">
                    LIVE
                  </span>
                )}
              </div>
              <h1 className="text-xl sm:text-3xl font-brand font-bold text-white tracking-wide">
                {workout.title || 'Iron Session'}
              </h1>
              {workout.notes && (
                <p className="text-xs text-neutral-400 mt-1.5 italic">"{workout.notes}"</p>
              )}
            </div>

            <div className={`flex items-center gap-2.5 bg-[#0B0B0B] px-4 py-2.5 rounded-2xl shrink-0 shadow-lg border ${
              (workout.bloodAwarded > 0 || workout.completionResult?.bloodAwarded > 0)
                ? 'border-red-500/50 shadow-red-950/40'
                : 'border-emerald-500/40'
            }`}>
              <Trophy className={`w-5 h-5 ${(workout.bloodAwarded > 0 || workout.completionResult?.bloodAwarded > 0) ? 'text-[#E10600]' : 'text-emerald-400'}`} />
              <div>
                <div className="text-[10px] uppercase font-mono text-neutral-400">Tribute Awarded</div>
                <div className={`text-base sm:text-lg font-bold font-mono tabular-nums ${(workout.bloodAwarded > 0 || workout.completionResult?.bloodAwarded > 0) ? 'text-[#E10600]' : 'text-emerald-400'}`}>
                  {(workout.bloodAwarded > 0 || workout.completionResult?.bloodAwarded > 0)
                    ? `+${formatNumber(workout.bloodAwarded || workout.completionResult?.bloodAwarded)} Blood`
                    : `+${formatNumber(workout.xpAwarded ?? 0)} XP`}
                </div>
              </div>
            </div>
          </div>

          {/* Stats Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-white/[0.06]">
            <div className="bg-[#0B0B0B] border border-white/10 rounded-2xl p-3.5">
              <div className="text-[10px] font-mono text-neutral-400 uppercase">Net Volume</div>
              <div className="text-base sm:text-lg font-bold font-mono text-white mt-1 tabular-nums">
                {formatKg(workout.totalVolumeKg)}
              </div>
            </div>

            <div className="bg-[#0B0B0B] border border-white/10 rounded-2xl p-3.5">
              <div className="text-[10px] font-mono text-neutral-400 uppercase">Duration</div>
              <div className="text-base sm:text-lg font-bold font-mono text-white mt-1 tabular-nums">
                {durationMin}m
              </div>
            </div>

            <div className="bg-[#0B0B0B] border border-white/10 rounded-2xl p-3.5">
              <div className="text-[10px] font-mono text-neutral-400 uppercase">Movements</div>
              <div className="text-base sm:text-lg font-bold font-mono text-white mt-1 tabular-nums">
                {workout.exercises?.length || 0}
              </div>
            </div>

            <div className="bg-[#0B0B0B] border border-white/10 rounded-2xl p-3.5">
              <div className="text-[10px] font-mono text-neutral-400 uppercase">Session RPE</div>
              <div className="text-base sm:text-lg font-bold font-mono text-white mt-1 tabular-nums">
                {workout.perceivedRpe ? `RPE ${workout.perceivedRpe}` : '—'}
              </div>
            </div>
          </div>
        </div>

        {/* ── THE GRIM REAPER'S VERDICT (GEMINI AI AUDIT) ── */}
        <div className="relative bg-[#141414] border-2 border-[#E10600]/40 rounded-3xl p-5 sm:p-7 space-y-4 shadow-2xl overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 pointer-events-none bg-[radial-gradient(circle_at_top_right,rgba(225,6,0,0.08),transparent_70%)]" />

          <div className="flex items-center justify-between border-b border-white/[0.06] pb-3.5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-black border border-[#E10600] flex items-center justify-center shadow-md shadow-red-950/60 shrink-0">
                <Skull className="w-5 h-5 text-[#E10600]" />
              </div>
              <div>
                <h3 className="font-brand font-black text-white text-sm sm:text-base tracking-wider uppercase flex items-center gap-2">
                  The Reaper's Verdict
                </h3>
                <p className="text-[10px] font-mono text-neutral-400">
                  AI-generated workout feedback; not a biomechanical or medical assessment
                </p>
              </div>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#E10600]/20 text-[#E10600] border border-[#E10600]/40 font-bold uppercase shrink-0">
              AI FEEDBACK
            </span>
          </div>

          {loadingVerdict ? (
            <div className="py-6 flex items-center gap-3 text-xs sm:text-sm text-neutral-400 font-mono">
              <Loader2 className="w-5 h-5 animate-spin text-[#E10600]" />
              <span>The Harbinger weighs your volume and intensity in the crucible...</span>
            </div>
          ) : aiVerdictUnavailable ? (
            <div className="py-4 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-neutral-300">
              <p role="status">AI feedback is currently unavailable. No AI assessment was generated.</p>
              <button
                type="button"
                onClick={() => fetchVerdict(workout)}
                className="min-h-10 rounded-lg border border-white/15 px-3 text-white hover:bg-white/5"
              >
                Try again
              </button>
            </div>
          ) : (
            <div className="text-neutral-300 text-xs sm:text-sm">
              <MarkdownContent content={aiVerdict} />
            </div>
          )}
        </div>

        {/* Exercises Breakdown */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base sm:text-lg font-bold font-brand text-white uppercase tracking-wider">
              Movement Performance
            </h2>
            <button
              onClick={handleOpenEditModal}
              className="text-xs text-[#E10600] hover:underline font-semibold flex items-center gap-1 cursor-pointer"
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>Edit Sets</span>
            </button>
          </div>

          <div className="space-y-3 sm:space-y-4">
            {workout.exercises?.length ? (
              workout.exercises.map((ex, idx) => (
                <div
                  key={idx}
                  className="bg-[#141414] border border-white/[0.08] rounded-2xl p-4 sm:p-5 space-y-3 shadow-md"
                >
                  <div className="flex items-center justify-between border-b border-white/[0.06] pb-2.5">
                    <div className="font-bold text-white text-sm sm:text-base">{ex.exerciseName}</div>
                    <div className="text-[11px] font-mono text-neutral-400 uppercase">
                      {ex.sets?.length || 0} Sets Logged
                    </div>
                  </div>

                  <div className="divide-y divide-white/[0.04]">
                    {ex.sets?.map((set, sIdx) => (
                      <div
                        key={sIdx}
                        className="py-2.5 flex items-center justify-between text-xs font-mono"
                      >
                        <div className="flex items-center gap-3">
                          <span className="w-6 h-6 rounded-lg bg-[#0B0B0B] border border-white/10 inline-flex items-center justify-center text-[10px] text-white">
                            {set.setNumber || sIdx + 1}
                          </span>
                          <span className="text-white font-bold tabular-nums">
                            {set.weightKg} kg × {set.repsCompleted ?? set.reps ?? 0} reps
                          </span>
                        </div>

                        <div className="flex items-center gap-3 sm:gap-4 text-neutral-400">
                          {set.rpe && <span>RPE {set.rpe}</span>}
                          {set.isCompleted && (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            ) : (
              <p className="rounded-2xl border border-white/10 bg-[#141414] p-5 text-xs text-neutral-400">
                No sets were saved for this workout.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* ── EDIT WORKOUT MODAL ── */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3.5 sm:p-6 animate-in fade-in duration-200">
          <div className="bg-[#141414] border border-white/[0.08] rounded-3xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-white/[0.08] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Edit3 className="w-5 h-5 text-[#E10600] shrink-0" />
                <h2 className="text-base sm:text-lg font-bold text-white font-brand truncate">Edit Workout Session</h2>
              </div>
              <button
                onClick={() => setIsEditModalOpen(false)}
                aria-label="Close modal"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-neutral-400 hover:text-white rounded-lg transition-colors cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveEdit} className="p-4 sm:p-6 space-y-4 sm:space-y-5 overflow-y-auto scroll-touch flex-1">
              {editError && (
                <div className="p-3 bg-red-950/40 border border-red-500/40 rounded-xl text-xs text-red-200 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-[#E10600] shrink-0" />
                  <span>{editError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-mono uppercase text-neutral-400 mb-1">
                    Workout Title
                  </label>
                  <input
                    type="text"
                    value={editForm.title}
                    onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                    required
                    maxLength={80}
                    className="w-full min-h-[44px] bg-[#0B0B0B] border border-white/10 rounded-xl px-4 text-xs sm:text-sm text-white focus:outline-none focus:border-[#E10600]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase text-neutral-400 mb-1">
                    Duration (Minutes)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="1440"
                    value={editForm.durationMinutes}
                    onChange={(e) => setEditForm({ ...editForm, durationMinutes: e.target.value })}
                    className="w-full min-h-[44px] bg-[#0B0B0B] border border-white/10 rounded-xl px-4 text-xs sm:text-sm text-white focus:outline-none focus:border-[#E10600]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-mono uppercase text-neutral-400 mb-1">
                    Session RPE (1-10)
                  </label>
                  <select
                    value={editForm.perceivedRpe || 8}
                    onChange={(e) => setEditForm({ ...editForm, perceivedRpe: Number(e.target.value) })}
                    className="w-full min-h-[44px] bg-[#0B0B0B] border border-white/10 rounded-xl px-4 text-xs sm:text-sm text-white focus:outline-none focus:border-[#E10600]"
                  >
                    {[6, 7, 8, 9, 10].map((r) => (
                      <option key={r} value={r}>
                        RPE {r} {r === 8 ? '(Standard Effort)' : r === 9 ? '(Near Failure)' : r === 10 ? '(Maximal)' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase text-neutral-400 mb-1">
                    Notes
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Felt strong, hydration on point"
                    value={editForm.notes}
                    onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                    maxLength={1000}
                    className="w-full min-h-[44px] bg-[#0B0B0B] border border-white/10 rounded-xl px-4 text-xs sm:text-sm text-white focus:outline-none focus:border-[#E10600]"
                  />
                </div>
              </div>

              {/* Sets List Editor */}
              <div className="space-y-4 pt-2 border-t border-white/[0.08]">
                <h3 className="text-xs font-mono uppercase tracking-wider text-white font-bold flex items-center gap-2">
                  <Dumbbell className="w-4 h-4 text-[#E10600]" />
                  Exercises & Sets
                </h3>

                {editForm.exercises.length === 0 ? (
                  <p className="text-xs text-neutral-400 bg-[#0B0B0B] p-4 rounded-xl border border-white/10">
                    No exercises logged in this workout session.
                  </p>
                ) : (
                  editForm.exercises.map((ex, exIdx) => (
                    <div
                      key={exIdx}
                      className="bg-[#0B0B0B] border border-white/10 rounded-2xl p-3.5 sm:p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs sm:text-sm text-white">{ex.exerciseName}</span>
                        <button
                          type="button"
                          onClick={() => handleAddSet(exIdx)}
                          className="min-h-[36px] px-2 text-xs font-mono text-emerald-400 hover:text-emerald-300 flex items-center gap-1 font-bold cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Set</span>
                        </button>
                      </div>

                      <div className="space-y-2">
                        {ex.sets.map((set, sIdx) => (
                          <div
                            key={sIdx}
                            className="flex flex-wrap items-center gap-2 bg-[#141414] p-2.5 rounded-xl border border-white/5"
                          >
                            <span className="w-6 text-center text-xs font-mono font-bold text-neutral-400">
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
                                className="w-20 min-h-[36px] bg-[#0B0B0B] border border-white/10 rounded-lg px-2 py-1 text-xs text-white text-center font-mono"
                              />
                              <span className="text-[11px] text-neutral-400">kg</span>
                            </div>

                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                min="0"
                                max="100"
                                value={set.repsCompleted}
                                onChange={(e) => handleUpdateSet(exIdx, sIdx, 'repsCompleted', e.target.value)}
                                className="w-16 min-h-[36px] bg-[#0B0B0B] border border-white/10 rounded-lg px-2 py-1 text-xs text-white text-center font-mono"
                              />
                              <span className="text-[11px] text-neutral-400">reps</span>
                            </div>

                            <div className="flex items-center gap-1">
                              <select
                                value={set.rpe ?? 8}
                                onChange={(e) => handleUpdateSet(exIdx, sIdx, 'rpe', e.target.value)}
                                className="min-h-[36px] bg-[#0B0B0B] border border-white/10 rounded-lg px-2 py-1 text-xs text-white font-mono"
                              >
                                {[6, 7, 8, 9, 10].map((r) => (
                                  <option key={r} value={r}>
                                    RPE {r}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <label className="flex items-center gap-1.5 text-xs text-neutral-400 cursor-pointer ml-auto min-h-[36px] px-1">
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
                              className="min-h-[36px] min-w-[36px] flex items-center justify-center text-neutral-400 hover:text-red-400 p-1 cursor-pointer"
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

              {/* Modal Actions */}
              <div className="pt-4 border-t border-white/[0.08] flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 sm:gap-3">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="w-full sm:w-auto min-h-[44px] px-4 py-2 bg-[#0B0B0B] hover:bg-[#1E1E1E] border border-white/10 rounded-xl text-xs font-bold uppercase text-neutral-300 hover:text-white transition-colors cursor-pointer text-center"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 bg-[#E10600] hover:bg-[#C40500] disabled:opacity-50 text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-red-950/50 transition-all cursor-pointer active:scale-95"
                >
                  {savingEdit ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-3.5 h-3.5" />
                      <span>Save Changes</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── DELETE WORKOUT CONFIRMATION MODAL ── */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3.5 sm:p-6 animate-in fade-in duration-200">
          <div className="bg-[#141414] border border-red-500/40 rounded-3xl w-full max-w-md p-5 sm:p-6 space-y-4 sm:space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto scroll-touch">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-950/60 border border-red-500/50 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5 text-[#E10600]" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white font-brand uppercase tracking-wider">
                  Delete Workout Session?
                </h3>
                <p className="text-xs text-neutral-400">This action cannot be undone.</p>
              </div>
            </div>

            <div className="p-4 bg-red-950/20 border border-red-900/40 rounded-2xl space-y-2 text-xs text-red-200 leading-relaxed">
              <p className="font-bold text-red-300">
                You are about to delete "{workout.title || 'Iron Session'}".
              </p>
              <ul className="list-disc pl-4 space-y-1 text-neutral-300">
                <li>This workout will be permanently removed from your history.</li>
                {workout.xpAwarded > 0 && (
                  <li>
                    <strong className="text-white">+{workout.xpAwarded} XP</strong> earned in this session will be deducted from your lifetime progression balance and ledger.
                  </li>
                )}
                <li>Any personal records set during this session will be recalculated or reverted.</li>
              </ul>
            </div>

            {deleteError && (
              <p className="text-xs text-red-300 bg-red-950/40 p-2.5 rounded-xl border border-red-500/40">
                {deleteError}
              </p>
            )}

            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 sm:gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsDeleteModalOpen(false)}
                disabled={deleting}
                className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 bg-[#0B0B0B] hover:bg-[#1E1E1E] border border-white/10 rounded-xl text-xs font-bold uppercase text-white transition-colors cursor-pointer text-center"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteWorkout}
                disabled={deleting}
                className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 bg-[#E10600] hover:bg-red-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-red-950/50 transition-all cursor-pointer active:scale-95"
              >
                {deleting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Confirm Delete</span>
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
