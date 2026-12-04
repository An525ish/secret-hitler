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
            'pointer-events-auto flex items-center gap-2 rounded-card border py-1 pr-1 pl-4 shadow-card starting:-translate-y-2 starting:opacity-0 transition-[opacity,translate] duration-200',
            t.tone === 'error'
              ? 'border-fascist bg-fascist-deep text-paper'
              : 'border-ink-600 bg-ink-800 text-paper',
          )}
        >
          <p className="flex-1 text-sm">{t.message}</p>
          <button
            type="button"
            aria-label="Dismiss"
            onClick={() => dismiss(t.id)}
            className="grid size-11 shrink-0 place-items-center rounded-pill hover:bg-ink-700"
          >
            <X aria-hidden className="size-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
