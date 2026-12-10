'use client';

import { useEffect, useState } from 'react';
import { CLIENT_EVENTS, SERVER_EVENTS, type RoomClosedReason } from '@secret-hitler/core';
import { getSocket, request, setSeated, type RequestErrorCode } from '@/shared/lib/socket';
import { useIdentity } from '@/features/identity';
import { useRoomStore } from '../stores/roomStore';
import type { Reassigned } from '../utils/characters';
import { isTransientJoinError } from '../utils/joinErrors';

export type ConnectionStatus = 'connecting' | 'connected' | 'reconnecting' | 'unreachable';

const RETRY_DELAYS_MS = [500, 1_000, 2_000, 4_000];
/** How long without a connection before the room says the server can't be reached. */
const UNREACHABLE_MS = 10_000;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * The only effect that touches the socket. Joins on every (re)connect with this room's seat
 * token, made and saved before the first join, so a lost ack, a refresh, a locked phone or a
 * network drop all land back in the same seat.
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
    /** Set on a refusal or a closed room: nothing should reconnect until the player acts. */
    let stopped = false;

    let unreachable: ReturnType<typeof setTimeout> | undefined;

    const stop = () => {
      stopped = true;
      clearTimeout(unreachable);
      setSeated(false);
      socket.disconnect();
    };

    /** Socket.IO keeps retrying on its own; this only decides when to say so. */
    const watch = () => {
      clearTimeout(unreachable);
      unreachable = setTimeout(() => {
        if (active && !stopped && !socket.connected) setStatus('unreachable');
      }, UNREACHABLE_MS);
    };

    const join = async () => {
      setSeated(false);
      useRoomStore.getState().expectFresh();
      for (let attempt = 0; ; attempt++) {
        const identity = useIdentity.getState();
        const { name, avatar } = identity;
        const seatToken = identity.seatTokenFor(code);
        const ack = await request(CLIENT_EVENTS.roomJoin, { code, name, avatar, seatToken });

        if (ack.ok) {
          // Saved even if this effect is gone: the seat exists on the server either way.
          const { playerId, avatar: given } = ack.data;
          useIdentity.getState().saveSeat(code, { playerId, token: seatToken });
          if (given !== avatar) useIdentity.getState().setProfile(name, given);
          if (!active) return;
          if (given !== avatar) setReassigned({ from: avatar, to: given });
          setSeated(true);
          setJoinError(null);
          setStatus('connected');
          return;
        }

        if (!active) return;
        if (!isTransientJoinError(ack.code)) {
          // A refusal means no seat holds this token, so drop it: a fresh one comes with the next try.
          useIdentity.getState().forgetSeat(code);
          setJoinError(ack.code);
          return stop();
        }
        const delay = RETRY_DELAYS_MS[attempt];
        if (delay === undefined) {
          setJoinError(ack.code);
          return stop();
        }
        // A drop mid-retry rejoins from `connect`; don't race it.
        if (!socket.connected) return;
        await sleep(delay);
        if (!active || !socket.connected) return;
      }
    };

    const onConnect = () => {
      clearTimeout(unreachable);
      void join();
    };
    const onDisconnect = () => {
      setSeated(false);
      if (!active || stopped) return;
      setStatus('reconnecting');
      watch();
    };
    const onClosed = ({ reason }: { reason: RoomClosedReason }) => {
      useRoomStore.getState().setClosed(reason);
      stop();
    };
    /** Phones back from sleep or a dead network: don't wait out Socket.IO's backoff. */
    const nudge = () => {
      if (active && !stopped && !socket.connected && document.visibilityState === 'visible') {
        socket.connect();
      }
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on(SERVER_EVENTS.roomView, store.setView);
    socket.on(SERVER_EVENTS.roomClosed, onClosed);
    window.addEventListener('online', nudge);
    document.addEventListener('visibilitychange', nudge);
    if (socket.connected) void join();
    else {
      socket.connect();
      watch();
    }

    return () => {
      active = false;
      clearTimeout(unreachable);
      setSeated(false);
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off(SERVER_EVENTS.roomView, store.setView);
      socket.off(SERVER_EVENTS.roomClosed, onClosed);
      window.removeEventListener('online', nudge);
      document.removeEventListener('visibilitychange', nudge);
      socket.disconnect();
    };
  }, [code]);

  return { status, joinError, reassigned };
}
