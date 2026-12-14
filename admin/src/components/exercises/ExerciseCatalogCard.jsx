import React from 'react';
import { Edit2, Trash2 } from 'lucide-react';
import {
  getExerciseCardMetadataBadges,
  getMetadataOptionLabel,
  parseStringList,
} from '../../utils/exerciseMetadata';

export const ExerciseCatalogCard = ({ exercise, metadata, onEdit, onDelete }) => {
  const displayName = exercise.canonicalName || exercise.name || 'Unnamed Exercise';
  const badges = getExerciseCardMetadataBadges(exercise);
  const equipmentLabel = exercise.equipmentRequired
    ? getMetadataOptionLabel(exercise.equipmentRequired, metadata?.equipmentTypes, {
        preferShort: true,
      })
    : exercise.category || 'Unspecified';
  const patternLabel = exercise.movementPattern
    ? getMetadataOptionLabel(exercise.movementPattern, metadata?.movementPatterns, {
        preferShort: true,
      })
    : '';
  const lateralityLabel = badges.laterality
    ? getMetadataOptionLabel(badges.laterality, metadata?.lateralityTypes, { preferShort: true })
    : '';
  const skillLabel = exercise.skillLevel
    ? getMetadataOptionLabel(exercise.skillLevel, metadata?.skillLevels)
    : '';

  const aliases = parseStringList(exercise.aliases, { splitComma: true });
  const secondaryMuscles = parseStringList(exercise.secondaryMuscles, { splitComma: true });
  const coachingCues = parseStringList(exercise.coachingCues);
  const contraindications = parseStringList(exercise.contraindications);
  const instructionsText = Array.isArray(exercise.instructions)
    ? exercise.instructions.filter(Boolean).join(' ')
    : typeof exercise.instructions === 'string'
    ? exercise.instructions.trim()
    : '';

  return (
    <article className="p-4 rounded-xl bg-obsidian-panel border border-zinc-800/90 hover:border-zinc-700 transition-all flex flex-col justify-between group">
      <div>
        <div className="flex items-center justify-between mb-2.5 gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {badges.exerciseCode && (
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-red-950/60 text-red-300 border border-red-800/60 tracking-wide">
                {badges.exerciseCode}
              </span>
            )}
            <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded bg-zinc-800/90 text-zinc-200 border border-zinc-700/60">
              {equipmentLabel}
            </span>
            <span
              className={`inline-flex items-center gap-1 text-[9px] font-mono font-semibold px-1.5 py-0.5 rounded border ${
                exercise.isPublished !== false
                  ? 'bg-emerald-950/30 text-emerald-300 border-emerald-500/30'
                  : 'bg-zinc-900 text-zinc-500 border-zinc-800'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  exercise.isPublished !== false ? 'bg-emerald-400' : 'bg-zinc-600'
                }`}
              />
              {exercise.isPublished !== false ? 'PUBLISHED' : 'DRAFT'}
            </span>
          </div>
          {skillLabel && (
            <span className="text-[10px] font-mono text-zinc-500 uppercase shrink-0">
              {skillLabel}
            </span>
          )}
        </div>

        <h3 className="font-semibold text-sm text-white line-clamp-1 tracking-tight">
          {displayName}
        </h3>

        {aliases.length > 0 && (
          <p className="text-[11px] text-zinc-500 mt-0.5 truncate">
            AKA: {aliases.slice(0, 3).join(', ')}
          </p>
        )}

        {(badges.exerciseType || badges.mechanics || badges.force || lateralityLabel || patternLabel) && (
          <div className="flex flex-wrap items-center gap-1 mt-2">
            {badges.exerciseType && (
              <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-300">
                {badges.exerciseType}
              </span>
            )}
            {badges.mechanics && (
              <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-300">
                {badges.mechanics}
              </span>
            )}
            {badges.force && (
              <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-300">
                {badges.force}
              </span>
            )}
            {lateralityLabel && (
              <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-300">
                {lateralityLabel}
              </span>
            )}
            {patternLabel && (
              <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-zinc-900 border border-zinc-800 text-zinc-400">
                {patternLabel}
              </span>
            )}
          </div>
        )}

        <p className="text-xs text-zinc-400 mt-2 line-clamp-2 min-h-[2rem]">
          {instructionsText || coachingCues[0] || 'No setup or form cues recorded.'}
        </p>

        {(coachingCues.length > 0 || contraindications.length > 0) && (
          <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[10px] font-mono text-zinc-500">
            {coachingCues.length > 0 && <span>{coachingCues.length} cues</span>}
            {contraindications.length > 0 && (
              <span className="text-amber-400/90">{contraindications.length} cautions</span>
            )}
          </div>
        )}
      </div>

      <div className="mt-4 pt-3 border-t border-zinc-800/80 flex items-center justify-between text-xs">
        <span className="text-[11px] text-zinc-400 font-mono truncate pr-2">
          Muscle: <strong className="text-zinc-200">{exercise.primaryMuscle || 'Unspecified'}</strong>
          {secondaryMuscles.length > 0 && (
            <span className="text-zinc-500"> +{secondaryMuscles.slice(0, 2).join(', ')}</span>
          )}
        </span>

        <div className="flex items-center gap-1 opacity-75 group-hover:opacity-100 transition-opacity shrink-0">
          <button
            type="button"
            onClick={() => onEdit(exercise)}
            title="Edit exercise"
            aria-label={`Edit ${displayName}`}
            className="p-1.5 rounded-md hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors cursor-pointer"
          >
            <Edit2 className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            disabled={exercise.isPublished === false}
            onClick={() => onDelete(exercise)}
            title={exercise.isPublished === false ? 'Already Draft' : 'Unpublish'}
            aria-label={`Delete ${displayName}`}
            className="p-1.5 rounded-md hover:bg-red-950/50 text-zinc-400 hover:text-red-400 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </article>
  );
};
