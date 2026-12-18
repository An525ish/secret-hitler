import type { Metadata } from 'next';
import { AdminPanel } from '@/features/admin';

export const metadata: Metadata = {
  title: 'Admin',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

export default function AdminPage() {
  return <AdminPanel />;
}
