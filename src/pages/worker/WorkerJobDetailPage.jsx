import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Banknote,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  KeyRound,
  Lock,
  MapPin,
  Phone,
  User,
} from 'lucide-react';
import { WorkerLayout } from '../../components/layout/AppShell';
import { PrimaryButton, SecondaryButton } from '../../components/ui/Buttons';
import { FormInput } from '../../components/ui/FormFields';
import { StatusStamp } from '../../components/ui/StatusStamp';
import { BookingTimeline } from '../../components/ui/BookingTimeline';
import { ServiceAreaMap } from '../../components/ui/ServiceAreaMap';
import { EmptyState } from '../../components/ui/FeedbackStates';
import { useApp } from '../../context/AppContext';
import { paymentsApi } from '../../api/takumiApi';
import { NEXT_WORKER_STAGE, formatCurrency, formatDate } from '../../utils/format';

export function WorkerJobDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, workers, bookings, categories, advanceBookingStatus, verifyOtpAndStartWork, pushToast } = useApp();
  const [updating, setUpdating] = useState(false);
  const [otpInput, setOtpInput] = useState('');
  const [otpError, setOtpError] = useState('');
  const [jobPayments, setJobPayments] = useState([]);
  const [collectingCash, setCollectingCash] = useState(false);

  const worker =
    workers.find((w) => (user?.userId != null && w.userId === user.userId) || w.id === user?.id) ||
    (user?.role === 'worker' ? null : workers.find((w) => w.applicationStatus === 'APPROVED')) ||
    workers[0];

  const isApproved = worker?.applicationStatus === 'APPROVED';
  const job = bookings.find((b) => b.id === id);
  const category = categories.find((c) => c.id === job?.categoryId);

  useEffect(() => {
    if (!job?.id || !isApproved) return;
    let active = true;
    paymentsApi.listForBooking(job.id).then((list) => {
      if (active && Array.isArray(list)) setJobPayments(list);
    }).catch(() => {});
    return () => { active = false; };
  }, [job?.id, isApproved]);

  const pendingCashPayment = jobPayments.find(
    (p) => p.paymentMethod === 'CASH' && p.paymentStatus === 'PENDING'
  );
  const latestJobPayment = jobPayments[0] || null;

  const handleMarkCashCollected = async () => {
    if (!pendingCashPayment || collectingCash) return;
    setCollectingCash(true);
    try {
      const updated = await paymentsApi.markCashCollected(pendingCashPayment.paymentId);
      setJobPayments((prev) => prev.map((p) => (p.paymentId === updated.paymentId ? updated : p)));
      pushToast('Cash collected', `Marked ₹${updated.grossAmount} cash collected.`, 'success');
    } catch (err) {
      pushToast('Action failed', err?.message || 'Could not mark cash collected.', 'warning');
    } finally {
      setCollectingCash(false);
    }
  };

  if (!isApproved) {
    return (
      <WorkerLayout>
        <EmptyState
          icon={Lock}
          title="Verification required"
          description="You cannot view customer job details until our admin team approves your worker profile."
          action={
            <PrimaryButton onClick={() => navigate(`/worker/status?id=${encodeURIComponent(worker?.id || '')}`)}>
              View application status
            </PrimaryButton>
          }
        />
      </WorkerLayout>
    );
  }

  if (!job) {
    return (
      <WorkerLayout>
        <EmptyState
          title="Job ticket not found"
          description="This job may have been cleared when preview data was reset."
          action={<PrimaryButton onClick={() => navigate('/worker/dashboard')}>Back to dashboard</PrimaryButton>}
        />
      </WorkerLayout>
    );
  }

  const nextAction = NEXT_WORKER_STAGE[job.status];
  const isWaitingForOtp = job.status === 'ARRIVED';
  const isInProgress = job.status === 'IN PROGRESS';

  const directionsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${job.address}, ${job.area}, Bengaluru`
  )}`;

  const handleAdvance = async () => {
    if (!nextAction || updating) return;
    setUpdating(true);
    try {
      await advanceBookingStatus(
        job.id,
        nextAction.next,
        nextAction.next === 'COMPLETED' ? 'Work finished by professional.' : nextAction.helper
      );
    } finally {
      setUpdating(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (updating) return;
    setOtpError('');
    if (otpInput.trim().length !== 4) {
      setOtpError('Enter the 4-digit OTP shared by the customer.');
      return;
    }
    setUpdating(true);
    try {
      const res = await verifyOtpAndStartWork(job.id, otpInput);
      if (!res.ok) {
        setOtpError(res.error);
      } else {
        setOtpInput('');
      }
    } finally {
      setUpdating(false);
    }
  };

  return (
    <WorkerLayout>
      <button
        type="button"
        onClick={() => navigate('/worker/dashboard')}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-cocoa hover:text-brown mb-5"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to job queue
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Dynamic Stage Control / OTP Gate + Work Details + Timeline */}
        <div className="lg:col-span-7 space-y-6">
          {isWaitingForOtp ? (
            <form
              onSubmit={handleVerifyOtp}
              className="rounded-takumi-lg bg-ochre-soft/75 border-2 border-ochre/60 p-5 sm:p-6 space-y-4"
            >
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-white border border-ochre/50 flex items-center justify-center text-ochre-deep shrink-0">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ochre-deep">
                    Customer OTP required to start
                  </p>
                  <h2 className="font-display text-xl font-semibold text-brown mt-0.5">
                    Enter 4-digit start OTP
                  </h2>
                  <p className="text-xs text-cocoa mt-1">
                    Ask <strong>{job.customerName}</strong> for the start OTP shown on their Takumi booking ticket before beginning work.
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                <FormInput
                  label="4-digit OTP"
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="e.g. 4829"
                  value={otpInput}
                  onChange={(e) => {
                    setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 4));
                    if (otpError) setOtpError('');
                  }}
                  error={otpError}
                  inputClassName="tracking-[0.35em] font-display text-xl font-bold text-center tabular-nums"
                  className="sm:w-48"
                />
                <PrimaryButton type="submit" size="lg" loading={updating} className="sm:mb-[1px]">
                  Verify OTP & start work
                </PrimaryButton>
              </div>
              <p className="text-[11px] text-cocoa">
                Preview tip: switch to the Customer booking ticket for {job.ticketNumber} to view its OTP ({job.startOtp}).
              </p>
            </form>
          ) : isInProgress ? (
            <div className="rounded-takumi-lg bg-olive-soft border-2 border-olive-border p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-olive">
                  Work in progress
                </p>
                <p className="font-display text-xl font-semibold text-brown mt-0.5">
                  Finished the repair?
                </p>
                <p className="text-xs text-cocoa mt-1">
                  Once the customer inspects the completed work, click Finish to close this ticket.
                </p>
              </div>
              <PrimaryButton size="lg" loading={updating} onClick={handleAdvance} className="shrink-0">
                <CheckCircle2 className="w-4 h-4" />
                Finish
              </PrimaryButton>
            </div>
          ) : nextAction ? (
            <div className="rounded-takumi-lg bg-ivory border border-sand-deep p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-terracotta">
                  Next step
                </p>
                <p className="font-display text-xl font-semibold text-brown mt-0.5">
                  {nextAction.label}
                </p>
                <p className="text-xs text-cocoa mt-1">{nextAction.helper}</p>
              </div>
              <PrimaryButton size="lg" loading={updating} onClick={handleAdvance} className="shrink-0">
                {nextAction.label}
              </PrimaryButton>
            </div>
          ) : null}

          {/* Job Ticket Summary */}
          <div className="rounded-takumi-lg ticket-surface overflow-hidden">
            <div className="bg-white border-b border-sand p-5 sm:p-6 flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-cocoa tabular-nums">
                  {job.ticketNumber} · {category?.name}
                </p>
                <h1 className="font-display text-2xl sm:text-3xl font-semibold text-brown mt-1">
                  {job.workType}
                </h1>
              </div>
              <StatusStamp status={job.status} />
            </div>

            <div className="p-5 sm:p-6 space-y-4 text-sm">
              {job.description && <p className="text-brown leading-relaxed">{job.description}</p>}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-sand/80">
                <div className="flex items-start gap-2">
                  <Calendar className="w-4 h-4 text-terracotta mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs text-cocoa">Date</p>
                    <p className="font-semibold text-brown">{formatDate(job.date, { weekday: 'short' })}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Clock className="w-4 h-4 text-terracotta mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs text-cocoa">Window</p>
                    <p className="font-semibold text-brown tabular-nums">{job.timeSlot}</p>
                  </div>
                </div>
                <div>
                  <p className="text-xs text-cocoa">Est. amount</p>
                  <p className="font-display text-xl font-semibold text-brown tabular-nums">
                    {formatCurrency(job.priceEstimate)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Timeline */}
          <div className="rounded-takumi-lg ticket-surface p-5 sm:p-6">
            <h2 className="font-display text-xl font-semibold text-brown mb-5">Job timeline</h2>
            <BookingTimeline currentStatus={job.status} timeline={job.timeline} />
          </div>

          {latestJobPayment && (
            <div className="rounded-takumi-lg ticket-surface p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-semibold text-brown">Payment status</h2>
                  <p className="text-xs text-cocoa mt-0.5">
                    {latestJobPayment.paymentMethod === 'CASH' ? 'Cash Payment' : 'Online UPI QR Payment'} ·{' '}
                    {formatCurrency(latestJobPayment.grossAmount)}
                  </p>
                </div>
                <StatusStamp status={latestJobPayment.paymentStatus} size="sm" flat />
              </div>

              {pendingCashPayment && (
                <PrimaryButton
                  loading={collectingCash}
                  onClick={handleMarkCashCollected}
                >
                  <Banknote className="w-4 h-4" />
                  Mark Cash Collected ({formatCurrency(pendingCashPayment.grossAmount)})
                </PrimaryButton>
              )}
            </div>
          )}
        </div>

        {/* Right: Customer Details + Map */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-takumi-lg ticket-surface p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-xl font-semibold text-brown">Customer details</h2>

            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-parchment border border-sand-deep flex items-center justify-center text-brown shrink-0">
                <User className="w-5 h-5" />
              </div>
              <div>
                <p className="font-semibold text-brown">{job.customerName}</p>
                <p className="text-xs text-cocoa tabular-nums">{job.customerPhone}</p>
              </div>
            </div>

            <div className="pt-3 border-t border-sand/80 flex items-start gap-2.5 text-sm">
              <MapPin className="w-4 h-4 text-terracotta mt-0.5 shrink-0" />
              <div>
                <p className="font-semibold text-brown">{job.address}</p>
                {job.landmark && <p className="text-cocoa">{job.landmark}</p>}
                <p className="text-xs text-cocoa mt-0.5">
                  {job.area} — {job.pinCode}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
              <a href={`tel:${job.customerPhone}`} className="block">
                <PrimaryButton fullWidth size="sm">
                  <Phone className="w-4 h-4" />
                  Call customer
                </PrimaryButton>
              </a>
              <a href={directionsUrl} target="_blank" rel="noopener noreferrer" className="block">
                <SecondaryButton fullWidth size="sm">
                  <ExternalLink className="w-4 h-4" />
                  Directions
                </SecondaryButton>
              </a>
            </div>
          </div>

          <ServiceAreaMap
            coords={job.coords || { x: 64, y: 42 }}
            selectedArea={job.area}
            addressLabel={job.address}
            interactive={false}
            showDirectionsLink
            heightClass="h-60"
          />
        </div>
      </div>
    </WorkerLayout>
  );
}
