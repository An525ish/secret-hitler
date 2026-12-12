'use client';

import Link from 'next/link';
import { Button, ErrorScreen, HOME_LINK } from '@/shared/components/ui';
import './globals.css';

/** Replaces the root layout when it crashes, so it brings its own document and styles. */
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en" className="antialiased">
      <body>
        <title>Something broke · Secret Hitler</title>
        <ErrorScreen
          kicker="Error"
          title="Something broke"
          body="Try again. Your seat is saved, so you can rejoin the room."
        >
          <Button size="lg" onClick={() => retry()}>
            Try again
          </Button>
          <Link href="/" className={HOME_LINK}>
            Back to start
          </Link>
        </ErrorScreen>
      </body>
    </html>
  );
}
