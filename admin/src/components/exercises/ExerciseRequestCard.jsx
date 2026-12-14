import React, { useState } from 'react';
import { Sparkles, Check, X, ZoomIn, ImageOff, ExternalLink, ShieldAlert, Cpu } from 'lucide-react';
import { StatusBadge } from '../ui/Badge';
import { Modal } from '../ui/Modal';
import {
  getMetadataOptionLabel,
  resolveRequestReviewValues,
} from '../../utils/exerciseMetadata';

function ReviewSelect({ label, disabled, value, options, onChange }) {
  return (
    <label className="text-[11px] text-zinc-400 space-y-1 block">
      <span>{label}</span>
      <select
        disabled={disabled || options.length === 0}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-2.5 py-1.5 rounded bg-zinc-950 border border-zinc-700 text-xs text-white focus:outline-none focus:border-red-500 disabled:opacity-50"
      >
        {options.length === 0 ? (
          <option value="">Loading...</option>
        ) : (
          options.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))
        )}
      </select>
    </label>
  );
}

function ReviewTextField({
  label,
  value,
  onChange,
  disabled,
  placeholder,
  maxLength,
  mono = false,
}) {
  return (
    <label className="text-[11px] text-zinc-400 space-y-1 block">
      <span>{label}</span>
      <input
        type="text"
        disabled={disabled}
        maxLength={maxLength}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`w-full px-2.5 py-1.5 rounded bg-zinc-950 border border-zinc-700 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-red-500 disabled:opacity-50 ${
          mono ? 'font-mono' : ''
        }`}
      />
    </label>
  );
}

function ReviewTextarea({ label, value, onChange, disabled, placeholder, rows = 3, maxLength }) {
  return (
    <label className="text-[11px] text-zinc-400 space-y-1 block">
      <span>{label}</span>
      <textarea
        rows={rows}
        disabled={disabled}
        maxLength={maxLength}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full px-2.5 py-1.5 rounded bg-zinc-950 border border-zinc-700 text-xs text-white placeholder-zinc-600 focus:outline-none focus:border-red-500 disabled:opacity-50"
      />
    </label>
  );
}

