'use client';

import { useMemo, useState } from 'react';
import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter, useSearchParams } from 'next/navigation';
import { ROUTES } from '@/config/routes';
import { REFERENCE_STALE_TIME } from '@/features/address/hooks';
import { useI18n, useT } from '@/i18n/i18n-provider';
import { errorMessage } from '@/lib/api/types';
import { notify } from '@/lib/notify';
import { finalSubmitPayload, type StepFormKeys } from '../schema';
import { vendorApi } from './api';
import { readVendorIdentity } from './href';
import { hasAllDocuments } from './verification';
import { type Marketplace, type RegisterResponse, type VendorDetails, type VendorDocuments, type VendorDocumentType, type VendorQuery } from './types';

const vendorKeys = {
  details: (email: string) => ['vendor-details', email] as const,
  editToken: (email: string, tkn: string) => ['vendor-edit-token', email, tkn] as const,
  banks: (marketplace: Marketplace, language: string) => ['vendor-banks', marketplace, language] as const,
  countries: (language: string) => ['vendor-countries', language] as const,
  documents: (userId: string | null) => ['vendor-documents', userId] as const,
};

/** ?q=(encrypted e-mail + user id)&tkn= of the sign-up screens. Read inside <Suspense>. */
export function useVendorQuery(): VendorQuery {
  const searchParams = useSearchParams();
  return useMemo(() => {
    const { email, user_id } = readVendorIdentity(searchParams);
    return { email, userId: user_id, tkn: searchParams.get('tkn') };
  }, [searchParams]);
}

export function useVerifyVendorEmail() {
  return useMutation({ mutationFn: vendorApi.verifyEmail });
}

export function useVerifyLegalName() {
  return useMutation({ mutationFn: vendorApi.verifyLegalName });
}

/** The saved registration for `email` (null when nothing is saved yet). */
const vendorDetailsQuery = <T extends VendorDetails>(email: string) =>
  queryOptions({
    queryKey: vendorKeys.details(email),
    queryFn: () => vendorApi.signupDetails<T>(email),
  });

export function useVendorDetails<T extends VendorDetails = VendorDetails>(email: string) {
  return useQuery(vendorDetailsQuery<T>(email));
}

/** Fetches the saved registration afresh (joining a refetch already in flight). */
function useRefreshVendorDetails<T extends VendorDetails>(email: string) {
  const queryClient = useQueryClient();
  return () => queryClient.fetchQuery({ ...vendorDetailsQuery<T>(email), staleTime: 0 });
}

/** What happens once a step is saved, on top of the success toast. */
interface SubmitOptions {
  /** Whether the step's data is complete: unlocks, or locks again, the later step headers before posting. */
  complete?: boolean;
  /** Open the next step once the server accepted the save. */
  advance?: boolean;
  onSaved?: (response: RegisterResponse) => void;
}

/** The stepper's callbacks a step uses after saving. */
interface StepNavigation {
  onComplete?: (done: boolean) => void;
  onNext?: () => void;
}

/**
 * Saves a step to vendor-signup-india-web and marks the saved registration
 * stale. The refetch isn't awaited: the forms only read it when they mount, and
 * the final submit joins it through useRefreshVendorDetails.
 */
export function useSaveVendorStep(email: string, nav?: StepNavigation) {
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: (body: unknown) => vendorApi.register(body),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: vendorKeys.details(email) }),
  });

  /** Posts `payload`, toasting the server's message (or the error). */
  const submit = (payload: unknown, { complete, advance, onSaved }: SubmitOptions = {}) => {
    if (complete !== undefined) nav?.onComplete?.(complete);
    mutation.mutate(payload, {
      onSuccess: (response) => {
        void notify.toast(response.message);
        if (advance) nav?.onNext?.();
        onSaved?.(response);
      },
      onError: (error) => void notify.toast(errorMessage(error), 'error'),
    });
  };

  return { submit, saveAsync: mutation.mutateAsync, isPending: mutation.isPending };
}

/**
 * Opens an admin "edit your application" link (?tkn=). A query rather than a
 * mutation so it runs once per link even when effects run twice in development.
 */
export function useEditToken<T extends VendorDetails = VendorDetails>({ email, tkn }: VendorQuery) {
  const { language } = useI18n();
  return useQuery({
    queryKey: vendorKeys.editToken(email, tkn ?? ''),
    queryFn: () => vendorApi.editTokenStatus<T>({ email, language_code: language, tkn, profile_update_status: 1 }),
    enabled: Boolean(tkn),
    staleTime: Infinity,
    retry: false,
  });
}

