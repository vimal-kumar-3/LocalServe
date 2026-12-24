import React from 'react';
import { ArrowRight } from 'lucide-react';
import { cn, formatCurrency } from '../../utils/format';
import { ServiceArtwork } from '../brand/ServiceArtwork';

export function ServiceCard({ category, onSelect, showWorkTypes = false, className = '' }) {
  return (
    <button
      type="button"
      onClick={() => onSelect?.(category)}
      className={cn(
        'group flex flex-col text-left rounded-takumi ticket-surface ticket-surface-interactive p-4 sm:p-5 h-full w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta',
        className
      )}
    >
      <ServiceArtwork category={category} size="card" className="mb-4" />

      <div className="flex items-baseline justify-between gap-2">
        <h3 className="font-display text-xl font-semibold text-brown group-hover:text-terracotta-deep transition-colors">
          {category.name}
        </h3>
        <span className="text-xs font-semibold text-cocoa whitespace-nowrap tabular-nums">
          from {formatCurrency(category.startingPrice)}
        </span>
      </div>

      <p className="mt-1.5 text-sm text-cocoa leading-relaxed flex-1">
        {category.description}
      </p>

      {showWorkTypes && category.workTypes?.length > 0 && (
        <ul className="mt-3 pt-3 border-t border-sand/80 space-y-1 text-xs text-brown/85">
          {category.workTypes.slice(0, 3).map((wt) => (
            <li key={wt} className="truncate flex items-center gap-2">
              <span className="w-1 h-1 rounded-full bg-ochre shrink-0" aria-hidden="true" />
              <span className="truncate">{wt}</span>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4 pt-3 border-t border-sand/80 flex items-center justify-between text-sm font-semibold text-terracotta">
        <span>Book {category.name.toLowerCase()}</span>
        <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
      </div>
    </button>
  );
}
