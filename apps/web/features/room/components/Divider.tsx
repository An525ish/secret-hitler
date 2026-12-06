import { cn } from '@/shared/utils/cn';

/** Gold hairlines and diamonds around a small-caps line naming the section below. */
export function Divider({ label, className }: { label: string; className?: string }) {
  return (
    <div aria-hidden className={cn('flex items-center gap-2.5', className)}>
      <span className="h-px flex-1 bg-linear-to-r from-transparent to-brass/60" />
      <span className="size-1 rotate-45 bg-brass/70" />
      <span
        key={label}
        className="font-display text-xs font-semibold tracking-[0.24em] whitespace-nowrap text-brass uppercase transition-opacity duration-300 starting:opacity-0"
      >
        {label}
      </span>
      <span className="size-1 rotate-45 bg-brass/70" />
      <span className="h-px flex-1 bg-linear-to-l from-transparent to-brass/60" />
    </div>
  );
}
