import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Briefcase, CalendarCheck, Compass, Home, PlusCircle, ShieldCheck, User } from 'lucide-react';
import { cn } from '../../utils/format';

export function BottomNavigation({ variant = 'customer' }) {
  const location = useLocation();

  const items =
    variant === 'worker'
      ? [
          { label: 'Jobs', to: '/worker/dashboard', icon: Briefcase },
          { label: 'Status', to: '/worker/status', icon: ShieldCheck },
          { label: 'Profile', to: '/worker/profile', icon: User },
        ]
      : [
          { label: 'Home', to: '/customer', icon: Home },
          { label: 'Services', to: '/services', icon: Compass },
          { label: 'Book', to: '/book', icon: PlusCircle, highlight: true },
          { label: 'Bookings', to: '/customer/bookings', icon: CalendarCheck },
          { label: 'Profile', to: '/customer/profile', icon: User },
        ];

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-cream/95 border-t border-sand shadow-[0_-6px_20px_-14px_rgba(89,66,56,0.28)]"
    >
      <div className="flex items-stretch justify-around px-1 py-1.5 safe-bottom">
        {items.map((item) => {
          const Icon = item.icon;
          const active =
            item.to === '/customer'
              ? location.pathname === '/customer'
              : location.pathname.startsWith(item.to);

          return (
            <Link
              key={item.to}
              to={item.to}
              className={cn(
                'flex-1 flex flex-col items-center justify-center gap-1 py-1.5 rounded-lg text-[11px] font-semibold min-h-[50px] transition-colors',
                item.highlight
                  ? 'text-terracotta-deep'
                  : active
                    ? 'text-brown'
                    : 'text-cocoa'
              )}
            >
              <Icon
                className={cn(
                  'w-5 h-5',
                  item.highlight && 'text-terracotta',
                  active && !item.highlight && 'text-terracotta-deep'
                )}
                strokeWidth={active || item.highlight ? 2.2 : 1.75}
                aria-hidden="true"
              />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
