/** The SVG box a chart draws into, and the time and value ranges mapped onto it. */
export interface Frame {
  from: number;
  to: number;
  width: number;
  height: number;
  max: number;
}

type Timed = { t: number };
type Row<K extends string> = Timed & Record<K, number>;

const round = (n: number) => Math.round(n * 10) / 10;
const xAt = (t: number, f: Frame) => round(((t - f.from) / (f.to - f.from)) * f.width);
const yAt = (v: number, f: Frame) => round(f.height - (Math.min(v, f.max) / f.max) * f.height);

/** A y-axis top that reads well: 1, 2 or 5 times a power of ten, at least 1. */
export function niceMax(n: number): number {
  if (n <= 1) return 1;
  const power = 10 ** Math.floor(Math.log10(n));
  return ([1, 2, 5].find((m) => m * power >= n) ?? 10) * power;
}

/** Runs of back-to-back buckets. The server sends only buckets with data, so a gap is downtime. */
export function segments<T extends Timed>(points: readonly T[], bucketMs: number): T[][] {
  const runs: T[][] = [];
  let prev: T | undefined;
  for (const point of points) {
    if (prev && point.t - prev.t <= bucketMs) runs.at(-1)!.push(point);
    else runs.push([point]);
    prev = point;
  }
  return runs;
}

export function linePath<K extends string>(run: readonly Row<K>[], key: K, f: Frame): string {
  const path = run.map((p, i) => `${i ? 'L' : 'M'}${xAt(p.t, f)} ${yAt(p[key], f)}`).join('');
  return run.length === 1 ? `${path}h0` : path;
}

export function areaPath<K extends string>(run: readonly Row<K>[], key: K, f: Frame): string {
  const first = run[0];
  const last = run.at(-1);
  if (!first || !last) return '';
  return `${linePath(run, key, f)}L${xAt(last.t, f)} ${f.height}L${xAt(first.t, f)} ${f.height}Z`;
}

/** Sums counters into `sizeMs` buckets from `from` to `to`; empty buckets are zero. */
export function rebucket<K extends string>(
  points: readonly Row<K>[],
  keys: readonly K[],
  from: number,
  to: number,
  sizeMs: number,
): Row<K>[] {
  const zero = () => Object.fromEntries(keys.map((k) => [k, 0])) as Record<K, number>;
  const buckets = Array.from({ length: Math.ceil((to - from) / sizeMs) }, (_, i): Row<K> => ({
    t: from + i * sizeMs,
    ...zero(),
  }));
  for (const point of points) {
    const bucket = buckets[Math.floor((point.t - from) / sizeMs)];
    if (!bucket) continue;
    for (const k of keys) (bucket as Record<K, number>)[k] += point[k];
  }
  return buckets;
}

/** Axis ticks every `stepHours` on the local clock (6 gives 06:00, 12:00...; 24 gives midnights). */
export function timeTicks(from: number, to: number, stepHours: number): number[] {
  const d = new Date(from);
  d.setMinutes(0, 0, 0);
  if (d.getTime() < from) d.setHours(d.getHours() + 1);
  while (d.getHours() % stepHours !== 0) d.setHours(d.getHours() + 1);
  const ticks: number[] = [];
  for (; d.getTime() <= to; d.setHours(d.getHours() + stepHours)) ticks.push(d.getTime());
  return ticks;
}

export function nearest<T extends Timed>(points: readonly T[], t: number): T | null {
  let best: T | null = null;
  for (const point of points) {
    if (!best || Math.abs(point.t - t) < Math.abs(best.t - t)) best = point;
  }
  return best;
}
