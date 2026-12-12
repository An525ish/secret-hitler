import { cn } from '@/shared/utils/cn';
import { niceMax, rebucket, type Frame } from '../utils/chart';
import { Chart, CHART_H, CHART_W, type Series } from './Chart';

type Props<K extends string> = {
  title: string;
  series: readonly Series<K>[];
  points: readonly ({ t: number } & Record<K, number>)[];
  from: number;
  to: number;
  /** Width of one bar group: wider than the server's buckets so a count is readable. */
  barMs: number;
  stepHours: number;
};

/** Counter totals per `barMs`, one bar per series side by side. */
export function BarChart<K extends string>({
  title,
  series,
  points,
  from,
  to,
  barMs,
  stepHours,
}: Props<K>) {
  const start = Math.floor(from / barMs) * barMs;
  const end = Math.ceil(to / barMs) * barMs;
  const rows = rebucket(
    points,
    series.map((s) => s.key),
    start,
    end,
    barMs,
  );
  const peak = Math.max(0, ...rows.flatMap((r) => series.map((s) => r[s.key])));
  const frame: Frame = {
    from: start,
    to: end,
    width: CHART_W,
    height: CHART_H,
    max: niceMax(peak),
  };
  const slot = (barMs / (end - start)) * CHART_W;
  const bar = (slot * 0.8) / series.length;
  const totals = series.map(
    (s) => `${rows.reduce((n, r) => n + r[s.key], 0)} ${s.label.toLowerCase()}`,
  );

  return (
    <Chart
      title={title}
      summary={`${title}: ${totals.join(', ')}.`}
      series={series}
      points={points.length ? rows : []}
      frame={frame}
      stepHours={stepHours}
      bucketMs={barMs}
    >
      {rows.map((r) =>
        series.map((s, i) => {
          const value = r[s.key];
          if (!value) return null;
          const height = (value / frame.max) * CHART_H;
          return (
            <rect
              key={`${r.t}-${s.key}`}
              x={((r.t - start) / (end - start)) * CHART_W + slot * 0.1 + i * bar}
              y={CHART_H - height}
              width={bar * 0.85}
              height={height}
              rx={1.5}
              className={cn(s.tone, 'fill-current')}
            />
          );
        }),
      )}
    </Chart>
  );
}
