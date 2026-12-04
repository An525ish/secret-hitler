'use client';

import { useTransition } from 'react';
import type { ClientEvent, IntentPayload } from '@secret-hitler/core';
import { request } from '../lib/socket';
import { toast } from '../lib/toast';
import { errorMessage } from '../utils/errorMessage';

/** Sends an intent, exposes pending state, and toasts the error copy if the server says no. */
export function useIntent() {
  const [pending, startTransition] = useTransition();

  const send = <E extends ClientEvent>(event: E, payload: IntentPayload<E>, onOk?: () => void) =>
    startTransition(async () => {
      const ack = await request(event, payload);
      if (!ack.ok) toast(errorMessage(ack.code), 'error');
      else onOk?.();
    });

  return { send, pending };
}
