'use client';

import { useEffect, useState } from 'react';
import { CLIENT_EVENTS, SERVER_EVENTS, type RoomClosedReason } from '@secret-hitler/core';
import { getSocket, request, type RequestErrorCode } from '@/shared/lib/socket';
import { useIdentity } from '@/features/identity';
import { useRoomStore } from '../stores/roomStore';
import type { Reassigned } from '../utils/characters';

export type ConnectionStatus = 'connecting' | 'connected' | 'reconnecting';

/**
 * The only effect that touches the socket. Joins on every (re)connect with the saved seat
 * token, so refreshes, locked phones and network drops all land back in the same seat.
 */
export function useRoomConnection(code: string) {
  const [status, setStatus] = useState<ConnectionStatus>('connecting');
  const [joinError, setJoinError] = useState<RequestErrorCode | null>(null);
  const [reassigned, setReassigned] = useState<Reassigned | null>(null);

  useEffect(() => {
    const socket = getSocket();
    const store = useRoomStore.getState();
    store.reset();
    let active = true;

    const join = async () => {
      useRoomStore.getState().expectFresh();
      const { name, avatar, seats } = useIdentity.getState();
      const token = seats[code]?.token;
      const ack = await request(
        CLIENT_EVENTS.roomJoin,
        token ? { code, name, avatar, seatToken: token } : { code, name, avatar },
      );
      if (!active) return;
      if (ack.ok) {
        const { playerId, seatToken, avatar: given } = ack.data;
        const identity = useIdentity.getState();
        identity.saveSeat(code, { playerId, token: seatToken });
        // Someone already had it: keep the one the server gave, so a reconnect asks for that.
        if (given !== avatar) {
          identity.setProfile(name, given);
          setReassigned({ from: avatar, to: given });
        }
        setJoinError(null);
        setStatus('connected');
      } else {
        setJoinError(ack.code);
        socket.disconnect();
      }
    };

    const onConnect = () => void join();
    const onDisconnect = () => setStatus('reconnecting');
    const onClosed = ({ reason }: { reason: RoomClosedReason }) => {
      useRoomStore.getState().setClosed(reason);
      socket.disconnect();
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on(SERVER_EVENTS.roomView, store.setView);
    socket.on(SERVER_EVENTS.roomClosed, onClosed);
    if (socket.connected) void join();
    else socket.connect();

    return () => {
      active = false;
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off(SERVER_EVENTS.roomView, store.setView);
      socket.off(SERVER_EVENTS.roomClosed, onClosed);
      socket.disconnect();
    };
  }, [code]);

  return { status, joinError, reassigned };
}
