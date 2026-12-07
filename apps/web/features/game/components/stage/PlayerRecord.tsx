'use client';

import type { LobbySeat, PlayerId, PlayerView } from '@secret-hitler/core';
import { RecordSheet } from '../record/RecordSheet';

type Props = {
  game: PlayerView;
  playerId: PlayerId;
  /** The room's seats, for the portrait and the away mark. */
  roster: readonly LobbySeat[];
  onClose: () => void;
};

/** A bench's public record, opened from `SeatLayer`: the dossier sheet in `record/`. */
export function PlayerRecord({ game, playerId, roster, onClose }: Props) {
  return <RecordSheet game={game} playerId={playerId} roster={roster} onClose={onClose} />;
}
