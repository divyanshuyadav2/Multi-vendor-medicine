import { api } from '@/lib/api/client';
import { ENDPOINTS } from '@/lib/api/endpoints';
import type { ApiResponse } from '@/lib/api/types';

/** A CMS page managed from the admin panel (About us, careers, ...). */
export interface CmsPage {
  id?: number;
  /** Slug-like key, e.g. "about-us", "footer-content". Some admin entries have none. */
  page: string | null;
  title: string;
  /** HTML from the admin panel. */
  content: string;
  is_active: string | number;
}

interface CmsResponse extends ApiResponse {
  data?: CmsPage[];
}

/** Not a linkable page: holds the footer blurb. */
export const FOOTER_CONTENT_PAGE = 'footer-content';

export const cmsApi = {
  /** Requires a signed-in user: the API redirects anonymous requests. */
  list: async () => (await api.get<CmsResponse>(ENDPOINTS.common.cms)).data ?? [],
};

/** The /cms/:page segment: the page key, or the id for entries saved without one (Angular found pages by title, so those still opened there). */
export function cmsPageKey(page: CmsPage) {
  return page.page || String(page.id ?? '');
}

export function isLinkableCmsPage(page: CmsPage) {
  return String(page.is_active) === '1' && !!page.title && !!cmsPageKey(page) && page.page !== FOOTER_CONTENT_PAGE;
}
