import React, { useState, useEffect } from 'react';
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
  AlertCircle,
  HelpCircle,
  X,
} from 'lucide-react';
import { adminApi } from '../services/api';
import { Modal } from '../components/ui/Modal';

const MOVEMENT_PATTERNS = [
  'SQUAT',
  'HINGE',
  'PUSH_HORIZONTAL',
  'PUSH_VERTICAL',
  'PULL_HORIZONTAL',
  'PULL_VERTICAL',
  'CARRY',
  'CORE',
  'ISOLATION',
];

const EQUIPMENT_TYPES = [
  'BARBELL',
  'DUMBBELLS',
  'BODYWEIGHT',
  'KETTLEBELL',
  'CABLES',
  'MACHINES',
  'RESISTANCE_BANDS',
  'PULL_UP_BAR',
  'FULL_GYM',
];

const SKILL_LEVELS = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'];

export const ExercisesPage = () => {
  const [exercises, setExercises] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 18, total: 0, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  // Modals state
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editModalItem, setEditModalItem] = useState(null);
  const [excelModalOpen, setExcelModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Single Exercise Form
  const [singleForm, setSingleForm] = useState({
    canonicalName: '',
    movementPattern: 'PUSH_HORIZONTAL',
    primaryMuscle: 'Chest',
    secondaryMuscles: '',
    equipmentRequired: 'BARBELL',
    skillLevel: 'BEGINNER',
    instructions: '',
  });

  // Excel / CSV Import State
  const [importPastedText, setImportPastedText] = useState('');
  const [parsedPreview, setParsedPreview] = useState([]);
  const [importReport, setImportReport] = useState(null);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const fetchExercises = async (page = 1) => {
    setLoading(true);
    try {
      const res = await adminApi.getExercises({
        page,
        limit: pagination.limit,
        search: search.trim() || undefined,
        category: category || undefined,
      });

      if (res?.data) {
        setExercises(res.data.exercises || []);
        if (res.data.pagination) setPagination(res.data.pagination);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExercises(1);
  }, [category]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchExercises(1);
  };

  // 1. Submit Single Exercise (Create or Update)
  const handleSaveSingle = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const payload = {
        canonicalName: singleForm.canonicalName.trim(),
        movementPattern: singleForm.movementPattern,
        primaryMuscle: singleForm.primaryMuscle.trim(),
        secondaryMuscles: singleForm.secondaryMuscles
          ? singleForm.secondaryMuscles.split(',').map((s) => s.trim()).filter(Boolean)
          : [],
        equipmentRequired: singleForm.equipmentRequired,
        skillLevel: singleForm.skillLevel,
        instructions: singleForm.instructions
          ? singleForm.instructions.split('\n').map((i) => i.trim()).filter(Boolean)
          : [],
        isPublished: true,
      };

      if (editModalItem) {
        await adminApi.updateExercise(editModalItem._id, payload);
        showToast(`Updated "${payload.canonicalName}"`);
        setEditModalItem(null);
      } else {
        await adminApi.createExercise(payload);
        showToast(`Created new exercise "${payload.canonicalName}"`);
        setAddModalOpen(false);
      }

      setSingleForm({
        canonicalName: '',
        movementPattern: 'PUSH_HORIZONTAL',
        primaryMuscle: 'Chest',
        secondaryMuscles: '',
        equipmentRequired: 'BARBELL',
        skillLevel: 'BEGINNER',
        instructions: '',
      });
      fetchExercises(pagination.page);
    } catch (err) {
      alert(err.message || 'Failed to save exercise');
    } finally {
      setSubmitting(false);
    }
  };

  // 2. Delete Exercise
  const handleDelete = async (ex) => {
    if (!confirm(`Are you sure you want to delete "${ex.name}"?`)) return;
    try {
      await adminApi.deleteExercise(ex._id);
      showToast(`Deleted "${ex.name}"`);
      fetchExercises(pagination.page);
    } catch (err) {
      alert(err.message || 'Failed to delete exercise');
    }
  };

  // 3. Parse CSV / Excel text
  const parseSpreadsheetData = (text) => {
    const lines = text.trim().split('\n');
    if (lines.length === 0) return [];

    const delimiter = text.includes('\t') ? '\t' : ',';
    const parsed = [];

    // Check if line 1 is header
    const firstLine = lines[0].toLowerCase();
    const hasHeader = firstLine.includes('name') || firstLine.includes('exercise') || firstLine.includes('muscle');
    const startIdx = hasHeader ? 1 : 0;

    for (let i = startIdx; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      const cols = line.split(delimiter).map((c) => c.replace(/^["']|["']$/g, '').trim());
      if (cols.length > 0 && cols[0]) {
        parsed.push({
          canonicalName: cols[0],
          movementPattern: cols[1] && MOVEMENT_PATTERNS.includes(cols[1].toUpperCase()) ? cols[1].toUpperCase() : 'ISOLATION',
          primaryMuscle: cols[2] || 'Full Body',
          equipmentRequired: cols[3] && EQUIPMENT_TYPES.includes(cols[3].toUpperCase()) ? cols[3].toUpperCase() : 'BARBELL',
          skillLevel: cols[4] && SKILL_LEVELS.includes(cols[4].toUpperCase()) ? cols[4].toUpperCase() : 'BEGINNER',
          instructions: cols[5] ? [cols[5]] : [],
        });
      }
    }

    return parsed;
  };

  const handlePastedTextChange = (text) => {
    setImportPastedText(text);
    const parsed = parseSpreadsheetData(text);
    setParsedPreview(parsed);
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result;
      if (typeof content === 'string') {
        handlePastedTextChange(content);
      }
    };
    reader.readAsText(file);
  };

  const handleCommitBulkImport = async () => {
    if (parsedPreview.length === 0) {
      alert('No valid exercise rows detected to import.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await adminApi.bulkImportExercises(parsedPreview);
      setImportReport(res.data);
      showToast(`Imported ${res.data.imported} exercises successfully!`);
      fetchExercises(1);
    } catch (err) {
      alert(err.message || 'Bulk import failed');
    } finally {
      setSubmitting(false);
    }
  };

  const downloadSampleCsv = () => {
    const csvContent =
      'Name,MovementPattern,PrimaryMuscle,Equipment,SkillLevel,Instructions\n' +
      'Incline Barbell Bench Press,PUSH_HORIZONTAL,Upper Chest,BARBELL,INTERMEDIATE,Set bench to 30 degrees and press upward.\n' +
      'Bulgarian Split Squat,SQUAT,Quadriceps,DUMBBELLS,INTERMEDIATE,Place rear foot on bench and lower until front thigh is parallel.\n' +
      'Romanian Deadlift,HINGE,Hamstrings,BARBELL,INTERMEDIATE,Hinge at the hips while maintaining a neutral spine.\n' +
      'Lat Pulldown,PULL_VERTICAL,Lats,CABLES,BEGINNER,Pull bar down toward upper collarbone focusing on scapular depression.';

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'RepReaper_Exercise_Import_Template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-3 rounded-xl bg-emerald-950 border border-emerald-500/50 text-emerald-300 text-sm shadow-xl shadow-black/60">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black font-brand tracking-wide text-white flex items-center gap-2">
            <Dumbbell className="w-6 h-6 text-red-500" />
            Exercise Movement Catalog
          </h1>
          <p className="text-zinc-400 text-xs sm:text-sm mt-0.5">
            Add exercises one-by-one or import in bulk via Excel / CSV spreadsheet files.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={downloadSampleCsv}
            title="Download CSV Template"
            className="flex items-center gap-1.5 px-3 py-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 rounded-lg text-xs font-medium cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Template
          </button>

          <button
            onClick={() => {
              setExcelModalOpen(true);
              setImportReport(null);
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-white rounded-lg text-xs font-semibold cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-400" /> Import Excel / CSV
          </button>

          <button
            onClick={() => {
              setEditModalItem(null);
              setSingleForm({
                canonicalName: '',
                movementPattern: 'PUSH_HORIZONTAL',
                primaryMuscle: 'Chest',
                secondaryMuscles: '',
                equipmentRequired: 'BARBELL',
                skillLevel: 'BEGINNER',
                instructions: '',
              });
              setAddModalOpen(true);
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-red-600 hover:bg-red-500 text-white rounded-lg text-xs font-bold shadow-lg shadow-red-600/20 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Exercise
          </button>
        </div>
      </div>

      {/* Search and Category Filter */}
      <div className="p-4 rounded-xl bg-[#12161c] border border-zinc-800/80">
        <form onSubmit={handleSearch} className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-zinc-500" />
            <input
              type="text"
              placeholder="Search exercise by movement name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-xs sm:text-sm text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-red-500"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-zinc-300 focus:outline-none focus:border-red-500"
            >
              <option value="">All Categories</option>
              <option value="BARBELL">BARBELL</option>
              <option value="DUMBBELL">DUMBBELL</option>
              <option value="BODYWEIGHT">BODYWEIGHT</option>
              <option value="CABLE">CABLE</option>
              <option value="MACHINE">MACHINE</option>
            </select>

            <button
              type="submit"
              className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white rounded-lg text-xs font-semibold"
            >
              Search
            </button>
          </div>
        </form>
      </div>

      {/* Exercises Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading && exercises.length === 0 ? (
          <div className="col-span-full py-12 text-center text-zinc-500 text-xs">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-red-500" />
            Querying exercises database...
          </div>
        ) : exercises.length === 0 ? (
          <div className="col-span-full py-12 text-center text-zinc-400 text-xs reaper-card p-8">
            <Dumbbell className="w-8 h-8 text-zinc-600 mx-auto mb-2" />
            No exercises match your search criteria.
          </div>
        ) : (
          exercises.map((ex) => (
            <div
              key={ex._id}
              className="reaper-card p-4 flex flex-col justify-between hover:border-zinc-700 transition-all"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="px-2 py-0.5 rounded bg-zinc-800 text-zinc-300 text-[10px] font-mono font-bold">
                    {ex.equipmentRequired || ex.category || 'BARBELL'}
                  </span>
                  <span className="text-[10px] font-mono text-zinc-500 uppercase">
                    {ex.skillLevel || 'BEGINNER'}
                  </span>
                </div>

                <h3 className="font-bold text-sm text-zinc-100 line-clamp-1">{ex.name}</h3>
                <p className="text-xs text-zinc-400 mt-1 line-clamp-2">
                  {Array.isArray(ex.instructions) && ex.instructions.length > 0
                    ? ex.instructions.join(' ')
                    : typeof ex.instructions === 'string'
                    ? ex.instructions
                    : 'Standard strength movement.'}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-zinc-800/80 flex items-center justify-between">
                <span className="text-[11px] font-mono text-zinc-400">
                  Target: <strong className="text-zinc-200">{ex.primaryMuscle || 'Full Body'}</strong>
                </span>

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => {
                      setEditModalItem(ex);
                      setSingleForm({
                        canonicalName: ex.name || '',
                        movementPattern: ex.movementPattern || 'PUSH_HORIZONTAL',
                        primaryMuscle: ex.primaryMuscle || '',
                        secondaryMuscles: Array.isArray(ex.secondaryMuscles) ? ex.secondaryMuscles.join(', ') : '',
                        equipmentRequired: ex.equipmentRequired || 'BARBELL',
                        skillLevel: ex.skillLevel || 'BEGINNER',
                        instructions: Array.isArray(ex.instructions) ? ex.instructions.join('\n') : (ex.instructions || ''),
                      });
                      setAddModalOpen(true);
                    }}
                    title="Edit Exercise"
                    className="p-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={() => handleDelete(ex)}
                    title="Delete Exercise"
                    className="p-1 rounded bg-zinc-800 hover:bg-rose-950 text-zinc-400 hover:text-rose-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Pagination */}
      <div className="py-3 px-4 bg-zinc-900/60 rounded-xl border border-zinc-800 flex items-center justify-between text-xs text-zinc-400">
        <div>Showing {exercises.length} of {pagination.total} cataloged movements</div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => fetchExercises(pagination.page - 1)}
            disabled={pagination.page <= 1 || loading}
            className="p-1 rounded bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 text-zinc-300"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="font-mono text-zinc-300">
            Page {pagination.page} / {pagination.totalPages || 1}
          </span>
          <button
            onClick={() => fetchExercises(pagination.page + 1)}
            disabled={pagination.page >= pagination.totalPages || loading}
            className="p-1 rounded bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 text-zinc-300"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Modal 1: Add / Edit Single Exercise */}
      <Modal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title={editModalItem ? `Edit: ${editModalItem.name}` : 'Add New Exercise Movement'}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSaveSingle} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">
              Movement Name:
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Incline Dumbbell Bench Press"
              value={singleForm.canonicalName}
              onChange={(e) => setSingleForm({ ...singleForm, canonicalName: e.target.value })}
              className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-sm text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-red-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                Movement Pattern:
              </label>
              <select
                value={singleForm.movementPattern}
                onChange={(e) => setSingleForm({ ...singleForm, movementPattern: e.target.value })}
                className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-xs text-zinc-100 focus:outline-none focus:border-red-500"
              >
                {MOVEMENT_PATTERNS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                Equipment Required:
              </label>
              <select
                value={singleForm.equipmentRequired}
                onChange={(e) => setSingleForm({ ...singleForm, equipmentRequired: e.target.value })}
                className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-xs text-zinc-100 focus:outline-none focus:border-red-500"
              >
                {EQUIPMENT_TYPES.map((eq) => (
                  <option key={eq} value={eq}>
                    {eq}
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
                placeholder="e.g. Upper Chest"
                value={singleForm.primaryMuscle}
                onChange={(e) => setSingleForm({ ...singleForm, primaryMuscle: e.target.value })}
                className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-xs text-zinc-100 focus:outline-none focus:border-red-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-300 mb-1">
                Skill Level:
              </label>
              <select
                value={singleForm.skillLevel}
                onChange={(e) => setSingleForm({ ...singleForm, skillLevel: e.target.value })}
                className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-xs text-zinc-100 focus:outline-none focus:border-red-500"
              >
                {SKILL_LEVELS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">
              Secondary Muscles (Comma separated):
            </label>
            <input
              type="text"
              placeholder="e.g. Triceps, Anterior Deltoids"
              value={singleForm.secondaryMuscles}
              onChange={(e) => setSingleForm({ ...singleForm, secondaryMuscles: e.target.value })}
              className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-xs text-zinc-100 focus:outline-none focus:border-red-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">
              Execution Instructions (Optional):
            </label>
            <textarea
              rows={3}
              placeholder="Step-by-step biomechanical cues..."
              value={singleForm.instructions}
              onChange={(e) => setSingleForm({ ...singleForm, instructions: e.target.value })}
              className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-red-500"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAddModalOpen(false)}
              className="px-4 py-2 rounded-lg bg-zinc-800 text-zinc-300 text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold"
            >
              {submitting ? 'Saving...' : editModalItem ? 'Update Movement' : 'Save Movement'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal 2: Bulk Import via Excel / CSV */}
      <Modal
        isOpen={excelModalOpen}
        onClose={() => setExcelModalOpen(false)}
        title="Bulk Import Exercises via Excel / CSV"
        maxWidth="max-w-3xl"
      >
        <div className="space-y-4">
          <div className="p-3 rounded-lg bg-zinc-900 border border-zinc-800 text-xs text-zinc-300 flex items-start justify-between gap-3">
            <div>
              <p className="font-semibold text-zinc-100 mb-0.5">Upload a file or copy & paste from your spreadsheet.</p>
              <p className="text-[11px] text-zinc-500">
                Columns recognized: <code className="text-red-400 font-mono">Name, MovementPattern, PrimaryMuscle, Equipment, SkillLevel, Instructions</code>
              </p>
            </div>
            <button
              onClick={downloadSampleCsv}
              className="px-2.5 py-1.5 rounded bg-zinc-800 hover:bg-zinc-700 text-xs text-zinc-300 shrink-0 inline-flex items-center gap-1"
            >
              <Download className="w-3.5 h-3.5" /> CSV Sample
            </button>
          </div>

          {/* File Upload Option */}
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 px-3.5 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 rounded-lg text-xs font-semibold cursor-pointer border border-zinc-700">
              <Upload className="w-4 h-4 text-emerald-400" /> Choose .CSV File
              <input
                type="file"
                accept=".csv,.txt"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
            <span className="text-xs text-zinc-500">or paste directly below</span>
          </div>

          {/* Paste Textarea */}
          <div>
            <textarea
              rows={5}
              placeholder="Paste tab-separated or comma-separated rows from Excel or Google Sheets here..."
              value={importPastedText}
              onChange={(e) => handlePastedTextChange(e.target.value)}
              className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-xs font-mono text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Preview Table */}
          {parsedPreview.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-emerald-400">
                  Ready to Import: {parsedPreview.length} Valid Exercises
                </span>
                <span className="text-zinc-500 text-[11px]">Previewing parsed data</span>
              </div>

              <div className="max-h-48 overflow-y-auto rounded-lg border border-zinc-800 bg-zinc-950/80">
                <table className="w-full text-left text-[11px] font-mono">
                  <thead>
                    <tr className="bg-zinc-900 border-b border-zinc-800 text-zinc-400">
                      <th className="py-2 px-3">Name</th>
                      <th className="py-2 px-3">Pattern</th>
                      <th className="py-2 px-3">Muscle</th>
                      <th className="py-2 px-3">Equipment</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-900">
                    {parsedPreview.slice(0, 10).map((row, idx) => (
                      <tr key={idx} className="hover:bg-zinc-900/40">
                        <td className="py-1.5 px-3 font-semibold text-zinc-200">{row.canonicalName}</td>
                        <td className="py-1.5 px-3 text-zinc-400">{row.movementPattern}</td>
                        <td className="py-1.5 px-3 text-zinc-400">{row.primaryMuscle}</td>
                        <td className="py-1.5 px-3 text-zinc-400">{row.equipmentRequired}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {parsedPreview.length > 10 && (
                  <div className="p-2 text-center text-[10px] text-zinc-500 bg-zinc-900/60 border-t border-zinc-800">
                    + {parsedPreview.length - 10} more exercises...
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Import Result Report */}
          {importReport && (
            <div className="p-3 rounded-lg bg-emerald-950/30 border border-emerald-500/40 text-emerald-200 text-xs">
              <div className="font-bold">Import Completed Successfully</div>
              <div className="text-[11px] mt-0.5">
                Imported: {importReport.imported} • Skipped: {importReport.skipped}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-zinc-800">
            <button
              type="button"
              onClick={() => setExcelModalOpen(false)}
              className="px-4 py-2 rounded-lg bg-zinc-800 text-zinc-300 text-xs"
            >
              Close
            </button>
            <button
              type="button"
              disabled={parsedPreview.length === 0 || submitting}
              onClick={handleCommitBulkImport}
              className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold shadow-lg shadow-emerald-600/20"
            >
              {submitting ? 'Importing Rows...' : `Commit Import (${parsedPreview.length})`}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
