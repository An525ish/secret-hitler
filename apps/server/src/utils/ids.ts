import { randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { ROOM_CODE_LENGTH } from '@secret-hitler/core';

/** No I or O: they read as 1 and 0 when shared out loud or on screen. */
export const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

export function newRoomCode(): string {
  return Array.from(
    { length: ROOM_CODE_LENGTH },
    () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)],
  ).join('');
}

/** 128-bit capability for one seat in one room. */
export function newSeatToken(): string {
  return randomBytes(16).toString('hex');
}

export function newPlayerId(): string {
  return randomBytes(8).toString('hex');
}

export function tokensEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}
