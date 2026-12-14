'use client';

import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import { useT } from '@/i18n/i18n-provider';
import { cn } from '@/lib/cn';
import { DialogShell } from './dialog-shell';

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  label: string;
  side?: 'left' | 'right';
  className?: string;
  children: ReactNode;
}

const SIDES = {
  left: 'mr-auto -translate-x-full open:translate-x-0 starting:open:-translate-x-full',
  right: 'ml-auto translate-x-full open:translate-x-0 starting:open:translate-x-full',
} as const;

/** Full-height panel that slides in from the left or right edge. */
export function Drawer({ open, onClose, label, side = 'left', className, children }: DrawerProps) {
  return (
    <DialogShell
      open={open}
      onClose={onClose}
      label={label}
      className={cn(
        'h-dvh max-h-dvh w-[320px] max-w-[85vw]',
        'transition-[translate,overlay,display] transition-discrete duration-300 ease-out',
        SIDES[side],
        className,
      )}
    >
      <div className="flex h-full flex-col">{children}</div>
    </DialogShell>
  );
}

/** `label` is already translated; it defaults to "Close" in the current language. */
export function CloseButton({ onClick, label, className }: { onClick: () => void; label?: string; className?: string }) {
  const t = useT();
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label ?? t('Close')}
      className={cn('grid size-10 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-black/10', className)}
    >
      <X className="size-6" aria-hidden />
    </button>
  );
}
