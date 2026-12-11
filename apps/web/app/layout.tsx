import type { Metadata, Viewport } from 'next';
import { Big_Shoulders, Geist, Special_Elite } from 'next/font/google';
import { InputModality, Toaster } from '@/shared/components/ui';
import { DEFAULT_PAGE_SEO, SITE_NAME, buildTitle } from '@/shared/constants/seo';
import { metadataFor } from '@/shared/utils/seoMetadata';
import './globals.css';

const geist = Geist({ variable: '--font-geist', subsets: ['latin'] });
// Next ships no metrics for Big Shoulders, so no size-adjusted fallback; Geist covers the swap.
const bigShoulders = Big_Shoulders({
  variable: '--font-big-shoulders',
  subsets: ['latin'],
  adjustFontFallback: false,
});

// Typewriter face for the telegram log and the game-over front page only.
const typewriter = Special_Elite({
  variable: '--font-special-elite',
  weight: '400',
  subsets: ['latin'],
});

const base = metadataFor(DEFAULT_PAGE_SEO);

export const metadata: Metadata = {
  ...base,
  title: {
    default: buildTitle(DEFAULT_PAGE_SEO.title),
    template: `%s · ${SITE_NAME}`,
  },
};

export const viewport: Viewport = {
  themeColor: '#05070c',
  colorScheme: 'dark',
  viewportFit: 'cover',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="en"
      className={`${geist.variable} ${bigShoulders.variable} ${typewriter.variable} antialiased`}
    >
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-pill focus:bg-brass focus:px-4 focus:py-2 focus:text-ink-950"
        >
          Skip to content
        </a>
        {children}
        <Toaster />
        <InputModality />
      </body>
    </html>
  );
}
