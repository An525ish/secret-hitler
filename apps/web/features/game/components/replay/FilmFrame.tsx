import { useId, type ReactNode } from 'react';
import { HAND_SIZE, type Office, type PlayerId } from '@secret-hitler/core';
import { Avatar, PolicyCard } from '@/shared/components/ui';
import { POWER_META } from '@/shared/constants/game';
import { formatClaimLabel } from '../../utils/claims';
import type { FilmFrame as Frame, FramePower } from '../../utils/filmStrip';

type Props = {
  frame: Exclude<Frame, { kind: 'cast' }>;
  who: (id: PlayerId) => { name: string; avatar: number };
  /** The TV: bigger medallions and cards, read from across the room. */
  big: boolean;
  className: string;
};

type RoundFrame = Extract<Frame, { kind: 'round' }>;

const OFFICE: Record<Office, string> = { president: 'President', chancellor: 'Chancellor' };

function Officer({
  id,
  office,
  who,
  big,
}: { id: PlayerId; office: Office } & Pick<Props, 'who' | 'big'>) {
  const { name, avatar } = who(id);
  return (
    <p className="flex min-w-0 items-center gap-2">
      <Avatar avatar={avatar} size={big ? 'lg' : 'sm'} />
      <span className="flex min-w-0 flex-col">
        <span className="truncate font-semibold">{name}</span>
        <span className="sr-only">, </span>
        <span className="truncate text-[0.85em] text-ink-800">{OFFICE[office]}</span>
      </span>
    </p>
  );
}

function powerText({ power, targetId }: FramePower, who: Props['who']): string {
  const target = targetId ? who(targetId).name : 'Someone';
  switch (power) {
    case 'investigate':
      return `Investigated ${target}`;
    case 'peek':
      return 'Peeked at the deck';
    case 'specialElection':
      return `Made ${target} President`;
    case 'execution':
      return `Executed ${target}`;
    default: {
      const unreachable: never = power;
      return unreachable;
    }
  }
}

function PowerLine({ power, who }: { power: FramePower; who: Props['who'] }) {
  const { icon: Icon } = POWER_META[power.power];
  const text = powerText(power, who);
  return (
    <p className="flex items-center gap-2">
      <Icon className="size-[1.25em] shrink-0" />
      {power.power === 'execution' ? <span className="stamp text-fascist">{text}</span> : text}
    </p>
  );
}

function Round({ frame, who, big }: { frame: RoundFrame } & Pick<Props, 'who' | 'big'>) {
  const { vote, policy, vetoed, power, claims } = frame;
  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        <Officer id={frame.presidentId} office="president" who={who} big={big} />
        <Officer id={frame.chancellorId} office="chancellor" who={who} big={big} />
      </div>
      {vote && (
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>
            {vote.ja} Ja, {vote.nein} Nein
          </span>{' '}
          <span className="stamp text-[0.85em] text-ink-950">
            {vote.passed ? 'Elected' : 'Failed'}
          </span>
        </p>
      )}
      {policy ? (
        <p className="flex items-center gap-2">
          <PolicyCard policy={policy} size={big ? 'sm' : 'xs'} />
          Enacted
        </p>
      ) : (
        vetoed && (
          <p>
            <span className="stamp text-ink-950">Vetoed</span>
          </p>
        )
      )}
      {power && <PowerLine power={power} who={who} />}
      {claims.length > 0 && (
        <ul className="flex flex-col gap-1 border-t border-ink-950/15 pt-2 text-[0.85em]">
          {claims.map(({ playerId, office, liberals }) => (
            <li key={`${playerId}-${office}`}>
              {who(playerId).name} claims{' '}
              {formatClaimLabel(liberals, office === 'president' ? HAND_SIZE : HAND_SIZE - 1)} as{' '}
              {OFFICE[office]}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function content(
  frame: Props['frame'],
  who: Props['who'],
  big: boolean,
): { title: string; body: ReactNode } {
  switch (frame.kind) {
    case 'round':
      return { title: `Round ${frame.round}`, body: <Round frame={frame} who={who} big={big} /> };
    case 'chaos':
      return {
        title: 'Chaos',
        body: (
          <>
            <PolicyCard policy={frame.policy} size={big ? 'sm' : 'xs'} />
            <p>Three failed elections. The top policy was enacted.</p>
          </>
        ),
      };
    default: {
      const unreachable: never = frame;
      return unreachable;
    }
  }
}

/** One round of the replay (or a chaos enactment), from public log entries only. */
export function FilmFrame({ frame, who, big, className }: Props) {
  const id = useId();
  const { title, body } = content(frame, who, big);
  return (
    <li aria-labelledby={id} className={className}>
      <h3 id={id} className="font-display text-[1.25em] font-black tracking-[0.2em] uppercase">
        {title}
      </h3>
      {body}
    </li>
  );
}
