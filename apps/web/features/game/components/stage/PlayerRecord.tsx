'use client';

import { useEffect, useState } from 'react';
import { Gavel, Landmark } from 'lucide-react';
import type { LobbySeat, PlayerId, PlayerView } from '@secret-hitler/core';
import type { Glyph } from '@/shared/components/art';
import { Badge, Button, Dialog } from '@/shared/components/ui';
import { POWER_META, ROLE_META } from '@/shared/constants/game';
import { cn } from '@/shared/utils/cn';
import {
  playerRecord,
  recordLines,
  type RecordMark,
  type RecordStatus,
} from '../../utils/playerRecord';
import { nameOf } from '../../utils/view';
import { Portrait } from '../closeups/Portrait';

type Props = {
  game: PlayerView;
  playerId: PlayerId;
  /** The room's seats, for the portrait and the away mark. */
  roster: readonly LobbySeat[];
  onClose: () => void;
};

type Pill = Exclude<RecordStatus, 'termLimited'>;

const PILLS: Record<Pill, { label: string; icon: Glyph; tone: string }> = {
  president: { label: 'President', icon: Landmark, tone: 'border-paper-muted text-paper' },
  chancellor: { label: 'Chancellor', icon: Gavel, tone: 'border-paper-muted text-paper' },
  nominee: { label: 'Nominee', icon: Gavel, tone: 'border-ink-600 text-paper-muted' },
  executed: {
    label: 'Executed',
    icon: POWER_META.execution.icon,
    tone: 'border-ink-600 text-paper-muted',
  },
};

/** Centred up to 24rem; under 40rem a bottom sheet like the close-up tray. */
const SHEET = cn(
  'text-center open:flex open:flex-col backdrop:[backdrop-filter:none] sm:w-[min(100%-2rem,24rem)]',
  'max-sm:mb-0 max-sm:max-h-[85dvh] max-sm:w-full max-sm:max-w-full max-sm:rounded-b-none',
  'max-sm:border-x-0 max-sm:border-b-0 max-sm:px-4 max-sm:pt-3 max-sm:pb-safe',
  '[&>div]:mt-3 [&>div]:flex [&>div]:min-h-0 [&>div]:flex-col [&>h2]:truncate',
);

function StatusBadge({ status }: { status: RecordStatus }) {
  if (status === 'termLimited') return <Badge kind="termLimited" />;
  const { label, icon: Icon, tone } = PILLS[status];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-pill border px-2 py-0.5 text-badge font-semibold whitespace-nowrap',
        tone,
      )}
    >
      <Icon className="size-3.5 shrink-0 [stroke-width:2.5]" />
      {label}
    </span>
  );
}

const MARKS: Record<NonNullable<RecordMark>, { icon: Glyph; tone: string }> = {
  liberal: { icon: ROLE_META.liberal.icon, tone: 'text-liberal' },
  fascist: { icon: ROLE_META.fascist.icon, tone: 'text-fascist' },
  investigate: { icon: POWER_META.investigate.icon, tone: 'text-paper-muted' },
  peek: { icon: POWER_META.peek.icon, tone: 'text-paper-muted' },
  specialElection: { icon: POWER_META.specialElection.icon, tone: 'text-paper-muted' },
  execution: { icon: POWER_META.execution.icon, tone: 'text-paper-muted' },
};

/** The policy's dove or lizard, or the power's icon, beside a line. The text says it too. */
function Mark({ mark }: { mark: RecordMark }) {
  if (!mark) return <span aria-hidden className="size-4 shrink-0" />;
  const { icon: Icon, tone } = MARKS[mark];
  return (
    <span aria-hidden className="mt-0.5 flex size-4 shrink-0">
      <Icon className={cn('size-4', tone)} />
    </span>
  );
}

/**
 * A player's public record: who they are now, then what they did each round, newest first.
 * Opens on mount; Escape, the backdrop and Close all end it.
 */
export function PlayerRecord({ game, playerId, roster, onClose }: Props) {
  const [open, setOpen] = useState(true);
  // Close the native dialog first so it hands focus back, then let the parent unmount it.
  useEffect(() => {
    if (!open) onClose();
  }, [open, onClose]);

  const name = nameOf(game, playerId);
  const seat = roster.find((s) => s.id === playerId);
  const record = playerRecord(game, playerId);
  const groups = recordLines(game, record);
  const dead = record.status.includes('executed');
  const away = seat?.connected === false;
  const close = () => setOpen(false);

  return (
    <Dialog
      open={open}
      onClose={close}
      title={name}
      description="Public record"
      className={SHEET}
      art={
        <span className="mb-2 block">
          <span
            aria-hidden
            className="mx-auto mb-3 block h-1 w-10 rounded-pill bg-ink-600 sm:hidden"
          />
          <Portrait
            avatar={seat?.avatar ?? 0}
            className={cn('mx-auto w-12 sm:w-16', dead && 'opacity-40')}
          />
        </span>
      }
    >
      {(record.status.length > 0 || record.role || away) && (
        <ul aria-label="Status" className="flex shrink-0 flex-wrap justify-center gap-1.5">
          {record.status.map((s) => (
            <li key={s}>
              <StatusBadge status={s} />
            </li>
          ))}
          {record.role && (
            <li>
              <Badge kind={record.role} />
            </li>
          )}
          {away && (
            <li>
              <Badge kind="away" />
            </li>
          )}
        </ul>
      )}
      {groups.length === 0 ? (
        <p className="py-6 text-paper-muted">No moves yet.</p>
      ) : (
        <section
          aria-label={`${name}'s record`}
          tabIndex={0}
          className="mt-3 min-h-0 overflow-y-auto overscroll-contain rounded-card border border-ink-700 bg-ink-950/60 text-left"
        >
          <ol className="divide-y divide-ink-800">
            {groups.map((group) => (
              <li key={group.key} className="px-3 py-2.5">
                <h3 className="font-headline text-xs tracking-[0.2em] text-paper-muted uppercase">
                  {group.title}
                </h3>
                <ul className="mt-1.5 flex flex-col gap-1.5">
                  {group.lines.map((line) => (
                    <li key={line.key} className="flex gap-2 text-sm/5 text-paper">
                      <Mark mark={line.mark} />
                      <span className="min-w-0 wrap-break-word">{line.text}</span>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </section>
      )}
      <Button variant="secondary" onClick={close} className="mt-4 w-full shrink-0">
        Close
      </Button>
    </Dialog>
  );
}
