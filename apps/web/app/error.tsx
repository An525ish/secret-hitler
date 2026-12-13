'use client';

import Link from 'next/link';
import { Button, ErrorScreen, HOME_LINK } from '@/shared/components/ui';

/** Seat tokens live in localStorage, so a crash never costs anyone their seat. */
export default function Error({ retry }: { error: unknown; retry: () => void }) {
  return (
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
  );
}
