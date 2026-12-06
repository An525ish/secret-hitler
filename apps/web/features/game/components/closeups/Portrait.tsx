import { Character } from '@/shared/components/art';
import { cn } from '@/shared/utils/cn';

/** A small dossier photo in a brass rim, like the lobby's roll call. The name sits beside it. */
export function Portrait({ avatar, className }: { avatar: number; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        'relative block aspect-3/4 shrink-0 overflow-hidden rounded-sm border border-brass/55 bg-radial-[at_50%_30%] from-ink-700 to-ink-950 shadow-card',
        className,
      )}
    >
      <Character avatar={avatar} className="absolute inset-0 size-full" />
    </span>
  );
}
