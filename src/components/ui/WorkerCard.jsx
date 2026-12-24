import React from 'react';
import { Award, MapPin, ShieldCheck, Star } from 'lucide-react';
import { cn } from '../../utils/format';
import { StatusStamp } from './StatusStamp';

export function WorkerCard({ worker, categoryName, onClick, actionSlot, className = '' }) {
  const initials = String(worker?.name || 'T')
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div
      className={cn(
        'rounded-takumi ticket-surface p-4 sm:p-5 flex flex-col gap-3',
        onClick && 'ticket-surface-interactive cursor-pointer',
        className
      )}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
    >
      <div className="flex items-start gap-3.5">
        {worker?.avatarUrl ? (
          <img
            src={worker.avatarUrl}
            alt={worker.name}
            className="w-14 h-14 rounded-xl object-cover border-2 border-sand-deep shrink-0 bg-ivory"
          />
        ) : (
          <div className="w-14 h-14 rounded-xl bg-terracotta-soft border border-terracotta/30 flex items-center justify-center font-display text-lg font-bold text-terracotta-deep shrink-0">
            {initials}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="font-display text-lg font-semibold text-brown truncate">{worker.name}</h3>
              <p className="text-xs font-bold text-cocoa uppercase tracking-wider mt-0.5">
                {categoryName || worker.trade}
              </p>
            </div>
            {worker.applicationStatus && (
              <StatusStamp status={worker.applicationStatus} size="sm" flat />
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-cocoa">
        {worker.area && (
          <span className="inline-flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-terracotta" aria-hidden="true" />
            {worker.area}
          </span>
        )}
        {worker.experienceYears != null && (
          <span className="inline-flex items-center gap-1">
            <Award className="w-3.5 h-3.5 text-ochre-deep" aria-hidden="true" />
            {worker.experienceYears} yrs experience
          </span>
        )}
        {worker.rating != null && (
          <span className="inline-flex items-center gap-1 font-semibold text-brown tabular-nums">
            <Star className="w-3.5 h-3.5 fill-ochre text-ochre" aria-hidden="true" />
            {worker.rating}
          </span>
        )}
        {worker.applicationStatus === 'APPROVED' && (
          <span className="inline-flex items-center gap-1 text-olive font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
            Verified
          </span>
        )}
      </div>

      {actionSlot && <div className="pt-2 border-t border-sand/80">{actionSlot}</div>}
    </div>
  );
}
