import { Character, PolicyFaceSvg } from '@/shared/components/art';
import { Badge, OfficeTag, RoleCard } from '@/shared/components/ui';
import { ROLE_META } from '@/shared/constants/game';
import { cn } from '@/shared/utils/cn';
import type { RecordHeader as Head } from '../../utils/recordCards';
import { recordTotals, type RecordCount } from '../../utils/recordTotals';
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

/** A count's tag carrying its one visible label: the desk sign, the policy face, the ballot. */
function Mark({ count }: { count: RecordCount }) {
  switch (count.kind) {
    case 'office':
      return <OfficeTag aria-hidden office={count.key} />;
    case 'vote':
      return <MiniBallot vote={count.key} />;
    case 'policy':
      return (
        <span
          aria-hidden
          className="flex items-center gap-1 font-display text-[0.6875rem] leading-none font-bold tracking-wider text-paper uppercase"
        >
          <PolicyFaceSvg policy={count.key} className="h-5 w-auto rounded-[0.125rem]" />
          {count.label}
        </span>
      );
  }
}

/**
 * Number first, then the rule, then the tag. The numeral column is one width so they line up;
 * from 40rem the tag column is too, so every count is one width and centres as a column.
 */
function Count({ count }: { count: RecordCount }) {
  return (
    <p
      data-zero={count.value === 0 || undefined}
      className="grid min-w-0 grid-cols-[1.5rem_auto_minmax(0,1fr)] items-center justify-items-start gap-x-1 sm:grid-cols-[2rem_auto_5.25rem] sm:gap-x-2"
    >
      <span className="sr-only">{count.text}</span>
      <span
        aria-hidden
        className={cn(
          'justify-self-end font-display text-2xl leading-none font-black tabular-nums sm:text-[1.75rem]',
          count.value === 0 ? 'text-paper-muted' : 'foil',
        )}
      >
        {count.value}
      </span>
      <span aria-hidden className="record-rule" />
      <Mark count={count} />
    </p>
  );
}

/**
 * The three totals in one well, each its name between hairlines over its two counts: side by
 * side on phones, stacked from 40rem. Each count is spoken as one line ("Voted Nein once") and
 * what shows is hidden from the ear, so nothing reads twice.
 */
function Totals({ summary }: { summary: Head['summary'] }) {
  return (
    <ul
      aria-label="Totals"
      className="flex flex-col divide-y divide-brass/15 record-total px-3 py-0.5 sm:px-4"
    >
      {recordTotals(summary).map(({ title, counts }) => (
        <li key={title} className="flex flex-col gap-1.5 py-2 sm:gap-2 sm:py-2.5">
          <p
            aria-hidden
            className="flex items-center gap-2 font-display text-[0.625rem] leading-none font-bold tracking-[0.2em] text-brass uppercase"
          >
            <span className="h-px flex-1 bg-brass/30" />
            {title}
            <span className="h-px flex-1 bg-brass/30" />
          </p>
          <div className="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-x-3 gap-y-2 sm:grid-cols-[auto] sm:justify-center">
            {counts.map((count) => (
              <Count key={count.key} count={count} />
            ))}
          </div>
        </li>
      ))}
    </ul>
  );
}

/**
 * The dossier's head: the portrait medallion, the name on a brass plate, the office sign they
 * hold and the stamps on file, then the totals. At game over their role card is pinned to the
 * portrait. Public facts only: the role arrives with the view, never before.
 */
export function RecordHeader({ head, avatar, away, className }: Props) {
  const { name, office, termLimited, executed, investigated, role } = head;
  const stamps = office || termLimited || investigated || executed || away || role;
  const wasRole = role ? `${name} was ${ROLE_META[role].label}` : undefined;
  return (
    <div className={cn('flex flex-col gap-3 sm:gap-4', className)}>
      <div className="flex items-center gap-3 sm:flex-col sm:gap-0 sm:text-center">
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
        <div className="flex min-w-0 flex-1 flex-col gap-2 sm:items-center">
          <p className="relative record-nameplate text-lg leading-none sm:-mt-3 sm:text-2xl sm:leading-none">
            {name}
          </p>
          {stamps && (
            <ul
              aria-label="On file"
              className="flex flex-wrap items-center gap-x-2.5 gap-y-2 sm:mt-1 sm:justify-center"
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
