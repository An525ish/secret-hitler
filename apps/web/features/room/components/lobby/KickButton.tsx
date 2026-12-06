import { UserX } from 'lucide-react';
import { cn } from '@/shared/utils/cn';

type Props = { name: string; onKick: () => void; className?: string };

/** The host's small kick mark on a player's corner, with a 44 px hit area round it. */
export function KickButton({ name, onKick, className }: Props) {
  return (
    <button
      type="button"
      aria-label={`Kick ${name}`}
      onClick={onKick}
      className={cn(
        "absolute grid size-5 place-items-center rounded-pill bg-ink-950/85 text-paper-muted ring-1 ring-ink-600 transition-transform duration-150 before:absolute before:-inset-3 before:content-[''] hover:text-fascist focus-visible:text-fascist active:scale-97",
        className,
      )}
    >
      <UserX aria-hidden className="size-3" />
    </button>
  );
}
