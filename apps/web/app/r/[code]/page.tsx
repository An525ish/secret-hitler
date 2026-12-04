import { Suspense } from 'react';
import type { Metadata } from 'next';
import { Room } from '@/features/room';

export const metadata: Metadata = { title: 'Room', robots: { index: false } };

async function RoomFromParams({ params }: { params: PageProps<'/r/[code]'>['params'] }) {
  const { code } = await params;
  return <Room code={code.toUpperCase()} />;
}

export default function RoomPage({ params }: PageProps<'/r/[code]'>) {
  return (
    <Suspense>
      <RoomFromParams params={params} />
    </Suspense>
  );
}
