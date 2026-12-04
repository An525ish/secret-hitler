import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { UiGallery } from '@/features/design-gallery';

export const metadata: Metadata = { title: 'Components', robots: { index: false } };

export default function UiGalleryPage() {
  if (process.env.NODE_ENV === 'production') notFound();
  return <UiGallery />;
}
