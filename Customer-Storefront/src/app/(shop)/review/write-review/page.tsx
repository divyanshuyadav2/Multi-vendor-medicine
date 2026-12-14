import { Suspense } from 'react';
import type { Metadata } from 'next';
import { WriteReviewView } from '@/features/review/views/write-review-view';

export const metadata: Metadata = { title: 'Write a Review', robots: { index: false } };

/** /review/write-review?product_id= (signed-in only, see proxy). */
export default function WriteReviewPage() {
  return (
    <Suspense>
      <WriteReviewView />
    </Suspense>
  );
}
