import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { exerciseService, workoutService } from '../../../services/api';
import { PageHeader, Button } from '../../../components/ui';
import InteractiveMuscleMap from '../../../components/shared/InteractiveMuscleMap';
import { getMuscleRegionById } from '../../../components/shared/muscleRegions';
import {
  getTargetMuscleNames,
  normalizeTargetMuscleGroups,
} from '../../../utils/exerciseFormatters';
import ExerciseFilterBar from '../components/ExerciseFilterBar';
import ExerciseCardGrid from '../components/ExerciseCardGrid';
import ExerciseDetailModal from '../components/ExerciseDetailModal';
import AddToRoutineModal from '../components/AddToRoutineModal';
import {
  AlertCircle,
  Info,
  Play,
  ChevronDown,
  ChevronUp,
  X,
} from 'lucide-react';

const EQUIPMENT_OPTIONS = [
  { value: 'ALL', label: 'All Gear' },
  { value: 'BARBELL', label: 'Barbell' },
  { value: 'DUMBBELLS', label: 'Dumbbells' },
  { value: 'CABLES', label: 'Cables' },
  { value: 'MACHINES', label: 'Machines' },
  { value: 'BODYWEIGHT', label: 'Bodyweight' },
  { value: 'KETTLEBELL', label: 'Kettlebell' },
  { value: 'PULL_UP_BAR', label: 'Pull-Up Bar' },
  { value: 'RESISTANCE_BANDS', label: 'Bands' },
];

const SKILL_OPTIONS = [
  { value: 'ALL', label: 'All Levels' },
  { value: 'BEGINNER', label: 'Beginner' },
  { value: 'INTERMEDIATE', label: 'Intermediate' },
  { value: 'ADVANCED', label: 'Advanced' },
];

const REGION_OPTIONS = ['ALL', 'CHEST', 'BACK', 'LEGS', 'SHOULDERS', 'ARMS', 'CORE'];
const MOVEMENT_OPTIONS = ['ALL', 'SQUAT', 'HINGE', 'PUSH_HORIZONTAL', 'PUSH_VERTICAL', 'PULL_HORIZONTAL', 'PULL_VERTICAL', 'CARRY', 'CORE', 'ISOLATION'];

