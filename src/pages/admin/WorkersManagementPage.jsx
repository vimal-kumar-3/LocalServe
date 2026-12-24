import React, { useMemo, useState } from 'react';
import { Star } from 'lucide-react';
import { AdminLayout } from '../../components/layout/AppShell';
import { FilterBar } from '../../components/ui/FilterBar';
import { ResponsiveTable } from '../../components/ui/ResponsiveTable';
import { StatusStamp } from '../../components/ui/StatusStamp';
import { Modal } from '../../components/ui/Modal';
import { DestructiveButton, PrimaryButton, SecondaryButton } from '../../components/ui/Buttons';
import { EmptyState } from '../../components/ui/FeedbackStates';
import { useApp } from '../../context/AppContext';
import { formatDate } from '../../utils/format';

export function WorkersManagementPage() {
  const { workers, categories, updateWorkerVerification } = useApp();
  const [search, setSearch] = useState('');
  const [tradeFilter, setTradeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);

  const getCategoryName = (id) => categories.find((c) => c.id === id)?.name || id;

  const filtered = useMemo(() => {
    return workers.filter((w) => {
      if (tradeFilter !== 'ALL' && w.trade !== tradeFilter) return false;
      if (statusFilter !== 'ALL' && w.accountStatus !== statusFilter) return false;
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
  }, [workers, search, tradeFilter, statusFilter, categories]);

  const toggleBlock = async (worker) => {
    setBusy(true);
    try {
      const nextAction = worker.accountStatus === 'BLOCKED' ? 'UNBLOCK' : 'BLOCK';
      await updateWorkerVerification(
        worker.id,
        nextAction,
        nextAction === 'BLOCK' ? 'Paused from admin directory.' : 'Reactivated by admin.'
      );
      setSelected(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminLayout
      title="Workers directory"
      subtitle="Search active, pending, and paused professionals across local neighborhoods."
    >
      <FilterBar
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search name, trade, or area…"
        className="mb-5"
        filters={[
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
          {
            key: 'status',
            label: 'Account status',
            value: statusFilter,
            onChange: setStatusFilter,
            options: [
              { value: 'ALL', label: 'All statuses' },
              { value: 'ACTIVE', label: 'Active' },
              { value: 'PENDING', label: 'Pending' },
              { value: 'BLOCKED', label: 'Blocked' },
              { value: 'REJECTED', label: 'Rejected' },
            ],
          },
        ]}
      />

      <ResponsiveTable
        rows={filtered}
        onRowClick={(w) => setSelected(w)}
        columns={[
          {
            key: 'name',
            label: 'Worker',
            render: (w) => (
              <div>
                <p className="font-semibold text-brown">{w.name}</p>
                <p className="text-xs text-cocoa">{w.area} · {w.phone}</p>
              </div>
            ),
          },
          { key: 'trade', label: 'Trade', render: (w) => getCategoryName(w.trade) },
          {
            key: 'rating',
            label: 'Rating',
            render: (w) =>
              w.rating != null ? (
                <span className="inline-flex items-center gap-1 font-semibold tabular-nums">
                  <Star className="w-3.5 h-3.5 fill-ochre text-ochre" /> {w.rating}
                </span>
              ) : (
                <span className="text-cocoa">—</span>
              ),
          },
          {
            key: 'jobsCompleted',
            label: 'Jobs completed',
            render: (w) => <span className="tabular-nums font-semibold">{w.jobsCompleted ?? 0}</span>,
          },
          {
            key: 'status',
            label: 'Status',
            render: (w) => <StatusStamp status={w.accountStatus} size="sm" flat />,
          },
        ]}
        renderMobileCard={(w) => (
          <div className="space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-semibold text-brown">{w.name}</p>
                <p className="text-xs text-cocoa">{getCategoryName(w.trade)} · {w.area}</p>
              </div>
              <StatusStamp status={w.accountStatus} size="sm" flat />
            </div>
            <p className="text-xs text-cocoa tabular-nums">
              {w.jobsCompleted ?? 0} jobs · {w.rating != null ? `${w.rating} ★` : 'No rating yet'}
            </p>
          </div>
        )}
        emptyState={
          <EmptyState title="No workers match your search" description="Try adjusting the trade or status filter." />
        }
      />

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.name}
        description={selected ? `${getCategoryName(selected.trade)} · ${selected.area}` : ''}
        size="md"
        footer={
          selected && (
            <>
              <SecondaryButton onClick={() => setSelected(null)}>Close</SecondaryButton>
              {selected.accountStatus === 'ACTIVE' && (
                <DestructiveButton variant="soft" loading={busy} onClick={() => toggleBlock(selected)}>
                  Pause / Block worker
                </DestructiveButton>
              )}
              {selected.accountStatus === 'BLOCKED' && (
                <PrimaryButton loading={busy} onClick={() => toggleBlock(selected)}>
                  Reactivate worker
                </PrimaryButton>
              )}
            </>
          )
        }
      >
        {selected && (
          <div className="space-y-5 text-sm">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-cocoa">Phone</p>
                <p className="font-semibold text-brown tabular-nums">{selected.phone}</p>
              </div>
              <div>
                <p className="text-xs text-cocoa">Jobs completed</p>
                <p className="font-semibold text-brown tabular-nums">{selected.jobsCompleted ?? 0}</p>
              </div>
              <div>
                <p className="text-xs text-cocoa">Rating</p>
                <p className="font-semibold text-brown tabular-nums">{selected.rating ?? 'Not rated yet'}</p>
              </div>
              <div>
                <p className="text-xs text-cocoa">Account status</p>
                <StatusStamp status={selected.accountStatus} size="sm" flat className="mt-0.5" />
              </div>
            </div>

            <div className="pt-4 border-t border-sand">
              <h3 className="font-display text-lg font-semibold text-brown mb-3">
                Recent reviews
              </h3>
              {!selected.reviews || selected.reviews.length === 0 ? (
                <p className="text-cocoa">No customer reviews recorded yet.</p>
              ) : (
                <ul className="space-y-3">
                  {selected.reviews.map((r) => (
                    <li key={r.id} className="rounded-takumi-sm bg-ivory/75 border border-sand p-3">
                      <div className="flex justify-between gap-2 text-xs mb-1">
                        <span className="font-semibold text-brown">{r.customerName}</span>
                        <span className="text-cocoa tabular-nums">{r.rating} ★ · {formatDate(r.date)}</span>
                      </div>
                      <p className="text-brown">{r.comment}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </Modal>
    </AdminLayout>
  );
}
