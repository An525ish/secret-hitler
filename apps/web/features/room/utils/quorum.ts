import { MIN_PLAYERS, type RoomView } from '@secret-hitler/core';

/** The quorum line under Start, announced as players come and go. */
export function quorumLine(room: RoomView): string {
  const count = room.seats.length;
  const missing = MIN_PLAYERS - count;
  if (missing > 0) return `Need ${missing} more ${missing === 1 ? 'player' : 'players'} to start.`;
  return room.youId === room.hostId ? `${count} players. Everyone in?` : `${count} players in.`;
}
