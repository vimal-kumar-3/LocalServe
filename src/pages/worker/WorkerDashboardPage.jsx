import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BellRing,
  Calendar,
  Check,
  Clock,
  IndianRupee,
  Lock,
  MapPin,
  X,
} from 'lucide-react';
import { WorkerLayout } from '../../components/layout/AppShell';
import { PrimaryButton, SecondaryButton } from '../../components/ui/Buttons';
import { BookingTicket } from '../../components/ui/BookingTicket';
import { StatusStamp } from '../../components/ui/StatusStamp';
import { EmptyState } from '../../components/ui/FeedbackStates';
import { useApp } from '../../context/AppContext';
import {
  ACTIVE_BOOKING_STATUSES,
  cn,
  formatCurrency,
  formatDate,
  formatDateTime,
  formatDayHeading,
  getTodayISO,
} from '../../utils/format';

export function WorkerDashboardPage() {
  const {
    user,
    workers,
    bookings,
    categories,
    rejectedBookingIdsByWorker,
    acceptBooking,
    rejectBooking,
    pushToast,
  } = useApp();
  const navigate = useNavigate();

  const [tab, setTab] = useState('requests');
  const [busyId, setBusyId] = useState(null);

  const worker =
    workers.find((w) => (user?.userId != null && w.userId === user.userId) || w.id === user?.id) ||
    (user?.role === 'worker' ? null : workers.find((w) => w.applicationStatus === 'APPROVED')) ||
    workers[0];

  const todayIso = getTodayISO();
  const rejectedIds = rejectedBookingIdsByWorker[worker?.id] || [];
  const getCategory = (id) => categories.find((c) => c.id === id);

  // STRICT APPROVAL GATE: Unapproved workers cannot access jobs until admin approves
  const isApproved = worker?.applicationStatus === 'APPROVED';

  // STRICT TRADE ISOLATION: Only show requests matching this worker's verified trade!
  const newRequests = useMemo(() => {
    if (!isApproved || !worker) return [];
    return bookings.filter(
      (b) =>
        b.status === 'REQUESTED' &&
        b.categoryId === worker.trade &&
        !rejectedIds.includes(b.id)
    );
  }, [bookings, rejectedIds, worker, isApproved]);

  const myAssigned = useMemo(() => {
    if (!isApproved || !worker) return [];
    return bookings.filter((b) => b.workerId === worker.id);
  }, [bookings, worker, isApproved]);

  const todaysJobs = myAssigned.filter(
    (b) => b.date === todayIso && ACTIVE_BOOKING_STATUSES.includes(b.status)
  );
  const upcomingJobs = myAssigned.filter(
    (b) => b.date > todayIso && ACTIVE_BOOKING_STATUSES.includes(b.status)
  );
  const pastJobs = myAssigned.filter((b) => !ACTIVE_BOOKING_STATUSES.includes(b.status));

  // Group completed jobs by day (newest day first) showing when & where each job was done
  const completedByDay = useMemo(() => {
    const groups = new Map();
    const completed = pastJobs
      .filter((b) => b.status === 'COMPLETED')
      .sort((a, b) => new Date(b.completedAt || b.date) - new Date(a.completedAt || a.date));

    completed.forEach((job) => {
      const dayKey = String(job.completedAt || job.date).slice(0, 10);
      if (!groups.has(dayKey)) groups.set(dayKey, []);
      groups.get(dayKey).push(job);
    });
    return Array.from(groups.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [pastJobs]);

  const cancelledJobs = pastJobs.filter((b) => b.status === 'CANCELLED');

  const completedEarnings = pastJobs
    .filter((b) => b.status === 'COMPLETED')
    .reduce((sum, b) => sum + Number(b.priceEstimate || 0), 0);

  const handleEnablePhoneAlerts = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      pushToast('In-app alerts active', 'Phone notifications will appear in your Takumi alerts panel.', 'info');
      return;
    }
    const perm = await Notification.requestPermission();
    pushToast(
      perm === 'granted' ? 'Phone alerts enabled' : 'In-app alerts active',
      perm === 'granted'
        ? 'You will receive browser/phone alerts with the work type and address when a matching job arrives.'
        : 'Browser permission was not granted; alerts will still appear in your Takumi notification bell.',
      perm === 'granted' ? 'success' : 'info'
    );
  };

  const handleAccept = async (bookingId) => {
    if (busyId) return;
    setBusyId(bookingId);
    try {
      await acceptBooking(bookingId);
      navigate(`/worker/jobs/${bookingId}`);
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (bookingId) => {
    if (busyId) return;
    setBusyId(bookingId);
    try {
      await rejectBooking(bookingId);
    } finally {
      setBusyId(null);
    }
  };

  // Block unapproved workers from accessing the job queue completely
  if (!isApproved) {
    return (
      <WorkerLayout>
        <div className="max-w-xl mx-auto py-8">
          <div className="rounded-takumi-lg ticket-surface overflow-hidden">
            <div className="bg-ochre-soft/75 border-b border-sand p-6 sm:p-8 flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-white border border-ochre/40 flex items-center justify-center text-ochre-deep shrink-0">
                <Lock className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-ochre-deep">
                  Verification required
                </p>
                <h1 className="font-display text-2xl sm:text-3xl font-semibold text-brown mt-1 leading-tight">
                  Jobs unlock once your profile is approved.
                </h1>
              </div>
            </div>
            <div className="p-6 sm:p-8 space-y-5">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm text-cocoa">Current status</span>
                <StatusStamp status={worker?.applicationStatus || 'PENDING'} flat />
              </div>
              <p className="text-sm text-brown leading-relaxed">
                For customer safety, new worker accounts cannot view or accept local service tickets until our admin team verifies and approves the application.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <PrimaryButton onClick={() => navigate(`/worker/status?id=${encodeURIComponent(worker?.id || '')}`)}>
                  View application status
                  <ArrowRight className="w-4 h-4" />
                </PrimaryButton>
                <SecondaryButton onClick={() => navigate('/worker/profile')}>
                  Open profile
                </SecondaryButton>
              </div>
            </div>
          </div>
        </div>
      </WorkerLayout>
    );
  }

  const tabs = [
    { key: 'requests', label: 'New requests', count: newRequests.length },
    { key: 'today', label: "Today's jobs", count: todaysJobs.length },
    { key: 'upcoming', label: 'Upcoming', count: upcomingJobs.length },
    { key: 'past', label: 'Completed by day', count: pastJobs.length },
  ];

  const activeList = tab === 'today' ? todaysJobs : upcomingJobs;

  return (
    <WorkerLayout>
      {/* Header & restrained earnings summary */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
        <div className="flex items-center gap-4">
          {worker?.avatarUrl ? (
            <img
              src={worker.avatarUrl}
              alt={worker.name}
              className="w-16 h-16 rounded-2xl object-cover border-2 border-sand-deep shrink-0"
            />
          ) : (
            <div className="w-16 h-16 rounded-2xl bg-terracotta-soft border border-terracotta/30 flex items-center justify-center font-display text-2xl font-bold text-terracotta-deep shrink-0">
              {(worker?.name || 'W').split(' ').map((p) => p[0]).slice(0, 2).join('')}
            </div>
          )}
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-terracotta mb-1">
              Verified {getCategory(worker?.trade)?.name || worker?.trade} queue
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-brown tracking-tight">
              {worker?.name?.split(' ')[0] || 'Welcome'}’s jobs
            </h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-cocoa">
              <span>{worker?.area}</span>
              <button
                type="button"
                onClick={handleEnablePhoneAlerts}
                className="inline-flex items-center gap-1 font-semibold text-terracotta hover:text-terracotta-deep transition-colors"
              >
                <BellRing className="w-3.5 h-3.5" />
                Enable phone alerts
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 sm:gap-4 w-full lg:w-auto">
          <div className="rounded-takumi bg-white border border-sand px-4 py-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-cocoa">New</p>
            <p className="font-display text-2xl font-semibold text-terracotta-deep tabular-nums mt-0.5">
              {newRequests.length}
            </p>
          </div>
          <div className="rounded-takumi bg-white border border-sand px-4 py-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-cocoa">Today</p>
            <p className="font-display text-2xl font-semibold text-brown tabular-nums mt-0.5">
              {todaysJobs.length}
            </p>
          </div>
          <div className="rounded-takumi bg-ivory border border-sand px-4 py-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-cocoa inline-flex items-center gap-0.5">
              <IndianRupee className="w-3 h-3" /> Earned
            </p>
            <p className="font-display text-xl sm:text-2xl font-semibold text-brown tabular-nums mt-0.5">
              {formatCurrency(completedEarnings)}
            </p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Job sections"
        className="flex flex-wrap gap-2 mb-6 border-b border-sand pb-3"
      >
        {tabs.map((t) => (
          <button
            key={t.key}
            role="tab"
            type="button"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={cn(
              'px-4 py-2 rounded-takumi-sm text-sm font-semibold transition-colors min-h-[42px] tabular-nums',
              tab === t.key
                ? 'bg-brown text-cream'
                : 'bg-white border border-sand text-brown hover:bg-ivory'
            )}
          >
            {t.label}
            <span
              className={cn(
                'ml-2 text-xs px-1.5 py-0.5 rounded',
                tab === t.key ? 'bg-cream/20 text-cream' : 'bg-ivory text-cocoa'
              )}
            >
              {t.count}
            </span>
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {tab === 'requests' ? (
        newRequests.length === 0 ? (
          <EmptyState
            title={`No new ${getCategory(worker?.trade)?.name?.toLowerCase() || ''} requests`}
            description={`You only receive tickets strictly for ${getCategory(worker?.trade)?.name || worker?.trade}. Other trades are routed exclusively to their own verified professionals.`}
          />
        ) : (
          <div className="space-y-4">
            {newRequests.map((req) => {
              const cat = getCategory(req.categoryId);
              const isBusy = busyId === req.id;
              return (
                <article
                  key={req.id}
                  className="rounded-takumi-lg ticket-surface overflow-hidden border-l-4 border-l-terracotta"
                >
                  <div className="p-5 sm:p-6">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-cocoa tabular-nums">
                          {req.ticketNumber} · {cat?.name || req.categoryId} only
                        </p>
                        <h2 className="font-display text-xl sm:text-2xl font-semibold text-brown mt-1">
                          {req.workType}
                        </h2>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <p className="text-[10px] uppercase tracking-wider font-semibold text-cocoa">
                            Est. price
                          </p>
                          <p className="font-display text-xl font-semibold text-brown tabular-nums">
                            {formatCurrency(req.priceEstimate)}
                          </p>
                        </div>
                        <StatusStamp status="REQUESTED" size="sm" />
                      </div>
                    </div>

                    {req.description && (
                      <p className="mt-3 text-sm text-cocoa leading-relaxed max-w-3xl">
                        {req.description}
                      </p>
                    )}

                    <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-semibold text-brown">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-terracotta" />
                        {req.area}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-terracotta" />
                        {formatDate(req.date, { weekday: 'short' })}
                      </span>
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <Clock className="w-3.5 h-3.5 text-terracotta" />
                        {req.timeSlot}
                      </span>
                    </div>

                    <p className="mt-3 text-[11px] text-cocoa">
                      Accept to unlock the customer’s phone number, exact street address, and directions.
                    </p>
                  </div>

                  <div className="px-5 sm:px-6 py-4 bg-ivory/80 border-t border-dashed border-sand-deep grid grid-cols-2 gap-3 sm:flex sm:justify-end">
                    <SecondaryButton
                      size="lg"
                      disabled={Boolean(busyId)}
                      onClick={() => handleReject(req.id)}
                      className="sm:min-w-[140px]"
                    >
                      <X className="w-4 h-4" />
                      Reject
                    </SecondaryButton>
                    <PrimaryButton
                      size="lg"
                      loading={isBusy}
                      disabled={Boolean(busyId) && !isBusy}
                      onClick={() => handleAccept(req.id)}
                      className="sm:min-w-[170px]"
                    >
                      <Check className="w-4 h-4" />
                      Accept job
                    </PrimaryButton>
                  </div>
                </article>
              );
            })}
          </div>
        )
      ) : tab === 'past' ? (
        completedByDay.length === 0 && cancelledJobs.length === 0 ? (
          <EmptyState
            title="No completed jobs yet"
            description="Every job you finish will appear here grouped by day with the time and location."
          />
        ) : (
          <div className="space-y-8">
            {completedByDay.map(([dayKey, jobs]) => {
              const dayTotal = jobs.reduce((sum, j) => sum + Number(j.priceEstimate || 0), 0);
              return (
                <section key={dayKey}>
                  <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2.5 mb-3.5 border-b border-sand">
                    <h2 className="font-display text-xl font-semibold text-brown">
                      {formatDayHeading(dayKey)}
                    </h2>
                    <span className="text-xs font-semibold text-cocoa tabular-nums">
                      {jobs.length} job{jobs.length > 1 ? 's' : ''} completed · {formatCurrency(dayTotal)}
                    </span>
                  </div>

                  <div className="space-y-3">
                    {jobs.map((job) => (
                      <button
                        key={job.id}
                        type="button"
                        onClick={() => navigate(`/worker/jobs/${job.id}`)}
                        className="w-full text-left rounded-takumi ticket-surface ticket-surface-interactive p-4 sm:p-5"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-cocoa tabular-nums">
                              {job.ticketNumber} · {job.customerName}
                            </p>
                            <h3 className="font-display text-lg font-semibold text-brown mt-0.5">
                              {job.workType}
                            </h3>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="font-display text-lg font-semibold text-brown tabular-nums">
                              {formatCurrency(job.priceEstimate)}
                            </span>
                            <StatusStamp status="COMPLETED" size="sm" flat />
                          </div>
                        </div>

                        <div className="mt-3 pt-3 border-t border-sand/70 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-cocoa">
                          <span className="inline-flex items-start gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-olive mt-0.5 shrink-0" />
                            <span>
                              <strong className="text-brown">When:</strong>{' '}
                              {formatDateTime(job.completedAt || job.date)} ({job.timeSlot})
                            </span>
                          </span>
                          <span className="inline-flex items-start gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-terracotta mt-0.5 shrink-0" />
                            <span>
                              <strong className="text-brown">Where:</strong>{' '}
                              {job.address}, {job.area} — {job.pinCode}
                            </span>
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                </section>
              );
            })}

            {cancelledJobs.length > 0 && (
              <section>
                <h2 className="font-display text-lg font-semibold text-cocoa mb-3">
                  Cancelled ({cancelledJobs.length})
                </h2>
                <div className="space-y-3">
                  {cancelledJobs.map((b) => (
                    <BookingTicket
                      key={b.id}
                      booking={b}
                      category={getCategory(b.categoryId)}
                      compact
                      onClick={() => navigate(`/worker/jobs/${b.id}`)}
                    />
                  ))}
                </div>
              </section>
            )}
          </div>
        )
      ) : activeList.length === 0 ? (
        <EmptyState
          title={`No ${tab === 'today' ? 'jobs scheduled for today' : 'upcoming jobs'}`}
          description="Accepted requests will automatically show up in your schedule."
          action={
            <SecondaryButton onClick={() => setTab('requests')}>
              Check new requests
              <ArrowRight className="w-4 h-4" />
            </SecondaryButton>
          }
        />
      ) : (
        <div className="space-y-4">
          {activeList.map((b) => (
            <BookingTicket
              key={b.id}
              booking={b}
              category={getCategory(b.categoryId)}
              onClick={() => navigate(`/worker/jobs/${b.id}`)}
            />
          ))}
        </div>
      )}
    </WorkerLayout>
  );
}
