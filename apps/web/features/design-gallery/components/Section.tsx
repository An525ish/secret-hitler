import type { ReactNode } from 'react';

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="font-display text-2xl font-bold tracking-wide text-brass uppercase">
        {title}
      </h2>
      {children}
    </section>
  );
}
