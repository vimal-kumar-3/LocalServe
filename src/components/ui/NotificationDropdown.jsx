import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, CheckCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { cn, formatTimeAgo } from '../../utils/format';

export function NotificationDropdown({ role = 'customer' }) {
  const { notifications, user, workers, markNotificationRead, markAllNotificationsRead } = useApp();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();

  const currentWorker =
    role === 'worker' ? workers.find((w) => w.id === user?.id) : null;

  const items = notifications.filter((n) => {
    if (n.role !== role) return false;
    if (role === 'worker' && currentWorker) {
      if (n.targetWorkerId && n.targetWorkerId !== currentWorker.id) return false;
      if (n.targetTrade && n.targetTrade !== currentWorker.trade) return false;
    }
    return true;
  });
  const unreadCount = items.filter((n) => !n.read).length;

  useEffect(() => {
    if (!open) return;
    const onOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    const onEsc = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
        aria-expanded={open}
        className="relative w-10 h-10 rounded-takumi-sm border border-sand bg-white hover:bg-ivory flex items-center justify-center text-brown transition-colors"
      >
        <Bell className="w-[18px] h-[18px]" strokeWidth={1.85} aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-terracotta text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
            {unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className="absolute right-0 mt-2 w-80 sm:w-96 rounded-takumi bg-white border border-sand-deep shadow-popover z-40 overflow-hidden"
          >
            <div className="flex items-center justify-between px-4 py-3 bg-ivory/70 border-b border-sand">
              <p className="font-display text-base font-semibold text-brown">Notifications</p>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => markAllNotificationsRead(role)}
                  className="text-xs font-semibold text-terracotta hover:text-terracotta-deep inline-flex items-center gap-1"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  Mark all read
                </button>
              )}
            </div>

            {items.length === 0 ? (
              <div className="px-4 py-10 text-center">
                <p className="text-sm font-medium text-brown">All quiet for now</p>
                <p className="text-xs text-cocoa mt-1">Updates about your bookings and tickets will show here.</p>
              </div>
            ) : (
              <ul className="max-h-80 overflow-y-auto takumi-scroll divide-y divide-sand/70">
                {items.map((n) => (
                  <li key={n.id}>
                    <button
                      type="button"
                      onClick={() => {
                        markNotificationRead(n.id);
                        setOpen(false);
                        if (n.link) navigate(n.link);
                      }}
                      className={cn(
                        'w-full text-left px-4 py-3.5 hover:bg-ivory/70 transition-colors flex gap-3',
                        !n.read && 'bg-terracotta-soft/25'
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          'w-2 h-2 rounded-full mt-2 shrink-0',
                          n.read ? 'bg-sand-deep' : 'bg-terracotta'
                        )}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="text-sm font-semibold text-brown truncate">{n.title}</p>
                          <span className="text-[11px] text-cocoa shrink-0">{formatTimeAgo(n.at)}</span>
                        </div>
                        <p className="text-xs text-cocoa mt-0.5 leading-relaxed">{n.message}</p>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
