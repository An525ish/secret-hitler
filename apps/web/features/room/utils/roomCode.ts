/** The room code from the URL, upper-cased; null once the route no longer has one. */
export function normalizeRoomCode(raw: string | null | undefined): string | null {
  return raw ? raw.toUpperCase() : null;
}
