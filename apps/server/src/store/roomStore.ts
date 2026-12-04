import type { Room, RoomStore } from '../types/index.ts';

/** Single-process store. Swap this file for Redis when running more than one instance. */
export function createMemoryStore(): RoomStore {
  const rooms = new Map<string, Room>();
  return {
    get: (code) => rooms.get(code),
    set: (room) => void rooms.set(room.code, room),
    delete: (code) => void rooms.delete(code),
    all: () => rooms.values(),
    get size() {
      return rooms.size;
    },
  };
}
