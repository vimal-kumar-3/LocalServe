import React from 'react';
import { Check, X } from 'lucide-react';
import { BOOKING_STAGES, cn, formatDateTime } from '../../utils/format';

export function BookingTimeline({ currentStatus, timeline = [] }) {
  const isCancelled = currentStatus === 'CANCELLED';
  const currentIdx = BOOKING_STAGES.indexOf(currentStatus);

  const eventByStatus = {};
  timeline.forEach((ev) => {
    eventByStatus[ev.status] = ev;
  });

  if (isCancelled) {
    const cancelEv = eventByStatus.CANCELLED;
    return (
      <div className="rounded-takumi bg-brick-soft/60 border border-brick-border p-5">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-full bg-brick text-white flex items-center justify-center shrink-0">
            <X className="w-4 h-4" />
          </div>
          <div>
            <p className="font-display text-lg font-semibold text-brick">Ticket cancelled</p>
            <p className="text-sm text-brown mt-1">
              {cancelEv?.note || 'This booking ticket was cancelled.'}
            </p>
            {cancelEv?.at && (
              <p className="text-xs text-cocoa mt-1.5 tabular-nums">{formatDateTime(cancelEv.at)}</p>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <ol className="relative space-y-0" aria-label="Booking progress timeline">
      {BOOKING_STAGES.map((stage, idx) => {
        const done = currentIdx >= idx;
        const active = currentIdx === idx;
        const event = eventByStatus[stage];
        const isLast = idx === BOOKING_STAGES.length - 1;

        return (
          <li key={stage} className="relative flex gap-4 pb-6 last:pb-0">
            {/* Connecting ticket rail */}
            {!isLast && (
              <span
                aria-hidden="true"
                className={cn(
                  'absolute left-[13px] top-7 bottom-0 w-[2px] transition-colors duration-300',
                  currentIdx > idx ? 'bg-terracotta' : 'bg-sand'
                )}
              />
            )}

            {/* Node marker */}
            <div className="relative z-10 mt-0.5 shrink-0">
              <div
                className={cn(
                  'w-7 h-7 rounded-full border-2 flex items-center justify-center transition-all duration-200',
                  active
                    ? 'bg-terracotta border-terracotta text-white ring-4 ring-terracotta/15'
                    : done
                      ? 'bg-olive border-olive text-white'
                      : 'bg-white border-sand-deep text-cocoa-light'
                )}
              >
                {done && !active ? (
                  <Check className="w-3.5 h-3.5" strokeWidth={2.5} />
                ) : (
                  <span className={cn('w-2 h-2 rounded-full', active ? 'bg-white' : 'bg-sand-deep')} />
                )}
              </div>
            </div>

            {/* Stage copy */}
            <div className="min-w-0 flex-1 pt-0.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p
                  className={cn(
                    'text-xs font-bold tracking-[0.1em] uppercase',
                    active ? 'text-terracotta-deep' : done ? 'text-brown' : 'text-cocoa-light'
                  )}
                >
                  {stage}
                </p>
                {event?.at && (
                  <span className="text-xs text-cocoa tabular-nums">{formatDateTime(event.at)}</span>
                )}
              </div>
              <p className={cn('text-sm mt-0.5 leading-relaxed', done ? 'text-cocoa' : 'text-cocoa-light')}>
                {event?.note || (done ? 'Completed.' : 'Upcoming step')}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
