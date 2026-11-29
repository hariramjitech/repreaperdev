import React from 'react';
import { Skull } from 'lucide-react';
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
        <HeadingTag key={`heading-${index}`} className="font-brand font-bold text-ink text-sm sm:text-base mt-3 mb-1">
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
        <ul key={`list-${index}`} className="list-disc space-y-1 pl-5 text-xs sm:text-sm text-ink-2">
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

export function WorkoutFeedbackCard({ workout }) {
  const feedback = buildDeterministicSessionFeedback(workout);

  return (
    <div className="bg-surface border border-line rounded-xl p-5 sm:p-6 space-y-4 shadow-[var(--shadow-card)]">
      <div className="flex items-center justify-between border-b border-line pb-3.5">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg rr-alert-danger flex items-center justify-center shrink-0">
            <Skull className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-brand font-bold text-ink text-sm sm:text-base">
              Workout feedback
            </h3>
            <p className="text-xs text-muted">
              Automated summary based on your sets and volume
            </p>
          </div>
        </div>
      </div>

      {feedback ? (
        <div className="text-ink-2 text-xs sm:text-sm">
          <MarkdownContent content={feedback} />
        </div>
      ) : (
        <p className="text-xs sm:text-sm text-ink-2">Log completed sets to view session feedback.</p>
      )}
    </div>
  );
}

export default WorkoutFeedbackCard;
