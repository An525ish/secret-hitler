import type { Ctx, Identity } from '../types/index.ts';
import { commit, requireHost, roomFor } from './shared.ts';

/** Host only. The URL is already checked by `lobbyCallSchema`; null takes the link down. */
export function setCallUrl(ctx: Ctx, identity: Identity, url: string | null): void {
  const room = roomFor(ctx, identity);
  requireHost(room, identity.playerId);
  if (room.callUrl === url) return;
  room.callUrl = url;
  commit(ctx, room);
}
