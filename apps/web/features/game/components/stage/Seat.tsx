import { memo, type CSSProperties } from 'react';
import { Check } from 'lucide-react';
import type { PlayerId, Role } from '@secret-hitler/core';
import { Chair, Character } from '@/shared/components/art';
import { Badge } from '@/shared/components/ui';
import { cn } from '@/shared/utils/cn';
import { haptic } from '@/shared/utils/haptics';
import type { BenchLamp, Desk, SeatPick } from '../../utils/benches';
import { DeskBallot, DeskBox, DeskDossier, DeskSign, RoleEnvelope } from './DeskProps';

/** Everything one bench draws, as plain data, so a bench re-renders only when its own changes. */
export type Bench = {
  id: PlayerId;
  name: string;
  isYou: boolean;
  alive: boolean;
  avatar: number;
  away: boolean;
  /** Place round the horseshoe from your bench, so the lamps come on in turn. */
  order: number;
  pick: SeatPick;
  /** Rings the pick in crimson instead of brass. */
  execution: boolean;
  /** The vote lamp and drape, from `benchLamp`. */
  lamp: BenchLamp;
  desk: Desk;
  termLimited: boolean;
  /** Shown only at game over. */
  role: Role | null;
  /** Public facts for screen readers: the art is hidden. */
  facts: string[];
  /** Travel for a sign or box arriving from elsewhere, from `travelVars`. */
  signFrom?: CSSProperties;
  boxFrom?: CSSProperties;
};

/** The bench's height in its own `em`; yours has the nameplate under the desk. */
export const BENCH_H = { you: 'h-[7.1em]', other: 'h-[6.3em]' } as const;

const TILE =
  'relative block w-full min-h-11 rounded-card border-2 text-center transition-[opacity,scale] duration-150';

/**
 * The vote lamp on the desk rim, in glass layers that only cross-fade: lit, dim amber once voted,
 * then the flares mounted over it, keyed so every bench's starts in the same commit.
 */
function VoteLamp({ lamp, order }: { lamp: BenchLamp; order: number }) {
  if (lamp.lamp === 'out') return <span data-vote-lamp="out" className="bench-lamp-out" />;
  return (
    <span
      data-vote-lamp={lamp.lamp === 'voted' ? 'voted' : ''}
      style={{ '--i': order } as CSSProperties}
      className="bench-lamp"
    >
      <span className="lamp-lit" />
      <span className="lamp-amber" />
      {lamp.division && (
        <span
          key={lamp.division.key}
          data-vote={lamp.division.vote}
          className={cn(
            'lamp-flare lamp-divide motion-essential',
            lamp.division.vote === 'ja' ? 'lamp-ja' : 'lamp-nein',
          )}
        />
      )}
      {lamp.house && (
        <span
          className={cn('lamp-flare lamp-house', lamp.house === 'flare' && 'lamp-house-flare')}
        />
      )}
    </span>
  );
}

/** A small brass tick on the plaque once the player has voted. Never how. */
function VotedTick() {
  return (
    <Check
      aria-hidden
      strokeWidth={3}
      className="mr-[0.25em] inline size-[1em] align-[-0.12em] transition-[opacity,scale] duration-200 starting:scale-0 starting:opacity-0"
    />
  );
}

function tone(pick: SeatPick, execution: boolean): string {
  switch (pick) {
    case 'off':
    case 'dim':
      return 'border-transparent';
    case 'target':
      return 'border-dashed border-brass/60 hover:border-brass active:scale-97';
    case 'selected':
      return cn(
        'active:scale-97',
        execution ? 'border-fascist bg-fascist/20' : 'border-brass bg-brass/15',
      );
    default: {
      const unreachable: never = pick;
      return unreachable;
    }
  }
}

