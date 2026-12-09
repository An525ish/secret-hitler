'use client';

import { useRef, type CSSProperties } from 'react';
import type { PlayerView, Vote } from '@secret-hitler/core';
import { haptic } from '@/shared/utils/haptics';
import { useGameActions } from '../../hooks/useGameActions';
import type { TurnPick } from '../../utils/primary';
import { nameOf } from '../../utils/view';
import { Ballot, type BallotLook } from './Ballot';

type Props = {
  game: PlayerView;
  pick: TurnPick;
  /** The ballot the server took. It flies out, then the tray closes. */
  cast: Vote | null;
  onChoose: (next: TurnPick) => void;
  /** Names the government over the ballots. Phones leave that to the turn banner. */
  named?: boolean;
};

const BALLOTS: readonly Vote[] = ['ja', 'nein'];
const OTHER: Record<Vote, Vote> = { ja: 'nein', nein: 'ja' };

/**
 * Your ballot: Ja! and Nein lying on the tray as a radiogroup, under a line naming the government
 * you vote on when `named`. Tap (or press) one to raise it, tap the other to swap, then hold the
 * caption's "Vote Ja!" or swipe the ballot up to cast it. Arrow keys move and pick, Enter or
 * Space picks. Once the server takes the vote, the ballot flies out.
 */
export function VoteCloseUp({ game, pick, cast, onChoose, named = true }: Props) {
  const { act, pending } = useGameActions();
  const buttons = useRef<Partial<Record<Vote, HTMLButtonElement | null>>>({});
  const chosen = cast ?? BALLOTS.find((b) => b === pick) ?? null;
  const president = nameOf(game, game.presidentId);
  const nominee = nameOf(game, game.chancellorId);

  const choose = (vote: Vote) => {
    if (vote !== chosen) haptic('tap');
    onChoose(vote);
  };

  const castBallot = (vote: Vote) => {
    if (pending) return;
    onChoose(vote);
    act({ type: 'vote', vote }, () => haptic('confirm'));
  };

  const lookOf = (vote: Vote): BallotLook => {
    if (vote === chosen) return cast ? 'cast' : 'raised';
    return chosen ? 'other' : 'idle';
  };

  return (
    <div
      style={{ '--named': named ? '1.75rem' : '0rem' } as CSSProperties}
      className="@container flex w-full flex-col items-center gap-3"
    >
      {named && (
        <p className="max-w-full truncate text-center text-xs/4 text-paper-muted">
          <span className="font-semibold text-paper">{president}</span> as President,{' '}
          <span className="font-semibold text-paper">{nominee}</span> as Chancellor
        </p>
      )}
      {/*
        Two 5:7 cards side by side, as wide as the row allows and never under 44px. Raised, a
        ballot tilts up into 88% of its height (`--span`, `BALLOT_SPAN` in `camera.ts`), so the
        row tucks the rest and the line stays clear; flat under reduced motion, it needs its
        height and its 3% growth.
      */}
      <div
        role="radiogroup"
        aria-label={`Vote on ${president} and ${nominee}`}
        inert={cast !== null}
        className="flex justify-center gap-6 [--span:0.88] motion-reduce:[--span:1.04] mt-[calc(var(--ballot-h)*(var(--span)_-_1))] [--ballot-h:clamp(2.75rem,min((var(--room)_-_var(--named))/var(--span),(100cqw_-_1.5rem)/2*7/5),12rem)] [--ballot-w:calc(var(--ballot-h)*5/7)]"
      >
        {BALLOTS.map((vote) => (
          <Ballot
            key={vote}
            vote={vote}
            look={lookOf(vote)}
            focusable={(chosen ?? 'ja') === vote}
            onChoose={() => choose(vote)}
            onCast={() => castBallot(vote)}
            onArrow={() => {
              choose(OTHER[vote]);
              buttons.current[OTHER[vote]]?.focus();
            }}
            buttonRef={(el) => {
              buttons.current[vote] = el;
            }}
          />
        ))}
      </div>
    </div>
  );
}
