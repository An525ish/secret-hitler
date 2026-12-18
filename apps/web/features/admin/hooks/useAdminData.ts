import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  AdminHistory,
  AdminOverview,
  AdminRange,
  AdminRoom,
  AdminRooms,
} from '@secret-hitler/core';
import { toast } from '@/shared/lib/toast';
import { serverUrl } from '@/shared/utils/urls';
import { adminRequest, type AdminError, type AdminResult } from '../utils/api';

const LIVE_EVERY_MS = 10_000;
const HISTORY_EVERY_MS = 60_000;

const base = () => serverUrl(process.env.NEXT_PUBLIC_SERVER_URL, location);

type Tick = (alive: () => boolean) => Promise<void>;

/** Runs `tick` now and every `everyMs` while `enabled` and the tab is visible; again on return. */
function usePolling(tick: Tick, everyMs: number, enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    let timer: ReturnType<typeof setInterval> | undefined;
    const run = () => void tick(() => alive);
    const stop = () => clearInterval(timer);
    const start = () => {
      stop();
      run();
      timer = setInterval(run, everyMs);
    };
    const onVisibility = () => (document.hidden ? stop() : start());
    if (!document.hidden) start();
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      alive = false;
      stop();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [tick, everyMs, enabled]);
}

/** A sync shows its spinner at least this long, so a fast reply still reads as "it ran". */
const SYNC_MIN_MS = 1_200;

/**
 * Polls the admin routes while `auto` is on (a paused panel makes no requests until Sync). A bad
 * token goes to `onBadToken`; other errors stay on screen.
 */
export function useAdminData(
  token: string,
  range: AdminRange,
  auto: boolean,
  onBadToken: () => void,
) {
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [rooms, setRooms] = useState<AdminRoom[] | null>(null);
  const [history, setHistory] = useState<AdminHistory | null>(null);
  const [error, setError] = useState<AdminError | null>(null);
  const [isSyncing, setSyncing] = useState(false);
  const [syncedAt, setSyncedAt] = useState<number | null>(null);
  const syncing = useRef(false);

  const settle = useCallback(
    <T>(result: AdminResult<T>, apply: (data: T) => void) => {
      if (result.ok) {
        apply(result.data);
        setError(null);
        setSyncedAt(Date.now());
      } else if (result.error === 'badToken') onBadToken();
      else setError(result.error);
    },
    [onBadToken],
  );

  const refreshLive = useCallback<Tick>(
    async (alive) => {
      const [nextOverview, nextRooms] = await Promise.all([
        adminRequest<AdminOverview>(base(), token, '/admin/overview'),
        adminRequest<AdminRooms>(base(), token, '/admin/rooms'),
      ]);
      if (!alive()) return;
      settle(nextOverview, setOverview);
      settle(nextRooms, (data) => setRooms(data.rooms));
    },
    [token, settle],
  );

  const refreshHistory = useCallback<Tick>(
    async (alive) => {
      const result = await adminRequest<AdminHistory>(
        base(),
        token,
        `/admin/history?range=${range}`,
      );
      if (alive()) settle(result, setHistory);
    },
    [token, range, settle],
  );

  usePolling(refreshLive, LIVE_EVERY_MS, auto);
  usePolling(refreshHistory, HISTORY_EVERY_MS, auto);

  /** Pulls live and history now, whether or not auto-refresh is on. Disabled while it runs. */
  const sync = useCallback(async () => {
    if (syncing.current) return;
    syncing.current = true;
    setSyncing(true);
    await Promise.all([
      refreshLive(() => true),
      refreshHistory(() => true),
      new Promise((done) => setTimeout(done, SYNC_MIN_MS)),
    ]);
    syncing.current = false;
    setSyncing(false);
  }, [refreshLive, refreshHistory]);

  const closeRoom = useCallback(
    async (code: string) => {
      const result = await adminRequest(base(), token, `/admin/rooms/${code}/close`, 'POST');
      // 404 here means someone else closed it first, or everyone left.
      if (result.ok) toast(`Closed ${code}.`);
      else if (result.error === 'blocked') toast(`${code} was already closed.`);
      else settle(result, () => {});
      await refreshLive(() => true);
    },
    [token, settle, refreshLive],
  );

  return { overview, rooms, history, error, syncing: isSyncing, syncedAt, sync, closeRoom };
}
