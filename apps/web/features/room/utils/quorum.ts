import { MIN_PLAYERS, type RoomView } from '@secret-hitler/core';

/** The quorum status beside "5 to start", announced as players come and go. */
export function quorumStatus(room: RoomView): string {
  const count = room.seats.length;
  const missing = MIN_PLAYERS - count;
  if (missing > 0) return `Need ${missing} more`;
  return `${count} players in`;
}
