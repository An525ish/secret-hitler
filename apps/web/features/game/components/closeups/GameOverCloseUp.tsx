import type { PlayerView, RoomView } from '@secret-hitler/core';
import type { Tier } from '../../utils/camera';
import { Replay } from '../replay/Replay';

type Props = { room: RoomView; game: PlayerView; tier: Tier };

/**
 * The replay tray at game over. Winner and reason are in the caption and the cast frame, roles
 * on the seats; "Back to lobby" (or the guest's waiting line) is in the bottom bar.
 */
export function GameOverCloseUp({ room, game, tier }: Props) {
  return <Replay game={game} roster={room.seats} tier={tier} />;
}
