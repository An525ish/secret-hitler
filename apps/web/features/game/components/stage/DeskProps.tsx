import { useEffect, useState, type CSSProperties } from 'react';
import { Search } from 'lucide-react';
import type { Role } from '@secret-hitler/core';
import { Arms } from '@/shared/components/art';
import { OfficeTag } from '@/shared/components/ui';
import { ROLE_META } from '@/shared/constants/game';
import { cn } from '@/shared/utils/cn';
import type { Desk } from '../../utils/benches';
import { BallotFace } from '../closeups/Ballot';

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

const ARMS = 'absolute top-[0.6em] left-0 w-full transition-opacity duration-300';

/** How long a ballot takes to go down (`ballot-leaving`), then it is unmounted. */
const LEAVE_MS = 350;

type Ballot = NonNullable<Desk['ballot']>;

/**
 * A voter's ballot and arms. Cast: a small face-down ballot in the raised hand beside the head,
 * elbow on the desk. Once everyone has voted it is replaced by the larger `counted-ballot`, face
 * up (the Ja! or Nein ballot of the voter's own tray), turning once when the table watched the
 * division; already counted when the bench appeared, it is just face up. When `ballotOf` takes it
 * away (the next nomination) it goes down and fades while the arms lower, both over a moment,
 * never a cut. The small card sits behind the hand; the large one is over the arm, so the arm
 * never hides its word.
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
  // The last ballot, kept while it goes down. Adjusted during render, only when its fields change.
  const [last, setLast] = useState<Ballot | null>(ballot);
  if (ballot && (last?.vote !== ballot.vote || last.reveal !== ballot.reveal)) setLast(ballot);
  const leaving = !ballot && last !== null;
  useEffect(() => {
    if (!leaving) return;
    const done = setTimeout(() => setLast(null), LEAVE_MS);
    return () => clearTimeout(done);
  }, [leaving]);

  const shown = ballot ?? last;
  if (!shown) return <Arms avatar={avatar} className={cn(ARMS, hidden && 'opacity-0')} />;

  // Rest and raised arms cross-fade, so lowering the hand is as smooth as the card going.
  const holding = !leaving;
  const arms = (
    <>
      <Arms avatar={avatar} className={cn(ARMS, (holding || hidden) && 'opacity-0')} />
      <Arms
        avatar={avatar}
        raised
        className={cn(ARMS, 'starting:opacity-0', (!holding || hidden) && 'opacity-0')}
      />
    </>
  );
  const away = leaving && 'ballot-leaving';
  // `[&>span]`: the printed face's corners are the tray's 0.75rem, too round for a card this small.
  if (shown.vote === null) {
    return (
      <>
        <span aria-hidden className={cn('held-ballot', away)}>
          <BallotBack />
        </span>
        {arms}
      </>
    );
  }
  return (
    <>
      {arms}
      <span aria-hidden className={cn('counted-ballot', away)}>
        <span
          className={cn(
            'absolute inset-0 [&>span]:rounded-[0.14em]',
            shown.reveal && 'ballot-flip',
          )}
        >
          <BallotFace vote={shown.vote} />
        </span>
      </span>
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
