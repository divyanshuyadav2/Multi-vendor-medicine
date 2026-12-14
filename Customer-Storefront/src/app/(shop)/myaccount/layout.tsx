import { AccountShell } from '@/features/account/components/account-shell';

/** /myaccount/* — signed-in only (see proxy); shared heading + left bar. */
export default function MyAccountLayout({ children }: LayoutProps<'/myaccount'>) {
  return <AccountShell>{children}</AccountShell>;
}
