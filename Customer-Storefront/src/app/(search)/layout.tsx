import { BackToTop } from '@/components/layout/back-to-top';
import { SiteHeader } from '@/components/layout/header/site-header';

/** Search has only the header, like Angular's top-level /search route (no category bar or footer). */
export default function SearchLayout({ children }: LayoutProps<'/'>) {
  return (
    <>
      <SiteHeader />
      <main className="min-h-[750px]">{children}</main>
      <BackToTop />
    </>
  );
}
