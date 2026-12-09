import { Suspense } from 'react';
import type { Metadata } from 'next';
import { Room } from '@/features/room';
import { pageSeoForPath } from '@/shared/constants/seo';
import { metadataFor } from '@/shared/utils/seoMetadata';

export const metadata: Metadata = metadataFor(pageSeoForPath('/r/room'));

export default function RoomPage() {
  return (
    <Suspense>
      <Room />
    </Suspense>
  );
}
