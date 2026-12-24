import React from 'react';
import { cn } from '../../utils/format';

/**
 * Redesigned Takumi brand mark: crisp architectural craft-house monogram ("T" roof + arch)
 * framed inside a rich terracotta-and-saffron artisan seal.
 */
export function TakumiLogo({ size = 'md', showTagline = false, className = '' }) {
  const sizes = {
    sm: { mark: 'w-9 h-9', text: 'text-[1.35rem]', tag: 'text-[10px]' },
    md: { mark: 'w-11 h-11', text: 'text-[1.6rem]', tag: 'text-[11px]' },
    lg: { mark: 'w-12 h-12', text: 'text-3xl', tag: 'text-xs' },
  };
  const s = sizes[size] || sizes.md;

  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none group', className)}>
      <svg
        viewBox="0 0 44 44"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={cn(s.mark, 'shrink-0 drop-shadow-[0_2px_4px_rgba(173,69,35,0.28)] transition-transform duration-200 group-hover:scale-[1.03]')}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="takumi-seal-bg" x1="4" y1="2" x2="40" y2="42" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#DE6C3F" />
            <stop offset="100%" stopColor="#B84722" />
          </linearGradient>
        </defs>
        {/* Outer craft seal */}
        <rect x="2" y="2" width="40" height="40" rx="12" fill="url(#takumi-seal-bg)" />
        {/* Crisp warm gold corner notch border */}
        <rect x="5" y="5" width="34" height="34" rx="9" stroke="#FFF1D6" strokeOpacity="0.45" strokeWidth="1.2" />
        {/* Bold T-beam roof chevron representing skilled hands over a home */}
        <path
          d="M11 19.5L22 11L33 19.5"
          stroke="#FFF9F0"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Sculpted Takumi 'T' pillar / craftsman doorway */}
        <rect x="14.5" y="21" width="15" height="3.2" rx="1.6" fill="#FFD17A" />
        <path
          d="M20.2 24.2H23.8V32.5C23.8 33.1 23.3 33.6 22.7 33.6H21.3C20.7 33.6 20.2 33.1 20.2 32.5V24.2Z"
          fill="#FFF9F0"
        />
        {/* Keystone accent dot */}
        <circle cx="22" cy="17.2" r="2" fill="#FFD17A" />
      </svg>

      <span className="flex flex-col leading-none">
        <span className={cn('font-display font-bold tracking-[-0.025em] text-brown flex items-baseline', s.text)}>
          Takumi
          <span className="w-1.5 h-1.5 rounded-full bg-terracotta ml-0.5 mb-0.5 inline-block" aria-hidden="true" />
        </span>
        {showTagline && (
          <span className={cn('text-cocoa font-sans font-semibold tracking-wide mt-0.5', s.tag)}>
            Fix it, Book it, Done.
          </span>
        )}
      </span>
    </span>
  );
}
