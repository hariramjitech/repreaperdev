import React, { useState, useEffect, useCallback } from 'react';
import {
  Search,
  Plus,
  Trash2,
  Edit2,
  RefreshCw,
  Check,
  Layers,
  X,
} from 'lucide-react';
import { adminApi } from '../services/api';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';

const SPLIT_TYPES = [
  'FULL_BODY',
  'UPPER_LOWER',
  'PUSH_PULL_LEGS',
  'ARNOLD_SPLIT',
  'BRO_SPLIT',
  'POWERLIFTING',
  'CALISTHENICS',
  'CUSTOM',
];

const DEFAULT_SCHEDULE = [
  { dayNumber: 1, dayName: 'Day 1 - Push Focus', exercises: [] },
  { dayNumber: 2, dayName: 'Day 2 - Pull Focus', exercises: [] },
  { dayNumber: 3, dayName: 'Day 3 - Legs Focus', exercises: [] },
];

const DEFAULT_FORM = {
  name: '',
  description: '',
  splitType: 'PUSH_PULL_LEGS',
  daysPerWeek: 3,
  intensityNumber: 2.0,
  schedule: JSON.stringify(DEFAULT_SCHEDULE, null, 2),
};

export const TemplatesPage = () => {
  const [templates, setTemplates] = useState([]);
  const [search, setSearch] = useState('');
  const [splitFilter, setSplitFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null);
  const [toast, setToast] = useState(null);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [modalError, setModalError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState(DEFAULT_FORM);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const fetchTemplates = useCallback(async () => {
    setLoading(true);
    setFetchError(null);
    try {
      const res = await adminApi.getAdminTemplates();
      const payload = res?.data || res;
      const list = payload?.routines || (Array.isArray(payload) ? payload : []);
      setTemplates(list);
    } catch (err) {
      console.error('[TemplatesPage] Fetch error:', err);
      setFetchError('Failed to load routine templates. Please check your network connection and try again.');
      setTemplates([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(fetchTemplates);
  }, [fetchTemplates]);

  const openCreateModal = () => {
    setEditingItem(null);
    setModalError('');
    setForm(DEFAULT_FORM);
    setIsModalOpen(true);
  };

  const openEditModal = (tpl) => {
    setEditingItem(tpl);
    setModalError('');
    setForm({
      name: tpl.name || '',
      description: tpl.description || '',
      splitType: tpl.splitType || 'CUSTOM',
      daysPerWeek: tpl.daysPerWeek || 3,
      intensityNumber: typeof tpl.intensityNumber === 'number' ? tpl.intensityNumber : 2.0,
      schedule: JSON.stringify(tpl.schedule || [], null, 2),
    });
    setIsModalOpen(true);
  };

  const handleSaveTemplate = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;

    let scheduleData;
    try {
      scheduleData = JSON.parse(form.schedule);
      if (!Array.isArray(scheduleData)) throw new Error('Schedule must be an array of days');
      if (scheduleData.length < 1 || scheduleData.length > 7) {
        throw new Error('Schedule must contain between 1 and 7 training days');
      }
    } catch (jsonErr) {
      setModalError(`Invalid schedule JSON: ${jsonErr.message}`);
      return;
    }

    setSubmitting(true);
    setModalError('');
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        splitType: form.splitType,
        daysPerWeek: Number(form.daysPerWeek) || 1,
        intensityNumber: Number(form.intensityNumber) || 1.0,
        schedule: scheduleData,
      };

      if (editingItem) {
        await adminApi.updateTemplate(editingItem._id, payload);
        showToast(`Updated "${payload.name}" successfully`);
      } else {
        await adminApi.createTemplate(payload);
        showToast(`Created template "${payload.name}"`);
      }

      setIsModalOpen(false);
      fetchTemplates();
    } catch (err) {
      setModalError(err?.message || 'Failed to save template');
    } finally {
      setSubmitting(false);
    }
  };

  const [confirmArchiveTpl, setConfirmArchiveTpl] = useState(null);
  const [confirmTplError, setConfirmTplError] = useState('');
  const [archivingTpl, setArchivingTpl] = useState(false);

  const handleDeleteTemplate = (tpl) => {
    setConfirmTplError('');
    setConfirmArchiveTpl(tpl);
  };

  const confirmArchiveTemplate = async () => {
    if (!confirmArchiveTpl) return;
    setArchivingTpl(true);
    setConfirmTplError('');
    try {
      await adminApi.archiveTemplate(confirmArchiveTpl._id);
      showToast(`Archived template "${confirmArchiveTpl.name}"`);
      setConfirmArchiveTpl(null);
      fetchTemplates();
    } catch (err) {
      setConfirmTplError(err?.message || 'Failed to archive template');
    } finally {
      setArchivingTpl(false);
    }
  };

  const filteredTemplates = templates.filter((tpl) => {
    const matchesSplit = !splitFilter || tpl.splitType === splitFilter;
    const isArchived = tpl.isPublished === false;
    const matchesStatus =
      statusFilter === 'ALL' ||
      (statusFilter === 'ARCHIVED' && isArchived) ||
      (statusFilter === 'PUBLISHED' && !isArchived);
    const matchesSearch =
      !search.trim() ||
      (tpl.name && tpl.name.toLowerCase().includes(search.toLowerCase())) ||
      (tpl.description && tpl.description.toLowerCase().includes(search.toLowerCase())) ||
      (tpl.splitType && tpl.splitType.toLowerCase().includes(search.toLowerCase()));
    return matchesSplit && matchesStatus && matchesSearch;
  });

  return (
    <div className="space-y-6">
      {/* Toast */}
      {toast && (
        <div className="fixed bottom-20 lg:bottom-6 right-6 z-50 bg-zinc-900 text-white px-4 py-2.5 rounded-xl shadow-2xl text-xs font-semibold flex items-center gap-2 border border-zinc-700 animate-fade">
          <Check className="w-4 h-4 text-red-500" />
          <span>{toast}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-800">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Layers className="w-4 h-4 text-red-500" />
            <span className="text-[10px] font-mono font-bold tracking-widest text-red-500 uppercase">
              System Blueprints
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-display font-bold text-white tracking-tight">
              Routine Split Templates
            </h1>
            {templates.length > 0 && (
              <span className="px-2 py-0.5 rounded-full text-xs font-mono font-semibold bg-zinc-900 text-zinc-300 border border-zinc-700">
                {templates.length} Blueprints
              </span>
            )}
          </div>
          <p className="text-xs text-zinc-400 mt-0.5">
            Manage system routine splits (PPL, Upper-Lower, Arnold Split) deployed to athletes.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => fetchTemplates()}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-red-500' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition-all shadow-md shadow-red-600/20 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Template</span>
          </button>
        </div>
      </div>

      {/* Search & Split Filter */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative max-w-md w-full">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-zinc-500" />
          <input
            type="text"
            placeholder="Search templates by split or name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-9 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-xs sm:text-sm text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-red-500 transition-colors"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-2.5 text-zinc-500 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Filter by publish status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-zinc-300 focus:outline-none focus:border-red-500"
          >
            <option value="ALL">All Statuses</option>
            <option value="PUBLISHED">Published</option>
            <option value="ARCHIVED">Archived</option>
          </select>

          <select
            aria-label="Filter by split type"
            value={splitFilter}
            onChange={(e) => setSplitFilter(e.target.value)}
            className="px-3 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-xs text-zinc-300 focus:outline-none focus:border-red-500"
          >
            <option value="">All Split Types</option>
            {SPLIT_TYPES.map((t) => (
              <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>
            ))}
          </select>

          {(search || splitFilter || statusFilter !== 'ALL') && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setSplitFilter('');
                setStatusFilter('ALL');
              }}
              className="px-3 py-2 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs text-zinc-400 hover:text-white transition-colors cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Templates Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {loading && templates.length === 0 ? (
          <div className="col-span-full py-16 text-center text-zinc-500 text-xs">
            <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-red-500" />
            Loading routine blueprints...
          </div>
        ) : fetchError ? (
          <div className="col-span-full p-8 text-center rounded-2xl bg-red-950/20 border border-red-500/30 text-red-300 text-xs space-y-3">
            <p className="font-semibold">{fetchError}</p>
            <button
              onClick={fetchTemplates}
              className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold text-xs transition-colors cursor-pointer"
            >
              Retry Connection
            </button>
          </div>
        ) : filteredTemplates.length === 0 ? (
          <div className="col-span-full p-12 text-center rounded-2xl bg-obsidian-panel border border-zinc-800 text-zinc-400 text-xs space-y-3">
            <Layers className="w-8 h-8 text-zinc-600 mx-auto" />
            <div>
              {search.trim() || splitFilter
                ? 'No routine templates match the current filters.'
                : 'No routine templates found.'}
            </div>
            {(search || splitFilter) && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setSplitFilter('');
                }}
                className="px-3.5 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-semibold transition-colors cursor-pointer"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          filteredTemplates.map((tpl) => (
            <div
              key={tpl._id}
              className="p-4 rounded-xl bg-obsidian-panel border border-zinc-800/90 hover:border-zinc-700 transition-all flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-zinc-800/80 text-zinc-300">
                      {tpl.splitType || 'CUSTOM'}
                    </span>
                    <span
                      className={`text-[9px] font-mono font-semibold px-1.5 py-0.5 rounded border ${
                        tpl.isPublished !== false
                          ? 'bg-zinc-900 text-white border-zinc-700'
                          : 'bg-zinc-900 text-zinc-500 border-zinc-800'
                      }`}
                    >
                      {tpl.isPublished !== false ? 'PUBLISHED' : 'ARCHIVED'}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-zinc-500">
                    {tpl.daysPerWeek || 1} DAYS / WEEK
                  </span>
                </div>

                <h3 className="font-bold text-sm text-white line-clamp-1">{tpl.name}</h3>
                <p className="text-xs text-zinc-400 mt-1 line-clamp-2">{tpl.description || 'No description provided.'}</p>

                <div className="mt-3 pt-3 border-t border-zinc-800/60 flex items-center justify-between text-[11px] font-mono text-zinc-400">
                  <span>{(tpl.schedule || []).length} scheduled training days</span>
                  <span className="px-2 py-0.5 rounded bg-red-950/50 border border-red-500/30 text-red-400 font-bold">
                    ⚡ INTENSITY: {tpl.intensityNumber ?? 1.0}x
                  </span>
                </div>
              </div>

              <div className="mt-3 pt-3 border-t border-zinc-800/60 flex items-center justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => openEditModal(tpl)}
                  title="Edit Template"
                  aria-label={`Edit ${tpl.name}`}
                  className="p-1.5 rounded-md hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors cursor-pointer"
                >
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={tpl.isPublished === false}
                  onClick={() => handleDeleteTemplate(tpl)}
                  title={tpl.isPublished === false ? 'Already Archived' : 'Archive Template'}
                  aria-label={`Archive ${tpl.name}`}
                  className="p-1.5 rounded-md hover:bg-red-950/50 text-zinc-400 hover:text-red-400 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modal */}
      {isModalOpen && (
        <Modal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          title={editingItem ? 'Edit Routine Template' : 'Create Routine Blueprint'}
        >
          <form onSubmit={handleSaveTemplate} className="space-y-4 text-xs">
            <div>
              <label className="block text-zinc-300 font-semibold mb-1">
                Template Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Push Pull Legs - Hypertrophy Split"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-700 text-white focus:outline-none focus:border-red-500 font-medium"
              />
            </div>

            <div>
              <label className="block text-zinc-300 font-semibold mb-1">
                Description
              </label>
              <textarea
                rows="2"
                placeholder="Brief description of training methodology..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-700 text-white focus:outline-none focus:border-red-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-zinc-300 font-semibold mb-1">
                  Split Type
                </label>
                <select
                  value={form.splitType}
                  onChange={(e) => setForm({ ...form, splitType: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-700 text-white focus:outline-none focus:border-red-500 font-mono"
                >
                  {SPLIT_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-zinc-300 font-semibold mb-1">
                  Days Per Week
                </label>
                <input
                  type="number"
                  min="1"
                  max="7"
                  value={form.daysPerWeek}
                  onChange={(e) => setForm({ ...form, daysPerWeek: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-700 text-white focus:outline-none focus:border-red-500 font-mono"
                />
              </div>
            </div>

            <div className="p-3 rounded-lg bg-zinc-950/60 border border-zinc-800/80 space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-zinc-200 font-semibold text-xs flex items-center gap-1.5">
                  <span className="text-red-400">⚡</span> Intensity Number (Admin Only)
                </label>
                <span className="font-mono text-red-400 font-bold text-xs bg-red-950/50 px-2 py-0.5 rounded border border-red-500/30">
                  {Number(form.intensityNumber || 1.0).toFixed(1)}x XP Multiplier
                </span>
              </div>
              <input
                type="number"
                step="0.1"
                min="0.5"
                max="5.0"
                value={form.intensityNumber}
                onChange={(e) => setForm({ ...form, intensityNumber: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-700 text-white focus:outline-none focus:border-red-500 font-mono"
              />
              <p className="text-[10px] text-zinc-400 leading-relaxed">
                Hidden from regular web app. Calibrated so ~2.0x intense workouts award up to 22 XP, taking ~2 months of intense training to reach 990 XP (1 rank tier).
              </p>
            </div>

            <div>
              <label className="block text-zinc-300 font-semibold mb-1">
                Schedule (JSON Array) *
              </label>
              <textarea
                rows="6"
                required
                value={form.schedule}
                onChange={(e) => setForm({ ...form, schedule: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-700 text-white font-mono text-[11px] focus:outline-none focus:border-red-500"
              />
            </div>

            {modalError && (
              <div className="p-2.5 rounded-lg bg-red-950/40 border border-red-500/40 text-red-200 text-xs" role="alert">
                {modalError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-4 border-t border-zinc-800">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-semibold transition-colors cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold transition-all shadow-md shadow-red-600/30 flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {submitting && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                <span>{editingItem ? 'Save Changes' : 'Create Template'}</span>
              </button>
            </div>
          </form>
        </Modal>
      )}

      <ConfirmDialog
        isOpen={Boolean(confirmArchiveTpl)}
        onClose={() => {
          setConfirmTplError('');
          setConfirmArchiveTpl(null);
        }}
        onConfirm={confirmArchiveTemplate}
        isLoading={archivingTpl}
        error={confirmTplError}
        title="Archive Template"
        description={`Unpublish and archive template "${confirmArchiveTpl?.name || ''}"?`}
        confirmLabel="Archive Template"
      />
    </div>
  );
};
