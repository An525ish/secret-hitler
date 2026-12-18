import { z } from 'zod';
import { HAND_SIZE } from '../engine/constants.ts';
import type { Action } from '../engine/types.ts';

export const NAME_MAX = 16;
export const AVATAR_COUNT = 12;
export const ROOM_CODE_LENGTH = 4;

// Control and format chars (zero-width, bidi overrides) are stripped before length checks.
const INVISIBLE = /[\p{Cc}\p{Cf}]/gu;

export const nameSchema = z
  .string()
  .transform((s) => s.replace(INVISIBLE, '').replace(/\s+/g, ' '))
  .pipe(z.string().trim().min(1).max(NAME_MAX));

export const avatarSchema = z
  .int()
  .min(0)
  .max(AVATAR_COUNT - 1);
export const roomCodeSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(new RegExp(`^[A-Z]{${ROOM_CODE_LENGTH}}$`));
export const seatTokenSchema = z.string().regex(/^[a-f0-9]{32}$/);
export const playerIdSchema = z.string().min(1).max(64);

export const roomCreateSchema = z.object({ name: nameSchema, avatar: avatarSchema });
export const roomJoinSchema = z.object({
  code: roomCodeSchema,
  name: nameSchema,
  avatar: avatarSchema,
  seatToken: seatTokenSchema.optional(),
});
/** Public lobby roster for the join form, before you take a seat. */
export const roomPeekSchema = z.object({ code: roomCodeSchema });
/**
 * A Google Meet link, as a host pastes it: any query or hash is dropped, so what the room keeps
 * is always `https://meet.google.com/abc-defg-hij` and nothing else.
 */
export const CALL_URL_PATTERN = /^https:\/\/meet\.google\.com\/[a-z]{3}-[a-z]{4}-[a-z]{3}$/;
export const callUrlSchema = z
  .string()
  .trim()
  .max(200)
  .transform((s) => {
    try {
      const u = new URL(s);
      return u.protocol === 'https:' && !u.username && !u.password
        ? `https://${u.hostname}${u.pathname}`
        : s;
    } catch {
      return s;
    }
  })
  .pipe(z.string().regex(CALL_URL_PATTERN));
export const lobbyCallSchema = z.object({ url: callUrlSchema.nullable() });
export const lobbyAvatarSchema = z.object({ avatar: avatarSchema });
export const lobbyKickSchema = z.object({ playerId: playerIdSchema });
export const emptySchema = z.object({});

/** Engine actions minus `actorId`, which the server fills from the sender's seat. */
export const gameActionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('nominate'), chancellorId: playerIdSchema }),
  z.object({ type: z.literal('vote'), vote: z.enum(['ja', 'nein']) }),
  z.object({
    type: z.literal('discard'),
    index: z
      .int()
      .min(0)
      .max(HAND_SIZE - 1),
  }),
  z.object({ type: z.literal('proposeVeto') }),
  z.object({ type: z.literal('respondVeto'), accept: z.boolean() }),
  z.object({ type: z.literal('usePower'), targetId: playerIdSchema.nullable() }),
  z.object({ type: z.literal('claim'), liberals: z.int().min(0).max(HAND_SIZE) }),
]);

export type RoomCreatePayload = z.infer<typeof roomCreateSchema>;
export type RoomJoinPayload = z.infer<typeof roomJoinSchema>;
export type RoomPeekPayload = z.infer<typeof roomPeekSchema>;
export type LobbyAvatarPayload = z.infer<typeof lobbyAvatarSchema>;
export type LobbyCallPayload = z.infer<typeof lobbyCallSchema>;
export type LobbyKickPayload = z.infer<typeof lobbyKickSchema>;
export type GameActionPayload = z.infer<typeof gameActionSchema>;

type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
type WithoutActor<T> = T extends unknown ? Omit<T, 'actorId'> : never;
// Compile error here means the wire schema and the engine's `Action` drifted apart.
true satisfies Same<GameActionPayload, WithoutActor<Action>>;
