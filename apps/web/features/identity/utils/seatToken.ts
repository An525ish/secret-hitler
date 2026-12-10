/** 128-bit capability for one seat in one room, made before the first join so retries can reclaim it. */
export function newSeatToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}
