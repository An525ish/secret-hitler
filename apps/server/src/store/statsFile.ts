import { readFileSync } from 'node:fs';
import { mkdir, rename, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { z } from 'zod';
import type { MetricsSample, MetricsSnapshot } from '../services/metrics.ts';
import { logger } from '../utils/logger.ts';

/** Each sample is saved as a row of numbers in this order: a third the size of named fields. */
const FIELDS = [
  't',
  'sockets',
  'seated',
  'connected',
  'rooms',
  'games',
  'roomsCreated',
  'gamesStarted',
  'gamesFinished',
  'heapMb',
  'eventLoopP99Ms',
] as const satisfies readonly (keyof MetricsSample)[];

const fileSchema = z.object({
  v: z.literal(1),
  s: z.array(z.array(z.number()).length(FIELDS.length)),
  o: z.array(
    z.tuple([
      z.number(),
      z.enum(['liberalPolicies', 'hitlerExecuted', 'fascistPolicies', 'hitlerElected']),
    ]),
  ),
});

/** Once, at boot. No file or a bad one means no history yet, never a crash. */
export function loadStats(path: string): MetricsSnapshot | null {
  let text: string;
  try {
    text = readFileSync(path, 'utf8');
  } catch {
    return null;
  }
  try {
    const file = fileSchema.parse(JSON.parse(text));
    return {
      samples: file.s.map(
        (row) =>
          Object.fromEntries(FIELDS.map((field, i) => [field, row[i]])) as unknown as MetricsSample,
      ),
      outcomes: file.o.map(([t, reason]) => ({ t, reason })),
    };
  } catch (error) {
    logger.warn('stats file unreadable, starting fresh', { path, error: String(error) });
    return null;
  }
}

/** Written next to the target and renamed over it, so a crash mid-write never leaves half a file. */
export async function saveStats(path: string, snapshot: MetricsSnapshot): Promise<void> {
  const file: z.infer<typeof fileSchema> = {
    v: 1,
    s: snapshot.samples.map((sample) => FIELDS.map((field) => sample[field])),
    o: snapshot.outcomes.map((o) => [o.t, o.reason]),
  };
  await mkdir(dirname(path), { recursive: true });
  const temp = `${path}.tmp`;
  await writeFile(temp, JSON.stringify(file));
  await rename(temp, path);
}
