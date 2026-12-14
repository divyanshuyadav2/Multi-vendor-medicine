import { redirect } from 'next/navigation';
import { ROUTES } from '@/config/routes';

/** Angular had no /myaccount page; the account menu opened the profile. */
export default function MyAccountPage() {
  redirect(ROUTES.editProfile);
}
