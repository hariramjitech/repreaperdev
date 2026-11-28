import React, { useState, useEffect, useMemo } from 'react';
import { X, Search, Dumbbell, Plus, Loader2, Activity } from 'lucide-react';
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
          setFetchError(err?.message || 'Unable to load exercises.');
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
      if (!saved) throw new Error('Could not create exercise.');
      setExercises((prev) => [saved, ...prev]);
      onSelectExercise(saved);
      onClose();
    } catch (err) {
      setDiscoverError(err?.response?.data?.message || err?.message || 'Could not add exercise.');
    } finally {
      setDiscovering(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 rr-modal-backdrop">
      <div className="rr-modal w-full max-w-2xl overflow-hidden flex flex-col h-[88vh]">
        <div className="p-4 sm:p-5 border-b border-line flex items-center justify-between shrink-0 gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg rr-alert-danger flex items-center justify-center">
              <Dumbbell className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-brand font-bold text-ink">
                Add exercise
              </h3>
              <p className="text-xs text-muted">
                Search or filter by muscle group
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowBodyMap((v) => !v)}
              className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 border transition-colors cursor-pointer ${
                showBodyMap
                  ? 'bg-brand text-white border-brand'
                  : 'bg-surface-2 text-ink-2 border-line hover:text-ink'
              }`}
            >
              <Activity className="w-3.5 h-3.5" />
              <span>{showBodyMap ? 'Hide map' : 'Body map'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 flex items-center justify-center rounded-lg text-muted hover:text-ink hover:bg-surface-2 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-4 border-b border-line space-y-3 bg-surface-2 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setDiscoverError('');
              }}
              placeholder="Search exercise name..."
              autoFocus
              className="w-full min-h-[42px] bg-input border border-line-strong rounded-lg pl-10 pr-4 text-sm text-ink placeholder:text-muted focus:outline-none focus:border-brand"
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
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  selectedCategory === cat && !selectedDiagramMuscle
                    ? 'bg-brand text-white'
                    : 'bg-surface border border-line text-ink-2 hover:text-ink'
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
                className={`px-2.5 py-1 rounded text-xs font-mono transition-colors cursor-pointer ${
                  selectedEquipment === eq
                    ? 'bg-surface-3 text-ink border border-line-strong font-semibold'
                    : 'bg-transparent text-muted hover:text-ink border border-transparent'
                }`}
              >
                {eq}
              </button>
            ))}
          </div>
        </div>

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
            <div className="flex flex-col items-center justify-center py-12 text-muted gap-2">
              <Loader2 className="w-6 h-6 animate-spin text-brand" />
              <span className="text-xs">Loading exercises...</span>
            </div>
          ) : fetchError ? (
            <div className="text-center py-12 text-brand-ink text-sm">
              {fetchError}
            </div>
          ) : filteredExercises.length === 0 ? (
            <div className="text-center py-10 space-y-3">
              <p className="text-ink-2 text-sm">
                {search.trim().length >= 2
                  ? `"${search.trim()}" wasn't found in the library.`
                  : 'No exercises match your search.'}
              </p>
              {search.trim().length >= 2 && (
                <button
                  type="button"
                  disabled={discovering}
                  onClick={handleDiscoverAndSelect}
                  className="min-h-[40px] px-4 py-2 rounded-lg bg-brand hover:bg-brand-hover text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {discovering ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                  <span>{discovering ? 'Adding...' : `Add "${search.trim()}" and use`}</span>
                </button>
              )}
              {discoverError && <p className="text-xs text-brand-ink">{discoverError}</p>}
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
                    className="w-full p-3.5 rounded-lg bg-surface-2 hover:bg-surface-3 border border-line hover:border-line-strong flex items-center justify-between gap-3 text-left transition-colors cursor-pointer group"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-ink group-hover:text-brand transition-colors truncate">
                        {name}
                      </div>
                      {Array.isArray(ex.aliases) && ex.aliases.length > 0 && (
                        <div className="text-xs text-muted truncate">
                          Also: {ex.aliases.slice(0, 2).join(', ')}
                        </div>
                      )}
                      <div className="flex items-center gap-2 text-xs font-mono text-ink-2 mt-0.5">
                        <span className="uppercase">{muscle}</span>
                        <span>·</span>
                        <span className="uppercase text-muted">{equip.replaceAll('_', ' ')}</span>
                      </div>
                    </div>

                    <div className="w-8 h-8 rounded-lg bg-surface border border-line group-hover:border-brand group-hover:bg-brand flex items-center justify-center text-muted group-hover:text-white transition-colors shrink-0">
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
