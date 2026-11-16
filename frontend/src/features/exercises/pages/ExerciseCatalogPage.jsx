import React, { useState, useEffect, useMemo } from 'react';
import { exerciseService } from '../../../services/api';
import {
  Search,
  Dumbbell,
  Flame,
  ArrowRight,
  AlertCircle,
  X,
  Sparkles,
  Info
} from 'lucide-react';

export const ExerciseCatalogPage = () => {
  const [exercises, setExercises] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMuscle, setSelectedMuscle] = useState('ALL');
  const [selectedEquipment, setSelectedEquipment] = useState('ALL');
  const [selectedMovement, setSelectedMovement] = useState('ALL');

  // Selected exercise for detail/substitution modal
  const [activeExercise, setActiveExercise] = useState(null);

  useEffect(() => {
    async function fetchExercises() {
      try {
        setLoading(true);
        setError(null);
        const res = await exerciseService.list({ limit: 100 });
        if (res.data?.data && res.data.data.length > 0) {
          setExercises(res.data.data);
        } else {
          // Robust seed fallback matching backend seeds/exercises.seed.data.js
          setExercises([
            {
              _id: 'ex-bench-barbell',
              name: 'Barbell Flat Bench Press',
              category: 'CHEST',
              equipment: 'BARBELL',
              movementPattern: 'PUSH',
              targetMuscleGroups: ['Pectoralis Major', 'Anterior Deltoids', 'Triceps Brachii'],
              coachingCues: ['Retract scapulae and drive heels into floor.', 'Lower bar to sternum with controlled tempo.', 'Drive bar up with locked wrists.'],
              substitutions: ['Dumbbell Flat Bench Press', 'Incline Barbell Bench Press', 'Weighted Dips']
            },
            {
              _id: 'ex-squat-barbell',
              name: 'Barbell Back Squat',
              category: 'LEGS',
              equipment: 'BARBELL',
              movementPattern: 'SQUAT',
              targetMuscleGroups: ['Quadriceps', 'Gluteus Maximus', 'Erector Spinae'],
              coachingCues: ['Brace core with intra-abdominal pressure.', 'Descend until hip crease is below knee caps.', 'Drive knees outward while ascending.'],
              substitutions: ['Front Squat', 'Bulgarian Split Squat', 'Leg Press']
            },
            {
              _id: 'ex-deadlift-conv',
              name: 'Conventional Barbell Deadlift',
              category: 'BACK',
              equipment: 'BARBELL',
              movementPattern: 'HINGE',
              targetMuscleGroups: ['Hamstrings', 'Glutes', 'Erectors', 'Latissimus Dorsi'],
              coachingCues: ['Barbell cuts over midfoot.', 'Pull slack out of bar before breaking the ground.', 'Drive hips through to lockout.'],
              substitutions: ['Romanian Deadlift', 'Trap Bar Deadlift', 'Sumo Deadlift']
            },
            {
              _id: 'ex-ohp-barbell',
              name: 'Overhead Standing Shoulder Press',
              category: 'SHOULDERS',
              equipment: 'BARBELL',
              movementPattern: 'PUSH',
              targetMuscleGroups: ['Anterior Deltoid', 'Lateral Deltoid', 'Triceps'],
              coachingCues: ['Squeeze glutes and abs to prevent lower back arch.', 'Press straight up through the crown of head.', 'Lock out overhead with shrug.'],
              substitutions: ['Seated Dumbbell Shoulder Press', 'Push Press', 'Machine Shoulder Press']
            },
            {
              _id: 'ex-pullup',
              name: 'Strict Pull-Up',
              category: 'BACK',
              equipment: 'BODYWEIGHT',
              movementPattern: 'PULL',
              targetMuscleGroups: ['Latissimus Dorsi', 'Teres Major', 'Biceps Brachii'],
              coachingCues: ['Start from complete dead hang.', 'Depress scapulae first before pulling elbows downward.', 'Bring chin fully above bar.'],
              substitutions: ['Lat Pulldown', 'Neutral Grip Pull-Up', 'Inverted Row']
            },
            {
              _id: 'ex-barbell-row',
              name: 'Barbell Bent-Over Row',
              category: 'BACK',
              equipment: 'BARBELL',
              movementPattern: 'PULL',
              targetMuscleGroups: ['Latissimus Dorsi', 'Rhomboids', 'Mid Trapezius'],
              coachingCues: ['Hinge at 45 degrees with neutral spine.', 'Pull elbows toward hip pockets.', 'Pause at contraction without swinging.'],
              substitutions: ['Chest-Supported Dumbbell Row', 'Seated Cable Row', 'T-Bar Row']
            },
            {
              _id: 'ex-db-incline',
              name: 'Incline Dumbbell Press',
              category: 'CHEST',
              equipment: 'DUMBBELL',
              movementPattern: 'PUSH',
              targetMuscleGroups: ['Clavicular Pectoralis', 'Anterior Deltoid', 'Triceps'],
              coachingCues: ['Set incline bench to 30 degrees.', 'Control eccentric descent to clavicle level.', 'Press slightly inward at apex.'],
              substitutions: ['Incline Barbell Bench Press', 'Incline Smith Press', 'Low-to-High Cable Flye']
            },
            {
              _id: 'ex-rdl',
              name: 'Romanian Deadlift (RDL)',
              category: 'LEGS',
              equipment: 'BARBELL',
              movementPattern: 'HINGE',
              targetMuscleGroups: ['Hamstrings', 'Gluteus Maximus', 'Lower Back'],
              coachingCues: ['Slight knee flexion locked in place.', 'Push hips backward as if touching a wall behind you.', 'Feel maximal hamstring stretch before returning.'],
              substitutions: ['Dumbbell RDL', 'Good Mornings', 'Seated Leg Curl']
            },
            {
              _id: 'ex-lat-raise',
              name: 'Dumbbell Lateral Raise',
              category: 'SHOULDERS',
              equipment: 'DUMBBELL',
              movementPattern: 'PUSH',
              targetMuscleGroups: ['Lateral Deltoid'],
              coachingCues: ['Lead with elbows in scapular plane (15 deg forward).', 'Slight forward lean to eliminate trap shrugging.', 'Control 2-second negative.'],
              substitutions: ['Cable Lateral Raise', 'Machine Lateral Raise', 'Behind-the-Back Cable Raise']
            },
            {
              _id: 'ex-bicep-curl',
              name: 'Incline Dumbbell Biceps Curl',
              category: 'ARMS',
              equipment: 'DUMBBELL',
              movementPattern: 'PULL',
              targetMuscleGroups: ['Biceps Brachii (Long Head)'],
              coachingCues: ['Set bench to 60 degrees.', 'Keep upper arm pinned vertically throughout.', 'Supinate wrist aggressively at peak.'],
              substitutions: ['Barbell Curl', 'Preacher Curl', 'Hammer Curl']
            },
            {
              _id: 'ex-tricep-pushdown',
              name: 'Cable Triceps Rope Pushdown',
              category: 'ARMS',
              equipment: 'CABLE',
              movementPattern: 'PUSH',
              targetMuscleGroups: ['Triceps Lateral & Medial Head'],
              coachingCues: ['Elbows pinned to ribcage.', 'Spread rope ends outward at full lockout.', 'Full stretch at 90 degrees elbow bend.'],
              substitutions: ['Skullcrushers', 'Overhead Cable Extension', 'Dips']
            },
            {
              _id: 'ex-hanging-leg-raise',
              name: 'Hanging Leg Raise',
              category: 'CORE',
              equipment: 'BODYWEIGHT',
              movementPattern: 'PULL',
              targetMuscleGroups: ['Rectus Abdominis', 'Hip Flexors'],
              coachingCues: ['Tilt pelvis upward; don’t just swing legs.', 'Bring toes to bar height with controlled descent.', 'Avoid momentum swings.'],
              substitutions: ['Captain’s Chair Knee Raise', 'Cable Crunch', 'Ab Wheel Rollout']
            }
          ]);
        }
      } catch (err) {
        setError(err?.response?.data?.message || 'Failed to load exercises.');
      } finally {
        setLoading(false);
      }
    }
    fetchExercises();
  }, []);

  // Filtered exercises computation
  const filteredExercises = useMemo(() => {
    return exercises.filter((ex) => {
      // Query filter
      if (
        searchQuery.trim() &&
        !ex.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !ex.movementPattern?.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !ex.targetMuscleGroups?.some((m) => m.toLowerCase().includes(searchQuery.toLowerCase()))
      ) {
        return false;
      }
      // Muscle filter
      if (selectedMuscle !== 'ALL') {
        const cat = ex.category?.toUpperCase();
        if (cat !== selectedMuscle) return false;
      }
      // Equipment filter
      if (selectedEquipment !== 'ALL') {
        if (ex.equipment?.toUpperCase() !== selectedEquipment) return false;
      }
      // Movement filter
      if (selectedMovement !== 'ALL') {
        if (ex.movementPattern?.toUpperCase() !== selectedMovement) return false;
      }
      return true;
    });
  }, [exercises, searchQuery, selectedMuscle, selectedEquipment, selectedMovement]);

  const muscleCategories = ['ALL', 'CHEST', 'BACK', 'LEGS', 'SHOULDERS', 'ARMS', 'CORE'];
  const equipmentTypes = ['ALL', 'BARBELL', 'DUMBBELL', 'CABLE', 'MACHINE', 'BODYWEIGHT'];
  const movementPatterns = ['ALL', 'PUSH', 'PULL', 'SQUAT', 'HINGE', 'LUNGE'];

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-white py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header Hero */}
        <div className="border-b border-[#333333] pb-6">
          <div className="flex items-center gap-2 mb-2">
            <Flame className="w-5 h-5 text-[#E10600]" />
            <span className="text-xs uppercase font-mono tracking-widest text-[#E10600]">
              Anatomical Codex & Biomechanics
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-brand font-black text-white">
            EXERCISE CODEX
          </h1>
          <p className="text-sm text-[#A3A3A3] mt-1 max-w-2xl">
            Explore 40+ standardized movements with anatomical targets, strict form cues, and instant 1-to-1 biomechanical substitutions when gym equipment is taken.
          </p>
        </div>

        {/* Search & Filters Section */}
        <div className="bg-[#1F1F1F] border border-[#333333] rounded-2xl p-5 space-y-4">
          {/* Search bar */}
          <div className="relative">
            <Search className="w-5 h-5 text-[#A3A3A3] absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search exercise name, target muscle (e.g. Lats, Hamstrings), or cues..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full min-h-[48px] bg-[#0B0B0B] border border-[#333333] rounded-xl pl-12 pr-4 text-sm text-white placeholder-[#6B6B6B] focus:outline-none focus:border-[#E10600]"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-[#A3A3A3] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Filter Pills */}
          <div className="space-y-3 pt-2">
            {/* Muscle Group Filter */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-mono uppercase text-[#A3A3A3] mr-2">Region:</span>
              {muscleCategories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedMuscle(cat)}
                  className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-mono uppercase transition-colors ${
                    selectedMuscle === cat
                      ? 'bg-[#E10600] text-white font-bold'
                      : 'bg-[#0B0B0B] border border-[#333333] text-[#A3A3A3] hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Equipment Filter */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-mono uppercase text-[#A3A3A3] mr-2">Gear:</span>
              {equipmentTypes.map((eq) => (
                <button
                  key={eq}
                  onClick={() => setSelectedEquipment(eq)}
                  className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-mono uppercase transition-colors ${
                    selectedEquipment === eq
                      ? 'bg-[#E10600] text-white font-bold'
                      : 'bg-[#0B0B0B] border border-[#333333] text-[#A3A3A3] hover:text-white'
                  }`}
                >
                  {eq}
                </button>
              ))}
            </div>

            {/* Movement Pattern Filter */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-mono uppercase text-[#A3A3A3] mr-2">Pattern:</span>
              {movementPatterns.map((pat) => (
                <button
                  key={pat}
                  onClick={() => setSelectedMovement(pat)}
                  className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-mono uppercase transition-colors ${
                    selectedMovement === pat
                      ? 'bg-[#E10600] text-white font-bold'
                      : 'bg-[#0B0B0B] border border-[#333333] text-[#A3A3A3] hover:text-white'
                  }`}
                >
                  {pat}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="p-4 rounded-xl bg-red-950/30 border border-[#E10600]/40 flex items-center justify-between text-sm">
            <div className="flex items-center gap-2 text-red-200">
              <AlertCircle className="w-5 h-5 text-[#E10600] shrink-0" />
              <span>{error}</span>
            </div>
          </div>
        )}

        {/* Exercises Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className="bg-[#1F1F1F] border border-[#333333] rounded-2xl p-6 space-y-4 animate-pulse"
              >
                <div className="h-5 bg-[#333333] rounded w-3/4" />
                <div className="h-4 bg-[#2A2A2A] rounded w-1/2" />
                <div className="h-8 bg-[#2A2A2A] rounded mt-4" />
              </div>
            ))}
          </div>
        ) : filteredExercises.length === 0 ? (
          <div className="text-center py-16 bg-[#1F1F1F]/40 border border-[#333333] rounded-2xl p-8 max-w-md mx-auto">
            <Dumbbell className="w-12 h-12 text-[#A3A3A3] mx-auto mb-3" />
            <h3 className="text-lg font-bold font-brand text-white">No Movements Found</h3>
            <p className="text-xs text-[#A3A3A3] mt-1 mb-4">
              No exercises match your current filter combination. Try clearing your search or filter tags.
            </p>
            <button
              onClick={() => {
                setSearchQuery('');
                setSelectedMuscle('ALL');
                setSelectedEquipment('ALL');
                setSelectedMovement('ALL');
              }}
              className="min-h-[44px] px-4 py-2 bg-[#E10600] hover:bg-[#C00500] text-white text-xs font-bold uppercase rounded-lg"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredExercises.map((ex) => (
              <div
                key={ex._id}
                onClick={() => setActiveExercise(ex)}
                className="bg-[#1F1F1F] border border-[#333333] hover:border-[#E10600]/60 rounded-2xl p-5 flex flex-col justify-between cursor-pointer transition-all hover:scale-[1.01] group shadow-lg"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h3 className="text-base font-bold text-white group-hover:text-[#E10600] transition-colors">
                      {ex.name}
                    </h3>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#0B0B0B] border border-[#333333] text-[#A3A3A3] uppercase shrink-0">
                      {ex.equipment}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 mb-3">
                    <span className="text-[11px] font-mono text-[#E10600] font-semibold uppercase">
                      {ex.movementPattern || 'COMPOUND'}
                    </span>
                    <span className="text-[#333333]">•</span>
                    <span className="text-[11px] text-[#A3A3A3] font-mono">
                      {ex.category}
                    </span>
                  </div>

                  {/* Muscle tags */}
                  <div className="flex flex-wrap gap-1.5 mb-4">
                    {ex.targetMuscleGroups?.slice(0, 3).map((m, idx) => (
                      <span
                        key={idx}
                        className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#0B0B0B] border border-[#2A2A2A] text-[#A3A3A3]"
                      >
                        {m}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-[#2A2A2A] flex items-center justify-between text-xs font-semibold text-[#A3A3A3] group-hover:text-white">
                  <span>View Cues & Subs</span>
                  <ArrowRight className="w-4 h-4 text-[#E10600]" />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Exercise Detail & Biomechanical Substitution Modal */}
      {activeExercise && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#1F1F1F] border border-[#333333] rounded-3xl w-full max-w-xl max-h-[85vh] flex flex-col overflow-hidden shadow-2xl">
            {/* Modal Header */}
            <div className="p-6 border-b border-[#333333] flex items-center justify-between">
              <div>
                <span className="text-[11px] font-mono uppercase tracking-widest text-[#E10600] font-bold">
                  {activeExercise.equipment} • {activeExercise.movementPattern}
                </span>
                <h2 className="text-xl font-bold font-brand text-white mt-0.5">
                  {activeExercise.name}
                </h2>
              </div>
              <button
                onClick={() => setActiveExercise(null)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center text-[#A3A3A3] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-6 flex-1 text-xs">
              {/* Muscle Anatomy Targets */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#A3A3A3] mb-2 flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-[#E10600]" />
                  Anatomical Target Roles
                </h4>
                <div className="flex flex-wrap gap-2">
                  {activeExercise.targetMuscleGroups?.map((muscle, idx) => (
                    <span
                      key={idx}
                      className="px-3 py-1 rounded-lg bg-[#0B0B0B] border border-[#333333] text-white font-mono"
                    >
                      {muscle}
                    </span>
                  ))}
                </div>
              </div>

              {/* Coaching Cues */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#A3A3A3] mb-2 flex items-center gap-1.5">
                  <Info className="w-4 h-4 text-emerald-400" />
                  Technique & Form Protocol
                </h4>
                {activeExercise.coachingCues && activeExercise.coachingCues.length > 0 ? (
                  <ul className="space-y-2 bg-[#0B0B0B] border border-[#333333] p-4 rounded-xl">
                    {activeExercise.coachingCues.map((cue, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-white">
                        <span className="text-[#E10600] font-bold font-mono">0{idx + 1}.</span>
                        <span>{cue}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[#A3A3A3] italic bg-[#0B0B0B] border border-[#333333] p-3 rounded-xl">
                    Maintain neutral spine, controlled 2-second negative, and explosive concentric drive.
                  </p>
                )}
              </div>

              {/* Biomechanical Substitutions */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#A3A3A3] mb-2 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#E10600]" />
                  1-to-1 Biomechanical Swaps (Equipment Occupied)
                </h4>
                <div className="space-y-2">
                  {activeExercise.substitutions?.map((sub, idx) => (
                    <div
                      key={idx}
                      className="p-3 bg-[#0B0B0B] border border-[#333333] hover:border-[#E10600]/50 rounded-xl flex items-center justify-between text-white font-semibold"
                    >
                      <span>{sub}</span>
                      <span className="text-[10px] font-mono text-[#A3A3A3] uppercase">
                        Matched Resistance Profile
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-[#333333] bg-[#161616] flex justify-end">
              <button
                onClick={() => setActiveExercise(null)}
                className="min-h-[44px] px-6 py-2 bg-[#E10600] hover:bg-[#C00500] text-white text-xs font-bold uppercase tracking-wider rounded-xl shadow-md shadow-red-950/40"
              >
                Close Codex
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ExerciseCatalogPage;
