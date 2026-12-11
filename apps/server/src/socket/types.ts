import type { ServerToClientEvents } from '@secret-hitler/core';
import type { Server, Socket } from 'socket.io';
import type { Identity } from '../types/index.ts';
import type { Bucket } from './rateLimit.ts';

export interface SocketData {
  identity?: Identity;
  bucket: Bucket;
  /** This connection's view of the bucket shared by its IP. */
  ipBucket: Bucket;
}

/** Inbound events stay untyped on purpose: every payload is `unknown` until zod parses it. */
interface InboundEvents {
  [event: string]: (...args: unknown[]) => void;
}

export type GameServer = Server<InboundEvents, ServerToClientEvents, InboundEvents, SocketData>;
export type GameSocket = Socket<InboundEvents, ServerToClientEvents, InboundEvents, SocketData>;
