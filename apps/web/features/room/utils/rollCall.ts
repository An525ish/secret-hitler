import { MAX_PLAYERS, type LobbySeat, type RoomView } from '@secret-hitler/core';

/** The roll call's order: you first, then everyone else in the order they joined. */
export function rollCall(room: RoomView): LobbySeat[] {
  const you = room.seats.filter((seat) => seat.id === room.youId);
  return [...you, ...room.seats.filter((seat) => seat.id !== room.youId)];
}

/** The numbers of the seats still empty, each a face-down card after the players. */
export function openSeats(room: RoomView): number[] {
  return Array.from(
    { length: MAX_PLAYERS - room.seats.length },
    (_, i) => room.seats.length + i + 1,
  );
}
