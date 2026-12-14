'use client';

import { useCallback, useEffect, useMemo, useState, type ComponentType } from 'react';
import { useT } from '@/i18n/i18n-provider';
import { notify } from '@/lib/notify';
import { useEditToken, useVendorDetails, useVendorQuery } from '../hooks';
import { STEP, STEP_LABELS, type Progress } from '../progress';
import type { EditTokenResponse, VendorDetails, VendorQuery } from '../types';
import { LoaderOverlay } from '@/components/ui/loader-overlay';
import { VendorStepper } from './vendor-stepper';

/** What the stepper gives each step after the agreement. */
export interface VendorStepProps<TDetails> {
  saved: TDetails | null;
  query: VendorQuery;
  /** The step has been opened at least once, so its reference lists may load. */
  active: boolean;
  onPrevious: () => void;
  /** Saved complete (unlocks the later step headers) or incomplete (locks them again, as in Angular). */
  onComplete: (done: boolean) => void;
  /** Saved via Next: mark the step done and open the next one. */
  onNext: () => void;
}

export interface AgreementStepProps<TDetails, TLegalName> {
  saved: TDetails | null;
  /** The name is free: continue to the business step with it. */
  onDone: (legalName: TLegalName) => void;
}

export interface BusinessStepProps<TDetails, TLegalName> extends VendorStepProps<TDetails> {
  /** From the agreement step of this visit; otherwise the saved name is sent. */
  legalName: TLegalName | null;
}

interface SignupSteps<TDetails, TLegalName> {
  Agreement: ComponentType<AgreementStepProps<TDetails, TLegalName>>;
  Business: ComponentType<BusinessStepProps<TDetails, TLegalName>>;
  Bank: ComponentType<VendorStepProps<TDetails>>;
  Tax: ComponentType<VendorStepProps<TDetails>>;
  Verification: ComponentType<VendorStepProps<TDetails>>;
}

interface VendorSignupShellProps<TDetails, TLegalName> {
  steps: SignupSteps<TDetails, TLegalName>;
  /** Where a saved registration resumes. */
  resume: (details: TDetails | null | undefined) => Progress;
}

/**
 * A marketplace's registration steps under ?email=&user_id=[&tkn=]. Waits for
 * the saved registration so every step starts pre-filled and the stepper
 * resumes where the vendor left off.
 */
export function VendorSignupShell<TDetails extends VendorDetails, TLegalName>(props: VendorSignupShellProps<TDetails, TLegalName>) {
  const query = useVendorQuery();
  const details = useVendorDetails<TDetails>(query.email);
  const editToken = useEditToken<TDetails>(query);

  if (details.isPending || (query.tkn && editToken.isPending)) return <LoaderOverlay />;
  return <SignupSteps {...props} query={query} saved={details.data ?? null} editToken={editToken.data} />;
}

interface StepState extends Progress {
  /** visited[i]: step i has been opened. */
  visited: boolean[];
}

const markDone = (flags: boolean[], index: number) => flags.map((done, i) => done || i === index);
const openStep = (step: number) => (state: StepState) => ({ ...state, step, visited: markDone(state.visited, step) });
const completeStep = (step: number, done: boolean) => (state: StepState) => ({
  ...state,
  completed: state.completed.map((flag, i) => (i === step ? done : flag)),
});
/** Marks `step` done and opens the next one. */
const advanceStep = (step: number) => (state: StepState) => ({
  step: step + 1,
  completed: markDone(state.completed, step),
  visited: markDone(state.visited, step + 1),
});

interface SignupStepsProps<TDetails, TLegalName> extends VendorSignupShellProps<TDetails, TLegalName> {
  query: VendorQuery;
  saved: TDetails | null;
  /** Reply to an edit link (?tkn=); it carries the registration too. */
  editToken: (EditTokenResponse & TDetails) | undefined;
}

function SignupSteps<TDetails extends VendorDetails, TLegalName>({ steps, resume, query, saved, editToken }: SignupStepsProps<TDetails, TLegalName>) {
  const t = useT();
  const tokenValid = editToken?.profile_status === 1;
  const tokenExpired = Boolean(editToken) && !tokenValid;
  const [state, setState] = useState<StepState>(() => {
    const progress = resume(tokenValid ? editToken : saved);
    return { ...progress, visited: STEP_LABELS.map((_, index) => index === progress.step) };
  });
  /** The agreement step's values, sent again with the business details. */
  const [legalName, setLegalName] = useState<TLegalName | null>(null);

  useEffect(() => {
    if (tokenExpired) void notify.error(t('Token expired'), t('Error'));
  }, [tokenExpired, t]);

  // Stable per step, so a step only re-renders when its own props change.
  const navs = useMemo(
    () =>
      STEP_LABELS.map((_, step) => ({
        onPrevious: () => setState(openStep(step - 1)),
        onComplete: (done: boolean) => setState(completeStep(step, done)),
        onNext: () => setState(advanceStep(step)),
      })),
    [],
  );
  const open = useCallback((step: number) => setState(openStep(step)), []);
  const onAgreementDone = useCallback((values: TLegalName) => {
    setLegalName(values);
    setState(advanceStep(STEP.agreement));
  }, []);

  // Every step stays mounted so unsaved input survives moving between steps.
  const panel = (step: number) => ({ role: 'tabpanel', hidden: state.step !== step });
  const stepProps = (step: number) => ({ saved, query, active: state.visited[step], ...navs[step] });
  const { Agreement, Business, Bank, Tax, Verification } = steps;

  return (
    <div className="mx-auto w-full px-[15px] sm:max-w-[540px] md:max-w-[720px] lg:max-w-[960px] xl:max-w-[1140px]">
      <VendorStepper labels={STEP_LABELS.map((label) => t(label))} current={state.step} completed={state.completed} onSelect={open} />
      <div className="px-6 pb-6">
        <div {...panel(STEP.agreement)}>
          <Agreement saved={saved} onDone={onAgreementDone} />
        </div>
        <div {...panel(STEP.business)}>
          <Business legalName={legalName} {...stepProps(STEP.business)} />
        </div>
        <div {...panel(STEP.bank)}>
          <Bank {...stepProps(STEP.bank)} />
        </div>
        <div {...panel(STEP.tax)}>
          <Tax {...stepProps(STEP.tax)} />
        </div>
        <div {...panel(STEP.verification)}>
          <Verification {...stepProps(STEP.verification)} />
        </div>
      </div>
    </div>
  );
}
