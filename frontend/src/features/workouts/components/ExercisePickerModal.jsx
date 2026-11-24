import React, { useState, useEffect, useMemo } from 'react';
import { X, Search, Dumbbell, Plus, Loader2 } from 'lucide-react';
import { exerciseService } from '../../../services/api';
import { matchesExerciseSearch } from '../../../utils/exerciseSearch';

const FALLBACK_EXERCISES = [
  { id: 'ex-bench-press', name: 'Barbell Bench Press', equipment: 'BARBELL', category: 'CHEST', movementPattern: 'PUSH_HORIZONTAL' },
  { id: 'ex-back-squat', name: 'Barbell Back Squat', equipment: 'BARBELL', category: 'LEGS', movementPattern: 'SQUAT' },
  { id: 'ex-deadlift', name: 'Barbell Deadlift', equipment: 'BARBELL', category: 'BACK', movementPattern: 'HINGE' },
  { id: 'ex-overhead-press', name: 'Overhead Press', equipment: 'BARBELL', category: 'SHOULDERS', movementPattern: 'PUSH_VERTICAL' },
  { id: 'ex-barbell-row', name: 'Barbell Bent Over Row', equipment: 'BARBELL', category: 'BACK', movementPattern: 'PULL_HORIZONTAL' },
  { id: 'ex-pull-up', name: 'Pull-Up', equipment: 'BODYWEIGHT', category: 'BACK', movementPattern: 'PULL_VERTICAL' },
  { id: 'ex-dips', name: 'Dips', equipment: 'BODYWEIGHT', category: 'CHEST', movementPattern: 'PUSH_VERTICAL' },
  { id: 'ex-db-incline-bench', name: 'Incline Dumbbell Press', equipment: 'DUMBBELL', category: 'CHEST', movementPattern: 'PUSH_HORIZONTAL' },
  { id: 'ex-db-bicep-curl', name: 'Dumbbell Bicep Curl', equipment: 'DUMBBELL', category: 'ARMS', movementPattern: 'ISOLATION' },
  { id: 'ex-tricep-pushdown', name: 'Cable Tricep Pushdown', equipment: 'CABLE', category: 'ARMS', movementPattern: 'ISOLATION' },
  { id: 'ex-lateral-raise', name: 'Dumbbell Lateral Raise', equipment: 'DUMBBELL', category: 'SHOULDERS', movementPattern: 'ISOLATION' },
  { id: 'ex-leg-press', name: 'Leg Press', equipment: 'MACHINE', category: 'LEGS', movementPattern: 'SQUAT' },
  { id: 'ex-leg-curl', name: 'Lying Leg Curl', equipment: 'MACHINE', category: 'LEGS', movementPattern: 'ISOLATION' },
  { id: 'ex-cable-row', name: 'Seated Cable Row', equipment: 'CABLE', category: 'BACK', movementPattern: 'PULL_HORIZONTAL' },
  { id: 'ex-hanging-leg-raise', name: 'Hanging Leg Raise', equipment: 'BODYWEIGHT', category: 'CORE', movementPattern: 'CORE' },
  { id: 'ex-plank', name: 'Plank', equipment: 'BODYWEIGHT', category: 'CORE', movementPattern: 'CORE' },
];

const CATEGORY_CHIPS = ['ALL', 'CHEST', 'BACK', 'LEGS', 'SHOULDERS', 'ARMS', 'CORE'];
const EQUIPMENT_CHIPS = ['ALL', 'BARBELL', 'DUMBBELL', 'CABLE', 'MACHINE', 'BODYWEIGHT'];

