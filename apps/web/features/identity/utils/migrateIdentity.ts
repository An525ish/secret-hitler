import { wrapAvatar } from '../../../shared/utils/avatar.ts';
import type { PersistedIdentity } from '../types.ts';

/** Brings any older saved identity onto the current avatar range. Other fields pass through. */
export function migrateIdentity(persisted: unknown): Partial<PersistedIdentity> {
  const fields = typeof persisted === 'object' && persisted !== null ? persisted : {};
  const avatar =
    'avatar' in fields && typeof fields.avatar === 'number' ? wrapAvatar(fields.avatar) : 0;
  return { ...fields, avatar };
}
