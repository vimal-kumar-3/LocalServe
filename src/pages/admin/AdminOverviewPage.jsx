import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { AdminLayout } from '../../components/layout/AppShell';
import { StatusStamp } from '../../components/ui/StatusStamp';
import { ResponsiveTable } from '../../components/ui/ResponsiveTable';
import { useApp } from '../../context/AppContext';
import { formatDate, getTodayISO } from '../../utils/format';

export function AdminOverviewPage() {
  const { workers, bookings, categories } = useApp();
  const navigate = useNavigate();

  const todayIso = getTodayISO();
  const pendingApps = workers.filter(
    (w) => w.applicationStatus === 'PENDING' || w.applicationStatus === 'NEEDS_CORRECTION'
  );
  const bookingsToday = bookings.filter((b) => b.date === todayIso);
  const activeWorkers = workers.filter((w) => w.accountStatus === 'ACTIVE');

  const getCategoryName = (id) => categories.find((c) => c.id === id)?.name || id;

  return (
    <AdminLayout
      title="Operations overview"
      subtitle="A calm snapshot of applications waiting review, today’s bookings, and active local workers."
    >
      {/* Strictly 3 restrained metric cards — no colorful KPI tiles or decorative charts */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5 mb-9">
        <Link
          to="/admin/verification"
          className="rounded-takumi bg-white border border-sand hover:border-sand-deep p-5 sm:p-6 transition-colors group"
        >
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-cocoa">
            Pending applications
          </p>
          <p className="font-display text-4xl font-semibold text-brown tabular-nums mt-2">
            {pendingApps.length}
          </p>
          <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-terracotta group-hover:text-terracotta-deep">
            Open verification queue
            <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </Link>

        <Link
          to="/admin/bookings"
          className="rounded-takumi bg-white border border-sand hover:border-sand-deep p-5 sm:p-6 transition-colors group"
        >
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-cocoa">
            Bookings today
          </p>
          <p className="font-display text-4xl font-semibold text-brown tabular-nums mt-2">
            {bookingsToday.length}
          </p>
          <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-terracotta group-hover:text-terracotta-deep">
            Manage all bookings
            <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </Link>

        <Link
          to="/admin/workers"
          className="rounded-takumi bg-white border border-sand hover:border-sand-deep p-5 sm:p-6 transition-colors group"
        >
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-cocoa">
            Active workers
          </p>
          <p className="font-display text-4xl font-semibold text-brown tabular-nums mt-2">
            {activeWorkers.length}
          </p>
          <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-terracotta group-hover:text-terracotta-deep">
            Browse directory
            <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </Link>
      </div>

      {/* Pending Verification Queue Snapshot */}
      <section className="mb-9">
        <div className="flex items-center justify-between gap-4 mb-3.5">
          <h2 className="font-display text-xl font-semibold text-brown">
            Awaiting verification
          </h2>
          <Link to="/admin/verification" className="text-xs font-semibold text-terracotta hover:text-terracotta-deep">
            View all
          </Link>
        </div>

        <ResponsiveTable
          rows={pendingApps}
          onRowClick={(w) => navigate(`/admin/verification/${w.id}`)}
          columns={[
            { key: 'name', label: 'Worker', render: (w) => <span className="font-semibold text-brown">{w.name}</span> },
            { key: 'trade', label: 'Trade', render: (w) => getCategoryName(w.trade) },
            { key: 'area', label: 'Area' },
            { key: 'appliedDate', label: 'Applied', render: (w) => <span className="tabular-nums text-cocoa">{formatDate(w.appliedDate)}</span> },
            { key: 'status', label: 'Status', render: (w) => <StatusStamp status={w.applicationStatus} size="sm" flat /> },
          ]}
          renderMobileCard={(w) => (
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-brown">{w.name}</p>
                  <p className="text-xs text-cocoa">{getCategoryName(w.trade)} · {w.area}</p>
                </div>
                <StatusStamp status={w.applicationStatus} size="sm" flat />
              </div>
              <p className="text-xs text-cocoa tabular-nums">Applied {formatDate(w.appliedDate)}</p>
            </div>
          )}
        />
      </section>

      {/* Recent Bookings Snapshot */}
      <section>
        <div className="flex items-center justify-between gap-4 mb-3.5">
          <h2 className="font-display text-xl font-semibold text-brown">
            Recent service tickets
          </h2>
          <Link to="/admin/bookings" className="text-xs font-semibold text-terracotta hover:text-terracotta-deep">
            View all
          </Link>
        </div>

        <ResponsiveTable
          rows={bookings.slice(0, 5)}
          onRowClick={() => navigate('/admin/bookings')}
          columns={[
            { key: 'ticketNumber', label: 'Ticket', render: (b) => <span className="font-semibold tabular-nums">{b.ticketNumber}</span> },
            { key: 'customerName', label: 'Customer' },
            { key: 'service', label: 'Service', render: (b) => getCategoryName(b.categoryId) },
            { key: 'workerName', label: 'Worker', render: (b) => b.workerName || <span className="text-cocoa">Unassigned</span> },
            { key: 'status', label: 'Status', render: (b) => <StatusStamp status={b.status} size="sm" flat /> },
          ]}
          renderMobileCard={(b) => (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold tracking-wider text-cocoa tabular-nums">{b.ticketNumber}</span>
                <StatusStamp status={b.status} size="sm" flat />
              </div>
              <p className="font-semibold text-brown">{getCategoryName(b.categoryId)} · {b.customerName}</p>
              <p className="text-xs text-cocoa">{b.workerName || 'Unassigned'} · {b.area}</p>
            </div>
          )}
        />
      </section>
    </AdminLayout>
  );
}
