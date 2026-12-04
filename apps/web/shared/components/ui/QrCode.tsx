import { encode } from 'uqr';
import { cn } from '../../utils/cn';

type Props = { value: string; label: string; className?: string };

/**
 * QR as an inline SVG path: one unit square per dark module, rendered as text-free React.
 * Dark on paper with a quiet zone, because phone cameras need contrast, not theme colors.
 */
export function QrCode({ value, label, className }: Props) {
  const { size, data } = encode(value, { ecc: 'M', border: 2 });
  const path = data
    .flatMap((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : '')))
    .join('');

  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${size} ${size}`}
      shapeRendering="crispEdges"
      className={cn('rounded-card bg-paper', className)}
    >
      <path d={path} className="fill-ink-950" />
    </svg>
  );
}
