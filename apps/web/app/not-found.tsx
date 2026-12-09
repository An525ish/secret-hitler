import type { Metadata } from 'next';
import Link from 'next/link';
import { ErrorScreen, HOME_LINK } from '@/shared/components/ui';

export const metadata: Metadata = {
  title: 'Page not found',
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <ErrorScreen
      title="Nothing here"
      body="Check the link. Room links look like /r/ABCD. Or start a new room."
    >
      <Link href="/" className={HOME_LINK}>
        Back to start
      </Link>
    </ErrorScreen>
  );
}