export function ExercisePickerModal({ isOpen, onClose, onSelectExercise }) {
  const [exercises, setExercises] = useState(FALLBACK_EXERCISES);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedEquipment, setSelectedEquipment] = useState('ALL');

  useEffect(() => {
    if (!isOpen) return;
    let isMounted = true;
    async function fetchExercises() {
      setLoading(true);
      try {
        const res = await exerciseService.list({ limit: 200 });
        const list = res?.data?.exercises || res?.exercises || [];
        if (isMounted && Array.isArray(list) && list.length > 0) {
          setExercises(list);
        }
      } catch (err) {
        console.warn('Exercise picker fetch fallback to defaults:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    fetchExercises();
    return () => {
      isMounted = false;
    };
  }, [isOpen]);

  const filteredExercises = useMemo(() => {
    return exercises.filter((ex) => {
      const name = ex.canonicalName || ex.name || '';
      const equip = (ex.equipmentRequired || ex.equipment || '').toUpperCase();
      const category = (ex.category || '').toUpperCase();
      const primaryMuscle = (ex.primaryMuscle || '').toUpperCase();
      const muscles = (ex.targetMuscleGroups || []).join(' ').toUpperCase();

      // Search match
      if (search.trim()) {
        const matchesQuery =
          matchesExerciseSearch(name, search) ||
          name.toLowerCase().includes(search.toLowerCase()) ||
          equip.toLowerCase().includes(search.toLowerCase()) ||
          primaryMuscle.toLowerCase().includes(search.toLowerCase());
        if (!matchesQuery) return false;
      }

      // Category match
      if (selectedCategory !== 'ALL') {
        const inCat = category.includes(selectedCategory) || primaryMuscle.includes(selectedCategory) || muscles.includes(selectedCategory);
        if (!inCat) return false;
      }

      // Equipment match
      if (selectedEquipment !== 'ALL') {
        if (!equip.includes(selectedEquipment)) return false;
      }

      return true;
    });
  }, [exercises, search, selectedCategory, selectedEquipment]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-[#0E0E0E] border border-white/10 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col h-[85vh]">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-white/10 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-red-950/50 border border-red-500/20 flex items-center justify-center text-[#E10600]">
              <Dumbbell className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white uppercase tracking-wider font-brand">
                Exercise Armory
              </h3>
              <p className="text-xs text-neutral-400 font-mono">
                Select movement to add to your session
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg text-neutral-400 hover:text-white hover:bg-white/10 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search & Filter Controls */}
        <div className="p-4 border-b border-white/5 space-y-3 shrink-0 bg-[#121212]">
          <div className="relative">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search exercise, muscle, or equipment..."
              className="w-full h-11 pl-10 pr-8 bg-neutral-950 border border-white/10 rounded-xl text-sm text-white placeholder-neutral-500 focus:border-[#E10600] focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Category Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs font-mono scrollbar-none">
            {CATEGORY_CHIPS.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1 rounded-lg font-bold uppercase transition-all shrink-0 cursor-pointer border ${
                  selectedCategory === cat
                    ? 'bg-[#E10600] border-[#E10600] text-white shadow-md shadow-red-950/40'
                    : 'bg-neutral-900 border-white/5 text-neutral-400 hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Equipment Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-[11px] font-mono scrollbar-none">
            {EQUIPMENT_CHIPS.map((eq) => (
              <button
                key={eq}
                type="button"
                onClick={() => setSelectedEquipment(eq)}
                className={`px-2.5 py-0.5 rounded-md uppercase transition-all shrink-0 cursor-pointer border ${
                  selectedEquipment === eq
                    ? 'bg-neutral-700 border-white/20 text-white'
                    : 'bg-neutral-950 border-white/5 text-neutral-400 hover:text-white'
                }`}
              >
                {eq}
              </button>
            ))}
          </div>
        </div>

        {/* Exercises Scroll List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16 text-neutral-400 gap-2">
              <Loader2 className="w-6 h-6 animate-spin text-[#E10600]" />
              <span className="text-xs font-mono">Loading Exercise Armory...</span>
            </div>
          ) : filteredExercises.length === 0 ? (
            <div className="text-center py-16 text-neutral-400 font-mono text-xs">
              No exercises match your search query.
            </div>
          ) : (
            filteredExercises.map((ex) => {
              const name = ex.canonicalName || ex.name || 'Exercise';
              const equip = ex.equipmentRequired || ex.equipment || 'BARBELL';
              const pattern = ex.movementPattern || 'COMPOUND';
              return (
                <div
                  key={ex._id || ex.id || name}
                  className="bg-[#121212] border border-white/5 hover:border-white/15 rounded-xl p-3 flex items-center justify-between gap-3 transition-colors group"
                >
                  <div className="min-w-0">
                    <h4 className="text-sm font-bold text-white tracking-wide truncate group-hover:text-red-400 transition-colors">
                      {name}
                    </h4>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-neutral-800 text-neutral-300">
                        {equip}
                      </span>
                      <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-neutral-900 border border-white/5 text-neutral-400">
                        {pattern}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={async () => {
                      const exId = String(ex._id || ex.id);
                      let ghost = null;
                      if (/^[a-f\d]{24}$/i.test(exId)) {
                        try {
                          const res = await exerciseService.getLastPerformance(exId);
                          ghost = res?.data || res;
                        } catch (err) {
                          // ignore ghost fetch error
                        }
                      }
                      onSelectExercise(ex, ghost);
                      onClose();
                    }}
                    className="h-9 px-4 rounded-xl bg-neutral-800 hover:bg-[#E10600] text-white font-mono text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

export default ExercisePickerModal;
