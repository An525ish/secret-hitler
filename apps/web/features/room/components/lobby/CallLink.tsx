'use client';

import { Pencil, Plus, Video } from 'lucide-react';
import { BUTTON_BASE, BUTTON_VARIANTS } from '@/shared/components/ui';
import { cn } from '@/shared/utils/cn';

type Props = {
  url: string | null;
  isHost: boolean;
  onEdit: () => void;
  /** Placement only: the lobby sets the width and alignment on desktop. */
  className?: string;
};

const KICKER = 'font-display text-xs font-semibold tracking-[0.24em] text-brass uppercase';
const MEDAL =
  'grid size-11 shrink-0 place-items-center rounded-pill border-2 border-brass/60 bg-ink-950 text-brass';

/**
 * The table's call, under the invite. A lacquer slip once the host has added one: everyone gets
 * Join, the host also gets Edit. Before that only the host sees a dashed "Add a call" slip.
 */
export function CallLink({ url, isHost, onEdit, className }: Props) {
  if (!url && !isHost) return null;

  if (!url) {
    return (
      <div className={className}>
        <button
          type="button"
          onClick={onEdit}
          className="flex w-full cursor-pointer items-center gap-3 rounded-card border border-dashed border-brass/40 px-3 py-2.5 text-left transition-colors duration-150 hover:border-brass hover:bg-ink-900/60 active:scale-[0.99]"
        >
          <span aria-hidden className={cn(MEDAL, 'border-dashed border-brass/50')}>
            <Plus className="size-5" />
          </span>
          <span className="flex min-w-0 flex-col">
            <span className={KICKER}>Add a call</span>
            <span className="truncate text-sm text-paper-muted">Talk over Meet while you play</span>
          </span>
        </button>
      </div>
    );
  }

  return (
    <div className={className}>
      <div className="flex items-center gap-3 deco-frame px-4 py-3 [--notch:0.625rem]">
        <span aria-hidden className={MEDAL}>
          <Video className="size-5" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className={KICKER}>Table call</span>
          <span className="truncate text-sm text-paper-muted">Google Meet</span>
        </span>
        {isHost && (
          <button
            type="button"
            aria-label="Change call link"
            onClick={onEdit}
            className="grid size-10 shrink-0 cursor-pointer place-items-center rounded-pill text-paper-muted transition-colors duration-150 hover:text-brass"
          >
            <Pencil aria-hidden className="size-5" />
          </button>
        )}
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Join the call"
          className={cn(BUTTON_BASE, BUTTON_VARIANTS.primary, 'min-h-9 shrink-0 px-3.5 text-sm')}
        >
          Join
        </a>
      </div>
    </div>
  );
}
