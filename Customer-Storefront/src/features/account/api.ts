import { productApi } from '@/features/product/api';
import { api } from '@/lib/api/client';
import { ENDPOINTS } from '@/lib/api/endpoints';
import type { ApiResponse } from '@/lib/api/types';
import { uploadStoreDocument } from '@/lib/api/upload';
import { storageImageUrl } from '@/features/products/utils';

/** Fields the UI reads from `my_profile`. The API returns more. */
export interface Profile {
  id: number;
  first_name: string;
  last_name?: string;
  full_name?: string;
  gender?: string | null;
  email?: string;
  mobile?: string;
  calling_code?: string;
  profile_image?: string | null;
}

interface ProfileResponse extends ApiResponse {
  record: Profile;
}

export interface ProfileInfo {
  first_name: string;
  last_name: string;
  gender: string;
  profile_image: string | null;
}

/** edit_profile answers `change_email` / `change_mobile` when an OTP was sent first. */
export interface EditProfileResponse extends ApiResponse {
  change_email?: boolean;
  change_mobile?: boolean;
  user_id?: number;
  id?: number;
}

export interface FollowedStore {
  id?: number;
  store_id?: number;
  store_name?: string;
  name?: string;
  store_logo?: string | null;
  logo?: string | null;
  logo_url?: string | null;
  image?: string | null;
  /** Folder of the logo (e.g. "uploads"), when the API names one. */
  logo_dir_name?: string | null;
  dir_name?: string | null;
  /** "2026-10-19 10:28:31" */
  followed_at?: string | null;
}

interface FollowedStoresResponse extends ApiResponse {
  records?: FollowedStore[];
  last_page?: number;
  paginate?: { total_records?: number; current_page_records?: number };
  data?: FollowedStore[] | { data?: FollowedStore[]; records?: FollowedStore[]; last_page?: number; pagination?: { last_page?: number } };
}

export interface FollowedStoresPage {
  stores: FollowedStore[];
  page: number;
  hasMore: boolean;
  /** Every followed store, across pages (when the API says). */
  total: number | null;
}

export const FOLLOWED_STORES_PAGE_SIZE = 10;
/** Angular: 5MB limit on the profile picture. */
export const MAX_PROFILE_IMAGE_BYTES = 5 * 1024 * 1024;

/** The followed-stores response comes in a few shapes (Angular handled them all). */
function readFollowedStores(response: FollowedStoresResponse, page: number): FollowedStoresPage {
  const body = response.data && !Array.isArray(response.data) ? response.data : undefined;
  const list = Array.isArray(response.records) ? response.records : Array.isArray(response.data) ? response.data : (body?.data ?? body?.records ?? []);
  const lastPage = body?.last_page ?? response.last_page ?? body?.pagination?.last_page;
  const total = response.paginate?.total_records;
  return {
    stores: list,
    page,
    hasMore: total != null ? page * FOLLOWED_STORES_PAGE_SIZE < total : lastPage != null ? page < Number(lastPage) : list.length >= FOLLOWED_STORES_PAGE_SIZE,
    total: total ?? null,
  };
}

export const accountApi = {
  profile: async () => (await api.post<ProfileResponse>(ENDPOINTS.user.profile, {})).record,

  saveProfileInfo: (info: ProfileInfo) => api.post<EditProfileResponse>(ENDPOINTS.user.editProfile, info),
  /** Sends an OTP to the new address; confirm with verifyEmail. */
  changeEmail: (email: string) => api.post<EditProfileResponse>(ENDPOINTS.user.editProfile, { email }),
  /** Sends an OTP to the new number; confirm with verifyMobile. */
  changeMobile: (callingCode: string, mobile: string) => api.post<EditProfileResponse>(ENDPOINTS.user.editProfile, { calling_code: callingCode, mobile }),
  verifyEmail: (body: { email: string; otp: string; id?: number }) => api.post(ENDPOINTS.user.verifyEmailChange, body),
  verifyMobile: (body: { calling_code: string; mobile: string; otp: string; id?: number }) => api.post(ENDPOINTS.auth.verifyPhoneOtp, body),

  changePassword: (body: { current_password: string; password: string; password_confirmation: string }) => api.post(ENDPOINTS.auth.changePassword, body),

  /** Uploads a profile picture and returns its URL. */
  uploadProfileImage: (file: File, userId?: number) => uploadStoreDocument(file, userId),

  followedStores: async (page: number, language: string) =>
    readFollowedStores(
      await api.get<FollowedStoresResponse>(ENDPOINTS.user.followedStores, {
        page,
        limit: FOLLOWED_STORES_PAGE_SIZE,
        language_code: language,
      }),
      page,
    ),
  setFollowing: productApi.setFollowing,
};

/** The API sometimes returns placeholders instead of null. */
export function profileImageUrl(profile: Pick<Profile, 'profile_image'> | undefined) {
  const url = profile?.profile_image;
  if (!url || url === 'null' || url === 'undefined' || url.includes('user.svg')) return null;
  return url;
}

/** Angular: first letter of the first name, else of the full name. */
export function profileInitial(profile: Profile | undefined) {
  const name = (profile?.first_name || profile?.full_name || '').trim();
  return name ? name.charAt(0).toUpperCase() : '?';
}

export const followedStoreId = (store: FollowedStore) => Number(store.store_id ?? store.id);
export const followedStoreName = (store: FollowedStore) => store.store_name || store.name || '';
/** Relative store logos live in the image storage's store documents folder (NEXT_PUBLIC_STORAGE_URL). */
export function followedStoreLogo(store: FollowedStore) {
  return storageImageUrl(store.store_logo || store.logo || store.logo_url || store.image, store.logo_dir_name || store.dir_name);
}
