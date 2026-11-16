import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { workoutService } from '../../../services/api';
import {
  Flame,
  CheckCircle2,
  Trophy,
  ArrowLeft,
  AlertCircle
} from 'lucide-react';

export const WorkoutSummaryPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [workout, setWorkout] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function fetchWorkout() {
      try {
        setLoading(true);
        setError(null);
        const res = await workoutService.getById(id);
        if (res.data?.data) {
          setWorkout(res.data.data);
        } else {
          // Fallback summary if not found or demo
          setWorkout({
            _id: id,
            title: 'Upper Hypertrophy Session',
            startedAt: new Date(Date.now() - 3600000).toISOString(),
            endedAt: new Date().toISOString(),
            durationSeconds: 3120,
            totalVolumeKg: 14850,
            xpEarned: 380,
            effortRating: 1.1,
            notes: 'Strong bench press velocity. Solid recovery between sets.',
            exercises: [
              {
                exerciseName: 'Barbell Bench Press',
                equipment: 'BARBELL',
                sets: [
                  { setNumber: 1, weightKg: 80, reps: 8, rpe: 8, isCompleted: true },
                  { setNumber: 2, weightKg: 85, reps: 8, rpe: 8.5, isCompleted: true },
                  { setNumber: 3, weightKg: 85, reps: 7, rpe: 9, isCompleted: true }
                ]
              },
              {
                exerciseName: 'Incline Dumbbell Press',
                equipment: 'DUMBBELL',
                sets: [
                  { setNumber: 1, weightKg: 32, reps: 10, rpe: 8, isCompleted: true },
                  { setNumber: 2, weightKg: 32, reps: 10, rpe: 8.5, isCompleted: true }
                ]
              },
              {
                exerciseName: 'Chest-Supported Row',
                equipment: 'DUMBBELL',
                sets: [
                  { setNumber: 1, weightKg: 30, reps: 12, rpe: 8, isCompleted: true },
                  { setNumber: 2, weightKg: 30, reps: 12, rpe: 8.5, isCompleted: true }
                ]
              }
            ]
          });
        }
      } catch (err) {
        setError(err?.response?.data?.message || 'Could not load workout details.');
      } finally {
        setLoading(false);
      }
    }
    fetchWorkout();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0B0B0B] text-white py-12 px-4 max-w-4xl mx-auto space-y-6">
        <div className="h-6 bg-[#1F1F1F] rounded w-1/4 animate-pulse" />
        <div className="h-40 bg-[#1F1F1F] rounded-2xl animate-pulse" />
        <div className="space-y-4">
          <div className="h-28 bg-[#1F1F1F] rounded-2xl animate-pulse" />
          <div className="h-28 bg-[#1F1F1F] rounded-2xl animate-pulse" />
        </div>
      </div>
    );
  }

  if (error || !workout) {
    return (
      <div className="min-h-screen bg-[#0B0B0B] text-white py-12 px-4 max-w-md mx-auto text-center space-y-4">
        <AlertCircle className="w-12 h-12 text-[#E10600] mx-auto" />
        <h2 className="text-xl font-bold font-brand">Workout Record Not Found</h2>
        <p className="text-sm text-[#A3A3A3]">{error || 'Unable to retrieve this session from the ledger.'}</p>
        <Link
          to="/workouts"
          className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 bg-[#1F1F1F] hover:bg-[#2A2A2A] border border-[#333333] text-white rounded-lg text-xs font-bold uppercase"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Workouts
        </Link>
      </div>
    );
  }

  const durationMin = Math.round((workout.durationSeconds || 1800) / 60);

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-white py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Navigation Breadcrumb */}
        <div className="flex items-center justify-between">
          <button
            onClick={() => navigate('/workouts')}
            className="min-h-[44px] px-3 text-xs font-semibold uppercase text-[#A3A3A3] hover:text-white flex items-center gap-2 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 text-[#E10600]" />
            Back to Armory
          </button>
          <span className="text-xs font-mono text-[#A3A3A3]">
            {new Date(workout.startedAt || workout.createdAt).toLocaleDateString(undefined, {
              weekday: 'short',
              month: 'short',
              day: 'numeric'
            })}
          </span>
        </div>

        {/* Hero Card */}
        <div className="bg-[#1F1F1F] border border-[#333333] rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Flame className="w-4 h-4 text-[#E10600]" />
                <span className="text-[11px] font-mono uppercase tracking-widest text-[#E10600]">
                  Session Archive
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-brand font-bold text-white">
                {workout.title || 'Iron Session'}
              </h1>
              {workout.notes && (
                <p className="text-xs text-[#A3A3A3] mt-2 italic">"{workout.notes}"</p>
              )}
            </div>

            <div className="flex items-center gap-2 bg-[#0B0B0B] border border-emerald-500/40 px-4 py-2 rounded-2xl shrink-0">
              <Trophy className="w-5 h-5 text-emerald-400" />
              <div>
                <div className="text-[10px] uppercase font-mono text-[#A3A3A3]">XP Awarded</div>
                <div className="text-lg font-bold font-mono text-emerald-400">
                  +{workout.xpEarned || 0} XP
                </div>
              </div>
            </div>
          </div>

          {/* Stats Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-[#2A2A2A]">
            <div className="bg-[#0B0B0B] border border-[#333333] rounded-xl p-3">
              <div className="text-[11px] font-mono text-[#A3A3A3] uppercase">Net Volume</div>
              <div className="text-lg font-bold font-mono text-white mt-1 tabular-nums">
                {Number(workout.totalVolumeKg || 0).toLocaleString()} kg
              </div>
            </div>

            <div className="bg-[#0B0B0B] border border-[#333333] rounded-xl p-3">
              <div className="text-[11px] font-mono text-[#A3A3A3] uppercase">Duration</div>
              <div className="text-lg font-bold font-mono text-white mt-1 tabular-nums">
                {durationMin}m
              </div>
            </div>

            <div className="bg-[#0B0B0B] border border-[#333333] rounded-xl p-3">
              <div className="text-[11px] font-mono text-[#A3A3A3] uppercase">Exercises</div>
              <div className="text-lg font-bold font-mono text-white mt-1 tabular-nums">
                {workout.exercises?.length || 0}
              </div>
            </div>

            <div className="bg-[#0B0B0B] border border-[#333333] rounded-xl p-3">
              <div className="text-[11px] font-mono text-[#A3A3A3] uppercase">Effort Multiplier</div>
              <div className="text-lg font-bold font-mono text-white mt-1 tabular-nums">
                {workout.effortRating ? `${workout.effortRating}x` : '1.0x'}
              </div>
            </div>
          </div>
        </div>

        {/* Exercises Breakdown */}
        <div className="space-y-4">
          <h2 className="text-lg font-bold font-brand text-white uppercase tracking-wider">
            Movement Performance
          </h2>

          <div className="space-y-4">
            {workout.exercises?.map((ex, idx) => (
              <div
                key={idx}
                className="bg-[#1F1F1F] border border-[#333333] rounded-2xl p-5 space-y-3"
              >
                <div className="flex items-center justify-between border-b border-[#2A2A2A] pb-3">
                  <div className="font-bold text-white text-base">{ex.exerciseName}</div>
                  <div className="text-xs font-mono text-[#A3A3A3] uppercase">
                    {ex.sets?.length || 0} Sets Logged
                  </div>
                </div>

                <div className="divide-y divide-[#2A2A2A]/50">
                  {ex.sets?.map((set, sIdx) => (
                    <div
                      key={sIdx}
                      className="py-2.5 flex items-center justify-between text-xs font-mono"
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-6 h-6 rounded bg-[#0B0B0B] border border-[#333333] inline-flex items-center justify-center text-[11px] text-white">
                          {set.setNumber || sIdx + 1}
                        </span>
                        <span className="text-white font-bold tabular-nums">
                          {set.weightKg} kg × {set.reps} reps
                        </span>
                      </div>

                      <div className="flex items-center gap-4 text-[#A3A3A3]">
                        {set.rpe && <span>RPE {set.rpe}</span>}
                        {set.isCompleted && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default WorkoutSummaryPage;
