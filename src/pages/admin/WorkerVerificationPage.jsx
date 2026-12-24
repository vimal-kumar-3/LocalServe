import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AdminLayout } from '../../components/layout/AppShell';
import { FilterBar } from '../../components/ui/FilterBar';
import { ResponsiveTable } from '../../components/ui/ResponsiveTable';
import { StatusStamp } from '../../components/ui/StatusStamp';
import { EmptyState } from '../../components/ui/FeedbackStates';
import { useApp } from '../../context/AppContext';
import { formatDate } from '../../utils/format';

export function WorkerVerificationPage() {
  const { workers, categories } = useApp();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('QUEUE');
  const [tradeFilter, setTradeFilter] = useState('ALL');

  const getCategoryName = (id) => categories.find((c) => c.id === id)?.name || id;

  const filtered = useMemo(() => {
    return workers.filter((w) => {
      if (statusFilter === 'QUEUE') {
        if (w.applicationStatus !== 'PENDING' && w.applicationStatus !== 'NEEDS_CORRECTION') {
          return false;
        }
      } else if (statusFilter !== 'ALL' && w.applicationStatus !== statusFilter) {
        return false;
      }
      if (tradeFilter !== 'ALL' && w.trade !== tradeFilter) return false;
      const q = search.trim().toLowerCase();
      if (q) {
        return (
          w.name.toLowerCase().includes(q) ||
          w.area.toLowerCase().includes(q) ||
          getCategoryName(w.trade).toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [workers, search, statusFilter, tradeFilter, categories]);

  return (
    <AdminLayout
      title="Worker verification"
      subtitle="Inspect private ID uploads, trade experience, and work samples before approving applicants."
    >
      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search applicant name, trade, or area…"
        className="mb-5"
        filters={[
          {
            key: 'status',
            label: 'Application status',
            value: statusFilter,
            onChange: setStatusFilter,
            options: [
              { value: 'QUEUE', label: 'Needs review' },
              { value: 'PENDING', label: 'Pending' },
              { value: 'NEEDS_CORRECTION', label: 'Needs correction' },
              { value: 'APPROVED', label: 'Approved' },
              { value: 'REJECTED', label: 'Rejected' },
              { value: 'ALL', label: 'All applications' },
            ],
          },
          {
            key: 'trade',
            label: 'Trade',
            value: tradeFilter,
            onChange: setTradeFilter,
            options: [
              { value: 'ALL', label: 'All trades' },
              ...categories.map((c) => ({ value: c.id, label: c.name })),
            ],
          },
        ]}
      />

      <ResponsiveTable
        rows={filtered}
        onRowClick={(w) => navigate(`/admin/verification/${w.id}`)}
        columns={[
          {
            key: 'name',
            label: 'Worker',
            render: (w) => (
              <div>
                <p className="font-semibold text-brown">{w.name}</p>
                <p className="text-xs text-cocoa">{w.email}</p>
              </div>
            ),
          },
          { key: 'trade', label: 'Trade', render: (w) => getCategoryName(w.trade) },
          {
            key: 'experience',
            label: 'Experience',
            render: (w) => <span className="tabular-nums">{w.experienceYears} yrs</span>,
          },
          { key: 'area', label: 'Area' },
          {
            key: 'appliedDate',
            label: 'Application date',
            render: (w) => <span className="tabular-nums text-cocoa">{formatDate(w.appliedDate)}</span>,
          },
          {
            key: 'status',
            label: 'Status',
            render: (w) => <StatusStamp status={w.applicationStatus} size="sm" flat />,
          },
        ]}
        renderMobileCard={(w) => (
          <div className="space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-semibold text-brown">{w.name}</p>
                <p className="text-xs text-cocoa">{getCategoryName(w.trade)} · {w.experienceYears} yrs · {w.area}</p>
              </div>
              <StatusStamp status={w.applicationStatus} size="sm" flat />
            </div>
            <p className="text-xs text-cocoa tabular-nums">Applied {formatDate(w.appliedDate)}</p>
          </div>
        )}
        emptyState={
          <EmptyState
            title="No applications match these filters"
            description="Try switching to All applications or clearing the search field."
          />
        }
      />
    </AdminLayout>
  );
}
