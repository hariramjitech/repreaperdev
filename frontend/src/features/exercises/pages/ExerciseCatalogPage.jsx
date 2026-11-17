import React, { useState, useEffect, useMemo } from 'react';
import { exerciseService } from '../../../services/api';
import { DEFAULT_EXERCISES } from '../../../constants/defaultExercises';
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
        const res = await exerciseService.list({ limit: 500 });
        const exList = res?.data?.exercises || res?.exercises || res?.data;
        const sourceList = Array.isArray(exList) && exList.length > 0 ? exList : DEFAULT_EXERCISES;
        setExercises(sourceList.map((exercise) => {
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
        setExercises(DEFAULT_EXERCISES.map((exercise) => ({
          ...exercise,
          name: exercise.canonicalName || exercise.name || 'Exercise',
          equipment: exercise.equipmentRequired || exercise.equipment || '—',
        })));
        setError(err?.response?.data?.message || 'Failed to load exercises.');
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
            Explore 130+ standardized movements across all major patterns with anatomical targets, strict form cues, and instant 1-to-1 biomechanical substitutions when gym equipment is taken.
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
                onClick={() => openExerciseDetails(ex)}
                className="bg-[#1F1F1F] border border-[#333333] hover:border-[#E10600]/60 rounded-2xl p-5 flex flex-col justify-between cursor-pointer transition-all hover:scale-[1.01] group shadow-lg"
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h3 className="text-base font-bold text-white group-hover:text-[#E10600] transition-colors">
                      {ex.canonicalName || ex.name}
                    </h3>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#0B0B0B] border border-[#333333] text-[#A3A3A3] uppercase shrink-0">
                      {ex.equipmentRequired || ex.equipment}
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
                  {activeExercise.equipmentRequired || activeExercise.equipment} • {activeExercise.movementPattern}
                </span>
                <h2 className="text-xl font-bold font-brand text-white mt-0.5">
                  {activeExercise.canonicalName || activeExercise.name}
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
                          className="p-3 bg-[#0B0B0B] border border-[#333333] hover:border-[#E10600]/50 rounded-xl flex flex-col gap-1 text-white font-semibold"
                        >
                          <div className="flex items-center justify-between">
                            <span>{name}</span>
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#1F1F1F] text-[#E10600] uppercase font-bold">
                              {type}
                            </span>
                          </div>
                          {rationale && (
                            <p className="text-[11px] text-[#A3A3A3] font-normal">{rationale}</p>
                          )}
                        </div>
                      );
                    })
                  ) : (
                    <p className="text-[#A3A3A3] italic bg-[#0B0B0B] border border-[#333333] p-3 rounded-xl">
                      Standard anatomical movement. When equipment is occupied, substitute with a corresponding dumbbell or bodyweight equivalent.
                    </p>
                  )}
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
