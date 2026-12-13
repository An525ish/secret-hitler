import type { Metadata } from 'next';
import Link from 'next/link';
import { SuspectMark } from '@/shared/components/art/SuspectMark';
import { BUTTON_BASE, BUTTON_SIZES, BUTTON_VARIANTS } from '@/shared/components/ui/Button';
import { LostHand } from '@/shared/components/ui/LostHand';
import { cn } from '@/shared/utils/cn';

export const metadata: Metadata = {
  title: 'Page not found',
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <div className="overflow-clip">
      <div className="mx-auto flex min-h-dvh max-w-2xl flex-col px-6 pt-safe pb-safe lg:grid lg:h-dvh lg:max-w-[100rem] lg:grid-rows-[auto_minmax(0,1fr)] lg:px-10 lg:pb-0">
        <header className="flex items-center justify-between pb-2 lg:pt-6">
          <SuspectMark className="size-10" />
          <Link
            href="/how-to-play"
            className="flex min-h-11 items-center text-sm font-medium text-paper-muted underline-offset-4 hover:text-paper hover:underline"
          >
            How to play
          </Link>
        </header>

        <main id="main" className="flex flex-1 items-center py-12 sm:py-16 lg:min-h-0 lg:py-0">
          <LostHand
            heading={
              <>
                <p className="flex w-full max-w-xs items-center gap-3 font-display text-xs font-bold tracking-[0.4em] text-brass uppercase lg:max-w-sm">
                  <span
                    aria-hidden
                    className="h-px flex-1 bg-linear-to-r from-transparent to-brass/80 lg:hidden"
                  />
                  Error 404
                  <span
                    aria-hidden
                    className="h-px flex-1 bg-linear-to-l from-transparent to-brass/80 lg:bg-linear-to-r lg:from-brass/80 lg:to-transparent"
                  />
                </p>
                <h1 className="font-display text-6xl leading-[0.9] font-black tracking-tight text-balance uppercase sm:text-7xl lg:text-[clamp(5.5rem,min(7.5vw,13dvh),9rem)]">
                  Page not <span className="foil">found</span>
                </h1>
              </>
            }
            actions={
              <div className="flex w-full max-w-xs flex-col items-center gap-4 pt-2 lg:items-start">
                <Link
                  href="/"
                  className={cn(BUTTON_BASE, BUTTON_VARIANTS.primary, BUTTON_SIZES.lg, 'w-full')}
                >
                  Back to start
                </Link>
                <p className="text-sm text-paper-muted">Room links look like /r/ABCD.</p>
              </div>
            }
          />
        </main>
      </div>
    </div>
  );
}
