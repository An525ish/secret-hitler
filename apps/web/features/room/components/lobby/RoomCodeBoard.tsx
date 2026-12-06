import { cn } from '@/shared/utils/cn';
import { CodeTile } from '../CodeTile';
import { Divider } from '../Divider';

/** Long enough for the board to land when it drops in with the page (`transitions.css`). */
const FLIP_AFTER_MS = 500;

/** The room code on brass split-flap tiles, flipping in one by one: the page's headline. */
export function RoomCodeBoard({ code, className }: { code: string; className?: string }) {
  return (
    <div className={cn('flex flex-col items-center gap-3 text-center', className)}>
      <Divider label="Room code" className="w-full max-w-80" />
      <h1>
        <span className="sr-only">Room code {code}</span>
        <span aria-hidden className="grid grid-cols-4 gap-2 sm:gap-3">
          {[...code].map((char, i) => (
            <CodeTile
              key={i}
              char={char}
              order={i}
              delay={FLIP_AFTER_MS}
              className="h-18 w-15 border-brass/40 text-5xl shadow-print lg:h-20 lg:w-16 lg:text-6xl 2xl:h-24 2xl:w-19 2xl:text-7xl"
            />
          ))}
        </span>
      </h1>
      <p className="text-sm text-paper-muted">Read it out, or send the link.</p>
    </div>
  );
}
