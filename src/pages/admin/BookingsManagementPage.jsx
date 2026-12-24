import React, { useMemo, useState } from 'react';
import { AdminLayout } from '../../components/layout/AppShell';
import { FilterBar } from '../../components/ui/FilterBar';
import { ResponsiveTable } from '../../components/ui/ResponsiveTable';
import { StatusStamp } from '../../components/ui/StatusStamp';
import { BookingTimeline } from '../../components/ui/BookingTimeline';
import { Modal } from '../../components/ui/Modal';
import { DestructiveButton, SecondaryButton } from '../../components/ui/Buttons';
import { Pagination } from '../../components/ui/Pagination';
import { EmptyState } from '../../components/ui/FeedbackStates';
import { useApp } from '../../context/AppContext';
import { ACTIVE_BOOKING_STATUSES, formatCurrency, formatDate } from '../../utils/format';

const PAGE_SIZE = 8;

export function BookingsManagementPage() {
  const { bookings, categories, cancelBooking } = useApp();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [serviceFilter, setServiceFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);

  const getCategoryName = (id) => categories.find((c) => c.id === id)?.name || id;

  const filtered = useMemo(() => {
    return bookings.filter((b) => {
      if (statusFilter !== 'ALL' && b.status !== statusFilter) return false;
      if (serviceFilter !== 'ALL' && b.categoryId !== serviceFilter) return false;
      const q = search.trim().toLowerCase();
      if (q) {
        return (
          b.ticketNumber.toLowerCase().includes(q) ||
          b.customerName.toLowerCase().includes(q) ||
          (b.workerName || '').toLowerCase().includes(q) ||
          b.area.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [bookings, search, statusFilter, serviceFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleCancel = async () => {
    if (!selected) return;
    setBusy(true);
    try {
      await cancelBooking(selected.id, 'Cancelled from admin operations desk.');
      setSelected(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminLayout
      title="Bookings management"
      subtitle="Monitor every service ticket across customers, trades, and local neighborhoods."
    >
      <FilterBar
        searchValue={search}
        onSearchChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        searchPlaceholder="Search ticket #, customer, worker, area…"
        className="mb-5"
        filters={[
          {
            key: 'status',
            label: 'Status',
            value: statusFilter,
            onChange: (v) => {
              setStatusFilter(v);
              setPage(1);
            },
            options: [
              { value: 'ALL', label: 'All statuses' },
              { value: 'REQUESTED', label: 'Requested' },
              { value: 'ACCEPTED', label: 'Accepted' },
              { value: 'ON THE WAY', label: 'On the way' },
              { value: 'ARRIVED', label: 'Arrived' },
              { value: 'IN PROGRESS', label: 'In progress' },
              { value: 'COMPLETED', label: 'Completed' },
              { value: 'CANCELLED', label: 'Cancelled' },
            ],
          },
          {
            key: 'service',
            label: 'Service',
            value: serviceFilter,
            onChange: (v) => {
              setServiceFilter(v);
              setPage(1);
            },
            options: [
              { value: 'ALL', label: 'All services' },
              ...categories.map((c) => ({ value: c.id, label: c.name })),
            ],
          },
        ]}
      />

      <ResponsiveTable
        rows={paged}
        onRowClick={(b) => setSelected(b)}
        columns={[
          { key: 'ticketNumber', label: 'Ticket #', render: (b) => <span className="font-semibold tabular-nums">{b.ticketNumber}</span> },
          { key: 'customerName', label: 'Customer' },
          { key: 'service', label: 'Service', render: (b) => getCategoryName(b.categoryId) },
          { key: 'workerName', label: 'Worker', render: (b) => b.workerName || <span className="text-cocoa">Unassigned</span> },
          { key: 'date', label: 'Date', render: (b) => <span className="tabular-nums text-cocoa">{formatDate(b.date)}</span> },
          { key: 'status', label: 'Status', render: (b) => <StatusStamp status={b.status} size="sm" flat /> },
        ]}
        renderMobileCard={(b) => (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold tracking-wider text-cocoa tabular-nums">{b.ticketNumber}</span>
              <StatusStamp status={b.status} size="sm" flat />
            </div>
            <p className="font-semibold text-brown">{b.customerName} · {getCategoryName(b.categoryId)}</p>
            <p className="text-xs text-cocoa">{b.workerName || 'Unassigned'} · {formatDate(b.date)}</p>
          </div>
        )}
        emptyState={
          <EmptyState title="No bookings match these filters" description="Try clearing the search query or selecting All statuses." />
        }
      />

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `Ticket ${selected.ticketNumber}` : ''}
        description={selected ? `${getCategoryName(selected.categoryId)} · ${selected.workType}` : ''}
        size="lg"
        footer={
          selected && (
            <>
              <SecondaryButton onClick={() => setSelected(null)}>Close</SecondaryButton>
              {ACTIVE_BOOKING_STATUSES.includes(selected.status) && (
                <DestructiveButton variant="soft" loading={busy} onClick={handleCancel}>
                  Cancel ticket
                </DestructiveButton>
              )}
            </>
          )
        }
      >
        {selected && (
          <div className="space-y-6 text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-4 border-b border-sand">
              <div>
                <p className="text-xs text-cocoa">Customer</p>
                <p className="font-semibold text-brown">{selected.customerName}</p>
                <p className="text-xs text-cocoa tabular-nums">{selected.customerPhone}</p>
              </div>
              <div>
                <p className="text-xs text-cocoa">Worker</p>
                <p className="font-semibold text-brown">{selected.workerName || 'Waiting for acceptance'}</p>
                {selected.workerPhone && <p className="text-xs text-cocoa tabular-nums">{selected.workerPhone}</p>}
              </div>
              <div>
                <p className="text-xs text-cocoa">Address</p>
                <p className="font-semibold text-brown">{selected.address}</p>
                <p className="text-xs text-cocoa">{selected.area} — {selected.pinCode}</p>
              </div>
              <div>
                <p className="text-xs text-cocoa">Schedule & estimate</p>
                <p className="font-semibold text-brown tabular-nums">{formatDate(selected.date)} · {selected.timeSlot}</p>
                <p className="text-xs text-cocoa tabular-nums">
                  Starting {formatCurrency(selected.priceEstimate)}
                  {selected.startOtp ? ` · Start OTP: ${selected.startOtp}` : ''}
                </p>
              </div>
            </div>

            <div>
              <h3 className="font-display text-lg font-semibold text-brown mb-4">Timeline</h3>
              <BookingTimeline currentStatus={selected.status} timeline={selected.timeline} />
            </div>
          </div>
        )}
      </Modal>
    </AdminLayout>
  );
}
