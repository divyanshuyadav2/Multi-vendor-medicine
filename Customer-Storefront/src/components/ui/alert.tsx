import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

const TONES = {
  info: 'border-blue-200 bg-blue-50 text-blue-900',
  success: 'border-green-200 bg-green-50 text-green-900',
  error: 'border-red-200 bg-red-50 text-red-900',
} as const;

export function Alert({ tone = 'info', className, children }: { tone?: keyof typeof TONES; className?: string; children: ReactNode }) {
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={cn('mb-4 rounded border px-4 py-3 text-[15px]', TONES[tone], className)}>
      {children}
    </div>
  );
}
