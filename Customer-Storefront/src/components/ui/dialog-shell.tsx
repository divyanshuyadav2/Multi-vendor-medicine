'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface DialogShellProps {
  open: boolean;
  onClose: () => void;
  /** Accessible name, e.g. "Account menu". */
  label: string;
  className?: string;
  children: ReactNode;
}

/**
 * Modal built on the native <dialog>: focus is trapped, Esc closes it, the
 * rest of the page is inert, and a backdrop click closes it. Position and
 * animation come from `className` (see Drawer for side panels).
 */
export function DialogShell({ open, onClose, label, className, children }: DialogShellProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-label={label}
      onClose={(event) => {
        // React passes a nested dialog's close up the tree: only react to our own.
        if (event.target === event.currentTarget) onClose();
      }}
      onClick={(event) => {
        // The dialog element itself only receives clicks on its backdrop.
        if (event.target === event.currentTarget) onClose();
      }}
      className={cn('m-0 max-h-none max-w-none overflow-hidden bg-white p-0 text-ink', 'backdrop:bg-black/30 backdrop:transition-opacity', className)}
    >
      {children}
    </dialog>
  );
}
