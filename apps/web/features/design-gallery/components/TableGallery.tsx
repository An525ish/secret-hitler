'use client';

import { useState } from 'react';
import {
  apply,
  createGame,
  createSeededRng,
  project,
  type GameState,
  type LobbySeat,
  type PlayerId,
  type PlayerView,
} from '@secret-hitler/core';
import { Stage, shotFor, Z, type Shot } from '@/features/game';
import { Button } from '@/shared/components/ui';
import { Section } from './Section';

const NAMES = ['Alex', 'Sam', 'Priya', 'Jordan', 'Mei', 'Theo', 'Ruth', 'Omar', 'Ines', 'Kofi'];

/** Fixed boxes, so each stage's container orientation is known: about 375 × 420 and 900 × 420. */
const BOXES = [
  { label: 'portrait', className: 'aspect-[375/420] w-full max-w-[23.5rem]' },
  { label: 'landscape', className: 'aspect-[15/7] w-[min(56rem,calc(100vw-2rem))]' },
] as const;

/** The phone's turn tray, `CLOSEUP_COVER.compact.turn`. */
const TRAY_COVER = 0.5;

type Take = { label: string; shot: Shot };

const shotOf = (game: PlayerView, selected: PlayerId | null = null) =>
  shotFor({ game, viewer: game.viewerId, selected, moment: null });

function built(key: string, target: Shot['target'], zoom: number, more?: Partial<Shot>): Shot {
  return {
    key: `gallery:${key}`,
    target,
    zoom,
    drift: false,
    grade: 'none',
    fromMoment: false,
    ...more,
  };
}

/** Real shots from the President's and a bystander's views, then hand-built ones. */
function takesFor(state: GameState, ids: readonly PlayerId[]): Take[] {
  const presidentId = project(state, 'table').presidentId ?? ids[0];
  const bystanderId = ids.find((id) => id !== presidentId) ?? ids[0];
  const president = project(state, presidentId);
  const nominate = president.actions.find((a) => a.type === 'nominate');
  const nominee = nominate?.type === 'nominate' ? nominate.chancellorId : null;
  const voting = nominate ? apply(state, nominate, createSeededRng(1)) : state;
  const far = ids[Math.floor(ids.length / 2)];
  return [
    { label: 'Whole table', shot: shotOf(president) },
    { label: 'Waiting on the President', shot: shotOf(project(state, bystanderId)) },
    { label: 'Chancellor pick', shot: shotOf(president, nominee) },
    { label: 'Vote', shot: shotOf(project(voting, bystanderId)) },
    { label: 'Peek at the deck', shot: built('deck', { kind: 'deck' }, Z.deck) },
    {
      label: 'Execution',
      shot: built(`execution-${far}`, { kind: 'seat', id: far }, Z.max, {
        grade: 'execution',
        fromMoment: true,
      }),
    },
    { label: 'Game over', shot: built('crane', { kind: 'crane' }, Z.crane) },
  ];
}

/** A nominating game seen from Alex's seat, with every take framed on this table. */
function tableFor(n: number) {
  const seats = NAMES.slice(0, n).map((name, i) => ({ id: `p${i}`, name }));
  const state = createGame(seats, createSeededRng(1));
  const ids = seats.map((s) => s.id);
  const roster: LobbySeat[] = seats.map((s, i) => ({ ...s, avatar: i, connected: true }));
  return { n, game: project(state, ids[0]), roster, takes: takesFor(state, ids) };
}

const TABLES = [tableFor(5), tableFor(10)];
const LABELS = TABLES[0].takes.map((t) => t.label);

/** Dev only: the four reference stages and a shot picker to review framing, moves and cuts. */
export function TableGallery() {
  const [take, setTake] = useState(0);
  const [tray, setTray] = useState(false);
  const [cuts, setCuts] = useState(false);

  return (
    <Section title="Table">
      <p className="text-sm text-paper-muted">Pick a shot. Every table follows it.</p>
      <div role="group" aria-label="Shot" className="flex flex-wrap gap-2">
        {LABELS.map((label, i) => (
          <Button
            key={label}
            variant={take === i ? 'primary' : 'secondary'}
            aria-pressed={take === i}
            onClick={() => setTake(i)}
          >
            {label}
          </Button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          variant={tray ? 'primary' : 'secondary'}
          aria-pressed={tray}
          onClick={() => setTray((on) => !on)}
        >
          Show the tray
        </Button>
        <Button
          variant={cuts ? 'primary' : 'secondary'}
          aria-pressed={cuts}
          onClick={() => setCuts((on) => !on)}
        >
          Cut between shots
        </Button>
      </div>
      {TABLES.flatMap(({ n, game, roster, takes }) =>
        BOXES.map((box) => (
          <figure
            key={`${n}-${box.label}`}
            className={`flex flex-col gap-2 self-center ${box.className}`}
          >
            <figcaption className="text-xs text-paper-muted">
              {n} players, {box.label}
            </figcaption>
            <div className="relative min-h-0 flex-1">
              <Stage
                game={game}
                roster={roster}
                shot={takes[take].shot}
                surface="seat"
                yourTurn={!cuts}
                cover={tray ? TRAY_COVER : 0}
                className="absolute inset-0 rounded-card"
              />
            </div>
          </figure>
        )),
      )}
    </Section>
  );
}
