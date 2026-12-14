import { ProductCardSkeleton, ProductGrid } from '@/features/products/components/product-grid';

/** Server-rendered placeholder while a listing route resolves its URL. */
export function ListingPageSkeleton() {
  return (
    <div aria-hidden className="bs-container py-5">
      <div className="h-4 w-48 animate-pulse rounded bg-neutral-200" />
      <div className="mt-4 h-7 w-64 animate-pulse rounded bg-neutral-200" />
      <div className="mt-5 grid gap-6 lg:grid-cols-[220px_1fr]">
        <div className="hidden h-96 animate-pulse rounded bg-neutral-100 lg:block" />
        <ProductGrid className="lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => (
            <li key={i}>
              <ProductCardSkeleton />
            </li>
          ))}
        </ProductGrid>
      </div>
    </div>
  );
}
