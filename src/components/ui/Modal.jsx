import React, { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { cn } from '../../utils/format';
import { DestructiveButton, PrimaryButton, SecondaryButton } from './Buttons';

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  size = 'md',
  footer,
}) {
  const panelRef = useRef(null);
  const onCloseRef = useRef(onClose);

  // Keep latest onClose callback without re-triggering the focus effect on every keystroke!
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e) => {
      if (e.key === 'Escape') onCloseRef.current?.();
    };
    window.addEventListener('keydown', onKeyDown);

    // Focus the modal container ONLY on open, never steal focus from inputs inside it
    const active = document.activeElement;
    if (!panelRef.current?.contains(active)) {
      panelRef.current?.focus();
    }

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const widths = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby={title ? 'takumi-modal-title' : undefined}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-brown-deep/50"
          />
          <motion.div
            ref={panelRef}
            tabIndex={-1}
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              'relative z-10 w-full rounded-takumi-lg bg-cream border border-sand-deep shadow-popover flex flex-col max-h-[88vh] outline-none',
              widths[size] || widths.md
            )}
          >
            <div className="flex items-start justify-between gap-4 px-5 sm:px-6 pt-5 pb-4 border-b border-sand">
              <div>
                {title && (
                  <h2 id="takumi-modal-title" className="font-display text-xl sm:text-2xl font-semibold text-brown">
                    {title}
                  </h2>
                )}
                {description && <p className="text-sm text-cocoa mt-1">{description}</p>}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close dialog"
                className="p-2 -mr-1.5 rounded-lg text-cocoa hover:text-brown hover:bg-ivory transition-colors min-w-[40px] min-h-[40px] flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="px-5 sm:px-6 py-5 overflow-y-auto takumi-scroll">{children}</div>
            {footer && (
              <div className="px-5 sm:px-6 py-4 bg-ivory/80 border-t border-sand rounded-b-takumi-lg flex flex-wrap items-center justify-end gap-3">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function ConfirmationDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  loading = false,
  children,
}) {
  return (
    <Modal
      open={open}
      onClose={loading ? undefined : onClose}
      title={title}
      size="sm"
      footer={
        <>
          <SecondaryButton onClick={onClose} disabled={loading}>
            {cancelLabel}
          </SecondaryButton>
          {destructive ? (
            <DestructiveButton onClick={onConfirm} loading={loading}>
              {confirmLabel}
            </DestructiveButton>
          ) : (
            <PrimaryButton onClick={onConfirm} loading={loading}>
              {confirmLabel}
            </PrimaryButton>
          )}
        </>
      }
    >
      <p className="text-sm text-brown leading-relaxed">{message}</p>
      {children && <div className="mt-4">{children}</div>}
    </Modal>
  );
}

export function Lightbox({ open, onClose, title, subtitle, imageUrl }) {
  return (
    <Modal open={open} onClose={onClose} title={title} description={subtitle} size="xl">
      <div className="rounded-takumi bg-ivory border border-sand overflow-hidden flex items-center justify-center min-h-[280px]">
        {imageUrl ? (
          <img src={imageUrl} alt={title || 'Document preview'} className="max-h-[65vh] w-auto object-contain" />
        ) : (
          <p className="text-sm text-cocoa py-16">No preview image attached for this file.</p>
        )}
      </div>
    </Modal>
  );
}
