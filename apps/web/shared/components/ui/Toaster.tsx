'use client';

import { X } from 'lucide-react';
import { useToasts } from '../../lib/toast';
import { cn } from '../../utils/cn';

export function Toaster() {
  const items = useToasts((s) => s.items);
  const dismiss = useToasts((s) => s.dismiss);

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-0 z-50 mx-auto flex max-w-md flex-col gap-2 px-4 pt-safe"
    >
      {items.map((t) => (
        <div
          key={t.id}
          role={t.tone === 'error' ? 'alert' : 'status'}
          className={cn(
            'surface-paper pointer-events-auto flex items-center gap-2 py-1 pr-1 pl-4 font-typewriter text-ink-950 starting:-translate-y-2 starting:opacity-0 transition-[opacity,translate] duration-200',
            t.tone === 'error' && 'border-l-4 border-fascist-deep',
          )}
        >
          <p className="flex-1 text-sm">{t.message}</p>
          <button
            type="button"
            aria-label="Dismiss"
            onClick={() => dismiss(t.id)}
            className="grid size-11 shrink-0 place-items-center rounded-pill hover:bg-ink-950/10"
          >
            <X aria-hidden className="size-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
