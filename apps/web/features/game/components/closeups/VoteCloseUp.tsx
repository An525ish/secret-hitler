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
 * Your ballot: Ja! and Nein as a radiogroup, under a line naming the government you vote on when
 * `named`. Tap (or press) one to pick it, then hold the caption's "Vote Ja!" or swipe the ballot
 * up to cast it. Arrow keys move and pick, Enter or Space picks. Once the server takes the vote,
 * the ballot flies out.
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
    if (vote === chosen) return cast ? 'cast' : 'chosen';
    return chosen ? 'other' : 'idle';
  };

  return (
    <div
      style={{ '--named': named ? '1.5rem' : '0rem' } as CSSProperties}
      className="@container flex w-full flex-col items-center gap-2"
    >
      {named && (
        <p className="max-w-full truncate text-center text-xs/4 text-paper-muted">
          <span className="font-semibold text-paper">{president}</span> as President,{' '}
          <span className="font-semibold text-paper">{nominee}</span> as Chancellor
        </p>
      )}
      {/*
        Two slips across the row, at most 20rem together. Each is as tall as the tray's room
        leaves under the line (`--named`, with its gap) and over the chosen one's rise (the 8%
        on top), never taller than 1.3× its width, never under a 44px target.
      */}
      <div
        role="radiogroup"
        aria-label={`Vote on ${president} and ${nominee}`}
        inert={cast !== null}
        className="grid w-full max-w-[20rem] grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-3 pt-[calc(var(--ballot-h)*0.08)] [--ballot-h:clamp(2.75rem,min((var(--room)_-_var(--named))/1.08,(min(100cqw,20rem)_-_0.75rem)/2*1.3),12rem)]"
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
