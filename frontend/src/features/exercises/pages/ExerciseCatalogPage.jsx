import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { exerciseService, workoutService } from '../../../services/api';
import { queryClient } from '../../../lib/queryClient';
import { queryKeys } from '../../../lib/queryKeys';
import { PageHeader, Button } from '../../../components/ui';
import InteractiveMuscleMap from '../../../components/shared/InteractiveMuscleMap';
import { getMuscleRegionById } from '../../../components/shared/muscleRegions';
import {
  getTargetMuscleNames,
  normalizeTargetMuscleGroups,
} from '../../../utils/exerciseFormatters';
import { resolveMetadataLabel, withAllOption } from '../../../utils/exerciseMetadata';
import { useExerciseMetadata } from '../hooks/useExerciseMetadata';
import ExerciseFilterBar from '../components/ExerciseFilterBar';
import ExerciseCardGrid from '../components/ExerciseCardGrid';
import ExerciseDetailModal from '../components/ExerciseDetailModal';
import AddToRoutineModal from '../components/AddToRoutineModal';
import RequestExerciseModal from '../../workouts/components/RequestExerciseModal';
import {
  AlertCircle,
  Info,
  Play,
  ChevronDown,
  ChevronUp,
  Sparkles,
  X,
} from 'lucide-react';

function formatLoadedExercise(exercise) {
  const normalizedMuscles = normalizeTargetMuscleGroups(exercise);
  const muscleGroups = getTargetMuscleNames(exercise);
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
    targetMuscleGroups: normalizedMuscles,
  };
}

