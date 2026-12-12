import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Dumbbell,
  Search,
  Plus,
  FileSpreadsheet,
  Trash2,
  Edit2,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Upload,
  Download,
  Check,
  X,
  Sparkles,
} from 'lucide-react';
import { adminApi } from '../services/api';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';

const CATEGORIES = [
  { label: 'All Equipment', value: '' },
  { label: 'Barbell', value: 'BARBELL' },
  { label: 'Dumbbells', value: 'DUMBBELLS' },
  { label: 'Cables', value: 'CABLES' },
  { label: 'Machines', value: 'MACHINES' },
  { label: 'Bodyweight', value: 'BODYWEIGHT' },
  { label: 'Kettlebell', value: 'KETTLEBELL' },
  { label: 'Bands', value: 'RESISTANCE_BANDS' },
  { label: 'Pull-Up Bar', value: 'PULL_UP_BAR' },
  { label: 'Full Gym', value: 'FULL_GYM' },
];

const MOVEMENT_PATTERNS = [
  { label: 'Horizontal Push (Bench, Press)', value: 'PUSH_HORIZONTAL' },
  { label: 'Vertical Push (Overhead Press)', value: 'PUSH_VERTICAL' },
  { label: 'Horizontal Pull (Row)', value: 'PULL_HORIZONTAL' },
  { label: 'Vertical Pull (Pull-Up, Lat Pulldown)', value: 'PULL_VERTICAL' },
  { label: 'Squat', value: 'SQUAT' },
  { label: 'Hinge (Deadlift, RDL)', value: 'HINGE' },
  { label: 'Core', value: 'CORE' },
  { label: 'Isolation (Curls, Extensions)', value: 'ISOLATION' },
  { label: 'Carry', value: 'CARRY' },
];

const EQUIPMENT_OPTIONS = [
  { label: 'Barbell', value: 'BARBELL' },
  { label: 'Dumbbells', value: 'DUMBBELLS' },
  { label: 'Cables', value: 'CABLES' },
  { label: 'Machines', value: 'MACHINES' },
  { label: 'Bodyweight', value: 'BODYWEIGHT' },
  { label: 'Kettlebell', value: 'KETTLEBELL' },
  { label: 'Resistance Bands', value: 'RESISTANCE_BANDS' },
  { label: 'Pull-Up Bar', value: 'PULL_UP_BAR' },
  { label: 'Full Gym', value: 'FULL_GYM' },
];

