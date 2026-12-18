import { useState, type PointerEvent, type ReactNode } from 'react';
import { cn } from '@/shared/utils/cn';
import { nearest, timeTicks, type Frame } from '../utils/chart';
import { CARD } from './Section';

export const CHART_W = 600;
export const CHART_H = 160;

export type Series<K extends string> = { key: K; label: string; tone: string };
type Point<K extends string> = { t: number } & Record<K, number>;

const HOUR_MINUTE = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' });
const WEEKDAY = new Intl.DateTimeFormat(undefined, { weekday: 'short' });
const WEEKDAY_TIME = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

type Props<K extends string> = {
  title: string;
  /** Read by screen readers in place of the drawing. */
  summary: string;
  series: readonly Series<K>[];
  points: readonly Point<K>[];
  frame: Frame;
  stepHours: number;
  /** Bars span a bucket from `t`: hover and the guide line aim at its middle. */
  bucketMs?: number;
  children: ReactNode;
};

/** Card, legend, axes, ticks and hover readout around an SVG drawn by LineChart or BarChart. */
export function Chart<K extends string>({
  title,
  summary,
  series,
  points,
  frame,
  stepHours,
  bucketMs = 0,
  children,
}: Props<K>) {
  const [hover, setHover] = useState<Point<K> | null>(null);
  const span = frame.to - frame.from;
  const pct = (t: number) => ((t - frame.from) / span) * 100;
  const days = stepHours >= 24;

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const t = frame.from + ((e.clientX - rect.left) / rect.width) * span;
    setHover(nearest(points, t - bucketMs / 2));
  };

  const at = hover ? pct(hover.t + bucketMs / 2) : 0;

  return (
    <figure className={cn(CARD, 'flex flex-col gap-3 p-4')}>
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 className="text-base font-semibold">{title}</h3>
        <ul className="flex flex-wrap gap-1.5 text-xs text-paper-muted">
          {series.map((s) => (
            <li
              key={s.key}
              className="flex items-center gap-1.5 rounded-pill bg-ink-800 px-2.5 py-1 ring-1 ring-ink-700 ring-inset"
            >
              <span aria-hidden className={cn('size-2.5 rounded-pill bg-current', s.tone)} />
              {s.label}
            </li>
          ))}
        </ul>
      </figcaption>

      <div className="relative pl-8">
        <span className="absolute top-0 left-0 text-xs text-paper-muted tabular-nums">
          {frame.max}
        </span>
        <span className="absolute bottom-6 left-0 text-xs text-paper-muted">0</span>

        <div
          role="img"
          aria-label={summary}
          className="relative h-40 touch-pan-y"
          onPointerMove={onMove}
          onPointerDown={onMove}
          onPointerLeave={() => setHover(null)}
        >
          <svg
            aria-hidden
            viewBox={`0 0 ${CHART_W} ${CHART_H}`}
            preserveAspectRatio="none"
            className="absolute inset-0 size-full overflow-visible"
          >
            {[0, 0.5, 1].map((f) => (
              <line
                key={f}
                x1={0}
                x2={CHART_W}
                y1={CHART_H * f}
                y2={CHART_H * f}
                className="stroke-ink-700"
                strokeDasharray={f === 1 ? undefined : '4 6'}
                vectorEffect="non-scaling-stroke"
              />
            ))}
            {children}
          </svg>

          {points.length === 0 && (
            <p className="absolute inset-0 grid place-items-center text-sm text-paper-muted">
              No data yet. The first sample lands a minute after the server starts.
            </p>
          )}

          {hover && (
            <>
              <span
                aria-hidden
                className="pointer-events-none absolute inset-y-0 w-px bg-paper/40"
                style={{ left: `${at}%` }}
              />
              <span
                aria-hidden
                className="pointer-events-none absolute top-1 z-10 flex flex-col gap-0.5 rounded-lg bg-ink-950/95 px-2.5 py-1.5 text-xs whitespace-nowrap shadow-card ring-1 ring-brass/25"
                style={
                  at > 60
                    ? { right: `${100 - at}%`, marginRight: 8 }
                    : { left: `${at}%`, marginLeft: 8 }
                }
              >
                <span className="text-paper-muted">
                  {(days ? WEEKDAY_TIME : HOUR_MINUTE).format(hover.t)}
                </span>
                {series.map((s) => (
                  <span key={s.key} className="flex items-center gap-1.5 tabular-nums">
                    <span className={cn('size-2 rounded-pill bg-current', s.tone)} />
                    {s.label}: {hover[s.key]}
                  </span>
                ))}
              </span>
            </>
          )}
        </div>

        <div aria-hidden className="relative mt-1 h-5 text-xs text-paper-muted">
          {timeTicks(frame.from, frame.to, stepHours).map((t) => (
            <span
              key={t}
              className="absolute -translate-x-1/2 tabular-nums"
              style={{ left: `${pct(t)}%` }}
            >
              {(days ? WEEKDAY : HOUR_MINUTE).format(t)}
            </span>
          ))}
        </div>
      </div>
    </figure>
  );
}
