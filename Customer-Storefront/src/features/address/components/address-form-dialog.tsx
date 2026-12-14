'use client';

import dynamic from 'next/dynamic';
import { DialogShell } from '@/components/ui/dialog-shell';
import { Spinner } from '@/components/ui/spinner';
import { useT } from '@/i18n/i18n-provider';
import type { Address } from '../types';

const AddressForm = dynamic(() => import('./address-form'), {
  ssr: false,
  loading: () => (
    <div className="grid h-full place-items-center">
      <Spinner className="size-8 text-brand-orange" />
    </div>
  ),
});

export interface AddressFormDialogProps {
  open: boolean;
  onClose: () => void;
  /** The address to edit, or null to add a new one. */
  address: Address | null;
  /** Called after a successful save with the created/updated address id (the dialog closes itself via onClose). */
  onSaved: (addressId: number) => void;
}

/** Add / edit delivery address modal (Angular: AddAddressPopupComponent). */
export function AddressFormDialog({ open, onClose, address, onSaved }: AddressFormDialogProps) {
  const t = useT();
  return (
    <DialogShell
      open={open}
      onClose={onClose}
      label={address ? t('EDIT ADDRESS') : t('ADD NEW ADDRESS')}
      // Angular: 500px wide, 80% tall, 2% from the top; full screen up to 480px.
      className={
        'fixed inset-x-0 top-[2vh] mx-auto h-[80vh] w-[500px] max-w-[calc(100vw-32px)] rounded border border-[#d4d5d9] shadow-[0_0_8px_rgba(0,0,0,0.1)] backdrop:bg-black/32 ' +
        'max-[480px]:top-0 max-[480px]:h-dvh max-[480px]:max-h-dvh max-[480px]:w-full max-[480px]:max-w-full max-[480px]:rounded-none max-[480px]:border-0'
      }
    >
      <button type="button" onClick={onClose} aria-label={t('Close')} className="absolute top-5 right-6 z-10 cursor-pointer">
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
          <path
            fill="#000"
            fillRule="evenodd"
            d="M9.031 8l6.756-6.756a.731.731 0 0 0 0-1.031.732.732 0 0 0-1.031 0L8 6.969 1.244.213a.732.732 0 0 0-1.031 0 .731.731 0 0 0 0 1.03L6.969 8 .213 14.756a.731.731 0 0 0 0 1.031.732.732 0 0 0 1.031 0L8 9.031l6.756 6.756a.732.732 0 0 0 1.031 0 .731.731 0 0 0 0-1.03L9.031 8z"
          />
        </svg>
      </button>
      {open && <AddressForm key={address?.id ?? 'new'} address={address} onClose={onClose} onSaved={onSaved} />}
    </DialogShell>
  );
}
