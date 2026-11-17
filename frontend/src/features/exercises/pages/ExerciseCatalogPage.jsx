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
  Info,
  Shield,
  Layers,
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
        const res = await exerciseService.list({ limit: 500 });
        const exList = res?.data?.exercises || res?.exercises || res?.data;
        if (!Array.isArray(exList)) {
          throw new Error('The server returned an invalid exercise catalogue.');
        }
        setExercises(exList.map((exercise) => {
          const muscleGroups = [
            exercise.primaryMuscle,
            ...(exercise.secondaryMuscles || []),
          ].filter(Boolean);
          const muscleText = muscleGroups.join(' ').toUpperCase();
          const category = exercise.category || (muscleText.includes('CHEST') || muscleText.includes('PECTOR')
            ? 'CHEST'
            : muscleText.includes('BACK') || muscleText.includes('LAT') || muscleText.includes('TRAPEZ')
              ? 'BACK'
              : muscleText.includes('QUAD') || muscleText.includes('HAMSTRING') || muscleText.includes('GLUTE') || muscleText.includes('CALF')
                ? 'LEGS'
                : muscleText.includes('DELTOID') || muscleText.includes('SHOULDER')
                  ? 'SHOULDERS'
                  : muscleText.includes('BICEP') || muscleText.includes('TRICEP') || muscleText.includes('FOREARM')
                    ? 'ARMS'
                    : muscleText.includes('ABDOM') || muscleText.includes('CORE')
                      ? 'CORE'
                      : 'OTHER');
          return {
            ...exercise,
            name: exercise.canonicalName || exercise.name || 'Exercise',
            equipment: exercise.equipmentRequired || exercise.equipment || '—',
            category,
            targetMuscleGroups: exercise.targetMuscleGroups && exercise.targetMuscleGroups.length > 0
              ? exercise.targetMuscleGroups
              : muscleGroups,
          };
        }));
      } catch (err) {
        setExercises([]);
        setError(err?.response?.data?.message || err?.message || 'Failed to load exercises.');
      } finally {
        setLoading(false);
      }
    }
    fetchExercises();
  }, []);

  const openExerciseDetails = async (exercise) => {
    setActiveExercise(exercise);
    try {
      const response = await exerciseService.getById(exercise._id);
      const detail = response?.data?.exercise || response?.exercise;
      if (detail) {
        setActiveExercise({
          ...exercise,
          ...detail,
          name: detail.canonicalName || detail.name || exercise.name,
          equipment: detail.equipmentRequired || detail.equipment || exercise.equipment,
          targetMuscleGroups: [
            detail.primaryMuscle,
            ...(detail.secondaryMuscles || []),
          ].filter(Boolean),
          substitutions: (detail.substitutions || []).filter((item) => item.targetExercise),
        });
      }
    } catch (err) {
      setError(err?.message || 'Could not load exercise details.');
    }
  };

  // Filtered exercises computation
  const filteredExercises = useMemo(() => {
    return exercises.filter((ex) => {
      // Query filter
      if (
        searchQuery.trim() &&
        !(ex.canonicalName || ex.name || '').toLowerCase().includes(searchQuery.toLowerCase()) &&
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
        const eq = (ex.equipmentRequired || ex.equipment || '').toUpperCase();
        const selEq = selectedEquipment.toUpperCase();
        if (selEq === 'DUMBBELLS' && !eq.includes('DUMBBELL')) return false;
        else if (selEq === 'CABLES' && !eq.includes('CABLE')) return false;
        else if (selEq === 'MACHINES' && !eq.includes('MACHINE')) return false;
        else if (selEq !== 'DUMBBELLS' && selEq !== 'CABLES' && selEq !== 'MACHINES' && !eq.includes(selEq)) return false;
      }
      // Movement filter
      if (selectedMovement !== 'ALL') {
        const mov = (ex.movementPattern || '').toUpperCase();
        if (mov !== selectedMovement) return false;
      }
      return true;
    });
  }, [exercises, searchQuery, selectedMuscle, selectedEquipment, selectedMovement]);

  const muscleCategories = ['ALL', 'CHEST', 'BACK', 'LEGS', 'SHOULDERS', 'ARMS', 'CORE'];
  const equipmentTypes = ['ALL', 'BARBELL', 'DUMBBELLS', 'CABLES', 'MACHINES', 'BODYWEIGHT', 'KETTLEBELL', 'PULL_UP_BAR'];
  const movementPatterns = ['ALL', 'SQUAT', 'HINGE', 'PUSH_HORIZONTAL', 'PUSH_VERTICAL', 'PULL_HORIZONTAL', 'PULL_VERTICAL', 'CARRY', 'CORE', 'ISOLATION'];

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-white py-6 sm:py-8 px-3.5 sm:px-6 lg:px-8 pb-36 font-sans">
      <div className="max-w-7xl mx-auto space-y-6 sm:space-y-8">
        
        {/* Header Hero */}
        <div className="border-b border-white/[0.08] pb-6">
          <div className="flex items-center gap-2 mb-1.5">
            <span className="w-2 h-2 rounded-full bg-[#E10600] animate-pulse" />
            <span className="text-[11px] uppercase font-mono tracking-widest text-[#E10600] font-bold">
              Anatomical Codex & Biomechanics
            </span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-brand font-black text-white tracking-tight">
            EXERCISE CODEX
          </h1>
          <p className="text-xs sm:text-sm text-neutral-400 mt-1 max-w-2xl leading-relaxed">
            Explore 150+ battle movements calibrated for progressive overload, including primary muscle activations, biomechanical execution cues, and 1-to-1 equipment substitutions.
          </p>
        </div>

        {/* Search & Filters Section */}
        <div className="bg-[#141414] border border-white/[0.08] rounded-3xl p-4 sm:p-5 space-y-4 shadow-xl">
          {/* Search bar */}
          <div className="relative">
            <Search className="w-4 h-4 text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search exercise name, target muscle (e.g. Lats, Hamstrings), or cues..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full min-h-[48px] bg-[#0B0B0B] border border-white/10 rounded-2xl pl-11 pr-12 text-xs sm:text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-[#E10600] transition-colors"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Filter Pills */}
          <div className="space-y-2.5 pt-1">
            {/* Muscle Group Filter */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
              <span className="text-[10px] font-mono uppercase text-neutral-400 shrink-0 min-w-[50px]">Region:</span>
              <div className="flex items-center gap-1.5 shrink-0">
                {muscleCategories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedMuscle(cat)}
                    className={`min-h-[32px] px-3 rounded-lg text-[10px] font-mono font-bold uppercase tracking-wider transition-all cursor-pointer ${
                      selectedMuscle === cat
                        ? 'bg-[#E10600] text-white shadow-md shadow-red-950/60'
                        : 'bg-[#0B0B0B] border border-white/10 text-neutral-400 hover:text-white'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Equipment Filter */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
              <span className="text-[10px] font-mono uppercase text-neutral-400 shrink-0 min-w-[50px]">Gear:</span>
              <div className="flex items-center gap-1.5 shrink-0">
                {equipmentTypes.map((eq) => (
                  <button
                    key={eq}
                    onClick={() => setSelectedEquipment(eq)}
                    className={`min-h-[32px] px-3 rounded-lg text-[10px] font-mono font-bold uppercase tracking-wider transition-all cursor-pointer ${
                      selectedEquipment === eq
                        ? 'bg-[#E10600] text-white shadow-md shadow-red-950/60'
                        : 'bg-[#0B0B0B] border border-white/10 text-neutral-400 hover:text-white'
                    }`}
                  >
                    {eq}
                  </button>
                ))}
              </div>
            </div>

            {/* Movement Pattern Filter */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
              <span className="text-[10px] font-mono uppercase text-neutral-400 shrink-0 min-w-[50px]">Pattern:</span>
              <div className="flex items-center gap-1.5 shrink-0">
                {movementPatterns.map((pat) => (
                  <button
                    key={pat}
                    onClick={() => setSelectedMovement(pat)}
                    className={`min-h-[32px] px-3 rounded-lg text-[10px] font-mono font-bold uppercase tracking-wider transition-all cursor-pointer ${
                      selectedMovement === pat
                        ? 'bg-[#E10600] text-white shadow-md shadow-red-950/60'
                        : 'bg-[#0B0B0B] border border-white/10 text-neutral-400 hover:text-white'
                    }`}
                  >
                    {pat.replace('_', ' ')}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="p-4 rounded-xl bg-red-950/40 border border-red-500/40 flex items-center justify-between text-xs sm:text-sm text-red-200">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-[#E10600] shrink-0" />
              <span>{error}</span>
            </div>
          </div>
        )}

        {/* Exercises Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className="bg-[#141414] border border-white/[0.08] rounded-2xl p-5 space-y-3 animate-pulse"
              >
                <div className="h-5 bg-white/10 rounded w-3/4" />
                <div className="h-4 bg-white/5 rounded w-1/2" />
                <div className="h-8 bg-white/5 rounded-xl mt-4" />
              </div>
            ))}
          </div>
        ) : filteredExercises.length === 0 ? (
          <div className="text-center py-16 bg-[#141414] border border-white/[0.08] rounded-3xl p-8 max-w-md mx-auto shadow-xl">
            <div className="w-16 h-16 rounded-2xl bg-[#1F1F1F] border border-white/10 mx-auto flex items-center justify-center text-neutral-400 mb-4 shadow-lg">
              <Dumbbell className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold font-brand text-white">No Movements Found</h3>
            <p className="text-xs text-neutral-400 mt-1 mb-5 leading-relaxed">
              No exercises match your current filter combination. Try clearing your search query or reset filter tags.
            </p>
            <button
              onClick={() => {
                setSearchQuery('');
                setSelectedMuscle('ALL');
                setSelectedEquipment('ALL');
                setSelectedMovement('ALL');
              }}
              className="min-h-[44px] px-5 py-2.5 bg-[#E10600] hover:bg-[#C40500] text-white text-xs font-bold uppercase rounded-xl transition-all cursor-pointer shadow-lg shadow-red-950/50 active:scale-95"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {filteredExercises.map((ex) => (
              <div
                key={ex._id}
                onClick={() => openExerciseDetails(ex)}
                className="bg-[#141414] border border-white/[0.08] hover:border-[#E10600]/50 rounded-2xl p-5 flex flex-col justify-between cursor-pointer transition-all hover:scale-[1.01] group shadow-xl active:scale-[0.99]"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h3 className="text-sm sm:text-base font-bold text-white group-hover:text-[#E10600] transition-colors leading-snug">
                      {ex.canonicalName || ex.name}
                    </h3>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#0B0B0B] border border-white/10 text-neutral-400 uppercase shrink-0">
                      {ex.equipmentRequired || ex.equipment}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 mb-3">
                    <span className="text-[11px] font-mono text-[#E10600] font-semibold uppercase">
                      {(ex.movementPattern || 'COMPOUND').replace('_', ' ')}
                    </span>
                    <span className="text-neutral-600">•</span>
                    <span className="text-[11px] text-neutral-400 font-mono">
                      {ex.category}
                    </span>
                  </div>

                  {/* Muscle tags */}
                  <div className="flex flex-wrap gap-1.5 mb-4">
                    {ex.targetMuscleGroups?.slice(0, 3).map((m, idx) => (
                      <span
                        key={idx}
                        className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#0B0B0B] border border-white/5 text-neutral-400"
                      >
                        {m}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between text-xs font-semibold text-neutral-400 group-hover:text-white transition-colors">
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
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3.5 sm:p-6 animate-in fade-in duration-200">
          <div className="bg-[#141414] border border-white/[0.08] rounded-3xl w-full max-w-xl max-h-[88vh] flex flex-col overflow-hidden shadow-2xl">
            {/* Modal Header */}
            <div className="p-5 border-b border-white/[0.08] flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-[#E10600] font-bold">
                  {activeExercise.equipmentRequired || activeExercise.equipment} • {(activeExercise.movementPattern || 'STRENGTH').replace('_', ' ')}
                </span>
                <h2 className="text-lg sm:text-xl font-bold font-brand text-white mt-0.5">
                  {activeExercise.canonicalName || activeExercise.name}
                </h2>
              </div>
              <button
                onClick={() => setActiveExercise(null)}
                aria-label="Close modal"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center text-neutral-400 hover:text-white rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1 text-xs">
              {/* Muscle Anatomy Targets */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-400 mb-2 flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-[#E10600]" />
                  <span>Anatomical Target Roles</span>
                </h4>
                <div className="flex flex-wrap gap-1.5">
                  {activeExercise.targetMuscleGroups?.map((muscle, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded-lg bg-[#0B0B0B] border border-white/10 text-white font-mono text-[11px]"
                    >
                      {muscle}
                    </span>
                  ))}
                </div>
              </div>

              {/* Coaching Cues */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-400 mb-2 flex items-center gap-1.5">
                  <Info className="w-4 h-4 text-emerald-400" />
                  <span>Technique & Form Protocol</span>
                </h4>
                {activeExercise.coachingCues && activeExercise.coachingCues.length > 0 ? (
                  <ul className="space-y-2 bg-[#0B0B0B] border border-white/10 p-4 rounded-2xl">
                    {activeExercise.coachingCues.map((cue, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-neutral-200">
                        <span className="text-[#E10600] font-bold font-mono">0{idx + 1}.</span>
                        <span className="leading-relaxed">{cue}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-neutral-400 italic bg-[#0B0B0B] border border-white/10 p-3.5 rounded-2xl leading-relaxed">
                    Maintain neutral spine, controlled 2-second negative eccentric tempo, and explosive concentric drive through full range of motion.
                  </p>
                )}
              </div>

              {/* Biomechanical Substitutions */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-400 mb-2 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-[#E10600]" />
                  <span>1-to-1 Biomechanical Swaps (Equipment Occupied)</span>
                </h4>
                <div className="space-y-2">
                  {activeExercise.substitutions && activeExercise.substitutions.length > 0 ? (
                    activeExercise.substitutions.map((sub, idx) => {
                      const name = typeof sub === 'string'
                        ? sub
                        : (sub.targetExercise?.canonicalName || sub.targetExercise?.name || sub.name || 'Alternative Movement');
                      const type = typeof sub === 'object' && sub.equivalenceType
                        ? sub.equivalenceType.replaceAll('_', ' ')
                        : 'DIRECT EQUIVALENT';
                      const rationale = typeof sub === 'object' && sub.rationale ? sub.rationale : null;

                      return (
                        <div
                          key={idx}
                          className="p-3 bg-[#0B0B0B] border border-white/10 hover:border-[#E10600]/50 rounded-xl flex flex-col gap-1 text-white font-semibold"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs">{name}</span>
                            <span className="text-[9px] font-mono px-2 py-0.5 rounded bg-[#1F1F1F] text-[#E10600] uppercase font-bold">
                              {type}
                            </span>
                          </div>
                          {rationale && (
                            <p className="text-[11px] text-neutral-400 font-normal leading-relaxed">{rationale}</p>
                          )}
                        </div>
                      );
                    })
                  ) : (
                    <p className="text-neutral-400 italic bg-[#0B0B0B] border border-white/10 p-3.5 rounded-2xl leading-relaxed">
                      Standard anatomical movement. When equipment is occupied, substitute with a corresponding dumbbell or cable equivalent.
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-white/[0.08] bg-[#0E0E0E] flex justify-end">
              <button
                onClick={() => setActiveExercise(null)}
                className="min-h-[44px] px-6 py-2 bg-[#E10600] hover:bg-[#C40500] text-white text-xs font-bold uppercase tracking-wider rounded-xl shadow-lg shadow-red-950/50 cursor-pointer active:scale-95"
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
