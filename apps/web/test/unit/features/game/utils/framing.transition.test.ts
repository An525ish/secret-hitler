import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Z, type Shot } from '../../../../../features/game/utils/camera.ts';
import { transitionFor, type Transition } from '../../../../../features/game/utils/framing.ts';
import { CRANE, WIDE, seat } from '../../../../helpers/framingCases.ts';
import { shotOf } from '../../../../helpers/shots.ts';

const plain = (key: string) => shotOf(seat('a'), Z.seat, { key });
const moment = (key: string) => shotOf(WIDE, Z.wide, { key, fromMoment: true });
const crane = (key: string) => shotOf(CRANE, Z.wide, { key });

/** Every shot change (different keys) and how a waiting phone or desktop takes it. */
const CHANGES: [Shot, Shot, Transition][] = [
  [plain('a'), plain('b'), 'cut'],
  [plain('a'), moment('b'), 'move'],
  [moment('a'), plain('b'), 'move'],
  [moment('a'), moment('b'), 'move'],
  [plain('a'), crane('b'), 'move'],
  [crane('a'), plain('b'), 'cut'],
];

/** Every turn and reduced-motion setting. */
const SETTINGS = [false, true].flatMap((yourTurn) =>
  [false, true].map((reducedMotion) => ({ yourTurn, reducedMotion })),
);

test('transitionFor: first paint, reconnect and resize never swoop', () => {
  for (const setting of SETTINGS) {
    for (const next of [plain('k'), moment('k'), crane('k')]) {
      for (const prev of [null, plain('k'), moment('k')]) {
        assert.equal(transitionFor({ prev, next, ...setting }), 'none');
      }
    }
  }
});

test('transitionFor: reduced motion always cuts', () => {
  for (const [prev, next] of CHANGES) {
    const label = `${prev.key}->${next.key}`;
    assert.equal(transitionFor({ prev, next, yourTurn: false, reducedMotion: true }), 'cut', label);
    assert.equal(transitionFor({ prev, next, yourTurn: true, reducedMotion: true }), 'cut', label);
  }
});

test("transitionFor: moves on the viewer's turn, in and out of moments and onto the crane", () => {
  for (const [prev, next, waiting] of CHANGES) {
    const noMotion = { reducedMotion: false } as const;
    assert.equal(transitionFor({ prev, next, ...noMotion, yourTurn: true }), 'move');
    assert.equal(transitionFor({ prev, next, ...noMotion, yourTurn: false }), waiting);
  }
});
