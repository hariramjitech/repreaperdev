import React, { useState, useEffect, useMemo } from 'react';
import { X, Search, Dumbbell, Plus, Loader2, Activity, Sparkles } from 'lucide-react';
import { exerciseService } from '../../../services/api';
import { matchesExerciseSearch } from '../../../utils/exerciseSearch';
import InteractiveMuscleMap, { getMuscleRegionById } from '../../../components/shared/InteractiveMuscleMap';

const CATEGORY_CHIPS = ['ALL', 'CHEST', 'BACK', 'LEGS', 'SHOULDERS', 'ARMS', 'CORE'];
const EQUIPMENT_CHIPS = ['ALL', 'BARBELL', 'DUMBBELL', 'CABLE', 'MACHINE', 'BODYWEIGHT'];

export function ExercisePickerModal({ isOpen, onClose, onSelectExercise }) {
  const [exercises, setExercises] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState('');
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedEquipment, setSelectedEquipment] = useState('ALL');
  const [showBodyMap, setShowBodyMap] = useState(false);
  const [selectedDiagramMuscle, setSelectedDiagramMuscle] = useState(null);
  const [discovering, setDiscovering] = useState(false);
  const [discoverError, setDiscoverError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    let isMounted = true;
    async function fetchExercises() {
      setLoading(true);
      setFetchError('');
      try {
        const params = { limit: 200 };
        const region = selectedDiagramMuscle ? getMuscleRegionById(selectedDiagramMuscle) : null;
        if (region?.query?.search) {
          params.search = region.query.search;
        }
        const res = await exerciseService.list(params);
        const list = res?.data?.exercises || res?.exercises || [];
        if (isMounted) {
          setExercises(Array.isArray(list) ? list : []);
        }
      } catch (err) {
        if (isMounted) {
          setExercises([]);
          setFetchError(err?.message || 'Unable to load exercises from server.');
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    fetchExercises();
    return () => {
      isMounted = false;
    };
  }, [isOpen, selectedDiagramMuscle]);

  const filteredExercises = useMemo(() => {
    return exercises.filter((ex) => {
      const name = ex.canonicalName || ex.name || '';
      const aliases = (ex.aliases || []).join(' ');
      const equip = (ex.equipmentRequired || ex.equipment || '').toUpperCase();
      const category = (ex.category || '').toUpperCase();
      const primaryMuscle = (ex.primaryMuscle || '').toUpperCase();
      const muscles = (ex.targetMuscleGroups || []).join(' ').toUpperCase();

      if (search.trim()) {
        const q = search.toLowerCase();
        const matchesQuery =
          matchesExerciseSearch(name, search) ||
          name.toLowerCase().includes(q) ||
          aliases.toLowerCase().includes(q) ||
          equip.toLowerCase().includes(q) ||
          primaryMuscle.toLowerCase().includes(q);
        if (!matchesQuery) return false;
      }

      if (selectedCategory !== 'ALL' && !selectedDiagramMuscle) {
        const inCat =
          category.includes(selectedCategory) ||
          primaryMuscle.includes(selectedCategory) ||
          muscles.includes(selectedCategory);
        if (!inCat) return false;
      }

      if (selectedEquipment !== 'ALL') {
        if (!equip.includes(selectedEquipment)) return false;
      }

      return true;
    });
  }, [exercises, search, selectedCategory, selectedEquipment, selectedDiagramMuscle]);

  const handleDiscoverAndSelect = async () => {
    const q = search.trim();
    if (q.length < 2 || discovering) return;
    setDiscovering(true);
    setDiscoverError('');
    try {
      const res = await exerciseService.discover(q);
      const saved = res?.data?.exercise || res?.exercise;
      if (!saved) throw new Error('Could not generate exercise.');
      setExercises((prev) => [saved, ...prev]);
      onSelectExercise(saved);
      onClose();
    } catch (err) {
      setDiscoverError(err?.response?.data?.message || err?.message || 'AI lookup failed.');
    } finally {
      setDiscovering(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-gradient-to-b from-[#17171C] to-[#101013] border border-[#2B2B33] rounded-[14px] w-full max-w-2xl overflow-hidden shadow-2xl flex flex-col h-[88vh]">
        <div className="h-[2px] w-full bg-gradient-to-r from-[#E10600] via-[#FF4D47] to-transparent shrink-0" />
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-[#24242A] flex items-center justify-between shrink-0 gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-[9px] bg-[#E10600]/15 border border-[#E10600]/30 flex items-center justify-center text-[#E10600]">
              <Dumbbell className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-brand font-bold text-white uppercase tracking-wide">
                Add Exercise
              </h3>
              <p className="text-xs text-neutral-400">
                Tap a body part or search live movements
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowBodyMap((v) => !v)}
              className={`min-h-[38px] px-3 py-1.5 rounded-[8px] text-xs font-semibold flex items-center gap-1.5 border transition-colors cursor-pointer ${
                showBodyMap
                  ? 'bg-[#E10600] text-white border-[#FF4D47]/40'
                  : 'bg-[#0C0C0E] text-neutral-300 border-[#28282E] hover:text-white'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              <span>{showBodyMap ? 'Hide Map' : 'Body Map'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-10 h-10 flex items-center justify-center rounded-[9px] text-neutral-400 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="p-4 border-b border-[#222228] space-y-3 bg-[#121216] shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setDiscoverError('');
              }}
              placeholder="Search exercise or common name..."
              autoFocus
              className="w-full min-h-[44px] bg-[#0B0B0D] border border-[#28282E] rounded-[9px] pl-10 pr-4 text-sm text-white placeholder-neutral-500 focus:outline-none focus:border-[#E10600]"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {CATEGORY_CHIPS.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat);
                  setSelectedDiagramMuscle(null);
                }}
                className={`px-3 py-1.5 rounded-[6px] text-[11px] font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
                  selectedCategory === cat && !selectedDiagramMuscle
                    ? 'bg-[#E10600] text-white'
                    : 'bg-[#0B0B0D] border border-[#26262C] text-neutral-400 hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {EQUIPMENT_CHIPS.map((eq) => (
              <button
                key={eq}
                type="button"
                onClick={() => setSelectedEquipment(eq)}
                className={`px-2.5 py-1 rounded-[5px] text-[10px] font-mono uppercase tracking-wider transition-colors cursor-pointer ${
                  selectedEquipment === eq
                    ? 'bg-white/15 text-white border border-white/25'
                    : 'bg-transparent text-neutral-500 hover:text-neutral-300 border border-transparent'
                }`}
              >
                {eq}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-3">
          {showBodyMap && (
            <InteractiveMuscleMap
              compact
              selectedMuscleId={selectedDiagramMuscle}
              onSelectMuscle={(id) => {
                setSelectedDiagramMuscle(id);
                setSelectedCategory('ALL');
              }}
            />
          )}

          {loading ? (
            <div className="flex flex-col items-center justify-center py-12 text-neutral-400 gap-2">
              <Loader2 className="w-6 h-6 animate-spin text-[#E10600]" />
              <span className="text-xs font-mono uppercase tracking-wider">Loading exercises...</span>
            </div>
          ) : fetchError ? (
            <div className="text-center py-12 text-red-300 text-sm">
              {fetchError}
            </div>
          ) : filteredExercises.length === 0 ? (
            <div className="text-center py-10 space-y-3">
              <p className="text-neutral-400 text-sm">
                {search.trim().length >= 2
                  ? `"${search.trim()}" wasn't found in the library.`
                  : 'No exercises match your search.'}
              </p>
              {search.trim().length >= 2 && (
                <button
                  type="button"
                  disabled={discovering}
                  onClick={handleDiscoverAndSelect}
                  className="min-h-[42px] px-4 py-2 rounded-[9px] bg-[#E10600] hover:bg-[#C90500] text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {discovering ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  <span>{discovering ? 'Adding to database...' : `Add "${search.trim()}" with Gemini AI & Use`}</span>
                </button>
              )}
              {discoverError && <p className="text-xs text-red-400">{discoverError}</p>}
            </div>
          ) : (
            <div className="space-y-1.5">
              {filteredExercises.map((ex) => {
                const name = ex.canonicalName || ex.name;
                const equip = ex.equipmentRequired || ex.equipment || 'BARBELL';
                const muscle = ex.primaryMuscle || ex.category || 'STRENGTH';

                return (
                  <button
                    key={ex._id || ex.id || name}
                    type="button"
                    onClick={() => {
                      onSelectExercise(ex);
                      onClose();
                    }}
                    className="w-full p-3.5 rounded-[10px] bg-[#141418] hover:bg-[#1E1E24] border border-[#24242A] hover:border-[#E10600]/45 flex items-center justify-between gap-3 text-left transition-all cursor-pointer group"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-white group-hover:text-[#FF4D47] transition-colors truncate">
                        {name}
                      </div>
                      {Array.isArray(ex.aliases) && ex.aliases.length > 0 && (
                        <div className="text-[11px] text-neutral-400 truncate">
                          Also: {ex.aliases.slice(0, 2).join(', ')}
                        </div>
                      )}
                      <div className="flex items-center gap-2 text-[11px] font-mono text-neutral-400 mt-0.5">
                        <span className="uppercase">{muscle}</span>
                        <span>•</span>
                        <span className="uppercase text-neutral-500">{equip.replaceAll('_', ' ')}</span>
                      </div>
                    </div>

                    <div className="w-8 h-8 rounded-[7px] bg-[#0B0B0D] border border-[#28282E] group-hover:border-[#E10600] group-hover:bg-[#E10600] flex items-center justify-center text-neutral-400 group-hover:text-white transition-all shrink-0">
                      <Plus className="w-4 h-4" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ExercisePickerModal;
