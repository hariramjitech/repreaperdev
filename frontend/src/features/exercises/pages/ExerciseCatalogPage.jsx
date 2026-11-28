import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { exerciseService, workoutService } from '../../../services/api';
import { PageHeader, Card, Button, EmptyState } from '../../../components/ui';
import InteractiveMuscleMap, { getMuscleRegionById } from '../../../components/shared/InteractiveMuscleMap';
import {
  Search,
  Dumbbell,
  Flame,
  ArrowRight,
  AlertCircle,
  X,
  Info,
  Play,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  Plus,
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

  // Selected exercise for detail/substitution modal
  const [activeExercise, setActiveExercise] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState(null);
  const [startingSession, setStartingSession] = useState(false);
  const detailRequestRef = useRef(0);

  // Pagination state
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [debouncedSearch, setDebouncedSearch] = useState('');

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

        const formatted = rawExercises.map(formatLoadedExercise);

        setCatalogTotal(total);
        setHasMore(more);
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
          targetMuscleGroups: detail.targetMuscleGroups?.length
            ? detail.targetMuscleGroups
            : [detail.primaryMuscle, ...(detail.secondaryMuscles || [])].filter(Boolean),
          substitutions: (detail.substitutions || []).filter((item) => item.targetExercise),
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
          title="Exercises"
          description="Select a muscle on the diagram or search by name, equipment, and skill level."
          actions={
            <>
              <Button variant="secondary" onClick={() => setShowBodyMap((v) => !v)}>
                {showBodyMap ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                <span>{showBodyMap ? 'Hide map' : 'Show map'}</span>
              </Button>
              <Button
                loading={startingSession}
                onClick={() =>
                  handleQuickStartTraining(
                    activeDiagramRegion ? `${activeDiagramRegion.label} Workout` : 'Workout'
                  )
                }
              >
                <Play className="w-4 h-4 fill-current" />
                <span>{activeDiagramRegion ? `Train ${activeDiagramRegion.label}` : 'Start workout'}</span>
              </Button>
            </>
          }
        />

        {showBodyMap && (
          <InteractiveMuscleMap
            selectedMuscleId={selectedDiagramMuscle}
            onSelectMuscle={handleDiagramMuscleSelect}
          />
        )}

        <Card className="space-y-3.5">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search exercises (e.g. bicep curl, chest fly, squat)..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setDiscoverMessage(null);
                }}
                className="w-full min-h-[44px] bg-input border border-line-strong rounded-lg pl-10 pr-10 text-sm text-ink placeholder:text-muted focus:outline-none focus:border-brand transition-colors"
              />
              {searchQuery && (
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setDiscoverMessage(null);
                  }}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink p-1 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {searchQuery.trim().length >= 2 && (
              <Button
                variant="secondary"
                loading={discovering}
                onClick={handleDiscoverWithGemini}
                className="shrink-0"
              >
                <Plus className="w-4 h-4 text-brand" />
                <span>Add &ldquo;{searchQuery.trim()}&rdquo;</span>
              </Button>
            )}
          </div>

          <div className="space-y-2.5 pt-1">
            <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
              <span className="text-xs font-medium text-muted shrink-0 min-w-[46px]">Gear:</span>
              <div className="flex items-center gap-1.5 shrink-0">
                {EQUIPMENT_OPTIONS.map((eq) => (
                  <button
                    key={eq.value}
                    onClick={() => handleEquipmentChange(eq.value)}
                    className={`min-h-[34px] px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      selectedEquipment === eq.value
                        ? 'bg-brand text-white'
                        : 'bg-surface-2 border border-line text-ink-2 hover:text-ink'
                    }`}
                  >
                    {eq.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                <span className="text-xs font-medium text-muted shrink-0 min-w-[46px]">Level:</span>
                <div className="flex items-center gap-1.5 shrink-0">
                  {SKILL_OPTIONS.map((lvl) => (
                    <button
                      key={lvl.value}
                      onClick={() => handleSkillLevelChange(lvl.value)}
                      className={`min-h-[34px] px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                        selectedSkillLevel === lvl.value
                          ? 'bg-brand text-white'
                          : 'bg-surface-2 border border-line text-ink-2 hover:text-ink'
                      }`}
                    >
                      {lvl.label}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowMoreFilters((v) => !v)}
                className="min-h-[34px] px-3 rounded-lg bg-surface-2 border border-line text-xs font-medium text-ink-2 hover:text-ink flex items-center gap-1.5 cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-brand" />
                <span>{showMoreFilters ? 'Less filters' : 'More filters'}</span>
              </button>
            </div>

            {showMoreFilters && (
              <div className="pt-2.5 border-t border-line space-y-2.5">
                <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                  <span className="text-xs font-medium text-muted shrink-0 min-w-[54px]">Region:</span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {REGION_OPTIONS.map((cat) => (
                      <button
                        key={cat}
                        onClick={() => handleMuscleChange(cat)}
                        className={`min-h-[32px] px-2.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                          selectedMuscle === cat && !selectedDiagramMuscle
                            ? 'bg-brand text-white'
                            : 'bg-surface-2 border border-line text-ink-2 hover:text-ink'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                  <span className="text-xs font-medium text-muted shrink-0 min-w-[54px]">Pattern:</span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {MOVEMENT_OPTIONS.map((pat) => (
                      <button
                        key={pat}
                        onClick={() => handleMovementChange(pat)}
                        className={`min-h-[32px] px-2.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                          selectedMovement === pat
                            ? 'bg-brand text-white'
                            : 'bg-surface-2 border border-line text-ink-2 hover:text-ink'
                        }`}
                      >
                        {pat.replaceAll('_', ' ')}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </Card>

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

        {!loading && (
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-2" aria-live="polite">
            <span>
              {activeDiagramRegion ? (
                <>
                  Exercises for <strong className="text-ink">{activeDiagramRegion.label}</strong> ({filteredExercises.length} shown · {catalogTotal ?? exercises.length} total)
                </>
              ) : (
                <>
                  {filteredExercises.length} exercises · {catalogTotal ?? exercises.length} in library
                </>
              )}
            </span>
            {hasAnyFilter && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="text-xs font-medium text-brand-ink hover:underline cursor-pointer"
              >
                Reset filters
              </button>
            )}
          </div>
        )}

        {loading && page === 1 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Card key={i} className="space-y-3">
                <div className="h-5 skeleton w-3/4" />
                <div className="h-4 skeleton w-1/2" />
                <div className="h-8 skeleton mt-4" />
              </Card>
            ))}
          </div>
        ) : filteredExercises.length === 0 ? (
          <EmptyState
            icon={Dumbbell}
            title="No exercises found"
            description={
              searchQuery.trim().length >= 2
                ? `"${searchQuery.trim()}" isn't in the library yet. You can add it to the shared database.`
                : 'No exercises match your current filters.'
            }
            className="max-w-lg mx-auto"
            action={
              <div className="flex flex-wrap items-center justify-center gap-3">
                {searchQuery.trim().length >= 2 && (
                  <Button loading={discovering} onClick={handleDiscoverWithGemini}>
                    <Plus className="w-4 h-4" />
                    <span>Add &ldquo;{searchQuery.trim()}&rdquo;</span>
                  </Button>
                )}
                <Button variant="secondary" onClick={resetAllFilters}>
                  Reset filters
                </Button>
              </div>
            }
          />
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {filteredExercises.map((ex) => (
                <button
                  type="button"
                  key={ex._id}
                  onClick={() => openExerciseDetails(ex)}
                  aria-label={`View details for ${ex.canonicalName || ex.name}`}
                  className="text-left w-full reaper-card p-5 flex flex-col justify-between cursor-pointer group"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <h3 className="text-sm sm:text-base font-bold text-ink group-hover:text-brand transition-colors leading-snug">
                        {ex.canonicalName || ex.name}
                      </h3>
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-surface-2 border border-line text-ink-2 uppercase shrink-0">
                        {(ex.equipmentRequired || ex.equipment || '').replaceAll('_', ' ')}
                      </span>
                    </div>

                    {Array.isArray(ex.aliases) && ex.aliases.length > 0 && (
                      <p className="text-xs text-muted mb-2 truncate">
                        Also called: {ex.aliases.slice(0, 2).join(', ')}
                      </p>
                    )}

                    <div className="flex items-center flex-wrap gap-2 mb-3">
                      <span className="text-xs font-medium text-brand-ink">
                        {ex.primaryMuscle || ex.category}
                      </span>
                      <span className="text-muted">·</span>
                      <span className="text-xs text-muted">
                        {ex.skillLevel || 'BEGINNER'}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5 mb-4">
                      {ex.targetMuscleGroups?.slice(0, 3).map((m, idx) => (
                        <span
                          key={idx}
                          className="text-[11px] font-mono px-2 py-0.5 rounded bg-surface-2 border border-line text-ink-2"
                        >
                          {m}
                        </span>
                      ))}
                      {(ex.targetMuscleGroups?.length || 0) > 3 && (
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-surface-2 border border-line text-muted">
                          +{ex.targetMuscleGroups.length - 3}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-line flex items-center justify-between text-xs font-medium text-ink-2 group-hover:text-ink transition-colors">
                    <span>Form cues &amp; alternatives</span>
                    <ArrowRight className="w-4 h-4 text-brand" />
                  </div>
                </button>
              ))}
            </div>

            {hasMore && (
              <div className="flex justify-center pt-4">
                <Button variant="secondary" loading={loading} onClick={() => setPage((p) => p + 1)}>
                  <span>{loading ? 'Loading...' : 'Load more'}</span>
                  <ArrowRight className="w-4 h-4 text-brand" />
                </Button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Exercise Detail Modal */}
      {activeExercise && (
        <div className="fixed inset-0 z-50 rr-modal-backdrop flex items-center justify-center p-4">
          <div className="rr-modal w-full max-w-xl max-h-[88vh] flex flex-col overflow-hidden">
            <div className="p-5 border-b border-line flex items-center justify-between gap-2">
              <div>
                <span className="text-xs font-medium text-brand-ink">
                  {(activeExercise.equipmentRequired || activeExercise.equipment || '').replaceAll('_', ' ')} · {activeExercise.skillLevel || 'BEGINNER'} · {(activeExercise.movementPattern || 'STRENGTH').replaceAll('_', ' ')}
                </span>
                <h2 className="text-lg sm:text-xl font-bold font-brand text-ink mt-0.5">
                  {activeExercise.canonicalName || activeExercise.name}
                </h2>
                {Array.isArray(activeExercise.aliases) && activeExercise.aliases.length > 0 && (
                  <p className="text-xs text-muted mt-0.5">
                    Also called: {activeExercise.aliases.join(', ')}
                  </p>
                )}
              </div>
              <button
                onClick={() => {
                  detailRequestRef.current += 1;
                  setActiveExercise(null);
                  setDetailError(null);
                }}
                aria-label="Close modal"
                className="min-h-[38px] min-w-[38px] flex items-center justify-center text-muted hover:text-ink rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1 text-xs">
              {detailLoading ? (
                <p className="text-ink-2" role="status">Loading exercise details…</p>
              ) : detailError ? (
                <div className="space-y-3" role="alert">
                  <p className="text-brand-ink">{detailError}</p>
                  <Button variant="secondary" size="sm" onClick={() => openExerciseDetails(activeExercise)}>
                    Retry
                  </Button>
                </div>
              ) : (
                <>
                  <div>
                    <h4 className="text-xs font-semibold text-ink-2 mb-2 flex items-center gap-1.5">
                      <Flame className="w-4 h-4 text-brand" />
                      <span>Target muscles</span>
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {activeExercise.targetMuscleGroups?.map((muscle, idx) => (
                        <span
                          key={idx}
                          className="px-2.5 py-1 rounded-md bg-surface-2 border border-line text-ink font-mono text-xs"
                        >
                          {muscle}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h4 className="text-xs font-semibold text-ink-2 mb-2 flex items-center gap-1.5">
                      <Info className="w-4 h-4 text-emerald-500" />
                      <span>Form cues</span>
                    </h4>
                    {activeExercise.coachingCues && activeExercise.coachingCues.length > 0 ? (
                      <ul className="space-y-2 bg-surface-2 border border-line p-4 rounded-xl">
                        {activeExercise.coachingCues.map((cue, idx) => (
                          <li key={idx} className="flex items-start gap-2 text-ink">
                            <span className="text-brand font-bold font-mono">{idx + 1}.</span>
                            <span className="leading-relaxed">{cue}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-muted bg-surface-2 border border-line p-3.5 rounded-xl leading-relaxed">
                        No cues available yet.
                      </p>
                    )}
                  </div>

                  {(activeExercise.instructions?.length > 0 || activeExercise.contraindications?.length > 0 || activeExercise.videoDemoUrl) && (
                    <div className="space-y-3">
                      {activeExercise.instructions?.length > 0 && (
                        <section>
                          <h4 className="text-xs font-semibold text-ink-2 mb-2">Steps</h4>
                          <ol className="list-decimal list-inside space-y-1.5 text-ink">
                            {activeExercise.instructions.map((instruction, idx) => <li key={idx}>{instruction}</li>)}
                          </ol>
                        </section>
                      )}
                      {activeExercise.contraindications?.length > 0 && (
                        <section>
                          <h4 className="text-xs font-semibold text-amber-500 mb-2">Cautions</h4>
                          <ul className="list-disc list-inside space-y-1.5 text-ink-2">
                            {activeExercise.contraindications.map((item, idx) => <li key={idx}>{item}</li>)}
                          </ul>
                        </section>
                      )}
                      {activeExercise.videoDemoUrl && (
                        <a href={activeExercise.videoDemoUrl} target="_blank" rel="noreferrer" className="text-brand-ink underline underline-offset-2 inline-block">
                          Watch exercise demo
                        </a>
                      )}
                    </div>
                  )}

                  <div>
                    <h4 className="text-xs font-semibold text-ink-2 mb-2">
                      Alternatives
                    </h4>
                    <div className="space-y-2">
                      {activeExercise.substitutions && activeExercise.substitutions.length > 0 ? (
                        activeExercise.substitutions.map((sub, idx) => {
                          const name = typeof sub === 'string'
                            ? sub
                            : (sub.targetExercise?.canonicalName || sub.targetExercise?.name || sub.name || 'Alternative');
                          const type = typeof sub === 'object' && sub.equivalenceType
                            ? sub.equivalenceType.replaceAll('_', ' ')
                            : 'Equivalent';
                          const rationale = typeof sub === 'object' && sub.rationale ? sub.rationale : null;

                          return (
                            <div
                              key={idx}
                              className="p-3 bg-surface-2 border border-line rounded-lg flex flex-col gap-1 text-ink font-semibold"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-sm">{name}</span>
                                <span className="text-[11px] px-2 py-0.5 rounded rr-alert-danger font-medium">
                                  {type}
                                </span>
                              </div>
                              {rationale && (
                                <p className="text-xs text-ink-2 font-normal leading-relaxed">{rationale}</p>
                              )}
                            </div>
                          );
                        })
                      ) : (
                        <p className="text-muted bg-surface-2 border border-line p-3.5 rounded-lg leading-relaxed">
                          No listed alternatives yet.
                        </p>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="p-4 border-t border-line bg-surface-2 flex items-center justify-between gap-3">
              <Button
                variant="secondary"
                onClick={() => {
                  detailRequestRef.current += 1;
                  setActiveExercise(null);
                  setDetailError(null);
                }}
              >
                Close
              </Button>
              <Button
                loading={startingSession}
                onClick={() => handleQuickStartTraining(activeExercise.canonicalName || activeExercise.name)}
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Train now</span>
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ExerciseCatalogPage;
