import React from 'react';
import { Download, Upload, RefreshCw } from 'lucide-react';
import { Modal } from '../ui/Modal';

export const ExerciseBulkImportModal = ({
  isOpen,
  onClose,
  pastedData,
  onPastedChange,
  onFileUpload,
  onDownloadTemplate,
  parsedRows,
  importReport,
  submitting,
  error,
  onCommit,
}) => (
  <Modal
    isOpen={isOpen}
    onClose={onClose}
    title="Import Exercises via Excel / CSV"
    maxWidth="max-w-2xl"
  >
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs text-zinc-400">
        <span>Upload a `.csv` file or paste comma/tab-separated rows directly from Excel.</span>
        <button
          type="button"
          onClick={onDownloadTemplate}
          className="text-xs text-red-400 hover:text-red-300 font-medium inline-flex items-center gap-1 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" /> Sample CSV
        </button>
      </div>

      <div>
        <label className="inline-flex items-center gap-2 px-3.5 py-2 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 border border-zinc-700 rounded-lg text-xs font-semibold cursor-pointer transition-colors">
          <Upload className="w-4 h-4 text-zinc-300" />
          <span>Select CSV File</span>
          <input type="file" accept=".csv,.txt" onChange={onFileUpload} className="hidden" />
        </label>
      </div>

      <div>
        <textarea
          rows={4}
          placeholder="Paste tab-separated or comma-separated rows here (Name, MovementPattern, PrimaryMuscle, Equipment, SkillLevel, Instructions, ExerciseCode, ExerciseType, Mechanics, Force, Laterality, Aliases, SecondaryMuscles, CoachingCues, Contraindications)..."
          value={pastedData}
          onChange={(e) => onPastedChange(e.target.value)}
          className="w-full px-3 py-2 bg-zinc-900 border border-zinc-700 rounded-lg text-xs font-mono text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-red-500"
        />
      </div>

      {parsedRows.length > 0 && (
        <div className="space-y-2">
          <div className="text-xs font-semibold text-white tabular-nums">
            Ready to Import: {parsedRows.length} {parsedRows.length === 1 ? 'Exercise' : 'Exercises'}
          </div>

          <div className="max-h-44 overflow-y-auto rounded-lg border border-zinc-800 bg-zinc-950">
            <table className="w-full text-left text-[11px] font-mono">
              <thead>
                <tr className="bg-zinc-900 border-b border-zinc-800 text-zinc-400">
                  <th className="py-1.5 px-3">Name</th>
                  <th className="py-1.5 px-3">Code</th>
                  <th className="py-1.5 px-3">Taxonomy</th>
                  <th className="py-1.5 px-3">Equipment</th>
                  <th className="py-1.5 px-3">Muscle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-900">
                {parsedRows.slice(0, 5).map((r, i) => (
                  <tr key={`${r.canonicalName}-${i}`}>
                    <td className="py-1.5 px-3 font-semibold text-zinc-200">{r.canonicalName}</td>
                    <td className="py-1.5 px-3 text-zinc-400">{r.exerciseCode || 'Auto'}</td>
                    <td className="py-1.5 px-3 text-zinc-400">
                      {[r.exerciseType, r.mechanics, r.force, r.laterality].filter(Boolean).join(' · ') || r.movementPattern}
                    </td>
                    <td className="py-1.5 px-3 text-zinc-400">{r.equipmentRequired}</td>
                    <td className="py-1.5 px-3 text-zinc-400">
                      {r.primaryMuscle}
                      {Array.isArray(r.secondaryMuscles) && r.secondaryMuscles.length > 0
                        ? ` (+${r.secondaryMuscles.length})`
                        : ''}
                    </td>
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
          <div className="font-semibold tabular-nums">
            Import Completed: {importReport.imported ?? 0} imported, {importReport.skipped ?? 0} skipped.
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

      {error && (
        <div className="p-2.5 rounded-lg bg-red-950/40 border border-red-500/40 text-red-200 text-xs" role="alert">
          {error}
        </div>
      )}

      <div className="flex justify-end gap-2 pt-2 border-t border-zinc-800">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs cursor-pointer transition-colors"
        >
          Close
        </button>
        <button
          type="button"
          disabled={parsedRows.length === 0 || submitting}
          onClick={onCommit}
          className="px-5 py-2 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
        >
          {submitting && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
          <span>{submitting ? 'Importing...' : `Import ${parsedRows.length} Exercises`}</span>
        </button>
      </div>
    </div>
  </Modal>
);
