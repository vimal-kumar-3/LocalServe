import React, { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { PlusCircle } from 'lucide-react';
import { CustomerLayout } from '../../components/layout/AppShell';
import { PrimaryButton } from '../../components/ui/Buttons';
import { BookingTicket } from '../../components/ui/BookingTicket';
import { FilterBar } from '../../components/ui/FilterBar';
import { Pagination } from '../../components/ui/Pagination';
import { EmptyState } from '../../components/ui/FeedbackStates';
import { useApp } from '../../context/AppContext';
import { ACTIVE_BOOKING_STATUSES, cn } from '../../utils/format';

const PAGE_SIZE = 5;

export function MyBookingsPage() {
  const { bookings, categories, user } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const initialTab = searchParams.get('filter') || 'all';
  const [tab, setTab] = useState(['all', 'active', 'past'].includes(initialTab) ? initialTab : 'all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const getCategory = (id) => categories.find((c) => c.id === id);

  const myBookings = useMemo(
    () => bookings.filter((b) => !user?.id || b.customerId === user.id),
    [bookings, user]
  );

  const filtered = useMemo(() => {
    let list = myBookings;
    if (tab === 'active') {
      list = list.filter((b) => ACTIVE_BOOKING_STATUSES.includes(b.status));
    } else if (tab === 'past') {
      list = list.filter((b) => !ACTIVE_BOOKING_STATUSES.includes(b.status));
    }
    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (b) =>
          b.ticketNumber.toLowerCase().includes(q) ||
          b.workType.toLowerCase().includes(q) ||
          b.area.toLowerCase().includes(q) ||
          (b.workerName || '').toLowerCase().includes(q) ||
          (getCategory(b.categoryId)?.name || '').toLowerCase().includes(q)
      );
    }
    return list;
  }, [myBookings, tab, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const counts = {
    all: myBookings.length,
    active: myBookings.filter((b) => ACTIVE_BOOKING_STATUSES.includes(b.status)).length,
    past: myBookings.filter((b) => !ACTIVE_BOOKING_STATUSES.includes(b.status)).length,
  };

  const changeTab = (next) => {
    setTab(next);
    setPage(1);
    setSearchParams(next === 'all' ? {} : { filter: next });
  };

  return (
    <CustomerLayout>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-terracotta mb-1.5">
            Service tickets
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-brown tracking-tight">
            My Bookings
          </h1>
        </div>
        <PrimaryButton onClick={() => navigate('/book')}>
          <PlusCircle className="w-4 h-4" />
          New booking
        </PrimaryButton>
      </div>

      {/* Tabs + Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div role="tablist" aria-label="Filter bookings" className="inline-flex p-1 rounded-takumi-sm bg-ivory border border-sand self-start">
          {[
            { key: 'all', label: 'All' },
            { key: 'active', label: 'Active' },
            { key: 'past', label: 'Past' },
          ].map((item) => (
            <button
              key={item.key}
              role="tab"
              type="button"
              aria-selected={tab === item.key}
              onClick={() => changeTab(item.key)}
              className={cn(
                'px-4 py-2 rounded-lg text-sm font-semibold transition-colors min-h-[38px] tabular-nums',
                tab === item.key
                  ? 'bg-white text-brown shadow-sm border border-sand'
                  : 'text-cocoa hover:text-brown border border-transparent'
              )}
            >
              {item.label} <span className="text-xs text-cocoa ml-1">{counts[item.key]}</span>
            </button>
          ))}
        </div>

        <FilterBar
          searchValue={search}
          onSearchChange={(val) => {
            setSearch(val);
            setPage(1);
          }}
          searchPlaceholder="Search ticket #, trade, area…"
          className="w-full md:w-80"
        />
      </div>

      {paged.length === 0 ? (
        <EmptyState
          title={search ? 'No tickets match your search' : `No ${tab === 'all' ? '' : tab + ' '}bookings yet`}
          description={
            search
              ? 'Try clearing your search term or switching between All, Active, and Past.'
              : 'Book a trusted local repair whenever something at home needs attention.'
          }
          action={
            search ? (
              <PrimaryButton size="sm" onClick={() => setSearch('')}>
                Clear search
              </PrimaryButton>
            ) : (
              <PrimaryButton onClick={() => navigate('/book')}>Book a Service</PrimaryButton>
            )
          }
        />
      ) : (
        <div className="space-y-4">
          {paged.map((b) => (
            <BookingTicket
              key={b.id}
              booking={b}
              category={getCategory(b.categoryId)}
              onClick={() => navigate(`/customer/bookings/${b.id}`)}
            />
          ))}
          <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </div>
      )}
    </CustomerLayout>
  );
}
