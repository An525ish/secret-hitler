import { cn } from '@/shared/utils/cn';
import { areaPath, linePath, niceMax, segments, type Frame } from '../utils/chart';
import { Chart, CHART_H, CHART_W, type Series } from './Chart';

type Props<K extends string> = {
  title: string;
  series: readonly [Series<K>, ...Series<K>[]];
  points: readonly ({ t: number } & Record<K, number>)[];
  from: number;
  to: number;
  bucketMs: number;
  stepHours: number;
};

/** Peaks per bucket. The first series gets a soft fill; a gap in the line is server downtime. */
export function LineChart<K extends string>({
  title,
  series,
  points,
  from,
  to,
  bucketMs,
  stepHours,
}: Props<K>) {
  const peak = Math.max(0, ...points.flatMap((p) => series.map((s) => p[s.key])));
  const frame: Frame = { from, to, width: CHART_W, height: CHART_H, max: niceMax(peak) };
  const [lead] = series;
  const summary = `${title}: peak ${peak} ${series.map((s) => s.label.toLowerCase()).join(' or ')}.`;

  return (
    <Chart
      title={title}
      summary={summary}
      series={series}
      points={points}
      frame={frame}
      stepHours={stepHours}
    >
      {segments(points, bucketMs).map((run) => (
        <g key={run[0]!.t}>
          <path
            d={areaPath(run, lead.key, frame)}
            className={cn(lead.tone, 'fill-current opacity-15')}
          />
          {series.map((s) => (
            <path
              key={s.key}
              d={linePath(run, s.key, frame)}
              className={cn(s.tone, 'fill-none stroke-current')}
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </g>
      ))}
    </Chart>
  );
}