/** The person: chair, figure, the desk with its lamp and plaque, then arms and props on top. */
function Seated({ bench }: { bench: Bench }) {
  const { isYou, alive, avatar, away, desk, lamp, name } = bench;
  const gone = !alive;
  return (
    <span aria-hidden className="absolute inset-0">
      <Chair className="absolute top-[1.6em] left-0 w-full" />
      <Character
        avatar={avatar}
        className={cn(
          'absolute top-[0.15em] left-[0.5em] w-[4em] transition-opacity duration-500',
          gone ? 'opacity-0' : away && 'opacity-50',
        )}
      />
      <span className="absolute! top-[3.75em] left-0 mt-0! chamber-desk">
        <VoteLamp lamp={lamp} order={bench.order} />
        {!isYou && (
          <span
            className={cn(
              'chamber-plate max-w-[150%]! text-[max(0.62em,0.6875rem)]! @md:text-[max(0.62em,0.8125rem)]!',
              gone && 'text-ink-600!',
            )}
          >
            {lamp.lamp === 'voted' && <VotedTick />}
            {name}
          </span>
        )}
      </span>
      <DeskBallot ballot={desk.ballot} avatar={avatar} hidden={gone} />
      {desk.sign && <DeskSign sign={desk.sign} from={bench.signFrom} />}
      {desk.box && <DeskBox key={desk.box.from} cards={desk.box.cards} from={bench.boxFrom} />}
      {desk.dossier && <DeskDossier />}
      {lamp.drape && (
        <span className={cn('bench-drape', lamp.drape === 'fresh' && 'bench-drape-in')} />
      )}
      {desk.envelope && <RoleEnvelope />}
    </span>
  );
}

/**
 * One bench in the chamber: the player in a high-backed chair behind a lacquer desk, hands on it,
 * the vote lamp on the rim and a brass plaque (your own has the gold nameplate below). What they
 * are doing lies on the desk: office sign, ballot, dispatch box, dossier, your role envelope.
 * Executed: the lamp is out, the chair empty, the bench draped. A button only while picking.
 */
function SeatView({ bench, onPick }: { bench: Bench; sig: string; onPick?: (id: PlayerId) => void }) {
  const { isYou, pick, facts, role, termLimited, away } = bench;
  const className = cn(
    TILE,
    isYou ? BENCH_H.you : BENCH_H.other,
    tone(pick, bench.execution),
    pick === 'dim' && 'opacity-40',
  );

  const content = (
    <>
      <Seated bench={bench} />
      {(away || termLimited) && (
        <span className="absolute top-0 right-0 flex flex-col gap-0.5">
          {away && <Badge kind="away" iconOnly className="bg-ink-950 shadow-card" />}
          {termLimited && <Badge kind="termLimited" iconOnly className="bg-ink-950 shadow-card" />}
        </span>
      )}
      {isYou && (
        <span className="absolute top-[6.15em] left-1/2 max-w-[150%] -translate-x-1/2 truncate rounded-sm px-[0.5em] py-[0.05em] font-display text-[max(0.95em,0.875rem)] leading-tight font-bold tracking-[0.12em] whitespace-nowrap text-ink-950 uppercase foil-surface">
          {bench.lamp.lamp === 'voted' && <VotedTick />}
          {bench.name}
          <span className="sr-only"> (you)</span>
        </span>
      )}
      {!isYou && <span className="sr-only">{bench.name}</span>}
      {role && (
        <Badge
          kind={role}
          className="absolute top-[calc(100%+0.3em)] left-1/2 z-1 w-max max-w-none -translate-x-1/2 shadow-card"
        />
      )}
      {facts.length > 0 && <span className="sr-only">, {facts.join(', ')}</span>}
    </>
  );

  if (pick === 'target' || pick === 'selected') {
    return (
      <button
        type="button"
        aria-pressed={pick === 'selected'}
        onClick={() => {
          haptic('tap');
          onPick?.(bench.id);
        }}
        className={className}
      >
        {content}
      </button>
    );
  }
  return <div className={className}>{content}</div>;
}

/** Benches re-render only when their own data (`sig`, its JSON) or the pick handler changes. */
export const Seat = memo(SeatView, (a, b) => a.sig === b.sig && a.onPick === b.onPick);
