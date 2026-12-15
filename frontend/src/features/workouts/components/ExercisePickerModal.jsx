import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useVirtualizer } from '@tanstack/react-virtual';
import { X, Search, Dumbbell, Plus, Loader2, Activity, Sparkles } from 'lucide-react';
import { exerciseService } from '../../../services/api';
import { queryClient } from '../../../lib/queryClient';
import { queryKeys } from '../../../lib/queryKeys';
import { useExerciseMetadata } from '../../exercises/hooks/useExerciseMetadata';
import { getExerciseMetadata } from '../../../utils/exerciseFormatters';
import { withAllOption } from '../../../utils/exerciseMetadata';
import {
  buildExercisePickerListParams,
  filterPickerExercises,
} from '../utils/exercisePickerFilter';
import InteractiveMuscleMap from '../../../components/shared/InteractiveMuscleMap';
import { getMuscleRegionById } from '../../../components/shared/muscleRegions';
import RequestExerciseModal from './RequestExerciseModal';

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

  const {
    primaryMuscleRegions,
    equipmentTypes,
    isLoading: metadataLoading,
  } = useExerciseMetadata({ enabled: isOpen });

  const categoryOptions = useMemo(
    () => withAllOption(primaryMuscleRegions, 'All'),
    [primaryMuscleRegions]
  );

  const equipmentOptions = useMemo(
    () => withAllOption(equipmentTypes, 'All Gear', { useShortLabel: true }),
    [equipmentTypes]
  );

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), search ? 300 : 0);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (!isOpen || isRequestOpen) return undefined;
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, isRequestOpen, onClose]);

  const activeRegion = selectedDiagramMuscle ? getMuscleRegionById(selectedDiagramMuscle) : null;

  const {
    data: fetchedExercises = [],
    isLoading: loading,
    isFetching: fetchingList,
    error: queryError,
  } = useQuery({
    queryKey: [
      'exercise-picker',
      debouncedSearch,
      selectedDiagramMuscle || 'ALL',
      selectedCategory,
      selectedEquipment,
    ],
    enabled: isOpen,
    staleTime: 5 * 60 * 1000,
    placeholderData: (previousData) => previousData,
    queryFn: async () => {
      const params = buildExercisePickerListParams({
        debouncedSearch,
        selectedDiagramMuscle,
        selectedCategory,
        selectedEquipment,
      });
      const res = await exerciseService.list(params);
      const list = res?.data?.exercises || res?.exercises || [];
      return Array.isArray(list) ? list : [];
    },
  });

  const fetchError = queryError ? (queryError.message || 'Unable to load exercises.') : '';

  const smartSearchQuery = useQuery({
    queryKey: ['exercise-picker-smart', debouncedSearch, selectedDiagramMuscle || 'ALL', selectedCategory, selectedEquipment],
    enabled: Boolean(isOpen && debouncedSearch.length >= 2),
    staleTime: 5 * 60 * 1000,
    queryFn: async () => {
      const pickerParams = buildExercisePickerListParams({
        debouncedSearch,
        selectedDiagramMuscle,
        selectedCategory,
        selectedEquipment,
      });
      const res = await exerciseService.smartSearch(debouncedSearch, 15, {
        primaryMuscle: pickerParams.primaryMuscle,
        equipmentRequired: pickerParams.equipmentRequired,
      });
      const list = res?.data?.exercises || res?.exercises || [];
      return Array.isArray(list) ? list : [];
    },
  });

  const exercises = useMemo(() => {
    if (!addedExercises.length) return fetchedExercises;
    const seen = new Set(addedExercises.map((ex) => ex._id || ex.id || ex.canonicalName || ex.name));
    return [...addedExercises, ...fetchedExercises.filter((ex) => !seen.has(ex._id || ex.id || ex.canonicalName || ex.name))];
  }, [addedExercises, fetchedExercises]);

  const { filteredExercises, usingAiMatches } = useMemo(
    () =>
      filterPickerExercises({
        exercises,
        search,
        selectedCategory,
        selectedEquipment,
        selectedDiagramMuscle,
        smartMatches: smartSearchQuery.data,
      }),
    [exercises, search, selectedCategory, selectedEquipment, selectedDiagramMuscle, smartSearchQuery.data]
  );

  // oxlint-disable-next-line react/incompatible-library
  const virtualizer = useVirtualizer({
    count: filteredExercises.length,
    getScrollElement: () => listParentRef.current,
    estimateSize: () => 84,
    overscan: 8,
  });

  useEffect(() => {
    if (listParentRef.current) {
      listParentRef.current.scrollTop = 0;
    }
  }, [debouncedSearch, selectedCategory, selectedEquipment, selectedDiagramMuscle]);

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
      queryClient.invalidateQueries({ queryKey: queryKeys.exercises.all });
      queryClient.invalidateQueries({ queryKey: ['exercise-picker'] });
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
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 rr-modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="exercise-picker-title"
        className="rr-modal w-full max-w-2xl overflow-hidden flex flex-col h-[92dvh] sm:h-[88vh] rounded-t-2xl sm:rounded-xl"
      >
        <div className="p-4 sm:p-5 border-b border-line flex items-center justify-between shrink-0 gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-surface-2 border border-line flex items-center justify-center text-ink-2">
              <Dumbbell className="w-4 h-4" />
            </div>
            <div>
              <h3 id="exercise-picker-title" className="text-base sm:text-lg font-semibold text-ink">
                Add exercise
              </h3>
              <p className="text-xs text-muted">
                Search by name, code, or muscle group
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
              aria-label="Close exercise picker"
              className="w-9 h-9 flex items-center justify-center rounded-lg text-muted hover:text-ink hover:bg-surface-2 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-4 border-b border-line space-y-2.5 bg-surface-2 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setDiscoverError('');
              }}
              placeholder="Search exercise name or code (e.g. CH-001)..."
              autoFocus
              className="w-full min-h-[42px] bg-input border border-line-strong rounded-lg pl-10 pr-10 text-sm text-ink placeholder:text-muted focus:outline-none focus:border-brand"
            />
            {search && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setDiscoverError('');
                }}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-ink p-1 rounded-md hover:bg-surface-2 transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
            {categoryOptions.map((cat) => (
              <button
                key={cat.value}
                type="button"
                onClick={() => {
                  setSelectedCategory(cat.value);
                  setSelectedDiagramMuscle(null);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-medium shrink-0 transition-colors cursor-pointer ${
                  selectedCategory === cat.value && !selectedDiagramMuscle
                    ? 'bg-brand text-white'
                    : 'bg-surface border border-line text-ink-2 hover:text-ink'
                }`}
              >
                {cat.label}
              </button>
            ))}
            {metadataLoading && categoryOptions.length <= 1 && (
              <span className="h-7 w-20 skeleton rounded-md shrink-0" aria-hidden="true" />
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
            {equipmentOptions.map((eq) => (
              <button
                key={eq.value}
                type="button"
                onClick={() => setSelectedEquipment(eq.value)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium shrink-0 transition-colors cursor-pointer ${
                  selectedEquipment === eq.value
                    ? 'bg-surface-3 text-ink border border-line-strong font-semibold'
                    : 'bg-transparent text-muted hover:text-ink border border-transparent'
                }`}
              >
                {eq.label}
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
            <span>Showing closest related exercises from catalog</span>
          </div>
        )}

        <div ref={listParentRef} className="flex-1 overflow-y-auto p-3 sm:p-4">
          {loading || ((fetchingList || smartSearchQuery.isFetching) && filteredExercises.length === 0) ? (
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
                  <span>Request missing exercise</span>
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
                const meta = getExerciseMetadata(ex);
                const muscle = ex.primaryMuscle || ex.category || 'STRENGTH';
                const extraTags = [meta.exerciseType, meta.mechanics, meta.force].filter(Boolean);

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
                          <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-xs font-mono text-ink-2 mt-0.5">
                            <span className="uppercase truncate">{muscle}</span>
                            <span>·</span>
                            <span className="uppercase text-muted shrink-0">{meta.equipment}</span>
                            {ex.laterality === 'UNILATERAL' && (
                              <>
                                <span>·</span>
                                <span className="text-brand-ink font-semibold shrink-0">1-Side</span>
                              </>
                            )}
                            {extraTags.map((tag, tagIdx) => (
                              <span
                                key={`${tag}-${tagIdx}`}
                                className="text-[10px] font-sans px-1.5 py-0.2 rounded bg-surface border border-line text-muted"
                              >
                                {tag}
                              </span>
                            ))}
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
