/**
 * The Socket.IO server. Unset defaults to this host on port 4000, so phones on the LAN reach
 * a dev server. Blank counts as unset: `''` would make socket.io dial the Next.js page itself.
 */
export function serverUrl(
  configured: string | undefined,
  page: Pick<Location, 'protocol' | 'hostname'>,
): string {
  return configured?.trim() || `${page.protocol}//${page.hostname}:4000`;
}

/** The link a player opens (or scans) to join a room. */
export function joinUrl(origin: string, code: string): string {
  return `${origin}/r/${code}`;
}
