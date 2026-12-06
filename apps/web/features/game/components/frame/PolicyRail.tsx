'use client';

import { memo, useId, type CSSProperties } from 'react';
import type { BoardView, Party, Policy, Power } from '@secret-hitler/core';
import { FASCIST_POLICIES_TO_WIN, LIBERAL_POLICIES_TO_WIN } from '@secret-hitler/core';
import { CARD, PolicyFaceArt } from '@/shared/components/art';
import { ROLE_META } from '@/shared/constants/game';
import { useSettled } from '@/shared/hooks/useSettled';
import { cn } from '@/shared/utils/cn';
import { stampsIn } from '@/shared/utils/settled';
import {
  BODY,
  DecoRule,
  Engraved,
  Fan,
  Mark,
  RAIL,
  RAIL_HEIGHT,
  RailDefs,
  columnPath,
  railFill,
  wellTop,
} from './RailArt';

type Props = {
  party: Party;
  board: BoardView;
  /** Opens the boards sheet. Stable, so a rail re-renders only when its track changes. */
  onBoards: () => void;
};

const TOTAL: Record<Party, number> = {
  liberal: LIBERAL_POLICIES_TO_WIN,
  fascist: FASCIST_POLICIES_TO_WIN,
};

/** The fifth Fascist policy unlocks the veto; its seal sits on that well. */
const VETO_SLOT = 4;
const MID = RAIL.width / 2;
const { x: WX, width: WW, height: WH } = RAIL.well;
/** A face sits in its well with a hair of the recess showing round it, 5 by 7 like a card. */
const FACE_W = 20;
const FACE_H = (FACE_W * CARD.height) / CARD.width;

const EDGE: Record<Party, { edge: string; art: string }> = {
  liberal: {
    edge: 'w-[calc(var(--rail-w)+env(safe-area-inset-left))] pl-[env(safe-area-inset-left)]',
    art: 'xMinYMid meet',
  },
  fascist: {
    edge: 'w-[calc(var(--rail-w)+env(safe-area-inset-right))] pr-[env(safe-area-inset-right)]',
    art: 'xMaxYMid meet',
  },
};

/** The art's height for the rail's width, so the frame can lift it clear of a close-up. */
const ART_STYLE = {
  '--rail-art-h': `calc(var(--rail-w) * ${RAIL_HEIGHT / RAIL.width})`,
} as CSSProperties;

function railLabel(party: Party, enacted: number, vetoUnlocked: boolean): string {
  const veto = party === 'fascist' && vetoUnlocked ? ', veto unlocked' : '';
  return `${ROLE_META[party].label} policies: ${enacted} of ${TOTAL[party]}${veto}. Open the board.`;
}

/**
 * One policy track as a lacquered brass column, centred on its side edge: Liberal on the left,
 * Fascist on the right. A stepped cap holds the party mark and the count in foil; below it a
 * recessed well per slot, slot 1 at the top and the crowned win well last, then a stepped foot.
 * An enacted policy fills its well with the card's own face. The whole column is one button
 * that opens the boards sheet. A well stamps in only when it fills while on screen, and a track
 * filled to its win glows once.
 */
