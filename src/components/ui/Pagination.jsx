import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '../../utils/format';

export function Pagination({ page, totalPages, onPageChange, className = '' }) {
  if (totalPages <= 1) return null;

  return (
    <nav
      aria-label="Pagination"
      className={cn('flex items-center justify-between gap-4 pt-4', className)}
    >
      <p className="text-xs font-medium text-cocoa tabular-nums">
        Page <span className="text-brown font-semibold">{page}</span> of{' '}
        <span className="text-brown font-semibold">{totalPages}</span>
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={page <= 1}
          aria-label="Previous page"
          className="inline-flex items-center gap-1 px-3 min-h-[38px] rounded-takumi-sm border border-sand-deep bg-white text-sm font-semibold text-brown hover:bg-ivory disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          <span className="hidden sm:inline">Previous</span>
        </button>
        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, page + 1))}
          disabled={page >= totalPages}
          aria-label="Next page"
          className="inline-flex items-center gap-1 px-3 min-h-[38px] rounded-takumi-sm border border-sand-deep bg-white text-sm font-semibold text-brown hover:bg-ivory disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
        >
          <span className="hidden sm:inline">Next</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </nav>
  );
}