export const ExerciseCatalogPage = () => {
  const navigate = useNavigate();
  const [exercises, setExercises] = useState([]);
  const [catalogTotal, setCatalogTotal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const {
    isLoading: metadataLoading,
    isError: metadataError,
    equipmentTypes,
    skillLevels,
    movementPatterns,
    exerciseTypes,
    mechanicsTypes,
    forceTypes,
    primaryMuscleRegions,
  } = useExerciseMetadata();

  const equipmentOptions = useMemo(
    () => withAllOption(equipmentTypes, 'All Gear', { useShortLabel: true }),
    [equipmentTypes]
  );
  const skillOptions = useMemo(
    () => withAllOption(skillLevels, 'All Levels'),
    [skillLevels]
  );
  const regionOptions = useMemo(
    () => withAllOption(primaryMuscleRegions, 'All Regions'),
    [primaryMuscleRegions]
  );
  const movementOptions = useMemo(
    () => withAllOption(movementPatterns, 'All Patterns', { useShortLabel: true }),
    [movementPatterns]
  );
  const exerciseTypeOptions = useMemo(
    () => withAllOption(exerciseTypes, 'All Types'),
    [exerciseTypes]
  );
  const mechanicsOptions = useMemo(
    () => withAllOption(mechanicsTypes, 'All Mechanics'),
    [mechanicsTypes]
  );
  const forceOptions = useMemo(
    () => withAllOption(forceTypes, 'All Forces'),
    [forceTypes]
  );

  // Interactive Body Map state
  const [showBodyMap, setShowBodyMap] = useState(true);
  const [selectedDiagramMuscle, setSelectedDiagramMuscle] = useState(null);

  // Filters state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMuscle, setSelectedMuscle] = useState('ALL');
  const [selectedEquipment, setSelectedEquipment] = useState('ALL');
  const [selectedMovement, setSelectedMovement] = useState('ALL');
  const [selectedSkillLevel, setSelectedSkillLevel] = useState('ALL');
  const [selectedExerciseType, setSelectedExerciseType] = useState('ALL');
  const [selectedMechanics, setSelectedMechanics] = useState('ALL');
  const [selectedForce, setSelectedForce] = useState('ALL');
  const [showMoreFilters, setShowMoreFilters] = useState(false);

  // Exercise Discovery state
  const [discovering, setDiscovering] = useState(false);
  const [discoverMessage, setDiscoverMessage] = useState(null);

  // Selected exercise for detail/substitution modal & Add-to-Routine / Request modal
  const [activeExercise, setActiveExercise] = useState(null);
  const [routineModalExercise, setRoutineModalExercise] = useState(null);
  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false);
  const [requestInitialTab, setRequestInitialTab] = useState('SUBMIT');
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState(null);
  const [startingSession, setStartingSession] = useState(false);
  const detailRequestRef = useRef(0);

  // Pagination state
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [usingAiMatches, setUsingAiMatches] = useState(false);
  const [aiSearchMode, setAiSearchMode] = useState(false);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  const handleDiagramMuscleSelect = (muscleId) => {
    setSelectedDiagramMuscle(muscleId);
    setSelectedMuscle('ALL');
    setPage(1);
  };

  const handleMuscleChange = (val) => {
    setSelectedMuscle(val);
    setSelectedDiagramMuscle(null);
    setPage(1);
  };
  const handleEquipmentChange = (val) => { setSelectedEquipment(val); setPage(1); };
  const handleMovementChange = (val) => { setSelectedMovement(val); setPage(1); };
  const handleSkillLevelChange = (val) => { setSelectedSkillLevel(val); setPage(1); };
  const handleExerciseTypeChange = (val) => { setSelectedExerciseType(val); setPage(1); };
  const handleMechanicsChange = (val) => { setSelectedMechanics(val); setPage(1); };
  const handleForceChange = (val) => { setSelectedForce(val); setPage(1); };

  // Server-side paginated & relevance-ranked search
  useEffect(() => {
    let isCurrent = true;
    async function fetchExercises() {
      try {
        setLoading(true);
        setError(null);

        const params = {
          limit: 24,
          page,
        };

        const diagramRegion = selectedDiagramMuscle ? getMuscleRegionById(selectedDiagramMuscle) : null;
        if (debouncedSearch) {
          params.search = debouncedSearch;
        } else if (diagramRegion?.query?.search) {
          params.search = diagramRegion.query.search;
        }

        if (selectedMuscle !== 'ALL') {
          params.primaryMuscle = selectedMuscle;
        } else if (diagramRegion?.query?.primaryMuscle) {
          params.primaryMuscle = diagramRegion.query.primaryMuscle;
        }

        if (selectedEquipment !== 'ALL') params.equipmentRequired = selectedEquipment;
        if (selectedMovement !== 'ALL') params.movementPattern = selectedMovement;
        if (selectedSkillLevel !== 'ALL') params.skillLevel = selectedSkillLevel;
        if (selectedExerciseType !== 'ALL') params.exerciseType = selectedExerciseType;
        if (selectedMechanics !== 'ALL') params.mechanics = selectedMechanics;
        if (selectedForce !== 'ALL') params.force = selectedForce;

        const smartFilters = {
          ...(params.primaryMuscle ? { primaryMuscle: params.primaryMuscle } : {}),
          ...(params.equipmentRequired ? { equipmentRequired: params.equipmentRequired } : {}),
          ...(params.movementPattern ? { movementPattern: params.movementPattern } : {}),
          ...(params.skillLevel ? { skillLevel: params.skillLevel } : {}),
          ...(params.exerciseType ? { exerciseType: params.exerciseType } : {}),
          ...(params.mechanics ? { mechanics: params.mechanics } : {}),
          ...(params.force ? { force: params.force } : {}),
        };

        if (aiSearchMode && debouncedSearch.length >= 2) {
          const smartRes = await exerciseService.smartSearch(debouncedSearch, 24, smartFilters);
          const smartList = smartRes?.data?.exercises || smartRes?.exercises || [];
          if (!isCurrent) return;
          const formattedSmart = (Array.isArray(smartList) ? smartList : []).map(formatLoadedExercise);
          setUsingAiMatches(true);
          setCatalogTotal(formattedSmart.length);
          setHasMore(false);
          setExercises(formattedSmart);
          return;
        }

        const res = await exerciseService.list(params);
        const payload = res?.data || res;
        if (!Array.isArray(payload?.exercises)) {
          throw new Error('The server returned an invalid exercise catalogue.');
        }

        const rawExercises = payload.exercises;
        const total = payload.pagination?.total ?? rawExercises.length;
        const more = Boolean(payload.pagination?.hasMore);

        if (!isCurrent) return;

        let formatted = rawExercises.map(formatLoadedExercise);
        let aiFallbackUsed = false;

        if (formatted.length === 0 && debouncedSearch.length >= 2 && page === 1) {
          try {
            const smartRes = await exerciseService.smartSearch(debouncedSearch, 18, smartFilters);
            const smartList = smartRes?.data?.exercises || smartRes?.exercises || [];
            if (Array.isArray(smartList) && smartList.length > 0) {
              formatted = smartList.map(formatLoadedExercise);
              aiFallbackUsed = true;
            }
          } catch {
            // Keep empty list if smart search also fails
          }
        }

        if (!isCurrent) return;

        setUsingAiMatches(aiFallbackUsed);
        setCatalogTotal(aiFallbackUsed ? formatted.length : total);
        setHasMore(aiFallbackUsed ? false : more);
        if (page === 1) {
          setExercises(formatted);
        } else {
          setExercises((prev) => [...prev, ...formatted]);
        }
      } catch (err) {
        if (!isCurrent) return;
        if (page === 1) setExercises([]);
        setError(err?.response?.data?.message || err?.message || 'Failed to load exercises.');
      } finally {
        if (isCurrent) setLoading(false);
      }
    }

    fetchExercises();
    return () => {
      isCurrent = false;
    };
  }, [
    debouncedSearch,
    selectedDiagramMuscle,
    selectedMuscle,
    selectedEquipment,
    selectedMovement,
    selectedSkillLevel,
    selectedExerciseType,
    selectedMechanics,
    selectedForce,
    aiSearchMode,
    page,
  ]);

  const handleDiscoverExercise = async () => {
    const q = searchQuery.trim();
    if (q.length < 2 || discovering) return;

    setDiscovering(true);
    setDiscoverMessage(null);
    setError(null);
    try {
      const res = await exerciseService.discover(q);
      const data = res?.data || res;
      const savedExercise = data?.exercise;
      if (!savedExercise) {
        throw new Error('No exercise was returned by the server.');
      }
      const formatted = formatLoadedExercise(savedExercise);
      setExercises((prev) => {
        const exists = prev.some((item) => item._id === formatted._id);
        return exists ? prev : [formatted, ...prev];
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.exercises.all });
      setDiscoverMessage({
        type: 'SUCCESS',
        text: data.created
          ? `Added "${formatted.name}" to the shared database.`
          : `Found "${formatted.name}" in the database.`,
      });
      setActiveExercise(formatted);
    } catch (err) {
      setDiscoverMessage({
        type: 'ERROR',
        text: err?.response?.data?.message || err?.message || 'Could not look up this exercise right now.',
      });
    } finally {
      setDiscovering(false);
    }
  };

  const openExerciseDetails = async (exercise) => {
    const requestId = ++detailRequestRef.current;
    setActiveExercise(exercise);
    setDetailLoading(true);
    setDetailError(null);
    try {
      const response = await exerciseService.getById(exercise._id);
      const detail = response?.data?.exercise || response?.exercise;
      if (!detail) throw new Error('The server returned no details for this exercise.');
      if (requestId === detailRequestRef.current) {
        setActiveExercise({
          ...exercise,
          ...detail,
          name: detail.canonicalName || detail.name || exercise.name,
          equipment: detail.equipmentRequired || detail.equipment || exercise.equipment,
          targetMuscleGroups: normalizeTargetMuscleGroups(detail),
          substitutions: (detail.substitutions || []).filter(
            (item) => item && (item.targetExercise || item.sourceExercise || typeof item === 'string')
          ),
        });
      }
    } catch (err) {
      if (requestId === detailRequestRef.current) {
        setDetailError(err?.message || 'Could not load exercise details.');
      }
    } finally {
      if (requestId === detailRequestRef.current) setDetailLoading(false);
    }
  };

  const handleQuickStartTraining = async (title) => {
    try {
      setStartingSession(true);
      const res = await workoutService.start({
        title: title || 'Training Session',
      });
      const wId = res?.data?.workout?._id || res?.workout?._id || res?._id;
      if (wId) {
        navigate(`/workouts/active?id=${wId}`);
      } else {
        navigate('/workouts/active');
      }
    } catch {
      navigate('/workouts');
    } finally {
      setStartingSession(false);
    }
  };

  const resetAllFilters = () => {
    setSearchQuery('');
    setSelectedDiagramMuscle(null);
    setSelectedMuscle('ALL');
    setSelectedEquipment('ALL');
    setSelectedMovement('ALL');
    setSelectedSkillLevel('ALL');
    setSelectedExerciseType('ALL');
    setSelectedMechanics('ALL');
    setSelectedForce('ALL');
    setDiscoverMessage(null);
    setPage(1);
  };

  const activeDiagramRegion = selectedDiagramMuscle ? getMuscleRegionById(selectedDiagramMuscle) : null;
  const activeFilterPills = [
    activeDiagramRegion
      ? {
          key: 'diagram',
          label: activeDiagramRegion.label,
          accent: true,
          onClear: () => handleDiagramMuscleSelect(null),
        }
      : null,
    selectedMuscle !== 'ALL' && !selectedDiagramMuscle
      ? {
          key: 'muscle',
          label: resolveMetadataLabel(regionOptions, selectedMuscle),
          onClear: () => handleMuscleChange('ALL'),
        }
      : null,
    selectedEquipment !== 'ALL'
      ? {
          key: 'equipment',
          label: resolveMetadataLabel(equipmentOptions, selectedEquipment),
          onClear: () => handleEquipmentChange('ALL'),
        }
      : null,
    selectedSkillLevel !== 'ALL'
      ? {
          key: 'skill',
          label: resolveMetadataLabel(skillOptions, selectedSkillLevel),
          onClear: () => handleSkillLevelChange('ALL'),
        }
      : null,
    selectedMovement !== 'ALL'
      ? {
          key: 'movement',
          label: resolveMetadataLabel(movementOptions, selectedMovement),
          onClear: () => handleMovementChange('ALL'),
        }
      : null,
    selectedExerciseType !== 'ALL'
      ? {
          key: 'type',
          label: resolveMetadataLabel(exerciseTypeOptions, selectedExerciseType),
          onClear: () => handleExerciseTypeChange('ALL'),
        }
      : null,
    selectedMechanics !== 'ALL'
      ? {
          key: 'mechanics',
          label: resolveMetadataLabel(mechanicsOptions, selectedMechanics),
          onClear: () => handleMechanicsChange('ALL'),
        }
      : null,
    selectedForce !== 'ALL'
      ? {
          key: 'force',
          label: resolveMetadataLabel(forceOptions, selectedForce),
          onClear: () => handleForceChange('ALL'),
        }
      : null,
  ].filter(Boolean);

  const hasAnyFilter = activeFilterPills.length > 0 || Boolean(searchQuery.trim());

  return (
    <div className="min-h-screen bg-app text-ink py-6 sm:py-8 px-4 sm:px-6 lg:px-8 pb-32 font-sans">
      <div className="max-w-6xl mx-auto space-y-6">
        <PageHeader
          eyebrow="Exercise Library"
          title="Exercises"
          description="Inspect biomechanics, form cues, and substitutions, or target muscles on the interactive anatomy map."
          actions={
            <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
              <Button
                variant="secondary"
                onClick={() => {
                  setRequestInitialTab('SUBMIT');
                  setIsRequestModalOpen(true);
                }}
                className="flex-1 sm:flex-initial"
              >
                <Sparkles className="w-4 h-4 text-brand" />
                <span>Request exercise</span>
              </Button>
              <Button variant="secondary" onClick={() => setShowBodyMap((v) => !v)} className="flex-1 sm:flex-initial">
                {showBodyMap ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                <span>{showBodyMap ? 'Hide map' : 'Anatomy map'}</span>
              </Button>
              <Button
                loading={startingSession}
                onClick={() =>
                  handleQuickStartTraining(
                    activeDiagramRegion ? `${activeDiagramRegion.label} Workout` : 'Workout'
                  )
                }
                className="w-full sm:w-auto"
              >
                <Play className="w-4 h-4 fill-current" />
                <span className="truncate">
                  {activeDiagramRegion ? `Train ${activeDiagramRegion.label}` : 'Start workout'}
                </span>
              </Button>
            </div>
          }
        />

        <ExerciseFilterBar
          searchQuery={searchQuery}
          onSearchChange={(val) => {
            setSearchQuery(val);
            setDiscoverMessage(null);
          }}
          onClearSearch={() => {
            setSearchQuery('');
            setDiscoverMessage(null);
          }}
          discovering={discovering}
          onDiscoverExercise={handleDiscoverExercise}
          aiSearchMode={aiSearchMode}
          onToggleAiSearch={() => {
            setAiSearchMode((v) => !v);
            setPage(1);
          }}
          metadataLoading={metadataLoading}
          equipmentOptions={equipmentOptions}
          selectedEquipment={selectedEquipment}
          onEquipmentChange={handleEquipmentChange}
          skillOptions={skillOptions}
          selectedSkillLevel={selectedSkillLevel}
          onSkillLevelChange={handleSkillLevelChange}
          regionOptions={regionOptions}
          selectedMuscle={selectedMuscle}
          selectedDiagramMuscle={selectedDiagramMuscle}
          onMuscleChange={handleMuscleChange}
          movementOptions={movementOptions}
          selectedMovement={selectedMovement}
          onMovementChange={handleMovementChange}
          exerciseTypeOptions={exerciseTypeOptions}
          selectedExerciseType={selectedExerciseType}
          onExerciseTypeChange={handleExerciseTypeChange}
          mechanicsOptions={mechanicsOptions}
          selectedMechanics={selectedMechanics}
          onMechanicsChange={handleMechanicsChange}
          forceOptions={forceOptions}
          selectedForce={selectedForce}
          onForceChange={handleForceChange}
          showMoreFilters={showMoreFilters}
          onToggleMoreFilters={() => setShowMoreFilters((v) => !v)}
        />

        {metadataError && (
          <div className="px-4 py-2.5 rounded-xl rr-alert-info text-xs flex items-center gap-2">
            <Info className="w-4 h-4 shrink-0" />
            <span>Filter taxonomy is temporarily unavailable offline; search and anatomy map remain active.</span>
          </div>
        )}

        {discoverMessage && (
          <div
            className={`p-4 rounded-xl text-xs sm:text-sm flex items-center justify-between ${
              discoverMessage.type === 'SUCCESS' ? 'rr-alert-success' : 'rr-alert-danger'
            }`}
          >
            <div className="flex items-center gap-2">
              <Info className="w-4 h-4 shrink-0" />
              <span>{discoverMessage.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setDiscoverMessage(null)}
              className="text-xs font-medium opacity-80 hover:opacity-100 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {error && (
          <div className="p-4 rounded-xl rr-alert-danger flex items-center justify-between text-xs sm:text-sm">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          </div>
        )}

        {showBodyMap && (
          <InteractiveMuscleMap
            selectedMuscleId={selectedDiagramMuscle}
            onSelectMuscle={handleDiagramMuscleSelect}
          />
        )}

        <div className="space-y-4">
          {!loading && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1" aria-live="polite">
              <div className="flex flex-wrap items-center gap-2 text-xs text-ink-2">
                <span className="tabular-nums">
                  {activeDiagramRegion ? (
                    <>
                      Exercises for <strong className="text-ink">{activeDiagramRegion.label}</strong> ({exercises.length} shown · {catalogTotal ?? exercises.length} total)
                    </>
                  ) : (
                    <>
                      Showing <strong className="text-ink">{exercises.length}</strong> of {catalogTotal ?? exercises.length} exercises
                      {usingAiMatches && (
                        <span className="ml-1.5 px-2 py-0.5 rounded bg-[var(--accent-soft)] border border-[var(--accent-border)] text-brand-ink font-medium">
                          Related matches
                        </span>
                      )}
                    </>
                  )}
                </span>

                {activeFilterPills.map((pill) => (
                  <button
                    key={pill.key}
                    type="button"
                    onClick={pill.onClear}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border font-medium cursor-pointer ${
                      pill.accent
                        ? 'bg-[var(--accent-soft)] border-[var(--accent-border)] text-brand-ink'
                        : 'bg-surface-2 border-line text-ink hover:border-line-strong'
                    }`}
                  >
                    <span>{pill.label}</span>
                    <X className="w-3 h-3" />
                  </button>
                ))}
              </div>

              {hasAnyFilter && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="text-xs font-medium text-brand-ink hover:underline cursor-pointer shrink-0"
                >
                  Reset all filters
                </button>
              )}
            </div>
          )}

          <ExerciseCardGrid
            loading={loading}
            page={page}
            filteredExercises={exercises}
            searchQuery={searchQuery}
            discovering={discovering}
            hasMore={hasMore}
            onDiscoverExercise={handleDiscoverExercise}
            onRequestExercise={() => {
              setRequestInitialTab('SUBMIT');
              setIsRequestModalOpen(true);
            }}
            onResetFilters={resetAllFilters}
            onSelectExercise={(ex) => openExerciseDetails(ex)}
            onAddToRoutine={(ex) => setRoutineModalExercise(ex)}
            onLoadMore={() => setPage((p) => p + 1)}
          />
        </div>
      </div>

      <ExerciseDetailModal
        activeExercise={activeExercise}
        detailLoading={detailLoading}
        detailError={detailError}
        startingSession={startingSession}
        onClose={() => {
          detailRequestRef.current += 1;
          setActiveExercise(null);
          setDetailError(null);
        }}
        onRetry={() => openExerciseDetails(activeExercise)}
        onTrainNow={handleQuickStartTraining}
        onAddToRoutine={(ex) => setRoutineModalExercise(ex)}
      />

      <AddToRoutineModal
        key={routineModalExercise?._id || 'none'}
        exercise={routineModalExercise}
        isOpen={Boolean(routineModalExercise)}
        onClose={() => setRoutineModalExercise(null)}
      />

      <RequestExerciseModal
        isOpen={isRequestModalOpen}
        initialName={searchQuery.trim()}
        initialTab={requestInitialTab}
        onClose={() => setIsRequestModalOpen(false)}
      />
    </div>
  );
};

export default ExerciseCatalogPage;