export const PolicyRail = memo(
  function PolicyRail({ party, board, onBoards }: Props) {
    const p = `rail-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
    const total = TOTAL[party];
    const enacted = board[party];
    const powers: readonly (Power | null)[] = party === 'fascist' ? board.powers : [];
    const veto = party === 'fascist' && board.vetoUnlocked;
    const settled = useSettled(enacted);
    const won = enacted >= total && stampsIn(total - 1, settled, enacted);

    return (
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={railLabel(party, enacted, veto)}
        onClick={onBoards}
        style={ART_STYLE}
        className={cn('pointer-events-auto policy-rail', EDGE[party].edge, won && 'rail-win')}
      >
        <svg
          aria-hidden
          viewBox={`0 0 ${RAIL.width} ${RAIL_HEIGHT}`}
          preserveAspectRatio={EDGE[party].art}
          className="rail-art"
        >
          <RailDefs p={p} party={party} powers={powers} />
          <Column p={p} />
          <Head p={p} party={party} enacted={enacted} settled={settled} />
          {Array.from({ length: total }, (_, i) => (
            <Well
              key={i}
              p={p}
              party={party}
              index={i}
              win={i === total - 1}
              filled={i < enacted}
              stamp={stampsIn(i, settled, enacted)}
              power={powers[i] ?? null}
            />
          ))}
          {total < RAIL.rows && <Fan p={p} y={wellTop(total)} />}
          {veto && <VetoSeal p={p} />}
          <DecoRule p={p} y={BODY.bottom - 2.6} />
        </svg>
      </button>
    );
  },
  (a, b) =>
    a.party === b.party &&
    a.onBoards === b.onBoards &&
    a.board[a.party] === b.board[b.party] &&
    (a.party === 'liberal' ||
      (a.board.vetoUnlocked === b.board.vetoUnlocked &&
        a.board.powers.join() === b.board.powers.join())),
);

/** Lacquer warmed by the party's colour, a sheen down its length, a foil rim and an inner rule. */
function Column({ p }: { p: string }) {
  const d = columnPath();
  return (
    <>
      <path d={d} fill={railFill(p, 'lacquer')} />
      <path d={d} fill={railFill(p, 'tint')} />
      <path d={d} fill={railFill(p, 'sheen')} />
      <path
        d={d}
        fill="none"
        stroke={railFill(p, 'foil')}
        strokeWidth={1.4}
        vectorEffect="non-scaling-stroke"
      />
      <rect
        x={3}
        y={BODY.top + 1.6}
        width={RAIL.width - 6}
        height={BODY.bottom - BODY.top - 3.2}
        rx={1.2}
        fill="none"
        className="stroke-brass/25"
        strokeWidth={1}
        vectorEffect="non-scaling-stroke"
      />
    </>
  );
}

/** The cap: the party mark in brass over the count in foil, which drops in when it changes. */
function Head(props: { p: string; party: Party; enacted: number; settled: number }) {
  const { p, party, enacted, settled } = props;
  return (
    <>
      <Mark p={p} name="mark" x={MID} y={12} size={9.5} className="text-brass" />
      <g key={enacted} className={cn(stampsIn(enacted - 1, settled, enacted) && 'rail-stamp')}>
        <text
          x={MID}
          y={26}
          textAnchor="middle"
          className="font-display font-black"
          fill={railFill(p, 'foil')}
        >
          <tspan fontSize={12.5}>{enacted}</tspan>
          <tspan fontSize={7} className="fill-paper/70">
            /{TOTAL[party]}
          </tspan>
        </text>
      </g>
      <DecoRule p={p} y={RAIL.head - 3.2} />
    </>
  );
}

function Well(props: {
  p: string;
  party: Policy;
  index: number;
  win: boolean;
  filled: boolean;
  stamp: boolean;
  power: Power | null;
}) {
  const { p, party, index, win, filled, stamp, power } = props;
  const top = wellTop(index);
  const cy = top + WH / 2;
  return (
    <g>
      {/* The recess: dark, shadowed along its top edge, caught by light along its lip. */}
      <rect x={WX} y={top} width={WW} height={WH} rx={1.6} className="fill-ink-950/90" />
      {win && !filled && <rect x={WX} y={top} width={WW} height={WH} rx={1.6} fill={railFill(p, 'glow')} />}
      <path d={`M${WX + 1} ${top + 0.7}H${WX + WW - 1}`} className="stroke-ink-950" strokeWidth={1.2} />
      <path d={`M${WX + 1.2} ${top + WH - 0.4}H${WX + WW - 1.2}`} className="stroke-brass/30" strokeWidth={0.5} />
      <rect
        x={WX}
        y={top}
        width={WW}
        height={WH}
        rx={1.6}
        fill="none"
        stroke={win ? railFill(p, 'foil') : undefined}
        className={cn(!win && (filled ? 'stroke-brass/60' : 'stroke-brass/22'))}
        strokeWidth={win ? 1.6 : 1}
        vectorEffect="non-scaling-stroke"
      />
      {filled ? (
        <g className={cn(stamp && 'rail-stamp')}>
          <svg
            x={MID - FACE_W / 2}
            y={cy - FACE_H / 2}
            width={FACE_W}
            height={FACE_H}
            viewBox={`0 0 ${CARD.width} ${CARD.height}`}
          >
            <g className="rail-face-mini">
              <PolicyFaceArt p={p} policy={party} detail="mini" />
            </g>
            <g className="rail-face-full">
              <PolicyFaceArt p={p} policy={party} detail="full" />
            </g>
          </svg>
        </g>
      ) : win ? (
        <Engraved p={p} name="trophy" x={MID} y={cy} size={12} bright />
      ) : (
        power && <Engraved p={p} name={power} x={MID} y={cy} size={10.5} />
      )}
      {win && <Crown p={p} y={top} />}
    </g>
  );
}

/** The win well's crown: three foil points on its top edge. */
function Crown({ p, y }: { p: string; y: number }) {
  const d = `M${MID - 4.4} ${y + 0.6}V${y - 2.2}L${MID - 2.2} ${y - 0.8}L${MID} ${y - 3}L${MID + 2.2} ${y - 0.8}L${MID + 4.4} ${y - 2.2}V${y + 0.6}Z`;
  return <path d={d} fill={railFill(p, 'foil')} className="stroke-ink-950" strokeWidth={0.5} />;
}

/** The veto, unlocked: an oxblood wax seal in a brass ring on the fifth well's inner corner. */
function VetoSeal({ p }: { p: string }) {
  const x = WX + 2.6;
  const y = wellTop(VETO_SLOT) + 3;
  return (
    <g>
      <circle cx={x} cy={y} r={4.6} className="fill-fascist-deep stroke-ink-950" strokeWidth={0.8} />
      <circle cx={x} cy={y} r={3.7} fill="none" stroke={railFill(p, 'foil')} strokeWidth={0.7} />
      <Mark p={p} name="veto" x={x} y={y} size={4.6} className="text-paper" />
    </g>
  );
}
