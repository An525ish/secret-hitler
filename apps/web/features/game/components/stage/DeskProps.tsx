import type { CSSProperties } from 'react';
import { Check, Gavel, Landmark, Search, X } from 'lucide-react';
import type { Office, Vote } from '@secret-hitler/core';
import { Arms } from '@/shared/components/art';
import { cn } from '@/shared/utils/cn';
import type { Desk } from '../../utils/benches';

/*
 * The props on a bench's desk, all art (the bench's screen-reader line says what they mean),
 * sized in the bench's `em`: the desk top is at 3.75em, the bench 5em wide.
 */

const SIGN: Record<Office, { label: string; icon: typeof Landmark; look: string }> = {
  president: { label: 'President', icon: Landmark, look: 'bg-brass text-ink-950' },
  chancellor: { label: 'Chancellor', icon: Gavel, look: 'surface-paper text-ink-950' },
};

/** The brass office sign standing on the desk; it slides over from the last holder (`from`). */
export function DeskSign({ sign, from }: { sign: NonNullable<Desk['sign']>; from?: CSSProperties }) {
  const { label, icon: Icon, look } = SIGN[sign.office];
  return (
    <span
      aria-hidden
      style={{ '--rest-x': '-50%', '--rest-y': '-100%', ...from } as CSSProperties}
      className={cn(
        'absolute top-[3.95em] left-1/2 desk-sign desk-travel text-[max(0.4em,0.5rem)]',
        look,
        (sign.nominee || sign.ghost) && 'outline-1 outline-offset-1 outline-brass outline-dashed',
        sign.ghost && 'opacity-60',
      )}
    >
      <Icon className="size-[1.15em]" strokeWidth={2.5} />
      {sign.nominee ? 'Nominee' : label}
    </span>
  );
}

function BallotBack({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'absolute inset-0 grid place-items-center rounded-[0.12em] border border-brass/45 seat-back',
        className,
      )}
    >
      <span className="size-[28%] rotate-45 border border-brass/60 p-[18%]">
        <span className="block size-full foil-surface" />
      </span>
    </span>
  );
}

function BallotFace({ vote, className }: { vote: Vote; className?: string }) {
  const ja = vote === 'ja';
  const Icon = ja ? Check : X;
  return (
    <span
      className={cn(
        'absolute inset-0 flex flex-col items-center justify-center gap-[6%] rounded-[0.12em] border font-display leading-none font-black',
        ja ? 'ballot-ja text-ink-950' : 'ballot-nein text-brass',
        className,
      )}
    >
      <Icon strokeWidth={3.5} className="size-[45%]" />
      <span className="text-[0.42em]">{ja ? 'JA!' : 'NEIN'}</span>
    </span>
  );
}

/**
 * A voter's ballot and arms. Cast: held up face down beside the head. At a division the table
 * watched: it comes down on the desk and flips face up, once, and the arms rest. Already counted
 * when the bench appeared: it just lies on the desk face up.
 */
export function DeskBallot({
  ballot,
  avatar,
  hidden,
}: {
  ballot: Desk['ballot'];
  avatar: number;
  hidden: boolean;
}) {
  const arms = cn('absolute top-[0.6em] left-0 w-full', hidden && 'opacity-0');
  if (!ballot) return <Arms avatar={avatar} className={arms} />;
  const { vote, reveal } = ballot;
  return (
    <>
      <span
        aria-hidden
        className={cn(
          'held-ballot',
          vote !== null && 'ballot-lying',
          vote !== null && !reveal && 'transition-none',
        )}
      >
        {vote === null ? (
          <BallotBack />
        ) : (
          <BallotFace vote={vote} className={cn(reveal && 'ballot-flip')} />
        )}
      </span>
      <Arms avatar={avatar} raised={vote === null} className={arms} />
    </>
  );
}

/** The sealed red dispatch box on the holder's desk, a brass pip per card inside. */
export function DeskBox({ cards, from }: { cards: number; from?: CSSProperties }) {
  return (
    <span
      aria-hidden
      style={{ '--rest-x': '-100%', '--rest-y': '-100%', '--travel': '500ms', ...from } as CSSProperties}
      className="absolute top-[3.95em] left-[5em] w-[1.5em] stage-dispatch desk-travel"
    >
      {[0, 1, 2].map((i) => (
        <span key={i} className={cn('dispatch-pip', i >= cards && 'opacity-0')} />
      ))}
    </span>
  );
}

/** The investigation folder on the President's desk while they look into someone. */
export function DeskDossier() {
  return (
    <span
      aria-hidden
      style={{ '--rest-x': '-100%', '--rest-y': '-100%' } as CSSProperties}
      className="absolute top-[3.95em] left-[5em] grid aspect-4/3 w-[1.5em] place-items-center rounded-[0.1em] dossier-folder desk-travel"
    >
      <Search className="size-1/2 opacity-70" strokeWidth={2.5} />
    </span>
  );
}

/** Your sealed role on the front of your desk. The button over it is in `SeatLayer`. */
export function RoleEnvelope() {
  return (
    <span
      aria-hidden
      className="absolute top-[4.9em] left-1/2 grid aspect-7/5 w-[1.7em] -translate-1/2 place-items-center rounded-[0.12em] border border-brass/70 envelope"
    >
      <span className="size-[0.5em] wax-seal" />
    </span>
  );
}
