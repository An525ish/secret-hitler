import type { CSSProperties } from 'react';
import { Check, Search, X } from 'lucide-react';
import type { Role, Vote } from '@secret-hitler/core';
import { Arms } from '@/shared/components/art';
import { OfficeTag } from '@/shared/components/ui';
import { ROLE_META } from '@/shared/constants/game';
import { cn } from '@/shared/utils/cn';
import type { Desk } from '../../utils/benches';

/*
 * The props on a bench's desk, all art (the bench's screen-reader line says what they mean),
 * sized in the bench's `em`: the desk top is at 3.75em, the bench 5em wide. The hands rest
 * 1.6 to 2.1em from each side, so the box between them looks held and the counted ballot
 * stands past the right elbow. `benchBox.ts` measures the sign and ballot: change both together.
 */

/**
 * The brass office sign over the head, its foot on the hat's crown and the same size on every
 * bench (yours too). It slides over from the last holder's head (`from`).
 */
export function DeskSign({
  sign,
  from,
}: {
  sign: NonNullable<Desk['sign']>;
  from?: CSSProperties | undefined;
}) {
  return (
    <OfficeTag
      aria-hidden
      office={sign.office}
      nominee={sign.nominee}
      ghost={sign.ghost}
      size="sign"
      style={{ '--rest-x': '-50%', '--rest-y': '-100%', ...from } as CSSProperties}
      className="absolute top-[0.9em] left-1/2 z-1 desk-travel text-[max(calc(0.4em/var(--you,1)),0.5rem)]"
    />
  );
}

/**
 * At game over, the bench's role on a sign in its faction's fill, where the office sign stands:
 * same size and foot, so `benchBox.ts` already keeps it whole (CHANCELLOR is wider).
 */
export function RoleSign({ role }: { role: Role }) {
  const { label, icon: Icon, surface } = ROLE_META[role];
  return (
    <span
      aria-hidden
      data-role-sign
      className={cn(
        // Fixed layout height so Big Shoulders swapping in cannot grow past what `benchBox` frames.
        'absolute top-[0.9em] left-1/2 box-border h-[calc(1.22em+2px)] -translate-x-1/2 -translate-y-full overflow-hidden border text-[max(calc(0.4em/var(--you,1)),0.5rem)] text-paper desk-sign',
        surface,
      )}
    >
      <Icon className="size-[1em]" />
      {label}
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
 * A voter's ballot and arms. Cast: held up face down beside the head, elbow on the desk. At a
 * division the table watched: it comes down to stand at the desk's right end, past the elbow,
 * and flips face up, once, and the arms rest. Already counted when the bench appeared: it just
 * stands there face up.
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
          vote !== null && 'ballot-counted',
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

/** The sealed red dispatch box between the holder's hands, a brass pip per card inside. */
export function DeskBox({ cards, from }: { cards: number; from?: CSSProperties | undefined }) {
  return (
    <span
      aria-hidden
      style={
        { '--rest-x': '-50%', '--rest-y': '-100%', '--travel': '500ms', ...from } as CSSProperties
      }
      className="absolute top-[3.95em] left-1/2 w-[1.25em] stage-dispatch desk-travel"
    >
      {[0, 1, 2].map((i) => (
        <span key={i} className={cn('dispatch-pip', i >= cards && 'opacity-0')} />
      ))}
    </span>
  );
}

/** The investigation folder between the President's hands while they look into someone. */
export function DeskDossier() {
  return (
    <span
      aria-hidden
      style={{ '--rest-x': '-50%', '--rest-y': '-100%' } as CSSProperties}
      className="absolute top-[3.95em] left-1/2 grid aspect-4/3 w-[1.25em] place-items-center rounded-[0.1em] dossier-folder desk-travel"
    >
      <Search className="size-1/2 opacity-70" strokeWidth={2.5} />
    </span>
  );
}

/** Your sealed role on the front of your desk. The button over it is in `SeatLayer`. */
export function DeskEnvelope() {
  return (
    <span
      aria-hidden
      className="absolute top-[4.9em] left-1/2 grid aspect-7/5 w-[1.7em] -translate-1/2 place-items-center rounded-[0.12em] border border-brass/70 envelope"
    >
      <span className="size-[0.5em] wax-seal" />
    </span>
  );
}
