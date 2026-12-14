import { redirect } from 'next/navigation';
import { ROUTES } from '@/config/routes';

/** /settings: Angular showed an empty panel here; open the first topic instead. */
export default function Page() {
  redirect(ROUTES.notificationSettings);
}
