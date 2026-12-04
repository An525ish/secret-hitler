import type { ReactNode } from 'react';

type Props = {
  title: string;
  body?: string;
  children?: ReactNode;
  busy?: boolean;
};

/** Full-screen state for connecting, join errors and closed rooms. */
export function RoomMessage({ title, body, children, busy = false }: Props) {
  return (
    <main
      id="main"
      aria-busy={busy || undefined}
      className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 px-6 pt-safe pb-safe"
    >
      <h1 className="font-display text-4xl font-black tracking-tight uppercase">{title}</h1>
      {body && <p className="text-paper-muted">{body}</p>}
      {children && <div className="mt-4 flex flex-col gap-3">{children}</div>}
    </main>
  );
}
