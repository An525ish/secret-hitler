import dynamic from 'next/dynamic';
import type { PlayerView, RoomView } from '@secret-hitler/core';
import type { Tier } from '../../utils/camera';

/** Rare and heavy: loaded only when a game ends. */
const Replay = dynamic(() => import('../replay/Replay').then((m) => m.Replay));

type Props = { room: RoomView; game: PlayerView; tier: Tier; short: boolean };

/**
 * The replay tray at game over. Winner and reason are in the caption and the cast frame, roles
 * on the seats; "Back to lobby" (or the guest's waiting line) is in the caption.
 */
export function GameOverCloseUp({ room, game, tier, short }: Props) {
  return <Replay game={game} roster={room.seats} tier={tier} short={short} />;
}
