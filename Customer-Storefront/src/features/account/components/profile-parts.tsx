'use client';

import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

/** Bordered account card (Angular: .prf-bx). */
export function AccountCard({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('rounded border border-[#e2e2e2] p-[15px]', className)}>{children}</div>;
}

/** Card title with the pencil link on the right (Angular: .prf-head). */
export function CardHead({ title, action }: { title: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-center justify-between border-b border-[#e2e2e2] pb-[5px]">
      <h2 className="mb-4 text-[15px] leading-6 font-bold">{title}</h2>
      {action}
    </div>
  );
}

export function PencilLink({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="flex cursor-pointer items-center text-[13px] text-[#346185] hover:underline">
      {/* eslint-disable-next-line @next/next/no-img-element -- 12px static icon */}
      <img src="/images/account/edit.svg" alt="" className="w-3" aria-hidden />
      {children}
    </button>
  );
}

/** Label over a bold value (Angular: .prf-info). */
export function InfoRow({ label, children, className, large }: { label: ReactNode; children: ReactNode; className?: string; large?: boolean }) {
  return (
    <div className={cn('mb-2.5 tracking-[0.5px]', className)}>
      <p className={cn('font-medium', large ? 'mb-[2.5px] text-[15px]' : 'text-[13px]')}>{label}</p>
      <div className="text-[13px] font-semibold">{children}</div>
    </div>
  );
}

/** Round avatar: the photo, or the first letter on navy (Angular: .profile-initial). */
export function ProfileAvatar({ image, initial, size = 80, onError }: { image: string | null; initial: string; size?: number; onError?: () => void }) {
  if (image) {
    // eslint-disable-next-line @next/next/no-img-element -- user uploads can live on any bucket host
    return <img src={image} alt="" width={size} height={size} onError={onError} className="rounded-full object-cover" style={{ width: size, height: size }} />;
  }
  return (
    <span
      className="flex items-center justify-center rounded-full bg-[#346186] font-semibold text-white uppercase select-none"
      style={{ width: size, height: size, fontSize: size > 85 ? 24 : 22 }}
      aria-hidden
    >
      {initial}
    </span>
  );
}
