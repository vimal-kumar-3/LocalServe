import React from 'react';
import { cn } from '../../utils/format';

/**
 * Renders a crisp data table on md+ viewports and clean readable ticket-style cards on mobile.
 */
export function ResponsiveTable({
  columns = [],
  rows = [],
  keyField = 'id',
  onRowClick,
  renderMobileCard,
  emptyState,
  className = '',
}) {
  if (rows.length === 0) {
    return emptyState || null;
  }

  return (
    <div className={cn('w-full', className)}>
      {/* Desktop / Tablet Table */}
      <div className="hidden md:block rounded-takumi bg-white border border-sand overflow-hidden shadow-card">
        <div className="overflow-x-auto takumi-scroll">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-ivory/80 border-b border-sand">
                {columns.map((col) => (
                  <th
                    key={col.key}
                    scope="col"
                    className={cn(
                      'px-4 py-3 text-[11px] font-bold uppercase tracking-[0.09em] text-cocoa whitespace-nowrap',
                      col.align === 'right' && 'text-right',
                      col.headerClassName
                    )}
                  >
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-sand/70">
              {rows.map((row) => (
                <tr
                  key={row[keyField]}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={cn(
                    'transition-colors',
                    onRowClick && 'cursor-pointer hover:bg-cream/80'
                  )}
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={cn(
                        'px-4 py-3.5 text-sm text-brown align-middle',
                        col.align === 'right' && 'text-right',
                        col.cellClassName
                      )}
                    >
                      {col.render ? col.render(row) : row[col.key]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Cards */}
      <div className="md:hidden space-y-3">
        {rows.map((row) => (
          <div
            key={row[keyField]}
            onClick={onRowClick ? () => onRowClick(row) : undefined}
            className={cn(
              'rounded-takumi ticket-surface p-4',
              onRowClick && 'active:scale-[0.99] cursor-pointer'
            )}
          >
            {renderMobileCard ? (
              renderMobileCard(row)
            ) : (
              <dl className="space-y-2">
                {columns.map((col) => (
                  <div key={col.key} className="flex items-start justify-between gap-3 text-sm">
                    <dt className="text-xs font-semibold text-cocoa">{col.label}</dt>
                    <dd className="text-right text-brown">{col.render ? col.render(row) : row[col.key]}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
