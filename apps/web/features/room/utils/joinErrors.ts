import type { RequestErrorCode } from '@/shared/lib/socket';

/** Worth retrying: the join is idempotent, so a retry can't make a second seat. */
const TRANSIENT: ReadonlySet<RequestErrorCode> = new Set([
  'timeout',
  'rateLimited',
  'serverBusy',
  'internal',
]);

/** The join retries these by itself, and offers "Try again" once it gives up. */
export const isTransientJoinError = (code: RequestErrorCode): boolean => TRANSIENT.has(code);
