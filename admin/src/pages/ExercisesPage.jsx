import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Dumbbell,
  Search,
  Plus,
  FileSpreadsheet,
  RefreshCw,
  X,
  Sparkles,
  AlertCircle,
} from 'lucide-react';
import { adminApi } from '../services/api';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { PageHeader } from '../components/ui/PageHeader';
import { PaginationBar } from '../components/ui/PaginationBar';
import { Toast } from '../components/ui/Toast';
import { useToast } from '../hooks/useToast';
import { ExerciseCatalogCard } from '../components/exercises/ExerciseCatalogCard';
import { ExerciseFormModal } from '../components/exercises/ExerciseFormModal';
import { ExerciseBulkImportModal } from '../components/exercises/ExerciseBulkImportModal';
import { ExerciseRequestCard } from '../components/exercises/ExerciseRequestCard';
import {
  EMPTY_EXERCISE_METADATA,
  EXERCISE_SEARCH_PLACEHOLDER,
  normalizeExerciseMetadataResponse,
  createExerciseFormState,
  validateAndBuildExercisePayload,
  validateAndBuildApprovePayload,
  buildExerciseCatalogParams,
  parseExerciseImportRows,
  buildSampleExerciseCsv,
} from '../utils/exerciseMetadata';

function FilterSelect({ ariaLabel, allLabel, value, options, onChange }) {
  return (
    <select
      aria-label={ariaLabel}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-zinc-300 focus:outline-none focus:border-red-500"
    >
      <option value="">{allLabel}</option>
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  );
}