export const ExerciseCatalogPage = () => {
  const navigate = useNavigate();
  const [exercises, setExercises] = useState([]);
  const [catalogTotal, setCatalogTotal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Interactive Body Map state
  const [showBodyMap, setShowBodyMap] = useState(true);
  const [selectedDiagramMuscle, setSelectedDiagramMuscle] = useState(null);

  // Filters state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMuscle, setSelectedMuscle] = useState('ALL');
  const [selectedEquipment, setSelectedEquipment] = useState('ALL');
  const [selectedMovement, setSelectedMovement] = useState('ALL');
  const [selectedSkillLevel, setSelectedSkillLevel] = useState('ALL');
  const [showMoreFilters, setShowMoreFilters] = useState(false);

  // Gemini AI Discovery state
  const [discovering, setDiscovering] = useState(false);
  const [discoverMessage, setDiscoverMessage] = useState(null);

  // Selected exercise for detail/substitution modal & Add-to-Routine modal
  const [activeExercise, setActiveExercise] = useState(null);
  const [routineModalExercise, setRoutineModalExercise] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState(null);
  const [startingSession, setStartingSession] = useState(false);
  const detailRequestRef = useRef(0);

  // Pagination state
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [usingAiMatches, setUsingAiMatches] = useState(false);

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

  const formatLoadedExercise = (exercise) => {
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
  };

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
            const smartRes = await exerciseService.smartSearch(debouncedSearch, 18);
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
  }, [debouncedSearch, selectedDiagramMuscle, selectedMuscle, selectedEquipment, selectedMovement, selectedSkillLevel, page]);

  // Discover new exercise via Gemini AI & save to MongoDB for everyone
  const handleDiscoverWithGemini = async () => {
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
        throw new Error('No exercise was returned by AI.');
      }
      const formatted = formatLoadedExercise(savedExercise);
      setExercises((prev) => {
        const exists = prev.some((item) => item._id === formatted._id);
        return exists ? prev : [formatted, ...prev];
      });
      setDiscoverMessage({
        type: 'SUCCESS',
        text: data.created
          ? `Added "${formatted.name}" to the shared database for everyone.`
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
    setDiscoverMessage(null);
    setPage(1);
  };

  const filteredExercises = exercises;
  const activeDiagramRegion = selectedDiagramMuscle ? getMuscleRegionById(selectedDiagramMuscle) : null;
  const hasAnyFilter =
    Boolean(selectedDiagramMuscle) ||
    selectedMuscle !== 'ALL' ||
    selectedEquipment !== 'ALL' ||
    selectedMovement !== 'ALL' ||
    selectedSkillLevel !== 'ALL' ||
    Boolean(searchQuery.trim());

  return (
    <div className="min-h-screen bg-app text-ink py-6 sm:py-8 px-4 sm:px-6 lg:px-8 pb-32 font-sans">
      <div className="max-w-6xl mx-auto space-y-6">
        <PageHeader
          eyebrow="Exercise Library"
          title="Exercises"
          description="Pick a muscle on the realistic anatomy map, or filter by equipment, skill level, and movement pattern."
          actions={
            <div className="grid grid-cols-2 sm:flex sm:items-center gap-2.5 w-full md:w-auto">
              <Button variant="secondary" onClick={() => setShowBodyMap((v) => !v)} className="w-full sm:w-auto">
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
          onDiscoverExercise={handleDiscoverWithGemini}
          equipmentOptions={EQUIPMENT_OPTIONS}
          selectedEquipment={selectedEquipment}
          onEquipmentChange={handleEquipmentChange}
          skillOptions={SKILL_OPTIONS}
          selectedSkillLevel={selectedSkillLevel}
          onSkillLevelChange={handleSkillLevelChange}
          regionOptions={REGION_OPTIONS}
          selectedMuscle={selectedMuscle}
          selectedDiagramMuscle={selectedDiagramMuscle}
          onMuscleChange={handleMuscleChange}
          movementOptions={MOVEMENT_OPTIONS}
          selectedMovement={selectedMovement}
          onMovementChange={handleMovementChange}
          showMoreFilters={showMoreFilters}
          onToggleMoreFilters={() => setShowMoreFilters((v) => !v)}
        />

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
                <span>
                  {activeDiagramRegion ? (
                    <>
                      Exercises for <strong className="text-ink">{activeDiagramRegion.label}</strong> ({filteredExercises.length} shown · {catalogTotal ?? exercises.length} total)
                    </>
                  ) : (
                    <>
                      Showing <strong className="text-ink">{filteredExercises.length}</strong> of {catalogTotal ?? exercises.length} exercises
                      {usingAiMatches && (
                        <span className="ml-1.5 px-2 py-0.5 rounded bg-[var(--accent-soft)] border border-[var(--accent-border)] text-brand-ink font-medium">
                          AI related matches
                        </span>
                      )}
                    </>
                  )}
                </span>

                {activeDiagramRegion && (
                  <button
                    type="button"
                    onClick={() => handleDiagramMuscleSelect(null)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--accent-soft)] border border-[var(--accent-border)] text-brand-ink font-medium cursor-pointer"
                  >
                    <span>{activeDiagramRegion.label}</span>
                    <X className="w-3 h-3" />
                  </button>
                )}
                {selectedMuscle !== 'ALL' && !selectedDiagramMuscle && (
                  <button
                    type="button"
                    onClick={() => handleMuscleChange('ALL')}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-surface-2 border border-line text-ink font-medium cursor-pointer"
                  >
                    <span>{selectedMuscle}</span>
                    <X className="w-3 h-3" />
                  </button>
                )}
                {selectedEquipment !== 'ALL' && (
                  <button
                    type="button"
                    onClick={() => handleEquipmentChange('ALL')}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-surface-2 border border-line text-ink font-medium cursor-pointer"
                  >
                    <span>{EQUIPMENT_OPTIONS.find((e) => e.value === selectedEquipment)?.label || selectedEquipment}</span>
                    <X className="w-3 h-3" />
                  </button>
                )}
                {selectedSkillLevel !== 'ALL' && (
                  <button
                    type="button"
                    onClick={() => handleSkillLevelChange('ALL')}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-surface-2 border border-line text-ink font-medium cursor-pointer"
                  >
                    <span>{SKILL_OPTIONS.find((s) => s.value === selectedSkillLevel)?.label || selectedSkillLevel}</span>
                    <X className="w-3 h-3" />
                  </button>
                )}
                {selectedMovement !== 'ALL' && (
                  <button
                    type="button"
                    onClick={() => handleMovementChange('ALL')}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-surface-2 border border-line text-ink font-medium cursor-pointer"
                  >
                    <span>{selectedMovement.replaceAll('_', ' ')}</span>
                    <X className="w-3 h-3" />
                  </button>
                )}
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
            filteredExercises={filteredExercises}
            searchQuery={searchQuery}
            discovering={discovering}
            hasMore={hasMore}
            onDiscoverExercise={handleDiscoverWithGemini}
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
    </div>
  );
};

export default ExerciseCatalogPage;
