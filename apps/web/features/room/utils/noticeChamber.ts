import { MAX_PLAYERS, type RoomClosedReason, type RoomView } from '@secret-hitler/core';
import type { Occupant } from '@/shared/components/art';
import type { RequestErrorCode } from '@/shared/lib/socket';
import { benchCast } from './benchCast.ts';
import { lobbyBenches } from './lobbyBenches.ts';

/** Why the room shows a notice instead of the lobby. */
export type Notice =
  | { kind: 'connecting' }
  | { kind: 'closed'; reason: RoomClosedReason }
  | { kind: 'refused'; error: RequestErrorCode };

/** The chamber behind a notice, as `Chamber` takes it. */
export type NoticeChamber = {
  benches: (Occupant | null)[];
  seat: { avatar: number | null; name: string };
  lit: boolean;
};

const BENCHES = MAX_PLAYERS - 1;
const EMPTY: readonly null[] = Array.from({ length: BENCHES }, () => null);

/**
 * One detail per notice: a room that's gone stands empty, a full room has every bench taken,
 * a kicked player's desk is empty while the others stay, and anything you can fix keeps you at
 * your desk. `you` is `null` until the identity store hydrates; `room` is the last view, if any.
 */
export function noticeChamber(
  notice: Notice,
  you: { avatar: number; name: string } | null,
  room: RoomView | null = null,
): NoticeChamber {
  const yours = you ? { avatar: you.avatar, name: you.name || 'Your seat' } : null;
  const empty = (name: string) => ({ avatar: null, name });
  const full = () =>
    benchCast(you?.avatar ?? null, BENCHES).map((avatar): Occupant => ({ avatar }));

  if (notice.kind === 'connecting') {
    return { benches: [...EMPTY], seat: empty('Your seat'), lit: false };
  }
  if (notice.kind === 'closed') {
    switch (notice.reason) {
      case 'kicked':
        return { benches: lobbyBenches(room), seat: empty('Empty'), lit: false };
      case 'openedElsewhere':
        return { benches: lobbyBenches(room), seat: yours ?? empty('Your seat'), lit: false };
      default:
        return { benches: [...EMPTY], seat: empty('Empty'), lit: false };
    }
  }
  switch (notice.error) {
    case 'roomNotFound':
      return { benches: [...EMPTY], seat: empty('Empty'), lit: false };
    case 'roomFull':
      return { benches: full(), seat: empty('No seat'), lit: true };
    case 'gameInProgress':
      return { benches: full(), seat: yours ?? empty('Your seat'), lit: true };
    default:
      return { benches: [...EMPTY], seat: yours ?? empty('Your seat'), lit: false };
  }
}