/** Closes the edit link after the final submit. */
function useCloseEditToken({ email, tkn }: VendorQuery) {
  const { language } = useI18n();
  return useMutation({
    mutationFn: () => vendorApi.editTokenStatus({ email, language_code: language, tkn, profile_update_status: 0 }),
  });
}

/** The reference lists below load once their step has been opened (`enabled`). */
export function useBanks(marketplace: Marketplace, enabled: boolean) {
  const { language } = useI18n();
  return useQuery({
    queryKey: vendorKeys.banks(marketplace, language),
    queryFn: () => vendorApi.banks(marketplace),
    staleTime: REFERENCE_STALE_TIME,
    enabled,
  });
}

export function useVendorCountries(enabled: boolean) {
  const { language } = useI18n();
  return useQuery({
    queryKey: vendorKeys.countries(language),
    queryFn: vendorApi.countries,
    staleTime: REFERENCE_STALE_TIME,
    enabled,
  });
}

export function useVendorDocuments(userId: string | null, enabled = true) {
  return useQuery({
    queryKey: vendorKeys.documents(userId),
    queryFn: () => vendorApi.documents(userId),
    enabled,
  });
}

/** Reloads the document list; returned so a mutation stays pending until the new list is in (no stale duplicate check). */
function useInvalidateDocuments(userId: string | null) {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: vendorKeys.documents(userId) });
}

/** Uploads a file, then reloads the list; resolves with the documents the upload added. */
export function useUploadVendorDocument(userId: string | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ type, file }: { type: VendorDocumentType; file: File }) => {
      const queryKey = vendorKeys.documents(userId);
      const listed = () => queryClient.getQueryData<VendorDocuments>(queryKey)?.documents[type] ?? [];
      const before = new Set(listed().map((document) => document.id));
      const response = await vendorApi.uploadDocument({ userId, type, file });
      // Stay pending until the new list is in, so the duplicate check never sees a stale one.
      await queryClient.invalidateQueries({ queryKey });
      return { ...response, added: listed().filter((document) => !before.has(document.id)) };
    },
  });
}

export function useDeleteVendorDocument(userId: string | null) {
  const onSuccess = useInvalidateDocuments(userId);
  return useMutation({ mutationFn: vendorApi.deleteDocument, onSuccess });
}

interface FinalSubmitOptions {
  query: VendorQuery;
  /** The register keys the saved steps are re-sent under. */
  formKeys: StepFormKeys;
  /** The verification step has been opened, so its documents may load. */
  enabled: boolean;
}

/**
 * The verification step's Save and Submit. Submit saves the step, checks every
 * required document is uploaded, then re-sends every saved step with
 * final_submit 1 and returns to /vendor-signup. The edit link (?tkn=) is closed
 * when the application was opened with one.
 */
export function useVendorFinalSubmit({ query, formKeys, enabled }: FinalSubmitOptions) {
  const t = useT();
  const router = useRouter();
  const save = useSaveVendorStep(query.email);
  const refreshDetails = useRefreshVendorDetails(query.email);
  const closeEditToken = useCloseEditToken(query);
  const documents = useVendorDocuments(query.userId, enabled);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (stepPayload: unknown) => {
    const confirmed = await notify.confirm(
      t('Are you sure?'),
      query.tkn
        ? t('The link provided to edit this application is for one-time use. Once submitted, the link will no longer be accessible.')
        : t('Do you want to confirm your submission?'),
      t('Yes, submit!'),
      t('No, cancel'),
    );
    if (!confirmed) return;

    setSubmitting(true);
    try {
      const saved = await save.saveAsync(stepPayload);
      void notify.toast(saved.message);
      const [details, docs] = await Promise.all([refreshDetails(), documents.refetch()]);
      // Never finalise (or spend the edit link) without the saved steps.
      if (!details) {
        void notify.toast(t('Something went wrong. Please try again.'), 'error');
        return;
      }
      if (!hasAllDocuments(docs.data?.counts)) {
        void notify.toast(t('Please upload all documents'), 'error');
        return;
      }
      if (query.tkn) closeEditToken.mutate();
      const response = await save.saveAsync(finalSubmitPayload(details, query.userId, formKeys));
      void notify.toast(response.message);
      router.push(ROUTES.vendorSignUp);
    } catch (error) {
      void notify.toast(errorMessage(error), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return {
    submit,
    save: (stepPayload: unknown) => save.submit(stepPayload),
    pending: save.isPending || submitting,
    documentsComplete: hasAllDocuments(documents.data?.counts),
  };
}
