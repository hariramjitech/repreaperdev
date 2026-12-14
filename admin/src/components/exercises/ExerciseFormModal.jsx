import React from 'react';
import { RefreshCw } from 'lucide-react';
import { Modal } from '../ui/Modal';

function MetadataSelect({ label, value, options, onChange, disabled }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-zinc-300 mb-1">{label}</label>
      <select
        value={value}
        disabled={disabled || options.length === 0}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-xs text-zinc-100 focus:outline-none focus:border-red-500 disabled:opacity-50"
      >
        {options.length === 0 ? (
          <option value="">Loading metadata...</option>
        ) : (
          options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))
        )}
      </select>
    </div>
  );
}

export const ExerciseFormModal = ({
  isOpen,
  onClose,
  isEditing,
  title,
  form,
  setForm,
  metadata,
  metadataLoading,
  submitting,
  error,
  onSubmit,
}) => (
  <Modal isOpen={isOpen} onClose={onClose} title={title} maxWidth="max-w-2xl">
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-zinc-300 mb-1">
              Exercise Name *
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

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">
              Exercise Code
            </label>
            <input
              type="text"
              maxLength={20}
              placeholder="Auto (e.g. CH-001)"
              value={form.exerciseCode}
              onChange={(e) => setForm({ ...form, exerciseCode: e.target.value.toUpperCase() })}
              className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-xs font-mono text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-red-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">
              Primary Target Muscle *
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={80}
              placeholder="e.g. Upper Chest, Hamstrings"
              value={form.primaryMuscle}
              onChange={(e) => setForm({ ...form, primaryMuscle: e.target.value })}
              className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-red-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">
              Secondary Muscles (comma-separated)
            </label>
            <input
              type="text"
              placeholder="e.g. Triceps, Anterior Deltoid"
              value={form.secondaryMuscles || ''}
              onChange={(e) => setForm({ ...form, secondaryMuscles: e.target.value })}
              className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-red-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-300 mb-1">
            Aliases (comma-separated)
          </label>
          <input
            type="text"
            placeholder="e.g. Incline DB Press, 30-Degree Chest Press"
            value={form.aliases || ''}
            onChange={(e) => setForm({ ...form, aliases: e.target.value })}
            className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-red-500"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <MetadataSelect
            label="Equipment *"
            value={form.equipmentRequired}
            options={metadata?.equipmentTypes || []}
            disabled={metadataLoading}
            onChange={(val) => setForm({ ...form, equipmentRequired: val })}
          />

          <MetadataSelect
            label="Movement Pattern *"
            value={form.movementPattern}
            options={metadata?.movementPatterns || []}
            disabled={metadataLoading}
            onChange={(val) => setForm({ ...form, movementPattern: val })}
          />

          <MetadataSelect
            label="Skill Level *"
            value={form.skillLevel}
            options={metadata?.skillLevels || []}
            disabled={metadataLoading}
            onChange={(val) => setForm({ ...form, skillLevel: val })}
          />

          <MetadataSelect
            label="Exercise Type *"
            value={form.exerciseType}
            options={metadata?.exerciseTypes || []}
            disabled={metadataLoading}
            onChange={(val) => setForm({ ...form, exerciseType: val })}
          />

          <MetadataSelect
            label="Laterality *"
            value={form.laterality}
            options={metadata?.lateralityTypes || []}
            disabled={metadataLoading}
            onChange={(val) => setForm({ ...form, laterality: val })}
          />

          <MetadataSelect
            label="Mechanics *"
            value={form.mechanics}
            options={metadata?.mechanicsTypes || []}
            disabled={metadataLoading}
            onChange={(val) => setForm({ ...form, mechanics: val })}
          />

          <MetadataSelect
            label="Force *"
            value={form.force}
            options={metadata?.forceTypes || []}
            disabled={metadataLoading}
            onChange={(val) => setForm({ ...form, force: val })}
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-zinc-300 mb-1">
            Instructions (one per line)
          </label>
          <textarea
            rows={2}
            placeholder="Setup and execution steps (one per line)..."
            value={form.instructions}
            onChange={(e) => setForm({ ...form, instructions: e.target.value })}
            className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-red-500"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">
              Coaching Cues (one per line)
            </label>
            <textarea
              rows={2}
              placeholder="Retract shoulder blades&#10;Control the lowering phase"
              value={form.coachingCues || ''}
              onChange={(e) => setForm({ ...form, coachingCues: e.target.value })}
              className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-red-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-300 mb-1">
              Contraindications (one per line)
            </label>
            <textarea
              rows={2}
              placeholder="Avoid excessive flare with shoulder pain"
              value={form.contraindications || ''}
              onChange={(e) => setForm({ ...form, contraindications: e.target.value })}
              className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-red-500"
            />
          </div>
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
      </div>

      {error && (
        <div className="p-2.5 rounded-lg bg-red-950/40 border border-red-500/40 text-red-200 text-xs" role="alert">
          {error}
        </div>
      )}

      <div className="flex justify-end gap-2 pt-2 border-t border-zinc-800">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-medium cursor-pointer transition-colors"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting || metadataLoading}
          className="px-5 py-2 rounded-lg bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
        >
          {submitting && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
          <span>{submitting ? 'Saving...' : isEditing ? 'Update Exercise' : 'Save Exercise'}</span>
        </button>
      </div>
    </form>
  </Modal>
);
