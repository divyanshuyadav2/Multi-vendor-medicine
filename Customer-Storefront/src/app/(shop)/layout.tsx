import { BackToTop } from '@/components/layout/back-to-top';
import { CategoryBar } from '@/components/layout/category-bar';
import { SiteFooter } from '@/components/layout/footer/site-footer';
import { SiteHeader } from '@/components/layout/header/site-header';

/** Storefront chrome (Angular: LayoutComponent). */
export default function ShopLayout({ children }: LayoutProps<'/'>) {
  return (
    <>
      <SiteHeader />
      <CategoryBar />
      <main className="min-h-[750px]">{children}</main>
      <SiteFooter />
      <BackToTop />
    </>
  );
}
