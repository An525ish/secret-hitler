import { Suspense } from 'react';
import type { Metadata } from 'next';
import { Table } from '@/features/table';

export const metadata: Metadata = { title: 'Table', robots: { index: false } };

async function TableFromParams({ params }: { params: PageProps<'/table/[code]'>['params'] }) {
  const { code } = await params;
  return <Table code={code.toUpperCase()} />;
}

export default function TablePage({ params }: PageProps<'/table/[code]'>) {
  return (
    <Suspense>
      <TableFromParams params={params} />
    </Suspense>
  );
}
