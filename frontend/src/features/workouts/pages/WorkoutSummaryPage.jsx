import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { workoutService, aiService } from '../../../services/api';
import {
  Flame,
  CheckCircle2,
  Trophy,
  ArrowLeft,
  AlertCircle,
  Skull,
  Loader2
} from 'lucide-react';

function renderInlineMarkdown(text) {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g).map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return <code key={index} className="rounded bg-black/40 px-1 py-0.5">{part.slice(1, -1)}</code>;
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return <em key={index}>{part.slice(1, -1)}</em>;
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
        <HeadingTag key={`heading-${index}`} className="font-brand font-bold text-white">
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
        <ul key={`list-${index}`} className="list-disc space-y-1 pl-5">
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
      <p key={`paragraph-${index}`} className="leading-relaxed">
        {renderInlineMarkdown(paragraph.join(' '))}
      </p>
    );
  }

  return <div className="space-y-3">{blocks}</div>;
}

export const WorkoutSummaryPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [workout, setWorkout] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [aiVerdict, setAiVerdict] = useState(null);
  const [loadingVerdict, setLoadingVerdict] = useState(false);

  useEffect(() => {
    async function fetchWorkout() {
      try {
        setLoading(true);
        setError(null);
        const res = await workoutService.getById(id);
        const wData = res?.data?.workout || res?.workout || res?.data;

        if (wData) {
          setWorkout(wData);
          // Fetch Gemini AI Post-Workout Verdict
          fetchVerdict(wData);
        } else {
          throw new Error('The server returned no workout details for this session.');
        }
      } catch (err) {
        setError(err?.message || 'Could not load workout details.');
      } finally {
        setLoading(false);
      }
    }

    async function fetchVerdict(sessionData) {
      setLoadingVerdict(true);
      try {
        const vRes = await aiService.analyzeWorkout(sessionData);
        const text = vRes?.data?.verdict || vRes?.verdict;
        if (text) setAiVerdict(text);
      } catch (vErr) {
        console.warn('AI verdict fallback:', vErr);
        setAiVerdict(
          `### **The Reaper's Verdict**\n\n**Tonnage Acknowledged:** You moved **${Number(sessionData.totalVolumeKg || 0).toLocaleString()} kg** with unwavering discipline.\n\nYour tribute has been recorded into the immutable ledger. Muscle fibers have broken; hydrate, consume nutrients, and rest in the sanctuary of recovery.`
        );
      } finally {
        setLoadingVerdict(false);
      }
    }

    fetchWorkout();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0B0B0B] text-white py-12 px-4 max-w-4xl mx-auto space-y-6">
        <div className="h-6 bg-[#1F1F1F] rounded w-1/4 animate-pulse" />
        <div className="h-40 bg-[#1F1F1F] rounded-2xl animate-pulse" />
        <div className="space-y-4">
          <div className="h-28 bg-[#1F1F1F] rounded-2xl animate-pulse" />
          <div className="h-28 bg-[#1F1F1F] rounded-2xl animate-pulse" />
        </div>
      </div>
    );
  }

  if (error || !workout) {
    return (
      <div className="min-h-screen bg-[#0B0B0B] text-white py-12 px-4 max-w-md mx-auto text-center space-y-4">
        <AlertCircle className="w-12 h-12 text-[#E10600] mx-auto" />
        <h2 className="text-xl font-bold font-brand">Workout Record Not Found</h2>
        <p className="text-sm text-[#A3A3A3]">{error || 'Unable to retrieve this session from the ledger.'}</p>
        <Link
          to="/workouts"
          className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 bg-[#1F1F1F] hover:bg-[#2A2A2A] border border-[#333333] text-white rounded-lg text-xs font-bold uppercase"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Workouts
        </Link>
      </div>
    );
  }

  const durationMin = Math.round((workout.durationSeconds || 0) / 60);

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-white py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Navigation Breadcrumb */}
        <div className="flex items-center justify-between">
          <button
            onClick={() => navigate('/workouts')}
            className="min-h-[44px] px-3 text-xs font-semibold uppercase text-[#A3A3A3] hover:text-white flex items-center gap-2 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 text-[#E10600]" />
            Back to Armory
          </button>
          <span className="text-xs font-mono text-[#A3A3A3]">
            {new Date(workout.startedAt || workout.createdAt).toLocaleDateString(undefined, {
              weekday: 'short',
              month: 'short',
              day: 'numeric'
            })}
          </span>
        </div>

        {/* Hero Card */}
        <div className="bg-[#1F1F1F] border border-[#333333] rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Flame className="w-4 h-4 text-[#E10600]" />
                <span className="text-[11px] font-mono uppercase tracking-widest text-[#E10600]">
                  Session Archive
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-brand font-bold text-white">
                {workout.title || 'Iron Session'}
              </h1>
              {workout.notes && (
                <p className="text-xs text-[#A3A3A3] mt-2 italic">"{workout.notes}"</p>
              )}
            </div>

            <div className="flex items-center gap-2 bg-[#0B0B0B] border border-emerald-500/40 px-4 py-2 rounded-2xl shrink-0">
              <Trophy className="w-5 h-5 text-emerald-400" />
              <div>
                <div className="text-[10px] uppercase font-mono text-[#A3A3A3]">Tribute Awarded</div>
                <div className="text-lg font-bold font-mono text-emerald-400">
                  +{workout.xpAwarded ?? 0} XP
                </div>
              </div>
            </div>
          </div>

          {/* Stats Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-[#2A2A2A]">
            <div className="bg-[#0B0B0B] border border-[#333333] rounded-xl p-3">
              <div className="text-[11px] font-mono text-[#A3A3A3] uppercase">Net Volume</div>
              <div className="text-lg font-bold font-mono text-white mt-1 tabular-nums">
                {Number(workout.totalVolumeKg || 0).toLocaleString()} kg
              </div>
            </div>

            <div className="bg-[#0B0B0B] border border-[#333333] rounded-xl p-3">
              <div className="text-[11px] font-mono text-[#A3A3A3] uppercase">Duration</div>
              <div className="text-lg font-bold font-mono text-white mt-1 tabular-nums">
                {durationMin}m
              </div>
            </div>

            <div className="bg-[#0B0B0B] border border-[#333333] rounded-xl p-3">
              <div className="text-[11px] font-mono text-[#A3A3A3] uppercase">Exercises</div>
              <div className="text-lg font-bold font-mono text-white mt-1 tabular-nums">
                {workout.exercises?.length || 0}
              </div>
            </div>

            <div className="bg-[#0B0B0B] border border-[#333333] rounded-xl p-3">
              <div className="text-[11px] font-mono text-[#A3A3A3] uppercase">Session RPE</div>
              <div className="text-lg font-bold font-mono text-white mt-1 tabular-nums">
                {workout.perceivedRpe ? `RPE ${workout.perceivedRpe}` : '—'}
              </div>
            </div>
          </div>
        </div>

        {/* ── THE GRIM REAPER'S VERDICT (GEMINI AI) ── */}
        <div className="relative bg-[#141414] border-2 border-[#E10600]/40 rounded-3xl p-6 sm:p-8 space-y-4 shadow-2xl overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-[#E10600]/10 rounded-full blur-[80px] pointer-events-none" />

          <div className="flex items-center justify-between border-b border-[#2A2A2A] pb-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-black border border-[#E10600] flex items-center justify-center shadow-md shadow-red-950/60">
                <Skull className="w-5 h-5 text-[#E10600]" />
              </div>
              <div>
                <h3 className="font-brand font-black text-white text-base tracking-wider uppercase flex items-center gap-2">
                  The Reaper's Verdict
                </h3>
                <p className="text-[10px] font-mono text-[#A3A3A3]">
                  Powered by Gemini AI • Biomechanical Intensity Audit
                </p>
              </div>
            </div>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#E10600]/20 text-[#E10600] border border-[#E10600]/40 font-bold uppercase">
              AI ANALYSIS
            </span>
          </div>

          {loadingVerdict ? (
            <div className="py-6 flex items-center gap-3 text-sm text-[#A3A3A3] font-mono">
              <Loader2 className="w-5 h-5 animate-spin text-[#E10600]" />
              The Harbinger weighs your volume and intensity in the crucible...
            </div>
          ) : (
            <div className="text-zinc-300 text-sm font-sans">
              <MarkdownContent content={aiVerdict} />
            </div>
          )}
        </div>

        {/* Exercises Breakdown */}
        <div className="space-y-4">
          <h2 className="text-lg font-bold font-brand text-white uppercase tracking-wider">
            Movement Performance
          </h2>

          <div className="space-y-4">
            {workout.exercises?.length ? workout.exercises.map((ex, idx) => (
              <div
                key={idx}
                className="bg-[#1F1F1F] border border-[#333333] rounded-2xl p-5 space-y-3"
              >
                <div className="flex items-center justify-between border-b border-[#2A2A2A] pb-3">
                  <div className="font-bold text-white text-base">{ex.exerciseName}</div>
                  <div className="text-xs font-mono text-[#A3A3A3] uppercase">
                    {ex.sets?.length || 0} Sets Logged
                  </div>
                </div>

                <div className="divide-y divide-[#2A2A2A]/50">
                  {ex.sets?.map((set, sIdx) => (
                    <div
                      key={sIdx}
                      className="py-2.5 flex items-center justify-between text-xs font-mono"
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-6 h-6 rounded bg-[#0B0B0B] border border-[#333333] inline-flex items-center justify-center text-[11px] text-white">
                          {set.setNumber || sIdx + 1}
                        </span>
                        <span className="text-white font-bold tabular-nums">
                          {set.weightKg} kg × {set.repsCompleted ?? set.reps ?? 0} reps
                        </span>
                      </div>

                      <div className="flex items-center gap-4 text-[#A3A3A3]">
                        {set.rpe && <span>RPE {set.rpe}</span>}
                        {set.isCompleted && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )) : (
            <p className="rounded-xl border border-[#333333] bg-[#1F1F1F] p-5 text-sm text-[#A3A3A3]">
              No sets were saved for this workout.
            </p>
          )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default WorkoutSummaryPage;
