import { decodeParam, encodeParam } from '@/lib/crypto';

/** The e-mail and user id of the sign-up, carried encrypted in `?q=` so they can't be read or edited in the URL. */
interface VendorIdentity {
  email: string;
  user_id: string | null;
}

/** A sign-up URL: `email` and `user_id` go encrypted into `q`; other params (lang, tkn) stay plain; empty ones are left out. */
export function vendorHref(path: string, params: Record<string, string | number | null | undefined>) {
  const { email, user_id, ...rest } = params;
  const query = new URLSearchParams();
  if (email || user_id) {
    query.set(
      'q',
      encodeParam({ email: email ? String(email) : '', user_id: user_id === null || user_id === undefined || user_id === '' ? null : String(user_id) }),
    );
  }
  for (const [key, value] of Object.entries(rest)) {
    if (value !== null && value !== undefined && value !== '') query.set(key, String(value));
  }
  const search = query.toString();
  return search ? `${path}?${search}` : path;
}

/** Reads `?q=`. Plain `?email=&user_id=` is accepted only on the admin "edit your application" links (`?tkn=`), which the API checks. */
export function readVendorIdentity(searchParams: Pick<URLSearchParams, 'get'>): VendorIdentity {
  const decoded = decodeParam<Partial<VendorIdentity>>(searchParams.get('q'));
  if (decoded) {
    return { email: typeof decoded.email === 'string' ? decoded.email : '', user_id: decoded.user_id ? String(decoded.user_id) : null };
  }
  if (searchParams.get('tkn')) return { email: searchParams.get('email') ?? '', user_id: searchParams.get('user_id') };
  return { email: '', user_id: null };
}
