import React from 'react';
import { cn } from '../../utils/format';

/**
 * Physical ink-impression status stamp badges in restrained Takumi earthy tones.
 */
const STAMP_STYLES = {
  // Booking statuses
  REQUESTED: 'text-ochre-deep border-ochre bg-ochre-soft/90 -rotate-[1.5deg]',
  ACCEPTED: 'text-terracotta-deep border-terracotta bg-terracotta-soft/90 rotate-[1deg]',
  'ON THE WAY': 'text-terracotta-deep border-terracotta-deep bg-terracotta-soft -rotate-[1deg]',
  ARRIVED: 'text-brown border-brown/60 bg-parchment/90 rotate-[1deg]',
  'IN PROGRESS': 'text-ochre-deep border-ochre-deep bg-ochre-soft -rotate-[1.2deg]',
  COMPLETED: 'text-olive border-olive/70 bg-olive-soft/95 rotate-[0.8deg]',
  CANCELLED: 'text-brick border-brick/70 bg-brick-soft/90 -rotate-[1.8deg]',

  // Worker & application statuses
  PENDING: 'text-ochre-deep border-ochre bg-ochre-soft/90 -rotate-[1deg]',
  NEEDS_CORRECTION: 'text-terracotta-deep border-terracotta bg-terracotta-soft rotate-[1deg]',
  APPROVED: 'text-olive border-olive/70 bg-olive-soft/95 rotate-[0.6deg]',
  ACTIVE: 'text-olive border-olive/70 bg-olive-soft/95',
  INACTIVE: 'text-cocoa border-sand-deep bg-ivory',
  REJECTED: 'text-brick border-brick/70 bg-brick-soft/90 -rotate-[1deg]',
  BLOCKED: 'text-brick border-brick bg-brick-soft rotate-[1deg]',

  // Payment & settlement statuses
  PENDING_VERIFICATION: 'text-ochre-deep border-ochre bg-ochre-soft/90 -rotate-[1deg]',
  CASH_COLLECTED: 'text-olive border-olive/70 bg-olive-soft/95 rotate-[0.6deg]',
  PAID: 'text-olive border-olive/70 bg-olive-soft/95 rotate-[0.6deg]',
};

const DISPLAY_LABEL = {
  NEEDS_CORRECTION: 'NEEDS CORRECTION',
  PENDING_VERIFICATION: 'PENDING VERIFICATION',
  CASH_COLLECTED: 'CASH COLLECTED',
};

export function StatusStamp({ status, className = '', flat = false, size = 'md' }) {
  const key = String(status || 'REQUESTED').toUpperCase();
  const label = DISPLAY_LABEL[key] || key;
  const style = STAMP_STYLES[key] || STAMP_STYLES.REQUESTED;

  return (
    <span
      className={cn(
        'ink-stamp inline-flex items-center justify-center rounded-[5px] border-[1.5px] font-sans font-bold uppercase whitespace-nowrap leading-none select-none',
        size === 'sm' ? 'px-2 py-1 text-[10px]' : 'px-2.5 py-1.5 text-[11px]',
        style,
        flat && 'rotate-0',
        className
      )}
    >
      <span className="border-y border-current/25 py-[1px]">{label}</span>
    </span>
  );
}