export const ExercisesPage = () => {
  const [exercises, setExercises] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 18, total: 0, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedSkillLevel, setSelectedSkillLevel] = useState('');
  const [selectedPattern, setSelectedPattern] = useState('');
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null);
  const [toast, setToast] = useState(null);
  const [activeTab, setActiveTab] = useState('catalog'); // 'catalog' | 'requests'
  const [requests, setRequests] = useState([]);
  const [loadingRequests, setLoadingRequests] = useState(false);
  const [processingRequestId, setProcessingRequestId] = useState(null);
  const [requestEdits, setRequestEdits] = useState({});

  // Modals state
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editModalItem, setEditModalItem] = useState(null);
  const [excelModalOpen, setExcelModalOpen] = useState(false);
  const [modalError, setModalError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Single Exercise Form
  const [form, setForm] = useState({
    canonicalName: '',
    equipmentRequired: 'BARBELL',
    movementPattern: 'PUSH_HORIZONTAL',
    primaryMuscle: 'Chest',
    skillLevel: 'BEGINNER',
    instructions: '',
    isPublished: true,
  });

  // Bulk Import state
  const [pastedData, setPastedData] = useState('');
  const [parsedRows, setParsedRows] = useState([]);
  const [importReport, setImportReport] = useState(null);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const searchRef = useRef('');
  const debounceRef = useRef(null);
  const requestCounterRef = useRef(0);

  const fetchExercises = useCallback(async (page = 1) => {
    const reqId = ++requestCounterRef.current;
    setLoading(true);
    setFetchError(null);
    try {
      const params = {
        page,
        limit: 18,
        search: searchRef.current.trim() || undefined,
        equipmentRequired: selectedCategory || undefined,
        skillLevel: selectedSkillLevel || undefined,
        movementPattern: selectedPattern || undefined,
      };

      const res = await adminApi.getAdminExercises(params);

      if (reqId !== requestCounterRef.current) return;
      const payload = res?.data || res;
      if (payload) {
        setExercises(payload.exercises || (Array.isArray(payload) ? payload : []));
        if (payload.pagination) setPagination(payload.pagination);
      }
    } catch (err) {
      if (reqId !== requestCounterRef.current) return;
      console.error('[ExercisesPage] Fetch error:', err);
      setFetchError('Failed to load exercises. Please check your network connection and try again.');
      setExercises([]);
    } finally {
      if (reqId === requestCounterRef.current) setLoading(false);
    }
  }, [selectedCategory, selectedSkillLevel, selectedPattern]);

  const fetchRequests = useCallback(async () => {
    setLoadingRequests(true);
    try {
      const res = await adminApi.getExerciseRequests({ limit: 50 });
      const list = res?.data?.requests || res?.requests || [];
      setRequests(Array.isArray(list) ? list : []);
    } catch {
      // Non-fatal
    } finally {
      setLoadingRequests(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => {
      fetchExercises(1);
    });
  }, [fetchExercises]);

  useEffect(() => {
    Promise.resolve().then(() => {
      fetchRequests();
    });
  }, [fetchRequests]);

  const handleApproveRequest = async (reqItem) => {
    setProcessingRequestId(reqItem._id);
    try {
      const overrides = requestEdits[reqItem._id] || {};
      await adminApi.approveExerciseRequest(reqItem._id, overrides);
      setToast({ type: 'success', text: `Approved and published "${overrides.canonicalName || reqItem.aiAnalysis?.canonicalName || reqItem.name}"!` });
      await Promise.all([fetchRequests(), fetchExercises(1)]);
    } catch (err) {
      setToast({ type: 'error', text: err?.message || 'Failed to approve exercise request' });
    } finally {
      setProcessingRequestId(null);
    }
  };

  const handleRejectRequest = async (reqItem) => {
    setProcessingRequestId(reqItem._id);
    try {
      const notes = requestEdits[reqItem._id]?.adminNotes || '';
      await adminApi.rejectExerciseRequest(reqItem._id, { adminNotes: notes });
      setToast({ type: 'success', text: `Rejected "${reqItem.name}".` });
      await fetchRequests();
    } catch (err) {
      setToast({ type: 'error', text: err?.message || 'Failed to reject exercise request' });
    } finally {
      setProcessingRequestId(null);
    }
  };

  useEffect(() => () => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
  }, []);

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

  const resetFilters = () => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    searchRef.current = '';
    setSearch('');
    setSelectedCategory('');
    setSelectedSkillLevel('');
    setSelectedPattern('');
    if (!selectedCategory && !selectedSkillLevel && !selectedPattern) {
      fetchExercises(1);
    }
  };

  // Save Single Exercise (Create or Update)
  const handleSaveExercise = async (e) => {
    e.preventDefault();
    const trimmedName = form.canonicalName.trim();
    const trimmedMuscle = form.primaryMuscle.trim();
    if (trimmedName.length < 2) {
      setModalError('Exercise name must be at least 2 characters.');
      return;
    }
    if (trimmedMuscle.length < 2) {
      setModalError('Primary target muscle must be at least 2 characters.');
      return;
    }
    setSubmitting(true);
    setModalError('');

    try {
      const payload = {
        canonicalName: trimmedName,
        movementPattern: form.movementPattern,
        primaryMuscle: trimmedMuscle,
        equipmentRequired: form.equipmentRequired,
        skillLevel: form.skillLevel,
        instructions: form.instructions
          ? form.instructions.split('\n').map((s) => s.trim()).filter(Boolean)
          : [],
        isPublished: Boolean(form.isPublished),
      };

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

      setForm({
        canonicalName: '',
        equipmentRequired: 'BARBELL',
        movementPattern: 'PUSH_HORIZONTAL',
        primaryMuscle: 'Chest',
        skillLevel: 'BEGINNER',
        instructions: '',
        isPublished: true,
      });
      fetchExercises(pagination.page);
    } catch (err) {
      setModalError(err?.message || 'Failed to save exercise');
    } finally {
      setSubmitting(false);
    }
  };

  const [confirmDeleteEx, setConfirmDeleteEx] = useState(null);
  const [confirmExError, setConfirmExError] = useState('');
  const [deletingEx, setDeletingEx] = useState(false);

  // Delete Exercise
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
      showToast(`Deleted "${exName}"`);
      setConfirmDeleteEx(null);
      const nextPage = exercises.length === 1 && pagination.page > 1 ? pagination.page - 1 : pagination.page;
      fetchExercises(nextPage);
    } catch (err) {
      setConfirmExError(err?.message || 'Failed to delete exercise');
    } finally {
      setDeletingEx(false);
    }
  };

  const splitDelimitedLine = (line, delimiter) => {
    if (delimiter === '\t') {
      return line.split('\t').map((c) => c.replace(/^["']|["']$/g, '').trim());
    }
    const cols = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === delimiter && !inQuotes) {
        cols.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    cols.push(current.trim());
    return cols;
  };

  // Parse CSV or Spreadsheet paste
  const parseRows = (text) => {
    const lines = text.trim().split(/\r?\n/);
    if (lines.length === 0) return [];

    const firstNonEmptyLine = lines.find((l) => l.trim()) || '';
    const delimiter = firstNonEmptyLine.includes('\t') ? '\t' : ',';
    const rows = [];
    const first = firstNonEmptyLine.toLowerCase();
    const hasHeader = first.includes('name') || first.includes('exercise') || first.includes('muscle');
    const start = hasHeader ? 1 : 0;

    for (let i = start; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      const parts = splitDelimitedLine(line, delimiter);

      if (parts[0]) {
        let equip = (parts[3] || 'BARBELL').toUpperCase().replace(/\s+/g, '_');
        if (equip === 'DUMBBELL') equip = 'DUMBBELLS';
        if (equip === 'CABLE') equip = 'CABLES';
        if (equip === 'MACHINE') equip = 'MACHINES';
        const pattern = (parts[1] || 'ISOLATION').toUpperCase().replace(/\s+/g, '_');
        const skill = (parts[4] || 'BEGINNER').toUpperCase().replace(/\s+/g, '_');

        rows.push({
          canonicalName: parts[0],
          movementPattern: pattern,
          primaryMuscle: parts[2] || 'Full Body',
          equipmentRequired: equip,
          skillLevel: skill,
          instructions: parts[5] ? [parts[5]] : [],
        });
      }
    }
    return rows;
  };

  const handlePastedChange = (text) => {
    setPastedData(text);
    setParsedRows(parseRows(text));
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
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
      setImportReport(res.data);
      showToast(`Imported ${res.data.imported} exercises successfully!`);
      fetchExercises(1);
    } catch (err) {
      setModalError(err?.message || 'Bulk import failed');
    } finally {
      setSubmitting(false);
    }
  };

  const downloadSampleTemplate = () => {
    const csv =
      'Name,MovementPattern,PrimaryMuscle,Equipment,SkillLevel,Instructions\n' +
      'Incline Dumbbell Press,PUSH_HORIZONTAL,Upper Chest,DUMBBELLS,INTERMEDIATE,Set bench to 30 degrees and press smoothly.\n' +
      'Romanian Deadlift,HINGE,Hamstrings,BARBELL,INTERMEDIATE,Hinge back at the hips with a flat back.\n' +
      'Cable Lateral Raise,ISOLATION,Lateral Deltoids,CABLES,BEGINNER,Pull cable across body leading with elbow.\n' +
      'Leg Press,SQUAT,Quadriceps,MACHINES,BEGINNER,Place feet shoulder-width and drive through heels.';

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

  return (
    <div className="space-y-6">
      {/* Toast Alert */}
      {toast && (
        <div className="fixed bottom-20 lg:bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-white text-xs font-semibold shadow-2xl animate-fade">
          <Check className="w-4 h-4 text-red-500" />
          <span>{toast}</span>
        </div>
      )}

      {/* Clean Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-800/80">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-display font-bold text-white tracking-tight flex items-center gap-2">
              <Dumbbell className="w-5 h-5 text-red-500" />
              Exercises
            </h1>
            {pagination.total > 0 && (
              <span className="px-2 py-0.5 rounded-full text-xs font-mono font-bold bg-zinc-900 text-zinc-300 border border-zinc-700">
                {pagination.total} Exercises
              </span>
            )}
          </div>
          <p className="text-xs sm:text-sm text-zinc-400 mt-0.5">
            Add exercises individually or import spreadsheet files in bulk.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => fetchExercises(pagination.page)}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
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
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 text-xs font-medium transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-zinc-300" />
            <span>Import CSV / Excel</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setModalError('');
              setEditModalItem(null);
              setForm({
                canonicalName: '',
                equipmentRequired: 'BARBELL',
                movementPattern: 'PUSH_HORIZONTAL',
                primaryMuscle: 'Chest',
                skillLevel: 'BEGINNER',
                instructions: '',
                isPublished: true,
              });
              setAddModalOpen(true);
            }}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition-all shadow-md shadow-red-600/20 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Exercise</span>
          </button>
        </div>
      </div>

      {/* Tab Switcher */}
      <div className="flex items-center gap-2 border-b border-zinc-800/80 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('catalog')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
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
          {requests.filter((r) => r.status === 'PENDING').length > 0 && (
            <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-white/20 text-white font-bold">
              {requests.filter((r) => r.status === 'PENDING').length}
            </span>
          )}
        </button>
      </div>

      {activeTab === 'requests' ? (
        <div className="space-y-4">
          {loadingRequests ? (
            <div className="p-8 text-center text-xs text-zinc-400">Loading exercise requests...</div>
          ) : requests.length === 0 ? (
            <div className="p-8 text-center bg-obsidian-panel rounded-xl border border-zinc-800 text-xs text-zinc-400">
              No user exercise requests yet.
            </div>
          ) : (
            requests.map((reqItem) => {
              const ai = reqItem.aiAnalysis || {};
              const edits = requestEdits[reqItem._id] || {};
              const updateEdit = (field, val) =>
                setRequestEdits((prev) => ({
                  ...prev,
                  [reqItem._id]: { ...(prev[reqItem._id] || {}), [field]: val },
                }));
              return (
                <div key={reqItem._id} className="bg-obsidian-panel border border-zinc-800 rounded-xl p-5 space-y-4">
                  <div className="flex flex-col md:flex-row gap-4 justify-between">
                    <div className="flex gap-4">
                      {reqItem.machineImageUrl && (
                        <img
                          src={reqItem.machineImageUrl}
                          alt={reqItem.name}
                          className="w-28 h-28 rounded-lg object-cover border border-zinc-700 shrink-0 bg-zinc-900"
                        />
                      )}
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-base font-bold text-white">{reqItem.name}</h3>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                              reqItem.status === 'PENDING'
                                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                                : reqItem.status === 'APPROVED'
                                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                  : 'bg-zinc-800 text-zinc-400'
                            }`}
                          >
                            {reqItem.status}
                          </span>
                          {ai.confidence && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-zinc-800 text-zinc-300">
                              AI Confidence: {ai.confidence}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-zinc-400">
                          Target Muscle: <span className="text-zinc-200">{reqItem.targetMuscle}</span> · Submitted by:{' '}
                          <span className="text-zinc-200">{reqItem.userId?.email || 'Athlete'}</span>
                        </p>
                        <p className="text-xs text-zinc-300 bg-zinc-900/70 p-2.5 rounded-lg border border-zinc-800">
                          {reqItem.howItIsDone}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* AI Analysis Report & Editable Form */}
                  <div className="rounded-xl bg-zinc-900/80 border border-zinc-800 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-red-400">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>AI Vision Report & Structured Form</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                        <span
                          className={`px-2 py-0.5 rounded border ${
                            ai.isRealExercise === false
                              ? 'bg-red-950/70 border-red-700 text-red-300'
                              : 'bg-emerald-950/60 border-emerald-700 text-emerald-300'
                          }`}
                        >
                          {ai.isRealExercise === false ? 'FLAGGED: FAKE / INVALID' : 'REAL EXERCISE'}
                        </span>
                        {ai.mechanics && (
                          <span className="px-2 py-0.5 rounded bg-zinc-950 border border-zinc-700 text-zinc-300">
                            {ai.mechanics}
                          </span>
                        )}
                        {ai.force && (
                          <span className="px-2 py-0.5 rounded bg-zinc-950 border border-zinc-700 text-zinc-300">
                            {ai.force}
                          </span>
                        )}
                      </div>
                    </div>
                    {ai.authenticityReason && (
                      <div className={`text-xs ${ai.isRealExercise === false ? 'text-red-300' : 'text-zinc-400'}`}>
                        <span className="text-zinc-500">Authenticity:</span> {ai.authenticityReason}
                      </div>
                    )}
                    {ai.machineIdentified && (
                      <div className="text-xs text-zinc-300">
                        <span className="text-zinc-500">Machine Identified:</span> {ai.machineIdentified}
                      </div>
                    )}
                    {ai.analysisSummary && (
                      <p className="text-xs text-zinc-300 leading-relaxed">{ai.analysisSummary}</p>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                      <label className="text-[11px] text-zinc-400 space-y-1">
                        Canonical Name
                        <input
                          disabled={reqItem.status !== 'PENDING'}
                          value={edits.canonicalName ?? ai.canonicalName ?? reqItem.name}
                          onChange={(e) => updateEdit('canonicalName', e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded bg-zinc-950 border border-zinc-700 text-xs text-white"
                        />
                      </label>
                      <label className="text-[11px] text-zinc-400 space-y-1">
                        Primary Muscle
                        <input
                          disabled={reqItem.status !== 'PENDING'}
                          value={edits.primaryMuscle ?? ai.primaryMuscle ?? reqItem.targetMuscle}
                          onChange={(e) => updateEdit('primaryMuscle', e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded bg-zinc-950 border border-zinc-700 text-xs text-white"
                        />
                      </label>
                      <label className="text-[11px] text-zinc-400 space-y-1">
                        Equipment
                        <select
                          disabled={reqItem.status !== 'PENDING'}
                          value={edits.equipmentRequired ?? ai.equipmentRequired ?? 'MACHINES'}
                          onChange={(e) => updateEdit('equipmentRequired', e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded bg-zinc-950 border border-zinc-700 text-xs text-white"
                        >
                          {EQUIPMENT_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                          ))}
                        </select>
                      </label>
                      <label className="text-[11px] text-zinc-400 space-y-1">
                        Movement Pattern
                        <select
                          disabled={reqItem.status !== 'PENDING'}
                          value={edits.movementPattern ?? ai.movementPattern ?? 'ISOLATION'}
                          onChange={(e) => updateEdit('movementPattern', e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded bg-zinc-950 border border-zinc-700 text-xs text-white"
                        >
                          {MOVEMENT_PATTERNS.map((opt) => (
                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                          ))}
                        </select>
                      </label>
                      <label className="text-[11px] text-zinc-400 space-y-1">
                        Laterality
                        <select
                          disabled={reqItem.status !== 'PENDING'}
                          value={edits.laterality ?? ai.laterality ?? 'BILATERAL'}
                          onChange={(e) => updateEdit('laterality', e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded bg-zinc-950 border border-zinc-700 text-xs text-white"
                        >
                          <option value="BILATERAL">Bilateral (Both Sides)</option>
                          <option value="UNILATERAL">Unilateral (Single Side)</option>
                        </select>
                      </label>
                      <label className="text-[11px] text-zinc-400 space-y-1">
                        Skill Level
                        <select
                          disabled={reqItem.status !== 'PENDING'}
                          value={edits.skillLevel ?? ai.skillLevel ?? 'BEGINNER'}
                          onChange={(e) => updateEdit('skillLevel', e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded bg-zinc-950 border border-zinc-700 text-xs text-white"
                        >
                          <option value="BEGINNER">Beginner</option>
                          <option value="INTERMEDIATE">Intermediate</option>
                          <option value="ADVANCED">Advanced</option>
                        </select>
                      </label>
                    </div>

                    {reqItem.status === 'PENDING' && (
                      <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-zinc-800">
                        <button
                          type="button"
                          disabled={processingRequestId === reqItem._id}
                          onClick={() => handleRejectRequest(reqItem)}
                          className="px-3.5 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Reject</span>
                        </button>
                        <button
                          type="button"
                          disabled={processingRequestId === reqItem._id}
                          onClick={() => handleApproveRequest(reqItem)}
                          className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{processingRequestId === reqItem._id ? 'Processing...' : 'Approve & Publish'}</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : (
      <>
      {/* Search and Filters */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          {/* Search */}
          <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-zinc-500" />
            <input
              type="text"
              placeholder="Search exercises by name or muscle..."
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
            <select
              aria-label="Filter by skill level"
              value={selectedSkillLevel}
              onChange={(e) => setSelectedSkillLevel(e.target.value)}
              className="px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-zinc-300 focus:outline-none focus:border-red-500"
            >
              <option value="">All Skill Levels</option>
              <option value="BEGINNER">Beginner</option>
              <option value="INTERMEDIATE">Intermediate</option>
              <option value="ADVANCED">Advanced</option>
            </select>

            <select
              aria-label="Filter by movement pattern"
              value={selectedPattern}
              onChange={(e) => setSelectedPattern(e.target.value)}
              className="px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-zinc-300 focus:outline-none focus:border-red-500"
            >
              <option value="">All Movement Patterns</option>
              {MOVEMENT_PATTERNS.map((mp) => (
                <option key={mp.value} value={mp.value}>
                  {mp.label}
                </option>
              ))}
            </select>

            {(search || selectedCategory || selectedSkillLevel || selectedPattern) && (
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

        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {CATEGORIES.map((cat) => (
            <button
              type="button"
              key={cat.label}
              onClick={() => setSelectedCategory(cat.value)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                selectedCategory === cat.value
                  ? 'bg-zinc-800 text-white border border-zinc-700'
                  : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/60 border border-transparent'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Clean Exercises Cards Grid */}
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
            {(search || selectedCategory || selectedSkillLevel || selectedPattern) && (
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
          exercises.map((ex) => {
            const displayName = ex.canonicalName || ex.name || 'Unnamed Exercise';
            return (
            <div
              key={ex._id}
              className="p-4 rounded-xl bg-obsidian-panel border border-zinc-800/90 hover:border-zinc-700 transition-all flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-center justify-between mb-2 gap-1.5">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-zinc-800/80 text-zinc-300">
                      {ex.equipmentRequired || ex.category || 'BARBELL'}
                    </span>
                    <span
                      className={`text-[9px] font-mono font-semibold px-1.5 py-0.5 rounded border ${
                        ex.isPublished !== false
                          ? 'bg-zinc-900 text-white border-zinc-700'
                          : 'bg-zinc-900 text-zinc-500 border-zinc-800'
                      }`}
                    >
                      {ex.isPublished !== false ? 'PUBLISHED' : 'DRAFT'}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-zinc-500 uppercase">
                    {ex.skillLevel || 'BEGINNER'}
                  </span>
                </div>

                <h3 className="font-bold text-sm text-white line-clamp-1">{displayName}</h3>

                <p className="text-xs text-zinc-400 mt-1 line-clamp-2">
                  {Array.isArray(ex.instructions) && ex.instructions.length > 0
                    ? ex.instructions.join(' ')
                    : typeof ex.instructions === 'string'
                    ? ex.instructions
                    : 'Standard gym strength movement.'}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-zinc-800/80 flex items-center justify-between text-xs">
                <span className="text-[11px] text-zinc-400 font-mono">
                  Muscle: <strong className="text-zinc-200">{ex.primaryMuscle || 'Full Body'}</strong>
                </span>

                <div className="flex items-center gap-1 opacity-70 group-hover:opacity-100 transition-opacity">
                  <button
                    type="button"
                    onClick={() => {
                      setModalError('');
                      setEditModalItem(ex);
                      setForm({
                        canonicalName: ex.canonicalName || ex.name || '',
                        equipmentRequired: ex.equipmentRequired || 'BARBELL',
                        movementPattern: ex.movementPattern || 'PUSH_HORIZONTAL',
                        primaryMuscle: ex.primaryMuscle || 'Chest',
                        skillLevel: ex.skillLevel || 'BEGINNER',
                        instructions: Array.isArray(ex.instructions) ? ex.instructions.join('\n') : (ex.instructions || ''),
                        isPublished: ex.isPublished !== false,
                      });
                      setAddModalOpen(true);
                    }}
                    title="Edit"
                    aria-label={`Edit ${displayName}`}
                    className="p-1.5 rounded-md hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors cursor-pointer"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    disabled={ex.isPublished === false}
                    onClick={() => handleDeleteExercise(ex)}
                    title={ex.isPublished === false ? 'Already Draft' : 'Unpublish'}
                    aria-label={`Delete ${displayName}`}
                    className="p-1.5 rounded-md hover:bg-red-950/50 text-zinc-400 hover:text-red-400 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
            );
          })
        )}
      </div>

      {/* Pagination */}
      <div className="py-3 px-4 bg-obsidian-panel rounded-xl border border-zinc-800/80 flex items-center justify-between text-xs text-zinc-400">
        <div>
          Showing {exercises.length} of {pagination.total ?? 0} catalogued movements
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => fetchExercises(pagination.page - 1)}
            disabled={pagination.page <= 1 || loading}
            aria-label="Previous page"
            className="p-1 rounded bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 text-zinc-300 cursor-pointer disabled:cursor-not-allowed"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="font-mono text-zinc-300">
            Page {pagination.page} / {pagination.totalPages || 1}
          </span>
          <button
            type="button"
            onClick={() => fetchExercises(pagination.page + 1)}
            disabled={pagination.page >= pagination.totalPages || loading}
            aria-label="Next page"
            className="p-1 rounded bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 text-zinc-300 cursor-pointer disabled:cursor-not-allowed"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
      </>
      )}

      {/* Modal 1: Add / Edit Single Exercise */}
      <Modal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title={editModalItem ? `Edit: ${editModalItem.canonicalName || editModalItem.name || 'Exercise'}` : 'Add Exercise Movement'}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSaveExercise} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">
              Exercise Name:
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={100}
              placeholder="e.g. Incline Dumbbell Bench Press"
              value={form.canonicalName}
              onChange={(e) => setForm({ ...form, canonicalName: e.target.value })}
              className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-xs sm:text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-red-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                Equipment:
              </label>
              <select
                value={form.equipmentRequired}
                onChange={(e) => setForm({ ...form, equipmentRequired: e.target.value })}
                className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-xs text-zinc-100 focus:outline-none focus:border-red-500"
              >
                {EQUIPMENT_OPTIONS.map((eq) => (
                  <option key={eq.value} value={eq.value}>
                    {eq.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                Movement Pattern:
              </label>
              <select
                value={form.movementPattern}
                onChange={(e) => setForm({ ...form, movementPattern: e.target.value })}
                className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-xs text-zinc-100 focus:outline-none focus:border-red-500"
              >
                {MOVEMENT_PATTERNS.map((mp) => (
                  <option key={mp.value} value={mp.value}>
                    {mp.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                Primary Target Muscle:
              </label>
              <input
                type="text"
                required
                minLength={2}
                placeholder="e.g. Upper Chest, Hamstrings"
                value={form.primaryMuscle}
                onChange={(e) => setForm({ ...form, primaryMuscle: e.target.value })}
                className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-xs text-zinc-100 focus:outline-none focus:border-red-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                Skill Level:
              </label>
              <select
                value={form.skillLevel}
                onChange={(e) => setForm({ ...form, skillLevel: e.target.value })}
                className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-xs text-zinc-100 focus:outline-none focus:border-red-500"
              >
                <option value="BEGINNER">BEGINNER</option>
                <option value="INTERMEDIATE">INTERMEDIATE</option>
                <option value="ADVANCED">ADVANCED</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">
              Instructions (Optional):
            </label>
            <textarea
              rows={3}
              placeholder="Key form cues and setup instructions..."
              value={form.instructions}
              onChange={(e) => setForm({ ...form, instructions: e.target.value })}
              className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-red-500"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={Boolean(form.isPublished)}
              onChange={(e) => setForm({ ...form, isPublished: e.target.checked })}
              className="w-4 h-4 accent-red-600 rounded bg-zinc-900 border-zinc-700"
            />
            <span>Publish to Exercise Library</span>
          </label>

          {modalError && addModalOpen && (
            <div className="p-2.5 rounded-lg bg-red-950/40 border border-red-500/40 text-red-200 text-xs" role="alert">
              {modalError}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAddModalOpen(false)}
              className="px-4 py-2 rounded-lg bg-zinc-800 text-zinc-300 text-xs font-medium cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              {submitting ? 'Saving...' : editModalItem ? 'Update Exercise' : 'Save Exercise'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal 2: Bulk Import via Excel / CSV */}
      <Modal
        isOpen={excelModalOpen}
        onClose={() => setExcelModalOpen(false)}
        title="Import Exercises via Excel / CSV"
        maxWidth="max-w-2xl"
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Choose a `.csv` file or copy & paste rows directly from Excel.</span>
            <button
              type="button"
              onClick={downloadSampleTemplate}
              className="text-xs text-red-400 hover:text-red-300 font-medium inline-flex items-center gap-1 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Sample CSV
            </button>
          </div>

          {/* Upload Button */}
          <div>
            <label className="inline-flex items-center gap-2 px-3.5 py-2 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-700 rounded-lg text-xs font-semibold cursor-pointer">
              <Upload className="w-4 h-4 text-zinc-300" />
              <span>Select CSV File</span>
              <input type="file" accept=".csv,.txt" onChange={handleFileUpload} className="hidden" />
            </label>
          </div>

          {/* Paste area */}
          <div>
            <textarea
              rows={4}
              placeholder="Paste tab-separated or comma-separated rows here (Name, MovementPattern, PrimaryMuscle, Equipment, SkillLevel, Instructions)..."
              value={pastedData}
              onChange={(e) => handlePastedChange(e.target.value)}
              className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-xs font-mono text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-red-500"
            />
          </div>

          {/* Preview */}
          {parsedRows.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-white">
                Ready to Import: {parsedRows.length} Exercises
              </div>

              <div className="max-h-40 overflow-y-auto rounded-lg border border-zinc-800 bg-zinc-950">
                <table className="w-full text-left text-[11px] font-mono">
                  <thead>
                    <tr className="bg-zinc-900 border-b border-zinc-800 text-zinc-400">
                      <th className="py-1.5 px-3">Name</th>
                      <th className="py-1.5 px-3">Equipment</th>
                      <th className="py-1.5 px-3">Muscle</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-900">
                    {parsedRows.slice(0, 5).map((r, i) => (
                      <tr key={i}>
                        <td className="py-1 px-3 font-semibold text-zinc-200">{r.canonicalName}</td>
                        <td className="py-1 px-3 text-zinc-400">{r.equipmentRequired}</td>
                        <td className="py-1 px-3 text-zinc-400">{r.primaryMuscle}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {parsedRows.length > 5 && (
                  <div className="p-1.5 text-center text-[10px] text-zinc-500 bg-zinc-900 border-t border-zinc-800">
                    + {parsedRows.length - 5} more...
                  </div>
                )}
              </div>
            </div>
          )}

          {importReport && (
            <div className="p-3 rounded-lg bg-zinc-900 border border-zinc-700 text-white text-xs space-y-1">
              <div className="font-semibold">
                Import Completed: {importReport.imported} imported, {importReport.skipped} skipped.
              </div>
              {Array.isArray(importReport.errors) && importReport.errors.length > 0 && (
                <ul className="text-[11px] text-amber-300 list-disc pl-4 space-y-0.5 max-h-24 overflow-y-auto">
                  {importReport.errors.slice(0, 8).map((errItem, idx) => (
                    <li key={idx}>
                      {typeof errItem === 'string'
                        ? errItem
                        : `${errItem.canonicalName || errItem.name || `Row ${idx + 1}`}: ${errItem.error || errItem.message || 'Skipped'}`}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {modalError && excelModalOpen && (
            <div className="p-2.5 rounded-lg bg-red-950/40 border border-red-500/40 text-red-200 text-xs" role="alert">
              {modalError}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-zinc-800">
            <button
              type="button"
              onClick={() => setExcelModalOpen(false)}
              className="px-4 py-2 rounded-lg bg-zinc-800 text-zinc-300 text-xs cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              disabled={parsedRows.length === 0 || submitting}
              onClick={handleCommitBulkImport}
              className="px-5 py-2 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
            >
              {submitting ? 'Importing...' : `Import ${parsedRows.length} Exercises`}
            </button>
          </div>
        </div>
      </Modal>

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
