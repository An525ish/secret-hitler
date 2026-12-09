import { test } from 'node:test';
import assert from 'node:assert/strict';
import { playerRecord } from '../../../../../features/game/utils/playerRecord.ts';
import { recordHeader } from '../../../../../features/game/utils/recordCards.ts';
import { recordTotals } from '../../../../../features/game/utils/recordTotals.ts';
import { story } from '../../../../helpers/records.ts';
import { view } from '../../../../helpers/views.ts';

const spoken = (summary: Parameters<typeof recordTotals>[0]) =>
  recordTotals(summary).flatMap((t) => t.counts.map((c) => c.text));

test('recordTotals: one spoken line per count, said the way the table would', () => {
  assert.deepEqual(
    spoken({
      elected: { president: 2, chancellor: 1 },
      enacted: { liberal: 1, fascist: 3 },
      voted: { ja: 4, nein: 1 },
    }),
    [
      'Elected President 2 times',
      'Elected Chancellor once',
      'Enacted 1 Liberal policy',
      'Enacted 3 Fascist policies',
      'Voted Ja! 4 times',
      'Voted Nein once',
    ],
  );
});

test('recordTotals: zeros read calmly, never "0 times"', () => {
  assert.deepEqual(
    spoken({
      elected: { president: 0, chancellor: 0 },
      enacted: { liberal: 0, fascist: 0 },
      voted: { ja: 0, nein: 0 },
    }),
    [
      'Never elected President',
      'Never elected Chancellor',
      'Enacted no Liberal policies',
      'Enacted no Fascist policies',
      'Never voted Ja!',
      'Never voted Nein',
    ],
  );
});

test('recordTotals: each count has one visible label and its title is not repeated in it', () => {
  const { president, states } = story();
  const game = view(states.failed, president);
  const totals = recordTotals(recordHeader(game, playerRecord(game, president)).summary);
  assert.deepEqual(
    totals.map((t) => t.title),
    ['Elected', 'Enacted', 'Voted'],
  );
  for (const { title, counts } of totals) {
    for (const count of counts) {
      assert.ok(!count.label.includes(title), `${count.label} repeats ${title}`);
      assert.ok(count.text.includes(count.label));
    }
  }
});
