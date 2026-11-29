import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { workoutService } from '../../../services/api';
import { queryClient } from '../../../lib/queryClient';
import { useAuthContext } from '../../auth/context/useAuthContext';
import { formatKg, formatDate, formatNumber } from '../../../utils/formatters';
import WorkoutFeedbackCard from '../components/WorkoutFeedbackCard';
import EditWorkoutModal from '../components/EditWorkoutModal';
import DeleteWorkoutModal from '../components/DeleteWorkoutModal';
import {
  Flame,
  CheckCircle2,
  Trophy,
  ArrowLeft,
  AlertCircle,
  Edit3,
  Trash2,
  Play,
} from 'lucide-react';

export const WorkoutSummaryPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { refetchProfile } = useAuthContext();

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

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const {
    data: workout,
    isLoading: loading,
    error: queryError,
  } = useQuery({
    queryKey: ['workout-summary', id],
    enabled: Boolean(id),
    queryFn: async () => {
      const res = await workoutService.getById(id);
      const wData = res?.data?.workout || res?.workout || res?.data;
      if (!wData) {
        throw new Error('The server returned no workout details for this session.');
      }
      return wData;
    },
  });

  const error = queryError ? (queryError.message || 'Could not load workout details.') : null;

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
        queryClient.setQueryData(['workout-summary', id], updated);
      }
      if (refetchProfile) refetchProfile();
      setIsEditModalOpen(false);
    } catch (err) {
      setEditError(err?.message || 'Failed to update workout');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeleteWorkout = async () => {
    setDeleting(true);
    setDeleteError('');
    try {
      await workoutService.delete(workout._id);
      queryClient.removeQueries({ queryKey: ['workout-summary', id] });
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

        <WorkoutFeedbackCard workout={workout} />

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

      <EditWorkoutModal
        isOpen={isEditModalOpen}
        editForm={editForm}
        setEditForm={setEditForm}
        editError={editError}
        savingEdit={savingEdit}
        onClose={() => setIsEditModalOpen(false)}
        onSave={handleSaveEdit}
        onUpdateSet={handleUpdateSet}
        onAddSet={handleAddSet}
        onRemoveSet={handleRemoveSet}
      />

      <DeleteWorkoutModal
        isOpen={isDeleteModalOpen}
        workout={workout}
        deleting={deleting}
        deleteError={deleteError}
        onCancel={() => setIsDeleteModalOpen(false)}
        onConfirm={handleDeleteWorkout}
      />
    </div>
  );
};

export default WorkoutSummaryPage;
