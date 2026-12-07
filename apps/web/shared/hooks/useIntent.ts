'use client';

import { useTransition } from 'react';
import type { ClientEvent, IntentPayload } from '@secret-hitler/core';
import { request, type RequestErrorCode } from '../lib/socket';
import { toast } from '../lib/toast';
import { errorMessage } from '../utils/errorMessage';

/**
 * Sends an intent, exposes pending state, and toasts the error copy if the server says no.
 * `copy` swaps in error copy that needs the view (who holds a character).
 */
export function useIntent() {
  const [pending, startTransition] = useTransition();

  const send = <E extends ClientEvent>(
    event: E,
    payload: IntentPayload<E>,
    onOk?: () => void,
    copy: (code: RequestErrorCode) => string = errorMessage,
  ) =>
    startTransition(async () => {
      const ack = await request(event, payload);
      if (!ack.ok) toast(copy(ack.code), 'error');
      else onOk?.();
    });

  return { send, pending };
}
