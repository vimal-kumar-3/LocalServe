import React from 'react';
import { Calendar, Clock, KeyRound, MapPin, User } from 'lucide-react';
import { cn, formatCurrency, formatDate } from '../../utils/format';
import { StatusStamp } from './StatusStamp';
import { ServiceIcon } from '../brand/ServiceArtwork';

/**
 * Signature Takumi service ticket card with subtle perforated divider & notch detail.
 */
export function BookingTicket({
  booking,
  category,
  onClick,
  actions,
  compact = false,
  className = '',
}) {
  const interactive = Boolean(onClick);
  const Wrapper = interactive ? 'button' : 'article';

  return (
    <Wrapper
      type={interactive ? 'button' : undefined}
      onClick={onClick}
      className={cn(
        'group relative w-full text-left rounded-takumi ticket-surface overflow-hidden',
        interactive && 'ticket-surface-interactive cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta',
        className
      )}
    >
      <div className="flex flex-col sm:flex-row">
        {/* Main ticket body */}
        <div className={cn('flex-1 min-w-0', compact ? 'p-4' : 'p-5')}>
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-ivory border border-sand flex items-center justify-center text-terracotta shrink-0">
                <ServiceIcon icon={category?.icon} className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold tracking-[0.12em] uppercase text-cocoa tabular-nums">
                  {booking.ticketNumber}
                </p>
                <h3 className="font-display text-lg font-semibold text-brown leading-snug truncate">
                  {category?.name || booking.categoryId}
                </h3>
              </div>
            </div>
            <StatusStamp status={booking.status} size={compact ? 'sm' : 'md'} />
          </div>

          <p className="mt-3 text-sm font-medium text-brown-deep leading-relaxed line-clamp-2">
            {booking.workType}
          </p>

          <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-cocoa">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-terracotta/80" aria-hidden="true" />
              {formatDate(booking.date, { year: false })}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-terracotta/80" aria-hidden="true" />
              {booking.timeSlot}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-terracotta/80" aria-hidden="true" />
              {booking.area}
            </span>
          </div>

          {['ACCEPTED', 'ON THE WAY', 'ARRIVED'].includes(booking.status) &&
            booking.startOtp &&
            !booking.otpVerified && (
              <div
                className={cn(
                  'mt-3 inline-flex items-center gap-2 rounded-takumi-sm border px-3 py-1.5 text-xs',
                  booking.status === 'ARRIVED'
                    ? 'bg-ochre-soft border-ochre text-brown'
                    : 'bg-ivory border-sand-deep text-brown'
                )}
              >
                <KeyRound className="w-3.5 h-3.5 text-ochre-deep shrink-0" aria-hidden="true" />
                <span className="font-semibold">
                  {booking.status === 'ARRIVED' ? 'Pro arrived · Start OTP:' : 'Start OTP:'}
                </span>
                <span className="font-display text-sm font-bold tracking-[0.2em] tabular-nums">
                  {booking.startOtp}
                </span>
              </div>
            )}
        </div>

        {/* Perforation + side stub on desktop, horizontal perforation on mobile */}
        <div className="relative flex sm:flex-col items-center justify-center">
          <div className="w-full sm:hidden ticket-perforation-x mx-4" />
          <div className="hidden sm:block h-full ticket-perforation-y my-3" />
          {/* Ticket edge notches */}
          <span
            aria-hidden="true"
            className="hidden sm:block w-4 h-4 rounded-full bg-cream border border-sand absolute -top-2 left-1/2 -translate-x-1/2"
          />
          <span
            aria-hidden="true"
            className="hidden sm:block w-4 h-4 rounded-full bg-cream border border-sand absolute -bottom-2 left-1/2 -translate-x-1/2"
          />
        </div>

        {/* Stub section */}
        <div
          className={cn(
            'sm:w-48 shrink-0 bg-ivory/65 flex sm:flex-col justify-between items-center sm:items-start gap-2',
            compact ? 'px-4 py-3' : 'px-5 py-4'
          )}
        >
          <div>
            <p className="text-[11px] uppercase tracking-[0.1em] font-semibold text-cocoa">
              Est. starting
            </p>
            <p className="font-display text-xl font-semibold text-brown tabular-nums mt-0.5">
              {formatCurrency(booking.priceEstimate)}
            </p>
          </div>
          <div className="text-right sm:text-left">
            {booking.workerName ? (
              <p className="text-xs text-brown font-medium inline-flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-cocoa shrink-0" aria-hidden="true" />
                <span className="truncate max-w-[140px]">{booking.workerName}</span>
              </p>
            ) : (
              <p className="text-xs text-cocoa">
                {booking.status === 'REQUESTED' ? 'Finding local pro' : 'Pay after the job'}
              </p>
            )}
            {actions && <div className="mt-2">{actions}</div>}
          </div>
        </div>
      </div>
    </Wrapper>
  );
}
