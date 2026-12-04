'use client';

import { useEffect, useState } from 'react';
import { CLIENT_EVENTS, SERVER_EVENTS, type TableView } from '@secret-hitler/core';
import { getSocket, request, type RequestErrorCode } from '@/shared/lib/socket';
import { acceptView } from '@/features/room';

export type TableStatus = 'connecting' | 'watching' | 'reconnecting' | 'closed';

/**
 * The table's only socket effect. Watches on every (re)connect, like `useRoomConnection`
 * joins, but holds no seat and sends no intents after that.
 */
export function useTableConnection(code: string) {
  const [view, setView] = useState<TableView | null>(null);
  const [status, setStatus] = useState<TableStatus>('connecting');
  const [error, setError] = useState<RequestErrorCode | null>(null);

  useEffect(() => {
    const socket = getSocket();
    let active = true;
    let fresh = true;

    const watch = async () => {
      fresh = true;
      const ack = await request(CLIENT_EVENTS.tableWatch, { code });
      if (!active) return;
      if (ack.ok) {
        setError(null);
        setStatus('watching');
      } else {
        setError(ack.code);
        socket.disconnect();
      }
    };

    const onConnect = () => void watch();
    const onDisconnect = () => setStatus((s) => (s === 'closed' ? s : 'reconnecting'));
    const onView = (next: TableView) => {
      const accept = fresh;
      fresh = false;
      setView((current) => acceptView(current, next, accept));
    };
    const onClosed = () => {
      setStatus('closed');
      socket.disconnect();
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on(SERVER_EVENTS.tableView, onView);
    socket.on(SERVER_EVENTS.roomClosed, onClosed);
    if (socket.connected) void watch();
    else socket.connect();

    return () => {
      active = false;
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off(SERVER_EVENTS.tableView, onView);
      socket.off(SERVER_EVENTS.roomClosed, onClosed);
      socket.disconnect();
    };
  }, [code]);

  return { view, status, error };
}
