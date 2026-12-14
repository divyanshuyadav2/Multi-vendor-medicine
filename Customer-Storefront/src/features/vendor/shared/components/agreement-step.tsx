'use client';

import { useState, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { z } from 'zod';
import { ROUTES } from '@/config/routes';
import { useT } from '@/i18n/i18n-provider';
import { errorMessage } from '@/lib/api/types';
import { notify } from '@/lib/notify';
import { agreementDefaults, type AgreementValues } from '../../schema';
import { useVerifyLegalName } from '../hooks';
import type { VendorDetails } from '../types';
import { VendorButton, VendorCheckbox, VendorError, VendorField, VendorInput } from './fields';
import { VendorCard } from './vendor-card';
import type { AgreementStepProps } from './vendor-signup-shell';

/** Translated texts of a market's agreement step. */
interface AgreementTexts {
  title: string;
  label: string;
  placeholder: string;
  /** The sentence before the agreement link. */
  terms: string;
  link: string;
}

export interface AgreementConfig<TLegalName> {
  /** Prefix of the input ids (`<prefix>-legal-name`, `<prefix>-terms`). */
  idPrefix: string;
  texts: (t: (key: string) => string) => AgreementTexts;
  schema: z.ZodType<AgreementValues, AgreementValues>;
  maxLength?: number;
  linkClassName: string;
  /** Panama keeps Next disabled until the form is valid; India keeps it enabled, so a click shows the errors. */
  requireValid: boolean;
  /** India confirms a free name with the server's message. */
  toastFreeName: boolean;
  toLegalName: (values: AgreementValues) => TLegalName;
}

interface VendorAgreementStepProps<TLegalName> extends AgreementStepProps<VendorDetails, TLegalName> {
  config: AgreementConfig<TLegalName>;
}

/** Step 1: the legal (business) name, checked to be free, and the agreement checkbox. */
export function VendorAgreementStep<TLegalName>({ saved, onDone, config }: VendorAgreementStepProps<TLegalName>) {
  const t = useT();
  const texts = config.texts(t);
  const verify = useVerifyLegalName();
  const [defaultValues] = useState(() => agreementDefaults(saved));
  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
  } = useForm<AgreementValues>({
    resolver: zodResolver(config.schema),
    mode: 'onTouched',
    defaultValues,
  });

  const onSubmit = handleSubmit((values) =>
    verify.mutate(values.legal_name, {
      onSuccess: (response) => {
        const exists = Number(response.alreadyExists);
        if (exists === 0) {
          if (config.toastFreeName) void notify.toast(response.message);
          onDone(config.toLegalName(values));
        } else if (exists === 1) void notify.toast(response.message, 'error');
      },
      onError: (error) => void notify.toast(errorMessage(error), 'error'),
    }),
  );

  const termsLabel: ReactNode = (
    <>
      {texts.terms}{' '}
      <a href={ROUTES.vendorAgreement} target="_blank" rel="noopener noreferrer" className={config.linkClassName}>
        {texts.link}
      </a>
    </>
  );

  return (
    <VendorCard title={texts.title}>
      <form onSubmit={onSubmit} noValidate className="flex flex-col">
        <VendorField spacing="both" htmlFor={`${config.idPrefix}-legal-name`} label={texts.label} error={errors.legal_name?.message}>
          <VendorInput
            id={`${config.idPrefix}-legal-name`}
            maxLength={config.maxLength}
            placeholder={texts.placeholder}
            invalid={Boolean(errors.legal_name)}
            {...register('legal_name')}
          />
        </VendorField>
        <div className="my-2.5">
          <VendorCheckbox id={`${config.idPrefix}-terms`} {...register('terms')} label={termsLabel} />
          <VendorError message={errors.terms?.message} />
        </div>
        <VendorButton type="submit" disabled={(config.requireValid && !isValid) || verify.isPending}>
          {t('Next')}
        </VendorButton>
      </form>
    </VendorCard>
  );
}
