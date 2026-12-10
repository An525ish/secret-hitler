'use client';

import { useState } from 'react';
import Link from 'next/link';
import { BookOpen, ChevronRight, ExternalLink, Flag, Share2 } from 'lucide-react';
import { CLIENT_EVENTS } from '@secret-hitler/core';
import { InsigniaSvg } from '@/shared/components/art';
import { BUTTON_BASE, BUTTON_VARIANTS, Button, Dialog, HoldButton } from '@/shared/components/ui';
import { useIntent } from '@/shared/hooks/useIntent';
import { toast } from '@/shared/lib/toast';
import { cn } from '@/shared/utils/cn';
import { shareRoom } from '@/shared/utils/shareRoom';
import { SoundToggle } from '@/features/identity';
import { HOLD_MS } from '../../utils/primary';

type Props = {
  code: string;
  /** The host, before game over. Game over has "Back to lobby" in the caption instead. */
  canEnd: boolean;
};

/** 44 px round icon button. Callers add the text color. */
export const ICON_BUTTON =
  'grid size-11 shrink-0 place-items-center rounded-pill transition-[scale] duration-150 hover:bg-ink-800 active:scale-97';

const SHEET =
  'menu-sheet record-sheet overflow-hidden flex-col open:flex backdrop:[backdrop-filter:none]';

/** A lacquer well holding a group of rows, or the room code. */
const WELL = 'rounded-card border border-brass/20 bg-ink-950/55';

/** One row in the menu's list: an icon, its label, and what it leads to on the right. */
const ROW =
  'flex min-h-12 w-full items-center gap-3 px-3.5 text-left font-medium transition-[scale] duration-150 hover:bg-ink-800/70 active:scale-[0.985] focus-visible:outline-2 focus-visible:-outline-offset-2';

async function invite(code: string) {
  const outcome = await shareRoom(code);
  if (outcome === 'copied') toast('Link copied. Send it to your friends.');
  if (outcome === 'failed') toast(`Share the code ${code} instead.`, 'error');
}

/**
 * The menu medallion, top-right over the floor, and its sheet: the room code on a brass plaque
 * with Invite beside it, sound, the rules, and the host's End game behind a grave hold. A bottom
 * sheet on phones; from 40rem it drops from the button.
 */
export function GameMenu({ code, canEnd }: Props) {
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const { send, pending } = useIntent();
  const ending = confirming && canEnd;

  // The view resets on opening, so a closing sheet keeps the one it is leaving with.
  const show = () => {
    setConfirming(false);
    setOpen(true);
  };
  const close = () => setOpen(false);

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label="Menu"
        onClick={show}
        className="size-11 hud-medal @[40rem]:size-12"
      >
        <InsigniaSvg name="menu" />
      </button>
      <Dialog
        bare
        open={open}
        onClose={close}
        title={ending ? 'End the game?' : 'Menu'}
        {...(ending ? { description: 'Everyone goes back to the lobby. This game is lost.' } : {})}
        className={SHEET}
      >
        <p aria-hidden className="shrink-0 tray-title">
          <span>{ending ? 'End the game?' : 'Menu'}</span>
        </p>
        <div className="flex min-h-0 flex-col gap-3 overflow-y-auto px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]">
          {ending ? (
            <>
              <p aria-hidden className="px-2 pb-1 text-center text-paper-muted">
                Everyone goes back to the lobby. This game is lost.
              </p>
              <HoldButton
                variant="danger"
                durationMs={HOLD_MS.grave}
                disabled={pending}
                onConfirm={() => send(CLIENT_EVENTS.gameEnd, {}, close)}
              >
                End game
              </HoldButton>
              {/* The button that opened this view is gone, so focus lands on the safe choice. */}
              <Button variant="ghost" autoFocus onClick={close}>
                Keep playing
              </Button>
            </>
          ) : (
            <>
              <div className={cn(WELL, 'flex items-center gap-3 p-3')}>
                <p className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
                  <span className="font-display text-[0.6875rem] font-bold tracking-[0.18em] text-paper-muted uppercase">
                    Room code
                  </span>
                  <span className="brass-plaque text-2xl">{code}</span>
                </p>
                <button
                  type="button"
                  aria-label="Invite players"
                  onClick={() => void invite(code)}
                  className={cn(
                    BUTTON_BASE,
                    BUTTON_VARIANTS.secondary,
                    'min-h-11 shrink-0 self-end px-4 text-base',
                  )}
                >
                  <Share2 aria-hidden className="size-4.5" />
                  Invite
                </button>
              </div>
              <div className={cn(WELL, 'flex flex-col divide-y divide-brass/10 overflow-hidden')}>
                <SoundToggle row className={ROW} />
                <Link href="/how-to-play" target="_blank" className={ROW}>
                  <BookOpen aria-hidden className="size-5 shrink-0 text-brass" />
                  <span className="flex-1">How to play</span>
                  <span className="sr-only"> (opens a new tab)</span>
                  <ExternalLink aria-hidden className="size-4 text-paper-muted" />
                </Link>
                {canEnd && (
                  <button
                    type="button"
                    onClick={() => setConfirming(true)}
                    className={cn(ROW, 'text-fascist')}
                  >
                    <Flag aria-hidden className="size-5 shrink-0" />
                    <span className="flex-1">End game</span>
                    <ChevronRight aria-hidden className="size-4 text-paper-muted" />
                  </button>
                )}
              </div>
              <Button variant="secondary" onClick={close}>
                Back to the game
              </Button>
            </>
          )}
        </div>
      </Dialog>
    </>
  );
}
