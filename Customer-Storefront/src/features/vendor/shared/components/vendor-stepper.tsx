'use client';

import { Fragment } from 'react';
import { cn } from '@/lib/cn';

interface VendorStepperProps {
  /** Already translated step names. */
  labels: string[];
  current: number;
  /** completed[i]: step i is done, which unlocks the steps after it. */
  completed: boolean[];
  onSelect: (index: number) => void;
}

/** A linear stepper only lets you open a step once every step before it is complete. */
function canOpenStep(completed: boolean[], index: number) {
  return completed.slice(0, index).every(Boolean);
}

/**
 * Header of the linear sign-up stepper: numbered circles that turn into a
 * pencil once a step is done, joined by lines.
 */
export function VendorStepper({ labels, current, completed, onSelect }: VendorStepperProps) {
  return (
    <div role="tablist" className="flex h-[72px] items-center whitespace-nowrap">
      {labels.map((label, index) => {
        const done = Boolean(completed[index]);
        const selected = index === current;
        const enabled = canOpenStep(completed, index);
        return (
          <Fragment key={label}>
            {index > 0 && (
              <span
                aria-hidden
                className={cn(
                  'mr-3 -ml-3 h-px min-w-8 flex-auto border-t',
                  // Lines after the current step are darker.
                  index > current ? 'border-[#808080]' : 'border-black/12',
                )}
              />
            )}
            <button
              type="button"
              role="tab"
              aria-selected={selected}
              disabled={!enabled}
              onClick={() => !selected && onSelect(index)}
              className="flex h-[72px] min-w-0 shrink cursor-pointer items-center overflow-hidden text-left disabled:cursor-default"
            >
              <span
                className={cn(
                  'mr-2 grid size-6 shrink-0 place-items-center rounded-full text-sm text-white',
                  selected || done ? 'bg-[#673ab7]' : 'bg-black/54',
                )}
              >
                {done && !selected ? (
                  <svg viewBox="0 0 24 24" className="size-4 fill-current" aria-hidden>
                    <path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a.996.996 0 0 0 0-1.41l-2.34-2.34a.996.996 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z" />
                  </svg>
                ) : (
                  index + 1
                )}
              </span>
              <span className={cn('min-w-[50px] overflow-hidden pr-[22px] text-ellipsis', enabled ? 'text-black' : 'text-line')}>{label}</span>
            </button>
          </Fragment>
        );
      })}
    </div>
  );
}
