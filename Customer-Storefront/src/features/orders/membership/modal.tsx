'use client';

import type { ReactNode } from 'react';
import { DialogShell } from '@/components/ui/dialog-shell';
import { useT } from '@/i18n/i18n-provider';
import { cn } from '@/lib/cn';

/** Angular's .mem-modal: white, 16px corners, scrolls inside 90% of the screen, ✕ in the corner. */
export function MemModal({
  open,
  onClose,
  label,
  className,
  children,
  closable = true,
}: {
  open: boolean;
  onClose: () => void;
  label: string;
  className?: string;
  children: ReactNode;
  closable?: boolean;
}) {
  const t = useT();
  return (
    <DialogShell
      open={open}
      onClose={onClose}
      label={label}
      className={cn(
        'inset-0 m-auto h-fit max-h-[90dvh] w-full max-w-[min(580px,calc(100vw-32px))] overflow-y-auto rounded-2xl px-7 pt-7 pb-6 shadow-[0_20px_60px_rgba(0,0,0,.18)] backdrop:bg-black/45 max-sm:px-5',
        className,
      )}
    >
      {closable && (
        <button
          type="button"
          onClick={onClose}
          aria-label={t('Close')}
          className="absolute top-4 right-[18px] z-[1] grid size-8 cursor-pointer place-items-center rounded-full bg-[#f5f7f9] text-sm hover:bg-[#e6e8eb]"
        >
          ✕
        </button>
      )}
      {children}
    </DialogShell>
  );
}

/** Angular's .od-section-title. */
export function SectionTitle({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <h3 className="mb-2.5 flex items-center gap-[7px] text-xs font-bold tracking-[0.04em] text-[#356186] uppercase [&_svg]:shrink-0">
      {icon}
      {children}
    </h3>
  );
}
