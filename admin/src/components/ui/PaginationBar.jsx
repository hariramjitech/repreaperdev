import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export const PaginationBar = ({
  page,
  totalPages,
  total,
  shownCount,
  itemLabel = 'items',
  loading = false,
  onPageChange,
  embedded = false,
}) => (
  <div
    className={`py-3 px-4 flex items-center justify-between text-xs text-zinc-400 ${
      embedded
        ? 'bg-zinc-900/60 border-t border-zinc-800/80'
        : 'bg-obsidian-panel rounded-xl border border-zinc-800/80'
    }`}
  >
    <div className="tabular-nums">
      Showing <span className="font-mono text-zinc-200">{shownCount}</span> of{' '}
      <span className="font-mono text-zinc-200">{(total ?? 0).toLocaleString()}</span> {itemLabel}
    </div>

    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => onPageChange(page - 1)}
        disabled={page <= 1 || loading}
        aria-label="Previous page"
        className="p-1.5 rounded-lg bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 hover:border-zinc-700 disabled:opacity-40 text-zinc-300 cursor-pointer disabled:cursor-not-allowed transition-colors"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>
      <span className="font-mono text-zinc-300 px-1 tabular-nums">
        Page {page} / {totalPages || 1}
      </span>
      <button
        type="button"
        onClick={() => onPageChange(page + 1)}
        disabled={page >= (totalPages || 1) || loading}
        aria-label="Next page"
        className="p-1.5 rounded-lg bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 hover:border-zinc-700 disabled:opacity-40 text-zinc-300 cursor-pointer disabled:cursor-not-allowed transition-colors"
      >
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  </div>
);
