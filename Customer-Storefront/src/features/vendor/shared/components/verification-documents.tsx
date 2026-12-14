'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';
import { useT } from '@/i18n/i18n-provider';
import { useVendorDocuments } from '../hooks';
import type { InstructionTopic } from '../instructions';
import type { VendorDocumentType } from '../types';
import { ADDITIONAL_DOCUMENTS } from '../verification';
import { DocumentUpload, type MaxFileMb } from './document-upload';
import { VendorSection } from './fields';

const InstructionsDialog = dynamic(() => import('./instructions-dialog'), { ssr: false });

interface VerificationDocumentsProps {
  userId: string | null;
  maxFileMb: MaxFileMb;
  /** The verification step has been opened, so the documents may load. */
  enabled: boolean;
}

/** The ID upload, the supporting documents and their criteria popups of the verification step. */
export function VerificationDocuments({ userId, maxFileMb, enabled }: VerificationDocumentsProps) {
  const t = useT();
  const { data } = useVendorDocuments(userId, enabled);
  const [instructions, setInstructions] = useState<InstructionTopic | null>(null);

  const upload = (type: VendorDocumentType, label: string) => (
    <DocumentUpload
      key={type}
      className="mb-2.5 sm:w-5/6"
      userId={userId}
      type={type}
      label={label}
      documents={data?.documents[type] ?? []}
      count={data?.counts[type] ?? 0}
      maxFileMb={maxFileMb}
      onShowInstructions={() => setInstructions(type)}
    />
  );

  return (
    <>
      {upload('identity_doc', t('Upload ID documents'))}
      <VendorSection>{t('Additional Supporting documents required')}</VendorSection>
      <div className="mb-2.5">
        <button type="button" onClick={() => setInstructions('general')} className="cursor-pointer text-left text-sm text-[#00f] underline">
          {t('Click to see important document uploading instructions')}
        </button>
      </div>
      {ADDITIONAL_DOCUMENTS.map(({ type, label }) => upload(type, t(label)))}
      {instructions && <InstructionsDialog topic={instructions} onClose={() => setInstructions(null)} />}
    </>
  );
}
