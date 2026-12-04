import { nameSchema } from '@secret-hitler/core';

/** Same rules as the server, so the player hears about a bad name before a round trip. */
export function validateName(raw: string): { name: string } | { error: string } {
  const result = nameSchema.safeParse(raw);
  if (result.success) return { name: result.data };
  return { error: raw.trim() ? 'Use letters, numbers or emoji.' : 'Add your name first.' };
}
