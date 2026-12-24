import React, { useMemo, useState } from 'react';
import { AdminLayout } from '../../components/layout/AppShell';
import { FilterBar } from '../../components/ui/FilterBar';
import { ResponsiveTable } from '../../components/ui/ResponsiveTable';
import { EmptyState } from '../../components/ui/FeedbackStates';
import { useApp } from '../../context/AppContext';
import { formatDateTime } from '../../utils/format';

export function AuditLogPage() {
  const { auditLog } = useApp();
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('ALL');

  const uniqueActions = useMemo(
    () => Array.from(new Set(auditLog.map((a) => a.action))),
    [auditLog]
  );

  const filtered = useMemo(() => {
    return auditLog.filter((entry) => {
      if (actionFilter !== 'ALL' && entry.action !== actionFilter) return false;
      const q = search.trim().toLowerCase();
      if (q) {
        return (
          entry.actor.toLowerCase().includes(q) ||
          entry.target.toLowerCase().includes(q) ||
          entry.summary.toLowerCase().includes(q) ||
          entry.action.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [auditLog, search, actionFilter]);

  return (
    <AdminLayout
      title="Audit log"
      subtitle="Chronological history of bookings, status updates, verifications, and category changes."
    >
      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search actor, ticket #, or summary…"
        className="mb-5"
        filters={[
          {
            key: 'action',
            label: 'Action type',
            value: actionFilter,
            onChange: setActionFilter,
            options: [
              { value: 'ALL', label: 'All events' },
              ...uniqueActions.map((a) => ({ value: a, label: a.replace(/_/g, ' ') })),
            ],
          },
        ]}
      />

      <ResponsiveTable
        rows={filtered}
        columns={[
          {
            key: 'at',
            label: 'Timestamp',
            render: (e) => <span className="text-xs text-cocoa whitespace-nowrap tabular-nums">{formatDateTime(e.at)}</span>,
          },
          { key: 'actor', label: 'Actor', render: (e) => <span className="font-semibold text-brown">{e.actor}</span> },
          {
            key: 'action',
            label: 'Event',
            render: (e) => (
              <span className="inline-block px-2 py-0.5 rounded bg-ivory border border-sand text-[11px] font-bold tracking-wide text-brown whitespace-nowrap">
                {e.action.replace(/_/g, ' ')}
              </span>
            ),
          },
          { key: 'target', label: 'Target', render: (e) => <span className="font-medium tabular-nums">{e.target}</span> },
          { key: 'summary', label: 'Details', render: (e) => <span className="text-cocoa">{e.summary}</span> },
        ]}
        renderMobileCard={(e) => (
          <div className="space-y-1.5 text-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-ivory border border-sand text-brown">
                {e.action.replace(/_/g, ' ')}
              </span>
              <span className="text-[11px] text-cocoa tabular-nums">{formatDateTime(e.at)}</span>
            </div>
            <p className="font-semibold text-brown">{e.actor} → {e.target}</p>
            <p className="text-xs text-cocoa">{e.summary}</p>
          </div>
        )}
        emptyState={
          <EmptyState title="No audit events match your filter" description="Clear your search to see the full chronological log." />
        }
      />
    </AdminLayout>
  );
}
