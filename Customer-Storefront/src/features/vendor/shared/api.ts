import { api } from '@/lib/api/client';
import { ENDPOINTS } from '@/lib/api/endpoints';
import { ApiError, type ApiResponse, type RecordsResponse } from '@/lib/api/types';
import {
  MARKETPLACE,
  type Bank,
  type BankAccountType,
  type EditTokenResponse,
  type Marketplace,
  type RegisterResponse,
  type VendorCountry,
  type VendorDetails,
  type VendorDocuments,
  type VendorDocumentType,
  type VerifyEmailResponse,
} from './types';

interface DocumentsResponse extends ApiResponse, Partial<VendorDocuments> {}

interface LegalNameResponse extends ApiResponse {
  alreadyExists?: number;
}

/** For replies whose flags (`mail_exists`, `alreadyExists`, `profile_status`) matter even when `status` is false. */
async function postReadingFailures<T extends ApiResponse>(url: string, body: unknown): Promise<T> {
  try {
    return await api.post<T>(url, body);
  } catch (error) {
    if (error instanceof ApiError && error.payload && typeof error.payload === 'object') return error.payload as T;
    throw error;
  }
}

export const vendorApi = {
  verifyEmail: (email: string) => postReadingFailures<VerifyEmailResponse>(ENDPOINTS.vendor.verifyEmail, { email }),

  /**
   * The saved registration, or null when the server says there is none yet.
   * Only an unreachable server or a 5xx throws, so a failed fetch is never mistaken for an empty registration.
   */
  signupDetails: async <T extends VendorDetails>(email: string): Promise<T | null> => {
    try {
      return await api.post<T & ApiResponse>(ENDPOINTS.vendor.signupDetails, { email });
    } catch (error) {
      const answered = error instanceof ApiError && (error.httpStatus === undefined ? error.payload !== undefined : error.httpStatus < 500);
      if (answered) return null;
      throw error;
    }
  },

  /** alreadyExists 0 = the legal name is free, 1 = taken (`message` says so). */
  verifyLegalName: (legalName: string) => postReadingFailures<LegalNameResponse>(ENDPOINTS.vendor.verifyLegalName, { legal_name: legalName }),

  /** Saves one step (or the account info) for the chosen marketplace. */
  register: (marketplace: Marketplace, body: unknown) =>
    api.post<RegisterResponse>(marketplace === MARKETPLACE.india ? ENDPOINTS.vendor.indiaWebRegister : ENDPOINTS.vendor.panamaWebRegister, body),

  /** `profile_update_status` 1 opens an edit link, 0 closes it after the final submit. */
  editTokenStatus: <T extends VendorDetails = VendorDetails>(body: {
    email: string;
    language_code: string;
    tkn: string | null;
    profile_update_status: 0 | 1;
  }) => postReadingFailures<EditTokenResponse & T>(ENDPOINTS.auth.profileEditTokenStatus, { ...body, tkn: body.tkn ?? undefined }),

  banks: async (countryId: Marketplace): Promise<Bank[]> => {
    const res = await api.post<RecordsResponse<Bank[]>>(ENDPOINTS.vendor.banks, { country_id: Number(countryId) });
    return res.records ?? [];
  },

  /** This POST takes country_id in the query string. */
  accountTypes: async (countryId: Marketplace): Promise<BankAccountType[]> => {
    const res = await api.post<RecordsResponse<BankAccountType[]>>(ENDPOINTS.vendor.bankAccountTypes, {}, { country_id: countryId });
    return res.records ?? [];
  },

  /** Every country (citizenship, incorporation, ID issuance). */
  countries: async (): Promise<VendorCountry[]> => {
    const res = await api.get<RecordsResponse<VendorCountry[]>>(ENDPOINTS.common.countries);
    return res.records ?? [];
  },

  documents: async (userId: string | null): Promise<VendorDocuments> => {
    const res = await api.post<DocumentsResponse>(ENDPOINTS.vendor.documents, { user_id: userId });
    return { documents: res.documents ?? {}, counts: res.counts ?? {} };
  },

  uploadDocument: ({ userId, type, file }: { userId: string | null; type: VendorDocumentType; file: File }) => {
    const form = new FormData();
    form.append('user_id', userId ?? '');
    form.append('document_type', type);
    form.append('document', file);
    return api.post(ENDPOINTS.vendor.uploadDocument, form);
  },

  deleteDocument: (id: number) => api.post(ENDPOINTS.vendor.deleteDocument, { id }),
};