export const ExercisesPage = ({ initialMetadata = null }) => {
  const [metadata, setMetadata] = useState(() =>
    initialMetadata ? normalizeExerciseMetadataResponse(initialMetadata) : EMPTY_EXERCISE_METADATA
  );
  const [metadataLoading, setMetadataLoading] = useState(!initialMetadata);
  const [metadataError, setMetadataError] = useState('');

  const [exercises, setExercises] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 18, total: 0, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [selectedEquipment, setSelectedEquipment] = useState('');
  const [selectedSkillLevel, setSelectedSkillLevel] = useState('');
  const [selectedPattern, setSelectedPattern] = useState('');
  const [selectedExerciseType, setSelectedExerciseType] = useState('');
  const [selectedMechanics, setSelectedMechanics] = useState('');
  const [selectedForce, setSelectedForce] = useState('');
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null);
  const { toast, showToast, dismissToast } = useToast();

  const [activeTab, setActiveTab] = useState('catalog');
  const [requests, setRequests] = useState([]);
  const [loadingRequests, setLoadingRequests] = useState(false);
  const [requestsError, setRequestsError] = useState('');
  const [processingRequestId, setProcessingRequestId] = useState(null);
  const [requestEdits, setRequestEdits] = useState({});
  const [requestErrors, setRequestErrors] = useState({});

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editModalItem, setEditModalItem] = useState(null);
  const [excelModalOpen, setExcelModalOpen] = useState(false);
  const [modalError, setModalError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState(() => createExerciseFormState(null, metadata));

  const [pastedData, setPastedData] = useState('');
  const [parsedRows, setParsedRows] = useState([]);
  const [importReport, setImportReport] = useState(null);

  const [confirmDeleteEx, setConfirmDeleteEx] = useState(null);
  const [confirmExError, setConfirmExError] = useState('');
  const [deletingEx, setDeletingEx] = useState(false);

  const searchRef = useRef('');
  const debounceRef = useRef(null);
  const requestCounterRef = useRef(0);

  const fetchMetadata = useCallback(async () => {
    setMetadataLoading(true);
    setMetadataError('');
    try {
      const res = await adminApi.getExerciseMetadata();
      const normalized = normalizeExerciseMetadataResponse(res);
      setMetadata(normalized);
      const defaults = createExerciseFormState(null, normalized);
      setForm((prev) => {
        if (prev.equipmentRequired || !defaults.equipmentRequired) return prev;
        return {
          ...prev,
          equipmentRequired: defaults.equipmentRequired,
          movementPattern: prev.movementPattern || defaults.movementPattern,
          skillLevel: prev.skillLevel || defaults.skillLevel,
          laterality: prev.laterality || defaults.laterality,
          exerciseType: prev.exerciseType || defaults.exerciseType,
          mechanics: prev.mechanics || defaults.mechanics,
          force: prev.force || defaults.force,
        };
      });
    } catch (err) {
      setMetadataError(err?.message || 'Failed to load canonical exercise metadata.');
    } finally {
      setMetadataLoading(false);
    }
  }, []);

  const fetchExercises = useCallback(
    async (page = 1) => {
      const reqId = ++requestCounterRef.current;
      setLoading(true);
      setFetchError(null);
      try {
        const params = buildExerciseCatalogParams({
          page,
          limit: 18,
          search: searchRef.current,
          equipmentRequired: selectedEquipment,
          skillLevel: selectedSkillLevel,
          movementPattern: selectedPattern,
          exerciseType: selectedExerciseType,
          mechanics: selectedMechanics,
          force: selectedForce,
        });

        const res = await adminApi.getAdminExercises(params);

        if (reqId !== requestCounterRef.current) return;
        const payload = res?.data || res;
        if (payload) {
          setExercises(payload.exercises || (Array.isArray(payload) ? payload : []));
          if (payload.pagination) setPagination(payload.pagination);
        }
      } catch (err) {
        if (reqId !== requestCounterRef.current) return;
        setFetchError(
          err?.message || 'Failed to load exercises. Check your network connection and try again.'
        );
        setExercises([]);
      } finally {
        if (reqId === requestCounterRef.current) setLoading(false);
      }
    },
    [
      selectedEquipment,
      selectedSkillLevel,
      selectedPattern,
      selectedExerciseType,
      selectedMechanics,
      selectedForce,
    ]
  );

  const fetchRequests = useCallback(async () => {
    setLoadingRequests(true);
    setRequestsError('');
    try {
      const res = await adminApi.getExerciseRequests({ limit: 50 });
      const list = res?.data?.requests || res?.requests || [];
      setRequests(Array.isArray(list) ? list : []);
    } catch (err) {
      setRequestsError(err?.message || 'Failed to load exercise requests.');
    } finally {
      setLoadingRequests(false);
    }
  }, []);

  useEffect(() => {
    if (!initialMetadata) {
      Promise.resolve().then(fetchMetadata);
    }
  }, [fetchMetadata, initialMetadata]);

  useEffect(() => {
    Promise.resolve().then(() => {
      fetchExercises(1);
    });
  }, [fetchExercises]);

  useEffect(() => {
    Promise.resolve().then(fetchRequests);
  }, [fetchRequests]);

  useEffect(
    () => () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    },
    []
  );

  const handleApproveRequest = async (reqItem) => {
    const edits = requestEdits[reqItem._id] || {};
    const { error, payload } = validateAndBuildApprovePayload(reqItem, edits, metadata);
    if (error) {
      setRequestErrors((prev) => ({ ...prev, [reqItem._id]: error }));
      showToast(error, 'error');
      return;
    }

    setRequestErrors((prev) => ({ ...prev, [reqItem._id]: '' }));
    setProcessingRequestId(reqItem._id);
    try {
      await adminApi.approveExerciseRequest(reqItem._id, payload);
      setRequestEdits((prev) => {
        const next = { ...prev };
        delete next[reqItem._id];
        return next;
      });
      showToast(`Approved and published "${payload.canonicalName}"`);
      await Promise.all([fetchRequests(), fetchExercises(1)]);
    } catch (err) {
      const errMsg = err?.message || 'Failed to approve exercise request';
      setRequestErrors((prev) => ({ ...prev, [reqItem._id]: errMsg }));
      showToast(errMsg, 'error');
    } finally {
      setProcessingRequestId(null);
    }
  };

  const handleRejectRequest = async (reqItem) => {
    const notes = String(requestEdits[reqItem._id]?.adminNotes || '').trim();
    if (notes.length > 500) {
      const msg = 'Admin notes cannot exceed 500 characters.';
      setRequestErrors((prev) => ({ ...prev, [reqItem._id]: msg }));
      showToast(msg, 'error');
      return;
    }

    setRequestErrors((prev) => ({ ...prev, [reqItem._id]: '' }));
    setProcessingRequestId(reqItem._id);
    try {
      await adminApi.rejectExerciseRequest(reqItem._id, { adminNotes: notes });
      setRequestEdits((prev) => {
        const next = { ...prev };
        delete next[reqItem._id];
        return next;
      });
      showToast(`Rejected "${reqItem.name}"`);
      await fetchRequests();
    } catch (err) {
      const errMsg = err?.message || 'Failed to reject exercise request';
      setRequestErrors((prev) => ({ ...prev, [reqItem._id]: errMsg }));
      showToast(errMsg, 'error');
    } finally {
      setProcessingRequestId(null);
    }
  };

  const handleSearchChange = (value) => {
    searchRef.current = value;
    setSearch(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      fetchExercises(1);
    }, 300);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (debounceRef.current) clearTimeout(debounceRef.current);
    fetchExercises(1);
  };

  const hasActiveFilters = Boolean(
    search ||
      selectedEquipment ||
      selectedSkillLevel ||
      selectedPattern ||
      selectedExerciseType ||
      selectedMechanics ||
      selectedForce
  );

  const resetFilters = () => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    const hadSelectFilters = Boolean(
      selectedEquipment ||
        selectedSkillLevel ||
        selectedPattern ||
        selectedExerciseType ||
        selectedMechanics ||
        selectedForce
    );
    searchRef.current = '';
    setSearch('');
    setSelectedEquipment('');
    setSelectedSkillLevel('');
    setSelectedPattern('');
    setSelectedExerciseType('');
    setSelectedMechanics('');
    setSelectedForce('');
    if (!hadSelectFilters) {
      fetchExercises(1);
    }
  };

  const openAddModal = () => {
    setModalError('');
    setEditModalItem(null);
    setForm(createExerciseFormState(null, metadata));
    setAddModalOpen(true);
  };

  const openEditModal = (ex) => {
    setModalError('');
    setEditModalItem(ex);
    setForm(createExerciseFormState(ex, metadata));
    setAddModalOpen(true);
  };

  const handleSaveExercise = async (e) => {
    e.preventDefault();
    const { error, payload } = validateAndBuildExercisePayload(form, metadata);
    if (error) {
      setModalError(error);
      return;
    }
    setSubmitting(true);
    setModalError('');

    try {
      if (editModalItem) {
        await adminApi.updateExercise(editModalItem._id, payload);
        showToast(`Updated "${payload.canonicalName}"`);
        setEditModalItem(null);
        setAddModalOpen(false);
      } else {
        await adminApi.createExercise(payload);
        showToast(`Added "${payload.canonicalName}"`);
        setAddModalOpen(false);
      }

      setForm(createExerciseFormState(null, metadata));
      fetchExercises(pagination.page);
    } catch (err) {
      setModalError(err?.message || 'Failed to save exercise');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteExercise = (ex) => {
    setConfirmExError('');
    setConfirmDeleteEx(ex);
  };

  const confirmDeleteExercise = async () => {
    if (!confirmDeleteEx) return;
    const exName = confirmDeleteEx.canonicalName || confirmDeleteEx.name || 'this exercise';
    setDeletingEx(true);
    setConfirmExError('');
    try {
      await adminApi.deleteExercise(confirmDeleteEx._id);
      showToast(`Unpublished "${exName}"`);
      setConfirmDeleteEx(null);
      const nextPage =
        exercises.length === 1 && pagination.page > 1 ? pagination.page - 1 : pagination.page;
      fetchExercises(nextPage);
    } catch (err) {
      setConfirmExError(err?.message || 'Failed to delete exercise');
    } finally {
      setDeletingEx(false);
    }
  };

  const handlePastedChange = (text) => {
    setImportReport(null);
    setModalError('');
    setPastedData(text);
    setParsedRows(parseExerciseImportRows(text, metadata));
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const content = evt.target?.result;
      if (typeof content === 'string') {
        handlePastedChange(content);
      }
    };
    reader.readAsText(file);
  };

  const handleCommitBulkImport = async () => {
    if (parsedRows.length === 0) return;
    setSubmitting(true);
    setModalError('');
    try {
      const res = await adminApi.bulkImportExercises(parsedRows);
      const report = res?.data || res;
      setImportReport(report);
      showToast(`Imported ${report?.imported ?? 0} exercises`);
      fetchExercises(1);
    } catch (err) {
      setModalError(err?.message || 'Bulk import failed');
    } finally {
      setSubmitting(false);
    }
  };

  const downloadSampleTemplate = () => {
    const csv = buildSampleExerciseCsv(metadata);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.setAttribute('download', 'RepReaper_Exercise_Template.csv');
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const pendingRequestsCount = requests.filter((r) => r.status === 'PENDING').length;

  return (
    <div className="space-y-6">
      <Toast toast={toast} onDismiss={dismissToast} />

      <PageHeader
        eyebrow="Movement taxonomy"
        icon={Dumbbell}
        title="Exercises"
        count={pagination.total}
        countLabel="Exercises"
        description="Manage canonical movements, biomechanics metadata, AI requests, and bulk imports."
        actions={
          <>
            <button
              type="button"
              onClick={() => fetchExercises(pagination.page)}
              disabled={loading}
              className="flex h-9 items-center gap-1.5 px-3 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-red-500' : ''}`} />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setModalError('');
                setExcelModalOpen(true);
                setImportReport(null);
                setPastedData('');
                setParsedRows([]);
              }}
              className="flex h-9 items-center gap-1.5 px-3.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs font-medium transition-colors cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4 text-zinc-300" />
              <span>Import CSV / Excel</span>
            </button>

            <button
              type="button"
              onClick={openAddModal}
              className="flex h-9 items-center gap-1.5 px-4 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition-all shadow-md shadow-red-600/20 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Exercise</span>
            </button>
          </>
        }
      />

      {metadataError && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-amber-950/30 border border-amber-500/40 text-amber-200 text-xs flex items-center justify-between gap-4"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>{metadataError}</span>
          </div>
          <button
            type="button"
            onClick={fetchMetadata}
            className="px-3 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-white font-semibold cursor-pointer shrink-0"
          >
            Retry Metadata
          </button>
        </div>
      )}

      {/* Tab Switcher */}
      <div className="flex items-center gap-2 border-b border-zinc-800/80 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('catalog')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer tabular-nums ${
            activeTab === 'catalog'
              ? 'bg-red-600 text-white'
              : 'bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800'
          }`}
        >
          Catalogue ({pagination.total ?? 0})
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveTab('requests');
            fetchRequests();
          }}
          className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
            activeTab === 'requests'
              ? 'bg-red-600 text-white'
              : 'bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>AI Exercise Requests</span>
          {pendingRequestsCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-white/20 text-white font-bold tabular-nums">
              {pendingRequestsCount}
            </span>
          )}
        </button>
      </div>

      {activeTab === 'requests' ? (
        <div className="space-y-4">
          {loadingRequests ? (
            <div className="p-8 text-center text-xs text-zinc-400">
              <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-red-500" />
              Loading exercise requests...
            </div>
          ) : requestsError ? (
            <div className="p-6 text-center rounded-xl bg-red-950/20 border border-red-500/30 text-red-300 text-xs space-y-3">
              <p className="font-semibold">{requestsError}</p>
              <button
                type="button"
                onClick={fetchRequests}
                className="px-4 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold cursor-pointer"
              >
                Retry Requests
              </button>
            </div>
          ) : requests.length === 0 ? (
            <div className="p-8 text-center bg-obsidian-panel rounded-xl border border-zinc-800 text-xs text-zinc-400">
              No user exercise requests pending review.
            </div>
          ) : (
            requests.map((reqItem) => (
              <ExerciseRequestCard
                key={reqItem._id}
                reqItem={reqItem}
                edits={requestEdits[reqItem._id] || {}}
                error={requestErrors[reqItem._id]}
                metadata={metadata}
                isProcessing={processingRequestId === reqItem._id}
                onFieldChange={(field, val) => {
                  setRequestErrors((prev) => ({ ...prev, [reqItem._id]: '' }));
                  setRequestEdits((prev) => ({
                    ...prev,
                    [reqItem._id]: { ...(prev[reqItem._id] || {}), [field]: val },
                  }));
                }}
                onApprove={handleApproveRequest}
                onReject={handleRejectRequest}
              />
            ))
          )}
        </div>
      ) : (
        <>
          {/* Search and Metadata Filters */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
              <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-2.5 w-4 h-4 text-zinc-500" />
                <input
                  type="text"
                  placeholder={EXERCISE_SEARCH_PLACEHOLDER}
                  value={search}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  className="w-full pl-9 pr-9 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-xs sm:text-sm text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-red-500 transition-colors"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => handleSearchChange('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-2.5 text-zinc-500 hover:text-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </form>

              <div className="flex flex-wrap items-center gap-2">
                <FilterSelect
                  ariaLabel="Filter by skill level"
                  allLabel="All Skill Levels"
                  value={selectedSkillLevel}
                  options={metadata.skillLevels}
                  onChange={setSelectedSkillLevel}
                />

                <FilterSelect
                  ariaLabel="Filter by movement pattern"
                  allLabel="All Movement Patterns"
                  value={selectedPattern}
                  options={metadata.movementPatterns}
                  onChange={setSelectedPattern}
                />

                <FilterSelect
                  ariaLabel="Filter by exercise type"
                  allLabel="All Types"
                  value={selectedExerciseType}
                  options={metadata.exerciseTypes}
                  onChange={setSelectedExerciseType}
                />

                <FilterSelect
                  ariaLabel="Filter by mechanics"
                  allLabel="All Mechanics"
                  value={selectedMechanics}
                  options={metadata.mechanicsTypes}
                  onChange={setSelectedMechanics}
                />

                <FilterSelect
                  ariaLabel="Filter by force"
                  allLabel="All Forces"
                  value={selectedForce}
                  options={metadata.forceTypes}
                  onChange={setSelectedForce}
                />

                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="px-3 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs text-zinc-400 hover:text-white transition-colors cursor-pointer"
                  >
                    Reset
                  </button>
                )}
              </div>
            </div>

            {/* Equipment Pills (driven by GET /api/v1/exercises/metadata) */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setSelectedEquipment('')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  selectedEquipment === ''
                    ? 'bg-zinc-800 text-white border border-zinc-700'
                    : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/60 border border-transparent'
                }`}
              >
                All Equipment
              </button>
              {metadata.equipmentTypes.map((eq) => (
                <button
                  type="button"
                  key={eq.value}
                  onClick={() => setSelectedEquipment(eq.value)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    selectedEquipment === eq.value
                      ? 'bg-zinc-800 text-white border border-zinc-700'
                      : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/60 border border-transparent'
                  }`}
                >
                  {eq.shortLabel || eq.label}
                </button>
              ))}
            </div>
          </div>

          {/* Exercises Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {loading && exercises.length === 0 ? (
              <div className="col-span-full py-16 text-center text-zinc-500 text-xs">
                <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-red-500" />
                Loading exercises...
              </div>
            ) : fetchError ? (
              <div className="col-span-full p-8 text-center rounded-2xl bg-red-950/20 border border-red-500/30 text-red-300 text-xs space-y-3">
                <p className="font-semibold">{fetchError}</p>
                <button
                  type="button"
                  onClick={() => fetchExercises(1)}
                  className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold text-xs transition-colors cursor-pointer"
                >
                  Retry Connection
                </button>
              </div>
            ) : exercises.length === 0 ? (
              <div className="col-span-full p-12 text-center rounded-2xl bg-obsidian-panel border border-zinc-800 text-zinc-400 text-xs space-y-3">
                <Dumbbell className="w-8 h-8 text-zinc-600 mx-auto" />
                <div>
                  {search.trim()
                    ? `No exercises found matching "${search.trim()}".`
                    : 'No exercises found for the selected filters.'}
                </div>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="px-3.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-semibold transition-colors cursor-pointer"
                  >
                    Reset Filters
                  </button>
                )}
              </div>
            ) : (
              exercises.map((ex) => (
                <ExerciseCatalogCard
                  key={ex._id}
                  exercise={ex}
                  metadata={metadata}
                  onEdit={openEditModal}
                  onDelete={handleDeleteExercise}
                />
              ))
            )}
          </div>

          <PaginationBar
            page={pagination.page}
            totalPages={pagination.totalPages}
            total={pagination.total}
            shownCount={exercises.length}
            itemLabel="catalogued movements"
            loading={loading}
            onPageChange={fetchExercises}
          />
        </>
      )}

      <ExerciseFormModal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        isEditing={Boolean(editModalItem)}
        title={
          editModalItem
            ? `Edit: ${editModalItem.canonicalName || editModalItem.name || 'Exercise'}`
            : 'Add Exercise Movement'
        }
        form={form}
        setForm={setForm}
        metadata={metadata}
        metadataLoading={metadataLoading}
        submitting={submitting}
        error={addModalOpen ? modalError : ''}
        onSubmit={handleSaveExercise}
      />

      <ExerciseBulkImportModal
        isOpen={excelModalOpen}
        onClose={() => setExcelModalOpen(false)}
        pastedData={pastedData}
        onPastedChange={handlePastedChange}
        onFileUpload={handleFileUpload}
        onDownloadTemplate={downloadSampleTemplate}
        parsedRows={parsedRows}
        importReport={importReport}
        submitting={submitting}
        error={excelModalOpen ? modalError : ''}
        onCommit={handleCommitBulkImport}
      />

      <ConfirmDialog
        isOpen={Boolean(confirmDeleteEx)}
        onClose={() => {
          setConfirmExError('');
          setConfirmDeleteEx(null);
        }}
        onConfirm={confirmDeleteExercise}
        isLoading={deletingEx}
        error={confirmExError}
        title="Delete Exercise"
        description={`Delete "${confirmDeleteEx?.canonicalName || confirmDeleteEx?.name || 'this exercise'}" from catalog?`}
        confirmLabel="Delete Exercise"
      />
    </div>
  );
};
