import type { ReactNode } from 'react';
import { Gavel, Landmark } from 'lucide-react';
import type { Policy } from '@secret-hitler/core';
import { Character, PolicyFaceSvg } from '@/shared/components/art';
import { Badge, OfficeTag, RoleCard } from '@/shared/components/ui';
import { ROLE_META } from '@/shared/constants/game';
import { cn } from '@/shared/utils/cn';
import type { RecordHeader as Head } from '../../utils/recordCards';
import { Line, MiniBallot } from './RecordArt';

type Props = { head: Head; avatar: number; away: boolean; className?: string };

/** A stamp inked once as the sheet rises: it lands from above, a beat after the sheet. */
const LAND =
  'transition-[scale,opacity] delay-200 duration-300 ease-out starting:scale-150 starting:opacity-0';

/** The role card, turned up at game over, pinned to the portrait a beat after the stamps. */
const PIN =
  'transition-[translate,opacity] delay-300 duration-300 ease-spring starting:translate-y-3 starting:opacity-0';

/** The portrait in a brass medallion; executed, it greys under a red rubber stamp. */
function Medallion({ avatar, executed }: { avatar: number; executed: boolean }) {
  return (
    <span
      aria-hidden
      className="relative block shrink-0 rounded-full p-0.75 shadow-card foil-surface"
    >
      <span className="relative block size-18 overflow-hidden rounded-full bg-radial-[at_50%_30%] from-ink-700 to-ink-950 ring-1 ring-ink-950 sm:size-32">
        <Character
          avatar={avatar}
          className={cn('absolute inset-0 size-full', executed && 'opacity-55 grayscale')}
        />
        <span className="absolute inset-1 rounded-full border border-dotted border-brass/35" />
      </span>
      {executed && (
        <span className="absolute inset-0 grid place-items-center">
          <span
            className={cn(
              'stamp bg-ink-950/50 px-1 text-[0.625rem] text-fascist sm:px-1.5 sm:text-base',
              LAND,
            )}
          >
            Executed
          </span>
        </span>
      )}
    </span>
  );
}

function Count({ label, value, mark }: { label: string; value: number; mark: ReactNode }) {
  return (
    <span className="flex items-center gap-1">
      {mark}
      <span className="sr-only">{label} </span>
      <span className="font-display text-base leading-none font-bold tabular-nums">{value}</span>
    </span>
  );
}

const OFFICE_MARK = {
  president: <Landmark aria-hidden className="size-3.5 text-brass" />,
  chancellor: <Gavel aria-hidden className="size-3.5 text-paper" />,
};

const face = (policy: Policy) => (
  <PolicyFaceSvg policy={policy} className="h-4 w-auto rounded-[0.125rem]" />
);

function Totals({ summary }: { summary: Head['summary'] }) {
  const { elected, enacted, voted } = summary;
  const groups = [
    {
      title: 'Elected',
      counts: [
        { label: 'President', value: elected.president, mark: OFFICE_MARK.president },
        { label: 'Chancellor', value: elected.chancellor, mark: OFFICE_MARK.chancellor },
      ],
    },
    {
      title: 'Enacted',
      counts: [
        { label: 'Liberal', value: enacted.liberal, mark: face('liberal') },
        { label: 'Fascist', value: enacted.fascist, mark: face('fascist') },
      ],
    },
    {
      title: 'Voted',
      counts: [
        { label: 'Ja!', value: voted.ja, mark: <MiniBallot vote="ja" size="sm" /> },
        { label: 'Nein', value: voted.nein, mark: <MiniBallot vote="nein" size="sm" /> },
      ],
    },
  ];
  return (
    <dl className="grid grid-cols-[repeat(3,minmax(0,1fr))] gap-1.5 sm:grid-cols-1">
      {groups.map(({ title, counts }) => (
        <div
          key={title}
          className="rounded-sm border border-brass/20 bg-ink-950/45 px-1 py-1.5 text-center sm:flex sm:items-center sm:justify-between sm:px-3 sm:py-2"
        >
          <dt className="font-display text-[0.625rem] leading-none font-bold tracking-[0.18em] text-paper-muted uppercase sm:text-xs">
            {title}
          </dt>
          <dd className="mt-1.5 flex justify-center gap-2.5 sm:mt-0 sm:gap-4">
            {counts.map((c) => (
              <Count key={c.label} {...c} />
            ))}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * The dossier's head: the portrait medallion, the name in foil, the office sign they hold and
 * the stamps on file, then the totals. At game over their role card is pinned to the portrait.
 * Public facts only: the role arrives with the view, never before.
 */
export function RecordHeader({ head, avatar, away, className }: Props) {
  const { name, office, termLimited, executed, investigated, role } = head;
  const stamps = office || termLimited || investigated || executed || away || role;
  const wasRole = role ? `${name} was ${ROLE_META[role].label}` : undefined;
  return (
    <div className={cn('flex flex-col gap-3', className)}>
      <div className="flex items-center gap-3 sm:flex-col sm:gap-2 sm:text-center">
        <span className={cn('relative shrink-0', role && 'mr-2 sm:mr-0')}>
          <Medallion avatar={avatar} executed={executed !== null} />
          {role && (
            <span className={cn('absolute -right-4 -bottom-2 rotate-8 sm:-right-9', PIN)}>
              <span className="sm:hidden">
                <RoleCard role={role} size="xs" label={wasRole} />
              </span>
              <span className="max-sm:hidden">
                <RoleCard role={role} size="sm" label={wasRole} />
              </span>
            </span>
          )}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1.5 sm:items-center">
          <p className="truncate font-headline text-[1.75rem] leading-tight font-bold foil sm:text-3xl">
            {name}
          </p>
          {stamps && (
            <ul
              aria-label="On file"
              className="flex flex-wrap items-center gap-x-2.5 gap-y-2 sm:justify-center"
            >
              {office && (
                <li>
                  <OfficeTag
                    office={office === 'nominee' ? 'chancellor' : office}
                    nominee={office === 'nominee'}
                    size="md"
                  />
                </li>
              )}
              {role && (
                <li aria-hidden>
                  <Badge kind={role} />
                </li>
              )}
              {executed && (
                <li className="text-sm text-paper-muted">
                  <Line line={executed} />
                </li>
              )}
              {termLimited && (
                <li className={cn('stamp text-[0.625rem] text-paper-muted', LAND)}>Term-limited</li>
              )}
              {investigated && (
                <li className={cn('stamp text-[0.625rem] text-brass', LAND)}>
                  {investigated.text}
                </li>
              )}
              {away && (
                <li>
                  <Badge kind="away" />
                </li>
              )}
            </ul>
          )}
        </div>
      </div>
      <Totals summary={head.summary} />
    </div>
  );
}
