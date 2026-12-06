import { cn } from '@/shared/utils/cn';
import { CodeTile } from '../CodeTile';
import { Divider } from '../Divider';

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
              className="h-18 w-15 border-brass/40 text-5xl shadow-print lg:h-28 lg:w-22 lg:text-7xl"
            />
          ))}
        </span>
      </h1>
      <p className="text-sm text-paper-muted">Read it out, or send the link.</p>
    </div>
  );
}
