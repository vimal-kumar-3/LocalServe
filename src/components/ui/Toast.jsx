import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { cn } from '../../utils/format';

const TONES = {
  success: {
    icon: CheckCircle2,
    wrap: 'bg-olive-soft border-olive-border text-brown',
    accent: 'text-olive',
  },
  warning: {
    icon: AlertCircle,
    wrap: 'bg-ochre-soft border-ochre/50 text-brown',
    accent: 'text-ochre-deep',
  },
  error: {
    icon: AlertCircle,
    wrap: 'bg-brick-soft border-brick-border text-brown',
    accent: 'text-brick',
  },
  info: {
    icon: Info,
    wrap: 'bg-ivory border-sand-deep text-brown',
    accent: 'text-terracotta',
  },
  neutral: {
    icon: Info,
    wrap: 'bg-white border-sand-deep text-brown',
    accent: 'text-cocoa',
  },
};

export function ToastContainer() {
  const { toasts, dismissToast } = useApp();

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-50 flex flex-col gap-2.5 w-[calc(100vw-2rem)] max-w-sm pointer-events-none"
    >
      <AnimatePresence initial={false}>
        {toasts.map((t) => {
          const style = TONES[t.tone] || TONES.info;
          const Icon = style.icon;
          return (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ duration: 0.2 }}
              className={cn(
                'pointer-events-auto rounded-takumi-sm border px-4 py-3 shadow-popover flex items-start gap-3',
                style.wrap
              )}
            >
              <Icon className={cn('w-4 h-4 mt-0.5 shrink-0', style.accent)} aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-brown leading-snug">{t.title}</p>
                {t.message && <p className="text-xs text-cocoa mt-0.5 leading-relaxed">{t.message}</p>}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                aria-label="Dismiss notification"
                className="text-cocoa hover:text-brown p-0.5 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
