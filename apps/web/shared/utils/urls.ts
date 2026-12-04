/** The link a player opens (or scans) to join a room. */
export function joinUrl(origin: string, code: string): string {
  return `${origin}/r/${code}`;
}