export const ExerciseRequestCard = ({
  reqItem,
  edits,
  error,
  metadata,
  isProcessing,
  onFieldChange,
  onApprove,
  onReject,
}) => {
  const [zoomOpen, setZoomOpen] = useState(false);
  const [failedImageUrl, setFailedImageUrl] = useState(null);

  const ai = reqItem.aiAnalysis || {};
  const resolvedValues = resolveRequestReviewValues(reqItem, edits, metadata);
  const isPending = reqItem.status === 'PENDING';
  const imageError = Boolean(reqItem.machineImageUrl) && failedImageUrl === reqItem.machineImageUrl;
  const hasImage = Boolean(reqItem.machineImageUrl) && !imageError;
  const isHttpImageUrl =
    typeof reqItem.machineImageUrl === 'string' && /^https?:\/\//i.test(reqItem.machineImageUrl);

  const aiBadges = [
    ai.exerciseType && getMetadataOptionLabel(ai.exerciseType, metadata?.exerciseTypes),
    ai.mechanics && getMetadataOptionLabel(ai.mechanics, metadata?.mechanicsTypes),
    ai.force && getMetadataOptionLabel(ai.force, metadata?.forceTypes),
    ai.laterality && getMetadataOptionLabel(ai.laterality, metadata?.lateralityTypes, { preferShort: true }),
    ai.movementPattern && getMetadataOptionLabel(ai.movementPattern, metadata?.movementPatterns, { preferShort: true }),
    ai.equipmentRequired && getMetadataOptionLabel(ai.equipmentRequired, metadata?.equipmentTypes, { preferShort: true }),
    ai.skillLevel && getMetadataOptionLabel(ai.skillLevel, metadata?.skillLevels),
  ].filter(Boolean);

  return (
    <div className="bg-obsidian-panel border border-zinc-800 rounded-xl p-5 space-y-4">
      <div className="flex flex-col md:flex-row gap-4 justify-between">
        <div className="flex flex-col sm:flex-row gap-4 w-full">
          {hasImage ? (
            <button
              type="button"
              onClick={() => setZoomOpen(true)}
              aria-label={`Zoom machine photo for ${reqItem.name}`}
              className="group relative w-32 h-32 rounded-lg overflow-hidden border border-zinc-700 shrink-0 bg-zinc-900 cursor-zoom-in focus:outline-none focus:ring-2 focus:ring-red-500"
            >
              <img
                src={reqItem.machineImageUrl}
                alt={reqItem.name}
                onError={() => setFailedImageUrl(reqItem.machineImageUrl)}
                className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
              />
              <span className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1 text-[11px] font-semibold text-white">
                <ZoomIn className="w-4 h-4" />
                Zoom
              </span>
            </button>
          ) : (
            <div
              aria-label="Machine photo unavailable"
              className="w-32 h-32 rounded-lg border border-dashed border-zinc-700 shrink-0 bg-zinc-900/70 flex flex-col items-center justify-center gap-1.5 p-2 text-center text-[11px] text-zinc-500"
            >
              <ImageOff className="w-5 h-5 text-zinc-600" />
              <span>{reqItem.machineImageUrl ? 'Preview unavailable' : 'No machine photo'}</span>
              {isHttpImageUrl && (
                <a
                  href={reqItem.machineImageUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[10px] text-red-400 hover:text-red-300"
                >
                  Open URL <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          )}

          <div className="space-y-2 flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base font-bold text-white">{reqItem.name}</h3>
              <StatusBadge status={reqItem.status} />
              {ai.confidence && (
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-zinc-800 text-zinc-300 border border-zinc-700">
                  AI Confidence: {ai.confidence}
                </span>
              )}
            </div>
            <p className="text-xs text-zinc-400">
              Target Muscle: <span className="text-zinc-200 font-medium">{reqItem.targetMuscle}</span>{' '}
              · Submitted by:{' '}
              <span className="text-zinc-200">{reqItem.userId?.email || 'Athlete'}</span>
            </p>
            <div className="text-xs text-zinc-300 bg-zinc-900/70 p-2.5 rounded-lg border border-zinc-800 space-y-1">
              <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                User Instructions
              </div>
              <p className="leading-relaxed">{reqItem.howItIsDone}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-xl bg-zinc-900/80 border border-zinc-800 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-red-400">
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI Vision Report &amp; Editable Approval Form</span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border ${
                ai.isRealExercise === false
                  ? 'bg-red-950/70 border-red-700 text-red-300'
                  : 'bg-emerald-950/60 border-emerald-700 text-emerald-300'
              }`}
            >
              {ai.isRealExercise === false && <ShieldAlert className="w-3 h-3" />}
              {ai.isRealExercise === false ? 'FLAGGED: FAKE / INVALID' : 'REAL EXERCISE'}
            </span>
            {aiBadges.map((badgeLabel, idx) => (
              <span
                key={`${badgeLabel}-${idx}`}
                className="px-2 py-0.5 rounded bg-zinc-950 border border-zinc-700 text-zinc-300"
              >
                {badgeLabel}
              </span>
            ))}
          </div>
        </div>

        {(ai.authenticityReason || ai.machineIdentified || ai.analysisSummary) && (
          <div className="rounded-lg bg-zinc-950/70 border border-zinc-800/80 p-3 space-y-1.5 text-xs">
            {ai.authenticityReason && (
              <div className={ai.isRealExercise === false ? 'text-red-300' : 'text-zinc-300'}>
                <span className="text-zinc-500 font-medium">Authenticity:</span>{' '}
                {ai.authenticityReason}
              </div>
            )}
            {ai.machineIdentified && (
              <div className="text-zinc-300 flex items-start gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-zinc-500 shrink-0 mt-0.5" />
                <span>
                  <span className="text-zinc-500 font-medium">Machine Identified:</span>{' '}
                  {ai.machineIdentified}
                </span>
              </div>
            )}
            {ai.analysisSummary && (
              <p className="text-zinc-300 leading-relaxed">
                <span className="text-zinc-500 font-medium">Summary:</span> {ai.analysisSummary}
              </p>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <ReviewTextField
            label="Exercise Code (Optional)"
            disabled={!isPending}
            maxLength={20}
            mono
            placeholder="Auto-generated (e.g. CH-001)"
            value={resolvedValues.exerciseCode}
            onChange={(val) => onFieldChange('exerciseCode', val.toUpperCase())}
          />

          <ReviewTextField
            label="Canonical Name"
            disabled={!isPending}
            maxLength={100}
            value={resolvedValues.canonicalName}
            onChange={(val) => onFieldChange('canonicalName', val)}
          />

          <ReviewTextField
            label="Primary Muscle"
            disabled={!isPending}
            maxLength={80}
            value={resolvedValues.primaryMuscle}
            onChange={(val) => onFieldChange('primaryMuscle', val)}
          />

          <div className="sm:col-span-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <ReviewTextField
              label="Secondary Muscles (comma-separated)"
              disabled={!isPending}
              placeholder="e.g. Triceps, Anterior Deltoid"
              value={resolvedValues.secondaryMuscles}
              onChange={(val) => onFieldChange('secondaryMuscles', val)}
            />

            <ReviewTextField
              label="Aliases (comma-separated)"
              disabled={!isPending}
              placeholder="e.g. Pec Deck, Machine Chest Fly"
              value={resolvedValues.aliases}
              onChange={(val) => onFieldChange('aliases', val)}
            />
          </div>

          <ReviewSelect
            label="Equipment"
            disabled={!isPending}
            value={resolvedValues.equipmentRequired}
            options={metadata?.equipmentTypes || []}
            onChange={(val) => onFieldChange('equipmentRequired', val)}
          />

          <ReviewSelect
            label="Movement Pattern"
            disabled={!isPending}
            value={resolvedValues.movementPattern}
            options={metadata?.movementPatterns || []}
            onChange={(val) => onFieldChange('movementPattern', val)}
          />

          <ReviewSelect
            label="Skill Level"
            disabled={!isPending}
            value={resolvedValues.skillLevel}
            options={metadata?.skillLevels || []}
            onChange={(val) => onFieldChange('skillLevel', val)}
          />

          <ReviewSelect
            label="Exercise Type"
            disabled={!isPending}
            value={resolvedValues.exerciseType}
            options={metadata?.exerciseTypes || []}
            onChange={(val) => onFieldChange('exerciseType', val)}
          />

          <ReviewSelect
            label="Mechanics"
            disabled={!isPending}
            value={resolvedValues.mechanics}
            options={metadata?.mechanicsTypes || []}
            onChange={(val) => onFieldChange('mechanics', val)}
          />

          <ReviewSelect
            label="Force"
            disabled={!isPending}
            value={resolvedValues.force}
            options={metadata?.forceTypes || []}
            onChange={(val) => onFieldChange('force', val)}
          />

          <ReviewSelect
            label="Laterality"
            disabled={!isPending}
            value={resolvedValues.laterality}
            options={metadata?.lateralityTypes || []}
            onChange={(val) => onFieldChange('laterality', val)}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
          <ReviewTextarea
            label="Instructions (one step per line)"
            disabled={!isPending}
            rows={3}
            placeholder="Step 1&#10;Step 2"
            value={resolvedValues.instructions}
            onChange={(val) => onFieldChange('instructions', val)}
          />

          <ReviewTextarea
            label="Coaching Cues (one cue per line)"
            disabled={!isPending}
            rows={3}
            placeholder="Keep shoulders down&#10;Control the eccentric"
            value={resolvedValues.coachingCues}
            onChange={(val) => onFieldChange('coachingCues', val)}
          />

          <ReviewTextarea
            label="Contraindications (one warning per line)"
            disabled={!isPending}
            rows={3}
            placeholder="Avoid deep stretch with shoulder pain"
            value={resolvedValues.contraindications}
            onChange={(val) => onFieldChange('contraindications', val)}
          />
        </div>

        <ReviewTextarea
          label="Admin Notes (Approval / Rejection Reason)"
          disabled={!isPending}
          rows={2}
          maxLength={500}
          placeholder="Optional audit note recorded with approval or rejection..."
          value={isPending ? resolvedValues.adminNotes : reqItem.adminNotes || resolvedValues.adminNotes}
          onChange={(val) => onFieldChange('adminNotes', val)}
        />

        {error && (
          <div className="p-2.5 rounded-lg bg-red-950/40 border border-red-500/40 text-red-200 text-xs" role="alert">
            {error}
          </div>
        )}

        {isPending && (
          <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-zinc-800">
            <button
              type="button"
              disabled={isProcessing}
              onClick={() => onReject(reqItem)}
              className="px-3.5 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <X className="w-3.5 h-3.5" />
              <span>Reject</span>
            </button>
            <button
              type="button"
              disabled={isProcessing}
              onClick={() => onApprove(reqItem)}
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{isProcessing ? 'Processing...' : 'Approve & Publish'}</span>
            </button>
          </div>
        )}
      </div>

      <Modal
        isOpen={zoomOpen}
        onClose={() => setZoomOpen(false)}
        title={`Machine Photo: ${reqItem.name}`}
        maxWidth="max-w-3xl"
      >
        <div className="space-y-3">
          <div className="rounded-xl overflow-hidden border border-zinc-800 bg-zinc-950 flex items-center justify-center max-h-[70vh]">
            <img
              src={reqItem.machineImageUrl}
              alt={reqItem.name}
              className="max-h-[70vh] w-auto object-contain"
            />
          </div>
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Target Muscle: {reqItem.targetMuscle}</span>
            {isHttpImageUrl && (
              <a
                href={reqItem.machineImageUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-red-400 hover:text-red-300 font-medium"
              >
                Open original image <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
};
