import { MAX_PLAYERS, MIN_PLAYERS, type PeekResult } from '@secret-hitler/core';

/** The join screen's one status line, and whether Join can go through. */
export type JoinStatus = { line: string; open: boolean };

/** What a shared link finds: how many are seated, or why you can't join right now. */
export function joinStatus(peek: PeekResult | null): JoinStatus {
  if (!peek) return { line: 'Checking who’s here…', open: true };
  if (peek.playing) return { line: 'A game is running. Join when it ends.', open: false };
  const seated = peek.seats.length;
  if (seated >= MAX_PLAYERS) {
    return { line: `This room is full. ${MAX_PLAYERS} players max.`, open: false };
  }
  if (seated >= MIN_PLAYERS)
    return { line: `${seated} seated. Join before the game starts.`, open: true };
  if (seated === MIN_PLAYERS - 1)
    return { line: `${seated} seated. You make ${MIN_PLAYERS}.`, open: true };
  return { line: `${seated} seated. ${MIN_PLAYERS} needed to start.`, open: true };
}

/** The line under the code: whose room this is. */
export function hostLine(peek: PeekResult | null): string {
  const host = peek?.seats.find((seat) => seat.host);
  return host ? `${host.name} is hosting.` : 'Pick a name and take a seat.';
}
