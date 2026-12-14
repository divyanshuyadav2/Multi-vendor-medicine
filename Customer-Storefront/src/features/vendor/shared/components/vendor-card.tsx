import type { ReactNode } from 'react';
import Image from 'next/image';

/** Logo + navy heading + bordered body used by every vendor sign-up screen. */
export function VendorCard({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <div className="mx-auto my-5 w-full max-w-[650px] text-sm leading-5 text-text max-sm:my-3">
      <div className="text-center">
        <Image
          src="/images/curemedz-logo.png"
          alt="CureMedz"
          width={254}
          height={123}
          loading="eager"
          // Nudged left so the wing doesn't make the logo look off-centre.
          className="mr-[10%] inline-block h-auto w-[254px] max-sm:w-[170px]"
        />
      </div>
      <div className="mt-[15px] bg-brand-navy p-[15px]">
        <h1 className="mb-[5px] text-[19px] leading-7 font-semibold tracking-[0.5px] text-white">{title}</h1>
      </div>
      <div className="border border-t-0 border-line-soft p-[15px]">{children}</div>
    </div>
  );
}
