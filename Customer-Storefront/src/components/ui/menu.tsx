'use client';

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface MenuItem {
  key: string;
  label: ReactNode;
  onSelect: () => void;
  selected?: boolean;
}

interface MenuProps {
  /** Content of the trigger button. */
  trigger: ReactNode;
  triggerLabel: string;
  items: MenuItem[];
  triggerClassName?: string;
  align?: 'start' | 'end';
}

/** Small dropdown menu: closes on outside click, Esc and selection; arrow keys move focus. */
export function Menu({ trigger, triggerLabel, items, triggerClassName, align = 'start' }: MenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    rootRef.current?.querySelector<HTMLElement>('[role="menuitemradio"]')?.focus();
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  const close = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };

  const onMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const options = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('[role="menuitemradio"]'));
    const index = options.indexOf(document.activeElement as HTMLElement);
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      options[(index + step + options.length) % options.length]?.focus();
    } else if (event.key === 'Tab') {
      setOpen(false);
    }
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-label={triggerLabel}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((value) => !value)}
        className={triggerClassName}
      >
        {trigger}
      </button>
      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label={triggerLabel}
          onKeyDown={onMenuKeyDown}
          className={cn(
            // Angular Material mat-menu look.
            'absolute top-full z-50 mt-2 min-w-[112px] rounded bg-white px-2.5 text-black/87 shadow-[0_2px_4px_-1px_rgb(0_0_0/20%),0_4px_5px_0_rgb(0_0_0/14%),0_1px_10px_0_rgb(0_0_0/12%)]',
            align === 'end' ? 'right-0' : 'left-0',
          )}
        >
          {items.map((item) => (
            <button
              key={item.key}
              type="button"
              role="menuitemradio"
              aria-checked={!!item.selected}
              onClick={() => {
                item.onSelect();
                close();
              }}
              className={cn(
                'block h-12 w-full cursor-pointer px-4 text-left text-sm leading-[48px] whitespace-nowrap hover:bg-black/4 focus:bg-black/4 focus:outline-none',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
