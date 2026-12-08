import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Skull, Sparkles, Loader2, RefreshCw } from 'lucide-react';
import { workoutService } from '../../../services/api';
import { buildDeterministicSessionFeedback } from '../utils/sessionFeedback';

function renderInlineMarkdown(text) {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g).map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={index} className="text-ink font-semibold">{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return <code key={index} className="rounded bg-surface-2 px-1 py-0.5 font-mono text-brand-ink text-[11px] border border-line">{part.slice(1, -1)}</code>;
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return <em key={index} className="text-ink-2 italic">{part.slice(1, -1)}</em>;
    }
    return part;
  });
}

function MarkdownContent({ content }) {
  const lines = (content || '').split(/\r?\n/);
  const blocks = [];

  for (let index = 0; index < lines.length;) {
    const line = lines[index].trim();
    if (!line) {
      index += 1;
      continue;
    }

    const heading = line.match(/^(#{1,6})\s+(.+)$/);
    if (heading) {
      const HeadingTag = `h${Math.min(4, heading[1].length)}`;
      blocks.push(
        <HeadingTag key={`heading-${index}`} className="font-semibold text-ink text-sm sm:text-base mt-3 mb-1">
          {renderInlineMarkdown(heading[2])}
        </HeadingTag>
      );
      index += 1;
      continue;
    }

    if (/^[-*]\s+/.test(line)) {
      const items = [];
      while (index < lines.length && /^[-*]\s+/.test(lines[index].trim())) {
        items.push(lines[index].trim().replace(/^[-*]\s+/, ''));
        index += 1;
      }
      blocks.push(
        <ul key={`list-${index}`} className="list-disc space-y-1.5 pl-5 text-xs sm:text-sm text-ink-2">
          {items.map((item, itemIndex) => <li key={itemIndex}>{renderInlineMarkdown(item)}</li>)}
        </ul>
      );
      continue;
    }

    const paragraph = [line];
    index += 1;
    while (
      index < lines.length &&
      lines[index].trim() &&
      !/^#{1,6}\s+/.test(lines[index].trim()) &&
      !/^[-*]\s+/.test(lines[index].trim())
    ) {
      paragraph.push(lines[index].trim());
      index += 1;
    }
    blocks.push(
      <p key={`paragraph-${index}`} className="leading-relaxed text-xs sm:text-sm text-ink-2">
        {renderInlineMarkdown(paragraph.join(' '))}
      </p>
    );
  }

  return <div className="space-y-2.5">{blocks}</div>;
}

export function WorkoutFeedbackCard({ workout, autoAnalyze = false }) {
  const [generatedVerdict, setGeneratedVerdict] = useState('');
  const [loadingAi, setLoadingAi] = useState(false);
  const [aiError, setAiError] = useState('');
  const autoTriggeredForRef = useRef(null);

  const aiVerdict = generatedVerdict || workout?.aiVerdict || '';
  const deterministicFeedback = buildDeterministicSessionFeedback(workout);

  const requestAiVerdict = useCallback(async ({ forceRefresh = false, silent = false } = {}) => {
    if (!workout || workout.status !== 'COMPLETED' || loadingAi) return;
    setLoadingAi(true);
    setAiError('');
    try {
      const res = await workoutService.analyze({
        workoutId: workout._id,
        forceRefresh,
        session: {
          _id: workout._id,
          title: workout.title,
          totalVolumeKg: workout.totalVolumeKg,
          totalSetsCount: workout.totalSetsCount,
          durationSeconds: workout.durationSeconds,
          perceivedRpe: workout.perceivedRpe,
          effortMultiplier: workout.effortMultiplier,
          intensityNumber: workout.intensityNumber,
          exercises: workout.exercises,
          completionResult: workout.completionResult,
        },
      });
      const verdict = res?.data?.verdict || res?.verdict;
      if (verdict) {
        setGeneratedVerdict(verdict);
      }
    } catch (err) {
      if (!(silent && (err?.status === 410 || err?.code === 'FEATURE_DEPRECATED'))) {
        setAiError(err?.message || 'AI Coach unavailable; showing local breakdown.');
      }
    } finally {
      setLoadingAi(false);
    }
  }, [workout, loadingAi]);

  useEffect(() => {
    if (!autoAnalyze || workout?.status !== 'COMPLETED' || aiVerdict) return;
    if (autoTriggeredForRef.current === workout?._id) return;
    autoTriggeredForRef.current = workout?._id || 'pending';

    let cancelled = false;
    Promise.resolve().then(() => {
      if (!cancelled) {
        requestAiVerdict({ silent: true });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [workout?._id, workout?.status, autoAnalyze, aiVerdict, requestAiVerdict]);

  const activeContent = aiVerdict || deterministicFeedback;

  return (
    <div className="bg-surface border border-line rounded-xl p-5 sm:p-6 space-y-4 shadow-[var(--shadow-card)]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3.5">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[var(--accent-soft)] border border-[var(--accent-border)] flex items-center justify-center text-brand-ink shrink-0">
            {aiVerdict ? <Sparkles className="w-4 h-4" /> : <Skull className="w-4 h-4" />}
          </div>
          <div>
            <h3 className="font-semibold text-ink text-sm sm:text-base flex items-center gap-2">
              <span>{aiVerdict ? "Reaper's AI Coach Verdict" : 'Workout feedback'}</span>
              {aiVerdict && (
                <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-[var(--accent-soft)] border border-[var(--accent-border)] text-brand-ink">
                  Gemini AI
                </span>
              )}
            </h3>
            <p className="text-xs text-muted">
              {aiVerdict
                ? 'Personalized intensity critique, next-push target, and recovery plan'
                : 'Automated summary based on your sets and volume'}
            </p>
          </div>
        </div>

        {workout?.status === 'COMPLETED' && !aiVerdict && (
          <button
            type="button"
            onClick={() => requestAiVerdict()}
            disabled={loadingAi}
            className="min-h-[36px] px-3 py-1.5 rounded-lg bg-brand hover:bg-brand-hover disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            {loadingAi ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            <span>{loadingAi ? 'Analyzing...' : 'Get AI Coach Verdict'}</span>
          </button>
        )}

        {workout?.status === 'COMPLETED' && aiVerdict && (
          <button
            type="button"
            onClick={() => requestAiVerdict({ forceRefresh: true })}
            disabled={loadingAi}
            title="Regenerate AI feedback"
            className="min-h-[34px] px-2.5 py-1 rounded-lg bg-surface-2 hover:bg-surface-3 border border-line text-ink-2 hover:text-ink text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingAi ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        )}
      </div>

      {loadingAi && !aiVerdict ? (
        <div className="py-4 flex items-center gap-2.5 text-xs sm:text-sm text-ink-2">
          <Loader2 className="w-4 h-4 animate-spin text-brand shrink-0" />
          <span>Analyzing your sets, RPE, and progressive overload targets with Gemini AI...</span>
        </div>
      ) : activeContent ? (
        <div className="space-y-3">
          {aiError && (
            <p className="text-[11px] text-muted">{aiError}</p>
          )}
          <div className="text-ink-2 text-xs sm:text-sm">
            <MarkdownContent content={activeContent} />
          </div>
        </div>
      ) : (
        <p className="text-xs sm:text-sm text-ink-2">Log completed sets to view session feedback.</p>
      )}
    </div>
  );
}

export default WorkoutFeedbackCard;
