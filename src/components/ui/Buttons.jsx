import React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '../../utils/format';

const baseClasses =
  'inline-flex items-center justify-center gap-2 font-sans font-semibold rounded-takumi-sm transition-all duration-150 select-none whitespace-nowrap disabled:opacity-55 disabled:cursor-not-allowed disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta focus-visible:ring-offset-2 focus-visible:ring-offset-cream min-h-[44px]';

const sizeClasses = {
  sm: 'px-3.5 py-2 text-sm min-h-[38px]',
  md: 'px-5 py-2.5 text-sm sm:text-[15px]',
  lg: 'px-6 py-3.5 text-[15px] sm:text-base min-h-[48px]',
};

export const PrimaryButton = React.forwardRef(function PrimaryButton(
  { children, size = 'md', loading = false, disabled = false, fullWidth = false, className = '', type = 'button', onClick, ...props },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      onClick={(e) => {
        if (loading || disabled) {
          e.preventDefault();
          return;
        }
        onClick?.(e);
      }}
      className={cn(
        baseClasses,
        sizeClasses[size],
        'bg-terracotta text-white border border-terracotta-deep/20 shadow-button hover:bg-terracotta-deep active:translate-y-[1px] active:shadow-button-pressed',
        fullWidth && 'w-full',
        className
      )}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />}
      {children}
    </button>
  );
});

export const SecondaryButton = React.forwardRef(function SecondaryButton(
  { children, size = 'md', loading = false, disabled = false, fullWidth = false, className = '', type = 'button', onClick, ...props },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      onClick={(e) => {
        if (loading || disabled) {
          e.preventDefault();
          return;
        }
        onClick?.(e);
      }}
      className={cn(
        baseClasses,
        sizeClasses[size],
        'bg-white text-brown border border-sand-deep hover:bg-ivory hover:border-cocoa/50 active:translate-y-[1px]',
        fullWidth && 'w-full',
        className
      )}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />}
      {children}
    </button>
  );
});

export const DestructiveButton = React.forwardRef(function DestructiveButton(
  { children, size = 'md', loading = false, disabled = false, fullWidth = false, className = '', type = 'button', variant = 'solid', onClick, ...props },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      onClick={(e) => {
        if (loading || disabled) {
          e.preventDefault();
          return;
        }
        onClick?.(e);
      }}
      className={cn(
        baseClasses,
        sizeClasses[size],
        variant === 'solid'
          ? 'bg-brick text-white border border-brick hover:bg-[#823529] active:translate-y-[1px]'
          : 'bg-brick-soft text-brick border border-brick-border hover:bg-[#f2dad6] active:translate-y-[1px]',
        fullWidth && 'w-full',
        className
      )}
      {...props}
    >
      {loading && <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />}
      {children}
    </button>
  );
});

export const GhostButton = React.forwardRef(function GhostButton(
  { children, size = 'sm', className = '', type = 'button', disabled = false, ...props },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled}
      className={cn(
        baseClasses,
        sizeClasses[size],
        'bg-transparent text-brown hover:bg-ivory/90 active:bg-parchment/70',
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
});
