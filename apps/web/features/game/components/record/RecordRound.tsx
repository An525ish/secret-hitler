import { InsigniaSvg } from '@/shared/components/art';
import { OfficeTag, PolicyCard } from '@/shared/components/ui';
import type { RecordCard, RecordOffice } from '../../utils/recordCards';
import { HandFan, Line, MiniBallot, Roundel, TallyPips } from './RecordArt';

/** The government they sat in: the sign, who put them up, the division and what came of it. */
function Government({ office }: { office: RecordOffice }) {
  return (
    <>
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <OfficeTag office={office.office} size="md" />
        <Line line={office.nomination} />
      </p>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-paper-muted">
        <span className="flex items-center gap-2">
          {office.tally && <TallyPips tally={office.tally} />}
          <Line line={office.result} className="text-paper" />
        </span>
        {office.outcome && (
          <span className="flex items-center gap-1.5">
            {office.enacted && (
              <span aria-hidden>
                <PolicyCard policy={office.enacted} size="xs" className="-my-1" />
              </span>
            )}
            {office.vetoed && <InsigniaSvg name="veto" className="size-6" />}
            <Line line={office.outcome} />
          </span>
        )}
      </div>
    </>
  );
}

/**
 * One round on the record, its number on a brass coin beside it. A round where they only
 * voted is one slim line with the ballot; anything more is a card.
 */
export function RecordRound({ card }: { card: RecordCard }) {
  const heading = (
    <h3 className="relative z-1 flex justify-center">
      <Roundel round={card.round} slim={card.slim} />
      <span className="sr-only">Round {card.round}</span>
    </h3>
  );

  if (card.slim && card.vote) {
    return (
      <li className="grid grid-cols-[2rem_minmax(0,1fr)] items-center gap-x-2.5">
        {heading}
        <p className="flex min-w-0 items-center gap-2 py-0.5 text-sm text-paper-muted sm:text-[0.9375rem]">
          <MiniBallot vote={card.vote.vote} />
          <Line line={card.vote.line} className="truncate" />
        </p>
      </li>
    );
  }

  const { office, vote, claim, powers } = card;
  return (
    <li className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-2.5">
      <div className="pt-2">{heading}</div>
      <div className="flex min-w-0 flex-col gap-2 rounded-card border border-brass/20 bg-ink-950/55 px-3 py-2.5 text-sm/5 text-paper sm:text-[0.9375rem]/5">
        {office && <Government office={office} />}
        {(vote || claim) && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-paper-muted">
            {vote && (
              <span className="flex items-center gap-2">
                <MiniBallot vote={vote.vote} />
                <Line line={vote.line} />
              </span>
            )}
            {claim && (
              <span className="flex items-center gap-2">
                <span aria-hidden>Claimed</span>
                <HandFan hand={claim.hand} />
                <span className="sr-only">{claim.line.text}</span>
              </span>
            )}
          </div>
        )}
        {powers.map(({ power, line }) => (
          <p key={line.text} className="flex items-center gap-2">
            <InsigniaSvg name={power} className="size-7 shrink-0" />
            <Line line={line} />
          </p>
        ))}
      </div>
    </li>
  );
}
