import { Suspense } from 'react';
import type { Metadata } from 'next';
import { Room } from '@/features/room';

export const metadata: Metadata = { title: 'Room', robots: { index: false } };

export default function RoomPage() {
  return (
    <Suspense>
      <Room />
    </Suspense>
  );
}
