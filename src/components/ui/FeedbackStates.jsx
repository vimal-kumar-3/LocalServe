import React from 'react';
import { AlertCircle, Inbox, Loader2 } from 'lucide-react';
import { cn } from '../../utils/format';
import { SecondaryButton } from './Buttons';

export function SkeletonLoader({ rows = 3, className = '' }) {
  return (
    <div className={cn('space-y-3', className)} aria-busy="true" aria-label="Loading content">
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="rounded-takumi bg-white border border-sand p-5 animate-pulse flex flex-col gap-3"
        >
          <div className="flex justify-between gap-4">
            <div className="h-4 w-36 rounded bg-parchment" />
            <div className="h-5 w-20 rounded bg-ivory" />
          </div>
          <div className="h-3.5 w-3/4 rounded bg-ivory" />
          <div className="h-3 w-1/2 rounded bg-ivory" />
        </div>
      ))}
    </div>
  );
}

export function LoadingState({ label = 'Loading…', className = '' }) {
  return (
    <div className={cn('flex flex-col items-center justify-center py-16 text-center', className)} role="status">
      <Loader2 className="w-7 h-7 text-terracotta animate-spin mb-3" aria-hidden="true" />
      <p className="text-sm font-medium text-cocoa">{label}</p>
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title, description, action, className = '' }) {
  return (
    <div
      className={cn(
        'rounded-takumi bg-ivory/70 border border-dashed border-sand-deep px-6 py-12 text-center flex flex-col items-center',
        className
      )}
    >
      <div className="w-12 h-12 rounded-2xl bg-white border border-sand flex items-center justify-center text-terracotta mb-4">
        <Icon className="w-6 h-6" strokeWidth={1.6} aria-hidden="true" />
      </div>
      <h3 className="font-display text-xl font-semibold text-brown">{title}</h3>
      {description && <p className="text-sm text-cocoa mt-1.5 max-w-md leading-relaxed">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ title = 'Something went wrong', description, onRetry, className = '' }) {
  return (
    <div
      role="alert"
      className={cn(
        'rounded-takumi bg-brick-soft/60 border border-brick-border px-6 py-10 text-center flex flex-col items-center',
        className
      )}
    >
      <div className="w-11 h-11 rounded-2xl bg-white border border-brick-border flex items-center justify-center text-brick mb-3">
        <AlertCircle className="w-5 h-5" aria-hidden="true" />
      </div>
      <h3 className="font-display text-lg font-semibold text-brown">{title}</h3>
      {description && <p className="text-sm text-cocoa mt-1 max-w-md">{description}</p>}
      {onRetry && (
        <SecondaryButton size="sm" onClick={onRetry} className="mt-4">
          Try again
        </SecondaryButton>
      )}
    </div>
  );
}
