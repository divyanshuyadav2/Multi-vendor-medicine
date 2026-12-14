'use client';

import { useT } from '@/i18n/i18n-provider';
import { VendorButton } from './fields';

interface StepActionsProps {
  onPrevious: () => void;
  /** Saves without leaving the step (save for later). */
  onSave: () => void;
  /** The submit button: the step's form handles the submit. */
  nextDisabled: boolean;
  nextLabel?: string;
  /** e.g. the navy "Submit" of the last step. */
  nextClassName?: string;
  /** Blocks the buttons while a request is running, so a step isn't saved twice. */
  pending?: boolean;
}

/** Previous / Save / Next row under each step. */
export function StepActions({ onPrevious, onSave, nextDisabled, nextLabel, nextClassName, pending }: StepActionsProps) {
  const t = useT();
  return (
    <div className="mt-2.5 flex items-center justify-between gap-[2%]">
      <VendorButton onClick={onPrevious}>{t('Previous')}</VendorButton>
      <VendorButton onClick={onSave} disabled={pending}>
        {t('Save')}
      </VendorButton>
      <VendorButton type="submit" disabled={nextDisabled || pending} className={nextClassName}>
        {nextLabel ?? t('Next')}
      </VendorButton>
    </div>
  );
}
