import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Banknote, Calendar, Clock, Eye, KeyRound, MapPin, Phone, QrCode, Star } from 'lucide-react';
import { CustomerLayout } from '../../components/layout/AppShell';
import { ServiceArtwork } from '../../components/brand/ServiceArtwork';
import { StatusStamp } from '../../components/ui/StatusStamp';
import { BookingTimeline } from '../../components/ui/BookingTimeline';
import { WorkerCard } from '../../components/ui/WorkerCard';
import { ServiceAreaMap } from '../../components/ui/ServiceAreaMap';
import { DestructiveButton, PrimaryButton, SecondaryButton } from '../../components/ui/Buttons';
import { FormInput, TextAreaField, UploadField } from '../../components/ui/FormFields';
import { ConfirmationDialog, Lightbox } from '../../components/ui/Modal';
import { EmptyState } from '../../components/ui/FeedbackStates';
import { useApp } from '../../context/AppContext';
import { paymentsApi } from '../../api/takumiApi';
import { ACTIVE_BOOKING_STATUSES, cn, formatCurrency, formatDate } from '../../utils/format';

export function BookingDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { bookings, categories, workers, cancelBooking, submitReview, pushToast } = useApp();

  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [reviewSaving, setReviewSaving] = useState(false);
  const [lightbox, setLightbox] = useState(null);

  const [payments, setPayments] = useState([]);
  const [upiConfig, setUpiConfig] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [payAmount, setPayAmount] = useState('');
  const [utrNumber, setUtrNumber] = useState('');
  const [screenshotFiles, setScreenshotFiles] = useState([]);
  const [paymentSubmitting, setPaymentSubmitting] = useState(false);

  const booking = bookings.find((b) => b.id === id);
  const category = categories.find((c) => c.id === booking?.categoryId);
  const worker = booking?.workerId ? workers.find((w) => w.id === booking.workerId) : null;

  useEffect(() => {
    if (!booking?.id) return;
    setPayAmount(String(booking.finalPrice ?? booking.priceEstimate ?? ''));
    let active = true;
    Promise.all([
      paymentsApi.listForBooking(booking.id).catch(() => []),
      paymentsApi.getUpiConfig().catch(() => null),
    ]).then(([list, cfg]) => {
      if (!active) return;
      setPayments(Array.isArray(list) ? list : []);
      setUpiConfig(cfg);
    });
    return () => {
      active = false;
    };
  }, [booking?.id, booking?.finalPrice, booking?.priceEstimate]);

  if (!booking) {
    return (
      <CustomerLayout>
        <EmptyState
          title="Booking ticket not found"
          description="It may have been removed after resetting preview data."
          action={<PrimaryButton onClick={() => navigate('/customer/bookings')}>Back to My Bookings</PrimaryButton>}
        />
      </CustomerLayout>
    );
  }

  const canCancel = ACTIVE_BOOKING_STATUSES.includes(booking.status) && booking.status !== 'IN PROGRESS';
  const showStartOtp =
    ['ACCEPTED', 'ON THE WAY', 'ARRIVED'].includes(booking.status) && booking.startOtp;

  const handleConfirmCancel = async () => {
    setCancelling(true);
    try {
      await cancelBooking(booking.id, 'Cancelled by customer.');
      setCancelOpen(false);
    } finally {
      setCancelling(false);
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    setReviewSaving(true);
    try {
      await submitReview(booking.id, { rating, comment });
      setComment('');
    } finally {
      setReviewSaving(false);
    }
  };

  const latestPayment = payments[0] || null;
  const hasBlockingPayment = payments.some((p) =>
    ['PENDING', 'PENDING_VERIFICATION', 'PAID', 'CASH_COLLECTED'].includes(p.paymentStatus)
  );
  const canSubmitPayment =
    Boolean(booking.workerId) &&
    ['COMPLETED', 'IN PROGRESS', 'ACCEPTED', 'CONFIRMED', 'ON THE WAY', 'ARRIVED'].includes(booking.status) &&
    !hasBlockingPayment;

  const handlePaymentSubmit = async (e) => {
    e.preventDefault();
    if (paymentSubmitting) return;
    const numericAmount = Number(payAmount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      pushToast('Enter valid amount', 'Payment amount must be greater than ₹0.', 'warning');
      return;
    }

    setPaymentSubmitting(true);
    try {
      let created;
      if (paymentMethod === 'CASH') {
        created = await paymentsApi.submitCash(booking.id, numericAmount);
        pushToast('Cash payment selected', 'Pay the professional directly after service completion.', 'success');
      } else {
        if (!utrNumber.trim() || utrNumber.trim().length < 6) {
          pushToast('UTR required', 'Enter the 6+ character UPI UTR / Transaction ID.', 'warning');
          setPaymentSubmitting(false);
          return;
        }
        created = await paymentsApi.submitUpi(booking.id, {
          amount: numericAmount,
          utrNumber: utrNumber.trim(),
          screenshotUrl: screenshotFiles[0]?.url || null,
        });
        setUtrNumber('');
        setScreenshotFiles([]);
        pushToast('UPI payment submitted', 'Status is Pending Verification until Admin approves.', 'success');
      }
      setPayments((prev) => [created, ...prev]);
    } catch (err) {
      pushToast('Payment submission failed', err?.message || 'Could not record payment.', 'warning');
    } finally {
      setPaymentSubmitting(false);
    }
  };

  return (
    <CustomerLayout>
      <button
        type="button"
        onClick={() => navigate('/customer/bookings')}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-cocoa hover:text-brown mb-5 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to My Bookings
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left column: OTP + Ticket + Timeline */}
        <div className="lg:col-span-7 space-y-6">
          {showStartOtp && (
            <div
              className={cn(
                'rounded-takumi-lg border-2 p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4',
                booking.status === 'ARRIVED'
                  ? 'bg-ochre-soft border-ochre'
                  : 'bg-ivory border-sand-deep'
              )}
            >
              <div className="flex items-start gap-3.5">
                <div className="w-11 h-11 rounded-xl bg-white border border-ochre/40 flex items-center justify-center text-ochre-deep shrink-0">
                  <KeyRound className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-ochre-deep">
                    {booking.status === 'ARRIVED' ? 'Professional has arrived' : 'Start-work OTP'}
                  </p>
                  <p className="text-sm font-semibold text-brown mt-0.5">
                    Share this code once your pro arrives to start work.
                  </p>
                </div>
              </div>
              <div className="px-4 py-2 rounded-takumi-sm bg-white border-2 border-dashed border-terracotta/60 font-display text-3xl font-bold tracking-[0.28em] text-brown tabular-nums select-all">
                {booking.startOtp}
              </div>
            </div>
          )}

          <div className="rounded-takumi-lg ticket-surface overflow-hidden">
            <div className="bg-ivory/80 border-b border-sand p-5 sm:p-6 flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <ServiceArtwork category={category} size="sm" />
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-cocoa tabular-nums">
                    {booking.ticketNumber}
                  </p>
                  <h1 className="font-display text-2xl sm:text-3xl font-semibold text-brown leading-tight">
                    {category?.name || booking.categoryId}
                  </h1>
                </div>
              </div>
              <StatusStamp status={booking.status} />
            </div>

            <div className="p-5 sm:p-6 space-y-5">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-cocoa">
                  Work details
                </p>
                <p className="text-base font-semibold text-brown mt-1">{booking.workType}</p>
                {booking.description && (
                  <p className="text-sm text-cocoa mt-1.5 leading-relaxed">{booking.description}</p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-sand/80 text-sm">
                <div className="flex items-start gap-2.5">
                  <Calendar className="w-4 h-4 text-terracotta mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs text-cocoa">Scheduled date</p>
                    <p className="font-semibold text-brown">{formatDate(booking.date, { weekday: 'short' })}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Clock className="w-4 h-4 text-terracotta mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs text-cocoa">Arrival slot</p>
                    <p className="font-semibold text-brown tabular-nums">{booking.timeSlot}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 sm:col-span-2">
                  <MapPin className="w-4 h-4 text-terracotta mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs text-cocoa">Address</p>
                    <p className="font-semibold text-brown">
                      {booking.address}
                      {booking.landmark ? ` (${booking.landmark})` : ''}
                    </p>
                    <p className="text-xs text-cocoa">
                      {booking.area} — {booking.pinCode}
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-sand/80 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs text-cocoa">Starting estimate · pay after the job</p>
                  <p className="font-display text-2xl font-semibold text-brown tabular-nums">
                    {formatCurrency(booking.priceEstimate)}
                  </p>
                </div>
                {canCancel && (
                  <DestructiveButton variant="soft" size="sm" onClick={() => setCancelOpen(true)}>
                    Cancel booking
                  </DestructiveButton>
                )}
              </div>
            </div>
          </div>

          {/* Ticket Progress Timeline */}
          <section className="rounded-takumi-lg ticket-surface p-5 sm:p-6">
            <h2 className="font-display text-xl font-semibold text-brown mb-5">
              Ticket progress
            </h2>
            <BookingTimeline currentStatus={booking.status} timeline={booking.timeline} />
          </section>

          {/* Payment Section (Cash & Online UPI QR Code) */}
          {(latestPayment || canSubmitPayment) && (
            <section className="rounded-takumi-lg ticket-surface p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-semibold text-brown">
                    Service payment
                  </h2>
                  <p className="text-xs text-cocoa mt-0.5">
                    Choose Cash Payment or Online Payment via TAKUMI UPI QR Code.
                  </p>
                </div>
                {latestPayment && <StatusStamp status={latestPayment.paymentStatus} size="sm" flat />}
              </div>

              {latestPayment && (
                <div className="rounded-takumi-sm bg-ivory/80 border border-sand p-4 space-y-2 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-cocoa">
                      {latestPayment.paymentMethod === 'CASH' ? 'Cash Payment' : 'Online UPI QR Payment'}
                    </span>
                    <span className="font-display text-lg font-semibold text-brown tabular-nums">
                      {formatCurrency(latestPayment.grossAmount)}
                    </span>
                  </div>
                  {latestPayment.utrNumber && (
                    <p className="text-xs text-brown">
                      UTR / Transaction ID: <strong className="tabular-nums">{latestPayment.utrNumber}</strong>
                    </p>
                  )}
                  {latestPayment.paymentStatus === 'PENDING_VERIFICATION' && (
                    <p className="text-xs text-ochre-deep font-medium">
                      Submitted for Admin verification. Status will update to Paid once verified.
                    </p>
                  )}
                  {latestPayment.paymentStatus === 'PENDING' && latestPayment.paymentMethod === 'CASH' && (
                    <p className="text-xs text-cocoa">
                      Pay the professional directly in cash once the work is complete.
                    </p>
                  )}
                  {latestPayment.paymentStatus === 'REJECTED' && (
                    <p className="text-xs text-brick font-medium">
                      Rejected: {latestPayment.rejectionReason || 'Verification failed. Please resubmit.'}
                    </p>
                  )}
                </div>
              )}

              {canSubmitPayment && (
                <form onSubmit={handlePaymentSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('CASH')}
                      className={cn(
                        'rounded-takumi-sm border p-3.5 text-left transition-colors flex items-start gap-3',
                        paymentMethod === 'CASH'
                          ? 'bg-terracotta-soft/50 border-terracotta text-brown'
                          : 'bg-white border-sand text-cocoa hover:bg-ivory'
                      )}
                    >
                      <Banknote className="w-5 h-5 text-terracotta shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-semibold text-brown">Cash Payment</p>
                        <p className="text-xs text-cocoa mt-0.5">Pay directly to the professional</p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setPaymentMethod('ONLINE')}
                      className={cn(
                        'rounded-takumi-sm border p-3.5 text-left transition-colors flex items-start gap-3',
                        paymentMethod === 'ONLINE'
                          ? 'bg-terracotta-soft/50 border-terracotta text-brown'
                          : 'bg-white border-sand text-cocoa hover:bg-ivory'
                      )}
                    >
                      <QrCode className="w-5 h-5 text-terracotta shrink-0 mt-0.5" />
                      <div>
                        <p className="text-sm font-semibold text-brown">Online Payment (UPI QR)</p>
                        <p className="text-xs text-cocoa mt-0.5">GPay, PhonePe, Paytm, any UPI</p>
                      </div>
                    </button>
                  </div>

                  <FormInput
                    label="Payment amount (₹)"
                    type="number"
                    min="1"
                    step="0.01"
                    value={payAmount}
                    onChange={(e) => setPayAmount(e.target.value)}
                    required
                  />

                  {paymentMethod === 'ONLINE' && (
                    <div className="rounded-takumi-sm bg-ivory/75 border border-sand-deep p-4 space-y-4">
                      {upiConfig?.configured ? (
                        <div className="flex flex-col sm:flex-row items-center gap-4">
                          <img
                            src={upiConfig.qrImageUrl}
                            alt="TAKUMI Official UPI QR Code"
                            className="w-40 h-40 rounded-xl object-contain bg-white border border-sand p-2 shrink-0"
                          />
                          <div className="space-y-1.5 text-sm">
                            <p className="text-xs font-bold uppercase tracking-wider text-terracotta">
                              Scan & Pay to {upiConfig.payeeName}
                            </p>
                            <p className="font-semibold text-brown select-all">
                              UPI ID: {upiConfig.upiId}
                            </p>
                            {upiConfig.instructions && (
                              <p className="text-xs text-cocoa leading-relaxed">{upiConfig.instructions}</p>
                            )}
                          </div>
                        </div>
                      ) : (
                        <p className="text-xs text-brick font-medium">
                          TAKUMI UPI QR code is not configured yet by the Admin. Please use Cash Payment or try again later.
                        </p>
                      )}

                      <FormInput
                        label="UTR / Transaction ID"
                        placeholder="Enter 12-digit UPI reference number"
                        value={utrNumber}
                        onChange={(e) => setUtrNumber(e.target.value)}
                        required
                      />

                      <UploadField
                        label="Payment screenshot (optional)"
                        hint="Upload confirmation screenshot from your UPI app"
                        accept="image/*"
                        files={screenshotFiles}
                        onChange={setScreenshotFiles}
                      />
                    </div>
                  )}

                  <PrimaryButton
                    type="submit"
                    loading={paymentSubmitting}
                    disabled={paymentMethod === 'ONLINE' && !upiConfig?.configured}
                  >
                    {paymentMethod === 'CASH' ? 'Confirm Cash Payment' : 'Submit UPI Payment for Verification'}
                  </PrimaryButton>
                </form>
              )}
            </section>
          )}

          {/* Post-completion Review Form */}
          {booking.status === 'COMPLETED' && (
            <section className="rounded-takumi-lg ticket-surface p-5 sm:p-6">
              <h2 className="font-display text-xl font-semibold text-brown mb-1">
                {booking.review ? 'Your review' : 'Share how it went'}
              </h2>
              {booking.review ? (
                <div className="mt-3 rounded-takumi-sm bg-ivory/80 border border-sand p-4">
                  <div className="flex items-center gap-1 mb-2">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={cn(
                          'w-4 h-4',
                          n <= booking.review.rating ? 'fill-ochre text-ochre' : 'text-sand-deep'
                        )}
                      />
                    ))}
                  </div>
                  <p className="text-sm text-brown leading-relaxed">{booking.review.comment}</p>
                </div>
              ) : (
                <form onSubmit={handleReviewSubmit} className="mt-3 space-y-4">
                  <div>
                    <p className="text-xs font-semibold text-cocoa mb-2">Rating</p>
                    <div className="flex items-center gap-1.5">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setRating(n)}
                          aria-label={`Rate ${n} out of 5`}
                          className="p-1.5 rounded-lg hover:bg-ivory transition-colors"
                        >
                          <Star
                            className={cn(
                              'w-6 h-6 transition-colors',
                              n <= rating ? 'fill-ochre text-ochre' : 'text-sand-deep'
                            )}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                  <TextAreaField
                    label="Notes for future customers"
                    placeholder="Was the repair neat, timely, and clearly explained?"
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    required
                  />
                  <PrimaryButton type="submit" loading={reviewSaving} disabled={!comment.trim()}>
                    Submit review
                  </PrimaryButton>
                </form>
              )}
            </section>
          )}
        </div>

        {/* Right column: Assigned Worker + Previous Work Gallery + Map */}
        <div className="lg:col-span-5 space-y-6">
          {booking.workerName ? (
            <section className="space-y-4">
              <h2 className="font-display text-xl font-semibold text-brown">
                Assigned professional
              </h2>
              <WorkerCard
                worker={
                  worker || {
                    name: booking.workerName,
                    trade: booking.categoryId,
                    area: booking.area,
                    rating: booking.workerRating,
                    applicationStatus: 'APPROVED',
                  }
                }
                categoryName={category?.name}
                actionSlot={
                  booking.workerPhone && (
                    <a href={`tel:${booking.workerPhone}`} className="block">
                      <SecondaryButton fullWidth size="sm">
                        <Phone className="w-4 h-4 text-terracotta" />
                        Call {booking.workerName.split(' ')[0]} · {booking.workerPhone}
                      </SecondaryButton>
                    </a>
                  )
                }
              />

              {/* Worker's Previous Work Portfolio */}
              {worker?.workPhotos?.length > 0 && (
                <div className="rounded-takumi ticket-surface p-4 sm:p-5 space-y-3">
                  <div>
                    <h3 className="font-display text-lg font-semibold text-brown">
                      Previous work by {worker.name.split(' ')[0]}
                    </h3>
                    <p className="text-xs text-cocoa">Tap any photo to inspect full size.</p>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    {worker.workPhotos.map((p, idx) => (
                      <button
                        key={(p.id || p.name) + idx}
                        type="button"
                        onClick={() =>
                          setLightbox({
                            title: p.caption || p.name,
                            subtitle: `Work sample by ${worker.name}`,
                            url: p.url,
                          })
                        }
                        className="group relative rounded-takumi-sm border border-sand bg-ivory overflow-hidden text-left"
                      >
                        <div className="aspect-[4/3] w-full overflow-hidden">
                          <img
                            src={p.url}
                            alt={p.caption || p.name}
                            className="w-full h-full object-cover group-hover:scale-[1.04] transition-transform"
                          />
                        </div>
                        <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-white/90 text-brown flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                          <Eye className="w-3.5 h-3.5" />
                        </span>
                        <p className="px-2.5 py-1.5 text-[11px] font-semibold text-brown truncate bg-white border-t border-sand">
                          {p.caption || 'Completed repair'}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </section>
          ) : (
            <section className="rounded-takumi bg-ivory/80 border border-dashed border-sand-deep p-5">
              <h2 className="font-display text-lg font-semibold text-brown">
                Waiting for a local professional
              </h2>
              <p className="text-sm text-cocoa mt-1.5 leading-relaxed">
                Eligible verified {category?.name?.toLowerCase() || 'trade'} professionals in {booking.area} can see this ticket. Once someone accepts, their photo, previous work, rating, and call option appear here.
              </p>
            </section>
          )}

          <section className="space-y-3">
            <h2 className="font-display text-xl font-semibold text-brown">
              Location
            </h2>
            <ServiceAreaMap
              coords={booking.coords || { x: 64, y: 42 }}
              selectedArea={booking.area}
              addressLabel={booking.address}
              interactive={false}
              showDirectionsLink
              heightClass="h-56"
            />
          </section>
        </div>
      </div>

      <Lightbox
        open={Boolean(lightbox)}
        onClose={() => setLightbox(null)}
        title={lightbox?.title}
        subtitle={lightbox?.subtitle}
        imageUrl={lightbox?.url}
      />

      <ConfirmationDialog
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        onConfirm={handleConfirmCancel}
        destructive
        loading={cancelling}
        title="Cancel this service ticket?"
        message={`Ticket ${booking.ticketNumber} will be marked as cancelled. You can create a new ticket anytime.`}
        confirmLabel="Cancel ticket"
        cancelLabel="Keep booking"
      />
    </CustomerLayout>
  );
}
