import type { Metadata, Viewport } from 'next';
import { Big_Shoulders, Bodoni_Moda, Geist, Special_Elite } from 'next/font/google';
import { Toaster } from '@/shared/components/ui';
import './globals.css';

const geist = Geist({ variable: '--font-geist', subsets: ['latin'] });
// Next ships no metrics for Big Shoulders, so no size-adjusted fallback; Geist covers the swap.
const bigShoulders = Big_Shoulders({
  variable: '--font-big-shoulders',
  subsets: ['latin'],
  adjustFontFallback: false,
});

// The `opsz` axis gives large headlines Bodoni's high-contrast display cut.
const bodoni = Bodoni_Moda({
  variable: '--font-bodoni-moda',
  subsets: ['latin'],
  style: ['normal', 'italic'],
  axes: ['opsz'],
});

// Typewriter face for the telegram log and the game-over front page only.
const typewriter = Special_Elite({
  variable: '--font-special-elite',
  weight: '400',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: { default: 'Secret Hitler', template: '%s · Secret Hitler' },
  description:
    'Play Secret Hitler with 5 to 10 friends in your browser. Share a code, get a secret role, and find Hitler before it is too late.',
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
      className={`${geist.variable} ${bigShoulders.variable} ${bodoni.variable} ${typewriter.variable} antialiased`}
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
      </body>
    </html>
  );
}
