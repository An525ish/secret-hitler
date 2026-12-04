import type { RoomView } from '@secret-hitler/core';

/**
 * Socket.IO can deliver an older snapshot after a newer one across a reconnect, so keep
 * whichever is newer. After a (re)join, `fresh` accepts the next view whatever its version,
 * because a restarted server or a recreated room starts counting again.
 */
export function acceptView(current: RoomView | null, next: RoomView, fresh: boolean): RoomView {
  if (!current || fresh || current.code !== next.code) return next;
  return next.version > current.version ? next : current;
}
