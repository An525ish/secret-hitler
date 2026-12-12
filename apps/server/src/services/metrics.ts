import type {
  AdminHistory,
  AdminLive,
  AdminPoint,
  AdminRange,
  AdminTotals,
  WinReason,
} from '@secret-hitler/core';
import type { MetricsRecorder } from '../types/index.ts';

export const SAMPLE_EVERY_MS = 60_000;
export const WINDOW_MS = 7 * 24 * 60 * 60_000;
const DAY_MS = 24 * 60 * 60_000;

/** Chart range and bucket: about 300 points either way, small enough to send every minute. */
const RANGES: Record<AdminRange, { span: number; bucket: number }> = {
  '24h': { span: DAY_MS, bucket: 5 * 60_000 },
  '7d': { span: WINDOW_MS, bucket: 30 * 60_000 },
};

/** One minute: the live counts at its end and the counters during it. */
export interface MetricsSample extends AdminLive, AdminTotals {
  t: number;
  heapMb: number;
  eventLoopP99Ms: number;
}

export interface Outcome {
  t: number;
  reason: WinReason;
}

/** What gets saved to disk. Counts and times only. */
export interface MetricsSnapshot {
  samples: MetricsSample[];
  outcomes: Outcome[];
}

export interface Metrics extends MetricsRecorder {
  /** Ends the current minute: its counters and these live counts become one sample. */
  sample(live: AdminLive, heapMb: number, eventLoopP99Ms: number): void;
  last24h(): AdminTotals;
  history(range: AdminRange): AdminHistory;
  snapshot(): MetricsSnapshot;
}

const emptyTotals = (): AdminTotals => ({ roomsCreated: 0, gamesStarted: 0, gamesFinished: 0 });

/**
 * A 7-day rolling window: anything older drops out when a sample is added, so the window (and
 * the file it's saved to) has a fixed upper size however long the server runs.
 */
export function createMetrics(initial?: MetricsSnapshot, now = Date.now): Metrics {
  let samples: MetricsSample[] = initial?.samples ?? [];
  let outcomes: Outcome[] = initial?.outcomes ?? [];
  let pending = emptyTotals();

  const trim = () => {
    const cutoff = now() - WINDOW_MS;
    samples = samples.filter((s) => s.t >= cutoff);
    outcomes = outcomes.filter((o) => o.t >= cutoff);
  };
  trim();

  return {
    roomCreated: () => void pending.roomsCreated++,
    gameStarted: () => void pending.gamesStarted++,
    gameFinished(reason) {
      pending.gamesFinished++;
      outcomes.push({ t: now(), reason });
    },

    sample(live, heapMb, eventLoopP99Ms) {
      samples.push({ t: now(), ...live, ...pending, heapMb, eventLoopP99Ms });
      pending = emptyTotals();
      trim();
    },

    last24h() {
      const cutoff = now() - DAY_MS;
      const totals = { ...pending };
      for (const s of samples) {
        if (s.t < cutoff) continue;
        totals.roomsCreated += s.roomsCreated;
        totals.gamesStarted += s.gamesStarted;
        totals.gamesFinished += s.gamesFinished;
      }
      return totals;
    },

    history(range) {
      const { span, bucket } = RANGES[range];
      const to = now();
      const from = to - span;
      return {
        range,
        bucketMs: bucket,
        from,
        to,
        points: bucketed(
          samples.filter((s) => s.t >= from),
          bucket,
        ),
        outcomes: countOutcomes(outcomes.filter((o) => o.t >= from)),
      };
    },

    snapshot: () => ({ samples: [...samples], outcomes: [...outcomes] }),
  };
}

/** Live counts keep their peak in each bucket; counters add up. */
function bucketed(samples: MetricsSample[], bucketMs: number): AdminPoint[] {
  const buckets = new Map<number, AdminPoint>();
  for (const s of samples) {
    const t = Math.floor(s.t / bucketMs) * bucketMs;
    const point = buckets.get(t);
    if (!point) {
      buckets.set(t, {
        t,
        sockets: s.sockets,
        seated: s.seated,
        rooms: s.rooms,
        games: s.games,
        roomsCreated: s.roomsCreated,
        gamesStarted: s.gamesStarted,
        gamesFinished: s.gamesFinished,
      });
      continue;
    }
    point.sockets = Math.max(point.sockets, s.sockets);
    point.seated = Math.max(point.seated, s.seated);
    point.rooms = Math.max(point.rooms, s.rooms);
    point.games = Math.max(point.games, s.games);
    point.roomsCreated += s.roomsCreated;
    point.gamesStarted += s.gamesStarted;
    point.gamesFinished += s.gamesFinished;
  }
  return [...buckets.values()].sort((a, b) => a.t - b.t);
}

function countOutcomes(outcomes: Outcome[]): Record<WinReason, number> {
  const counts: Record<WinReason, number> = {
    liberalPolicies: 0,
    hitlerExecuted: 0,
    fascistPolicies: 0,
    hitlerElected: 0,
  };
  for (const o of outcomes) counts[o.reason]++;
  return counts;
}
