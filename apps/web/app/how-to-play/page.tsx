import type { Metadata } from 'next';
import Link from 'next/link';
import { HowToPlay } from '@/features/tutorial';
import { JsonLd } from '@/shared/components/seo/JsonLd';
import { breadcrumbJsonLd, pageSeoForPath } from '@/shared/constants/seo';
import { metadataFor } from '@/shared/utils/seoMetadata';

const page = pageSeoForPath('/how-to-play');

export const metadata: Metadata = metadataFor(page);

export default function HowToPlayPage() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col gap-8 px-6 pt-safe pb-safe">
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: 'Home', path: '/' },
            { name: 'How to play', path: '/how-to-play' },
          ]),
        ]}
      />
      <header className="flex flex-col gap-4 pt-8">
        <Link href="/" className="text-sm text-paper-muted underline underline-offset-2">
          Back to start
        </Link>
        <h1 className="font-display text-5xl leading-none font-black tracking-tight uppercase">
          How to play
        </h1>
      </header>
      <main id="main" className="pb-12">
        <HowToPlay />
      </main>
    </div>
  );
}
