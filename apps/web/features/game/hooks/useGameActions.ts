'use client';

import { CLIENT_EVENTS, type GameActionPayload } from '@secret-hitler/core';
import { useIntent } from '@/shared/hooks/useIntent';

/** The server adds our seat as the actor; we only say what we want to do. */
export function useGameActions() {
  const { send, pending } = useIntent();
  const act = (payload: GameActionPayload, onOk?: () => void) =>
    send(CLIENT_EVENTS.gameAction, payload, onOk);
  return { act, pending };
}
