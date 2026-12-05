'use client';

import { useEffect, useState } from 'react';
import type { PlayerId, PlayerView, Vote } from '@secret-hitler/core';
import { useReducedMotion } from '@/shared/hooks/useReducedMotion';
import type { TurnPick } from '../utils/primary';
import { targetIds, turnActions } from '../utils/view';

/** How long the cast ballot flies out before the vote tray closes. */
const FLY_OUT_MS = 250;

type Picking = {
  targets: PlayerId[];
  selected: PlayerId | null;
  kind: 'pick' | 'execution';
  onPick: (id: PlayerId) => void;
};

/** A ballot the server took, still flying out. `key` is the turn its tray was opened in. */
type Cast = { key: string; vote: Vote };

/**
 * This turn's local pick. It belongs to the `turnKey` it was made in, so a new turn drops it
 * without an effect. `selected` is the pick only while it is a legal seat target, and `picking`
 * drives the stage's seats (tap a seat to pick it, tap it again to clear). `choose` sets a
 * ballot or card pick from a close-up.
 *
 * When the view stops offering a vote while a ballot is picked, the server took that ballot:
 * the pick turns into `cast` for the fly-out, so `Game` keeps the vote tray open that long.
 * Under reduced motion there is no fly-out and the tray just closes.
 */
export function useTurnPick(
  game: PlayerView,
  turnKey: string,
): {
  pick: TurnPick;
  selected: PlayerId | null;
  picking: Picking | null;
  cast: Cast | null;
  choose: (next: TurnPick) => void;
  clear: () => void;
} {
  const [state, setState] = useState<{ key: string; pick: TurnPick }>({ key: '', pick: null });
  const [cast, setCast] = useState<Cast | null>(null);
  const reducedMotion = useReducedMotion();
  const actions = turnActions(game);

  const ballot = state.pick === 'ja' || state.pick === 'nein' ? state.pick : null;
  if (ballot && !actions.some((a) => a.type === 'vote')) {
    setState({ key: turnKey, pick: null });
    if (!reducedMotion) setCast({ key: state.key, vote: ballot });
  }

  useEffect(() => {
    if (!cast) return;
    const timer = setTimeout(() => setCast(null), FLY_OUT_MS);
    return () => clearTimeout(timer);
  }, [cast]);

  const pick = state.key === turnKey ? state.pick : null;
  const targets = targetIds(actions);
  const selected = targets.find((id) => id === pick) ?? null;
  const choose = (next: TurnPick) => setState({ key: turnKey, pick: next });

  const picking: Picking | null =
    targets.length === 0
      ? null
      : {
          targets,
          selected,
          kind: game.phase === 'executive' && game.power === 'execution' ? 'execution' : 'pick',
          onPick: (id) => choose(id === selected ? null : id),
        };

  return { pick, selected, picking, cast, choose, clear: () => choose(null) };
}
