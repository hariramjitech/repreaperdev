import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useVirtualizer } from '@tanstack/react-virtual';
import { X, Search, Dumbbell, Plus, Loader2, Activity, Sparkles } from 'lucide-react';
import { exerciseService } from '../../../services/api';
import { matchesExerciseSearch } from '../../../utils/exerciseSearch';
import { getTargetMuscleNames } from '../../../utils/exerciseFormatters';
import InteractiveMuscleMap from '../../../components/shared/InteractiveMuscleMap';
import { getMuscleRegionById } from '../../../components/shared/muscleRegions';
import RequestExerciseModal from './RequestExerciseModal';

const CATEGORY_CHIPS = ['ALL', 'CHEST', 'BACK', 'LEGS', 'SHOULDERS', 'ARMS', 'CORE'];
const EQUIPMENT_CHIPS = ['ALL', 'BARBELL', 'DUMBBELL', 'KETTLEBELL', 'CABLE', 'MACHINE', 'BODYWEIGHT'];

export function ExercisePickerModal({ isOpen, onClose, onSelectExercise }) {
  'use no memo';
  const [addedExercises, setAddedExercises] = useState([]);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedEquipment, setSelectedEquipment] = useState('ALL');
  const [showBodyMap, setShowBodyMap] = useState(false);
  const [selectedDiagramMuscle, setSelectedDiagramMuscle] = useState(null);
  const [discovering, setDiscovering] = useState(false);
  const [discoverError, setDiscoverError] = useState('');
  const [isRequestOpen, setIsRequestOpen] = useState(false);
  const listParentRef = useRef(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), search ? 300 : 0);
    return () => clearTimeout(timer);
  }, [search]);

  const activeRegion = selectedDiagramMuscle ? getMuscleRegionById(selectedDiagramMuscle) : null;

  const {
    data: fetchedExercises = [],
    isLoading: loading,
    error: queryError,
  } = useQuery({
    queryKey: [
      'exercise-picker',
      selectedDiagramMuscle || 'ALL',
      selectedCategory,
      selectedEquipment,
    ],
    enabled: isOpen,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const params = { limit: 200 };
      const region = selectedDiagramMuscle ? getMuscleRegionById(selectedDiagramMuscle) : null;
      if (region?.query?.primaryMuscle) {
        params.primaryMuscle = region.query.primaryMuscle;
      } else if (region?.query?.search) {
        params.search = region.query.search;
      } else if (selectedCategory !== 'ALL') {
        params.primaryMuscle = selectedCategory;
      }
      if (selectedEquipment !== 'ALL') {
        params.equipmentRequired =
          selectedEquipment === 'DUMBBELL'
            ? 'DUMBBELLS'
            : selectedEquipment === 'CABLE'
              ? 'CABLES'
              : selectedEquipment === 'MACHINE'
                ? 'MACHINES'
                : selectedEquipment;
      }
      const res = await exerciseService.list(params);
      const list = res?.data?.exercises || res?.exercises || [];
      return Array.isArray(list) ? list : [];
    },
  });

  const fetchError = queryError ? (queryError.message || 'Unable to load exercises.') : '';

  const smartSearchQuery = useQuery({
    queryKey: ['exercise-picker-smart', debouncedSearch],
    enabled: Boolean(isOpen && debouncedSearch.length >= 2),
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const res = await exerciseService.smartSearch(debouncedSearch, 15);
      const list = res?.data?.exercises || res?.exercises || [];
      return Array.isArray(list) ? list : [];
    },
  });

  const exercises = useMemo(() => {
    if (!addedExercises.length) return fetchedExercises;
    const seen = new Set(addedExercises.map((ex) => ex._id || ex.id || ex.canonicalName || ex.name));
    return [...addedExercises, ...fetchedExercises.filter((ex) => !seen.has(ex._id || ex.id || ex.canonicalName || ex.name))];
  }, [addedExercises, fetchedExercises]);

  const { filteredExercises, usingAiMatches } = useMemo(() => {
    const direct = exercises.filter((ex) => {
      const name = ex.canonicalName || ex.name || '';
      const aliases = (ex.aliases || []).join(' ');
      const equip = (ex.equipmentRequired || ex.equipment || '').toUpperCase();
      const category = (ex.category || '').toUpperCase();
      const primaryMuscle = (ex.primaryMuscle || '').toUpperCase();
      const muscles = getTargetMuscleNames(ex).join(' ').toUpperCase();

      if (search.trim()) {
        const q = search.toLowerCase();
        const matchesQuery =
          matchesExerciseSearch(ex, search) ||
          name.toLowerCase().includes(q) ||
          aliases.toLowerCase().includes(q) ||
          equip.toLowerCase().includes(q) ||
          primaryMuscle.toLowerCase().includes(q) ||
          muscles.toLowerCase().includes(q);
        if (!matchesQuery) return false;
      }

      if (selectedCategory !== 'ALL' && !selectedDiagramMuscle) {
        const regions = (ex.anatomicalRegions || []).map((r) => String(r).toUpperCase());
        const inCat =
          regions.includes(selectedCategory) ||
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

    if (!search.trim() || direct.length >= 5) {
      return { filteredExercises: direct, usingAiMatches: false };
    }

    const aiMatches = Array.isArray(smartSearchQuery.data) ? smartSearchQuery.data : [];
    const seen = new Set(direct.map((ex) => String(ex._id || ex.id || ex.canonicalName || ex.name)));
    const mergedExtras = aiMatches.filter((ex) => {
      const key = String(ex._id || ex.id || ex.canonicalName || ex.name);
      if (seen.has(key)) return false;
      if (selectedEquipment !== 'ALL') {
        const equip = (ex.equipmentRequired || ex.equipment || '').toUpperCase();
        if (!equip.includes(selectedEquipment)) return false;
      }
      seen.add(key);
      return true;
    });

    return {
      filteredExercises: [...direct, ...mergedExtras],
      usingAiMatches: direct.length === 0 && mergedExtras.length > 0,
    };
  }, [exercises, search, selectedCategory, selectedEquipment, selectedDiagramMuscle, smartSearchQuery.data]);

  // oxlint-disable-next-line react/incompatible-library
  const virtualizer = useVirtualizer({
    count: filteredExercises.length,
    getScrollElement: () => listParentRef.current,
    estimateSize: () => 84,
    overscan: 8,
  });

  const handleDiscoverAndSelect = async () => {
    const q = search.trim();
    if (q.length < 2 || discovering) return;
    setDiscovering(true);
    setDiscoverError('');
    try {
      const res = await exerciseService.discover(q);
      const saved = res?.data?.exercise || res?.exercise;
      if (!saved) throw new Error('Could not create exercise.');
      setAddedExercises((prev) => [saved, ...prev]);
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
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 rr-modal-backdrop">
      <div className="rr-modal w-full max-w-2xl overflow-hidden flex flex-col h-[92dvh] sm:h-[88vh] rounded-t-2xl sm:rounded-xl">
        <div className="p-4 sm:p-5 border-b border-line flex items-center justify-between shrink-0 gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-surface-2 border border-line flex items-center justify-center text-ink-2">
              <Dumbbell className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-semibold text-ink">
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
              placeholder="Search exercise name or code (e.g. CH-001)..."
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

        {showBodyMap && (
          <div className="shrink-0 px-3 sm:px-4 pt-3 pb-2 border-b border-line max-h-[42dvh] overflow-y-auto">
            <InteractiveMuscleMap
              compact
              selectedMuscleId={selectedDiagramMuscle}
              onSelectMuscle={(id) => {
                setSelectedDiagramMuscle(id);
                setSelectedCategory('ALL');
              }}
            />
          </div>
        )}

        {activeRegion && (
          <div className="px-4 py-2 border-b border-line bg-[var(--accent-soft)] flex items-center justify-between gap-2 text-xs shrink-0">
            <span className="text-ink font-medium truncate">
              Body map filter: <strong className="text-brand-ink">{activeRegion.label}</strong> ({filteredExercises.length})
            </span>
            <button
              type="button"
              onClick={() => setSelectedDiagramMuscle(null)}
              className="px-2 py-0.5 rounded bg-surface border border-line text-ink-2 hover:text-ink font-medium cursor-pointer shrink-0"
            >
              Clear
            </button>
          </div>
        )}

        {usingAiMatches && filteredExercises.length > 0 && (
          <div className="px-4 py-2 border-b border-line bg-[var(--accent-soft)] flex items-center gap-2 text-xs text-brand-ink shrink-0">
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>Showing closest related exercises from database (AI matched)</span>
          </div>
        )}

        <div ref={listParentRef} className="flex-1 overflow-y-auto p-3 sm:p-4">
          {loading || (smartSearchQuery.isFetching && filteredExercises.length === 0) ? (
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
              <div className="flex flex-wrap items-center justify-center gap-2">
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
                <button
                  type="button"
                  onClick={() => setIsRequestOpen(true)}
                  className="min-h-[40px] px-4 py-2 rounded-lg bg-surface-2 hover:bg-surface-3 border border-line text-ink text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4 text-brand" />
                  <span>Request with Machine Photo (AI)</span>
                </button>
              </div>
              {discoverError && <p className="text-xs text-brand-ink">{discoverError}</p>}
            </div>
          ) : (
            <div
              className="relative w-full"
              style={{ height: `${virtualizer.getTotalSize()}px` }}
            >
              {virtualizer.getVirtualItems().map((virtualRow) => {
                const ex = filteredExercises[virtualRow.index];
                if (!ex) return null;
                const name = ex.canonicalName || ex.name;
                const equip = ex.equipmentRequired || ex.equipment || 'BARBELL';
                const muscle = ex.primaryMuscle || ex.category || 'STRENGTH';

                return (
                  <div
                    key={ex._id || ex.id || `${name}-${virtualRow.index}`}
                    data-index={virtualRow.index}
                    ref={virtualizer.measureElement}
                    className="absolute top-0 left-0 w-full pb-1.5"
                    style={{ transform: `translateY(${virtualRow.start}px)` }}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelectExercise(ex);
                        onClose();
                      }}
                      className="w-full p-3.5 rounded-lg bg-surface-2 hover:bg-surface-3 border border-line hover:border-line-strong flex items-center justify-between gap-3 text-left transition-colors cursor-pointer group"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        {ex.imageDemoUrl ? (
                          <img
                            src={ex.imageDemoUrl}
                            alt=""
                            loading="lazy"
                            className="w-11 h-11 rounded-lg object-cover border border-line bg-surface shrink-0"
                            onError={(e) => { e.currentTarget.style.display = 'none'; }}
                          />
                        ) : (
                          <div className="w-11 h-11 rounded-lg border border-line bg-surface flex items-center justify-center text-muted shrink-0">
                            <Dumbbell className="w-4 h-4" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 min-w-0">
                            {ex.exerciseCode && (
                              <span className="px-1.5 py-0.5 rounded bg-surface border border-line text-[10px] font-mono text-muted shrink-0">
                                {ex.exerciseCode}
                              </span>
                            )}
                            <span className="text-sm font-semibold text-ink group-hover:text-brand transition-colors truncate">
                              {name}
                            </span>
                          </div>
                          {ex.aiReason ? (
                            <div className="text-xs text-brand-ink truncate">
                              {ex.aiReason}
                            </div>
                          ) : Array.isArray(ex.aliases) && ex.aliases.length > 0 ? (
                            <div className="text-xs text-muted truncate">
                              Also: {ex.aliases.slice(0, 2).join(', ')}
                            </div>
                          ) : null}
                          <div className="flex items-center gap-2 text-xs font-mono text-ink-2 mt-0.5">
                            <span className="uppercase truncate">{muscle}</span>
                            <span>·</span>
                            <span className="uppercase text-muted shrink-0">{equip.replaceAll('_', ' ')}</span>
                            {ex.laterality === 'UNILATERAL' && (
                              <>
                                <span>·</span>
                                <span className="text-brand-ink font-semibold shrink-0">1-Side</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="w-8 h-8 rounded-lg bg-surface border border-line group-hover:border-brand group-hover:bg-brand flex items-center justify-center text-muted group-hover:text-white transition-colors shrink-0">
                        <Plus className="w-4 h-4" />
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="px-4 py-2.5 border-t border-line bg-surface-2/60 flex items-center justify-between gap-2 text-xs">
          <span className="text-muted">Can&apos;t find a gym machine or exercise?</span>
          <button
            type="button"
            onClick={() => setIsRequestOpen(true)}
            className="text-brand-ink hover:underline font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Request Exercise</span>
          </button>
        </div>
      </div>

      {isRequestOpen && (
        <RequestExerciseModal
          isOpen={isRequestOpen}
          initialName={search.trim()}
          onClose={() => setIsRequestOpen(false)}
        />
      )}
    </div>
  );
}

export default ExercisePickerModal;
