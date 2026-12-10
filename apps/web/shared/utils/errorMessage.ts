import type { ErrorCode } from '@secret-hitler/core';

/** Every ack error code maps to copy that tells the player what to do next. */
const MESSAGES: Record<ErrorCode | 'timeout', string> = {
  invalidPayload: 'Something in that request looked wrong. Try again.',
  roomNotFound: 'Room not found. Check the code.',
  roomFull: 'This room is full. Ten players max.',
  nameTaken: 'Someone here already has that name. Pick another.',

  avatarTaken: 'Someone here already has that character. Pick another.',
  gameInProgress: 'A game is already running in this room. Wait for it to end.',
  notEnoughPlayers: 'You need at least 5 players to start.',
  noGame: 'There is no game running right now.',
  notHost: 'Only the host can do that.',
  notInRoom: 'You are not in this room anymore. Rejoin with the code.',
  serverBusy: 'The server is busy. Try again in a minute.',
  rateLimited: 'Slow down a little, then try again.',
  internal: 'Something broke on our side. Try again.',
  invalidPlayers: 'A game needs 5 to 10 players.',
  gameOver: 'The game is already over.',
  notYourTurn: 'Not your turn. Hang on.',
  invalidTarget: 'You cannot pick that player.',
  timeout: 'No answer from the server. Check your connection.',
};

export function errorMessage(code: ErrorCode | 'timeout'): string {
  return MESSAGES[code];
}

/** `avatarTaken` when the view says who holds it. */
export function avatarTakenMessage(owner: string): string {
  return `${owner} has that character. Pick another.`;
}
