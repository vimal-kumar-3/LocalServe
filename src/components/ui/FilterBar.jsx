import React from 'react';
import { Search, X } from 'lucide-react';
import { cn } from '../../utils/format';

export function FilterBar({
  searchValue = '',
  onSearchChange,
  searchPlaceholder = 'Search…',
  filters = [],
  className = '',
}) {
  return (
    <div className={cn('flex flex-col sm:flex-row sm:items-center gap-3', className)}>
      {onSearchChange && (
        <div className="relative flex-1 min-w-0">
          <Search className="w-4 h-4 text-cocoa absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
          <input
            type="search"
            value={searchValue}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            className="w-full min-h-[44px] rounded-takumi-sm bg-white border border-sand-deep pl-10 pr-9 py-2 text-sm text-brown placeholder:text-cocoa-light focus:border-terracotta focus:ring-2 focus:ring-terracotta/20 focus:outline-none transition-colors"
          />
          {searchValue && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-cocoa hover:text-brown"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {filters.length > 0 && (
        <div className="flex flex-wrap items-center gap-2.5">
          {filters.map((f) => (
            <label key={f.key} className="inline-flex items-center gap-2">
              <span className="sr-only">{f.label}</span>
              <select
                value={f.value}
                onChange={(e) => f.onChange(e.target.value)}
                aria-label={f.label}
                className="min-h-[44px] rounded-takumi-sm bg-white border border-sand-deep px-3.5 pr-8 py-2 text-sm font-medium text-brown focus:border-terracotta focus:ring-2 focus:ring-terracotta/20 focus:outline-none cursor-pointer"
              >
                {f.options.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
      )}
    </div>
  );
}
