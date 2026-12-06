'use client';

import { useState } from 'react';
import Link from 'next/link';
import { BookOpen, Flag, Menu, Share2 } from 'lucide-react';
import { CLIENT_EVENTS } from '@secret-hitler/core';
import {
  BUTTON_BASE,
  BUTTON_SIZES,
  BUTTON_VARIANTS,
  Button,
  Dialog,
  HoldButton,
} from '@/shared/components/ui';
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

async function invite(code: string) {
  const outcome = await shareRoom(code);
  if (outcome === 'copied') toast('Link copied. Send it to your friends.');
  if (outcome === 'failed') toast(`Share the code ${code} instead.`, 'error');
}

/**
 * The menu button, top-right over the floor, and its dialog: the room code and invite, sound,
 * the rules, and the host's End game.
 */
export function GameMenu({ code, canEnd }: Props) {
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const { send, pending } = useIntent();
  const ending = confirming && canEnd;

  const close = () => {
    setOpen(false);
    setConfirming(false);
  };

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label="Menu"
        onClick={() => setOpen(true)}
        className="grid size-11 shrink-0 place-items-center text-paper hud-pill transition-[scale] duration-150 active:scale-97 @[40rem]:size-12"
      >
        <Menu aria-hidden className="size-5" />
      </button>
      <Dialog
        open={open}
        onClose={close}
        title={ending ? 'End the game?' : 'Menu'}
        description={ending ? 'Everyone goes back to the lobby. This game is lost.' : undefined}
      >
        {ending ? (
          <div className="flex flex-col gap-3">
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
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <p className="flex items-baseline justify-between gap-3">
              <span className="text-paper-muted">Room</span>
              <span className="font-display text-3xl font-bold tracking-[0.3em] text-brass">
                {code}
              </span>
            </p>
            <Button
              variant="secondary"
              icon={<Share2 aria-hidden className="size-5" />}
              onClick={() => void invite(code)}
            >
              Invite players
            </Button>
            <div className="flex items-center justify-between gap-3 border-y border-ink-700 py-1">
              <span aria-hidden className="text-paper-muted">
                Sound
              </span>
              <SoundToggle />
            </div>
            <Link
              href="/how-to-play"
              target="_blank"
              className={cn(BUTTON_BASE, BUTTON_VARIANTS.ghost, BUTTON_SIZES.md)}
            >
              <BookOpen aria-hidden className="size-5" />
              How to play
              <span className="sr-only"> (opens a new tab)</span>
            </Link>
            {canEnd && (
              <Button
                variant="ghost"
                icon={<Flag aria-hidden className="size-5" />}
                onClick={() => setConfirming(true)}
              >
                End game
              </Button>
            )}
            <Button variant="secondary" onClick={close}>
              Back to the game
            </Button>
          </div>
        )}
      </Dialog>
    </>
  );
}
