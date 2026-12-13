import { expect, test, type Page } from '@playwright/test';
import { WINNER, openPhone, playUntil, startGame } from '../helpers/players';

const SIZES = [
  { name: 'phone', width: 412, height: 839 },
  { name: 'small', width: 320, height: 568 },
  { name: 'landscape', width: 844, height: 390 },
  { name: 'tablet', width: 1024, height: 768 },
  { name: 'desktop', width: 1440, height: 900 },
];

test('shots', async ({ browser }) => {
  test.setTimeout(600_000);
  const phones: Page[] = await Promise.all(SIZES.map(() => openPhone(browser)));
  await startGame(phones, ['Ada', 'Ben', 'Cy', 'Dee', 'Eve']);
  await playUntil(phones, () => phones[0]!.getByRole('heading', { name: WINNER }).isVisible());
  for (const [i, p] of phones.entries()) {
    const { width, height } = SIZES[i]!;
    await p.setViewportSize({ width, height });
  }
  for (const [i, p] of phones.entries()) {
    await expect(p.getByRole('button', { name: 'Continue', exact: true })).toBeVisible({
      timeout: 15_000,
    });
    await p.waitForTimeout(800);
    await p.screenshot({ path: `/tmp/go-after/${SIZES[i]!.name}-1-win.png` });
    await p.getByRole('button', { name: 'Continue', exact: true }).click();
  }
  for (const [i, p] of phones.entries()) {
    const replay = p.getByRole('region', { name: 'Game replay' });
    await expect(replay).toBeVisible();
    await p.waitForTimeout(2000);
    await p.screenshot({ path: `/tmp/go-after/${SIZES[i]!.name}-2-over.png` });
    await p.getByRole('button', { name: 'Hide replay' }).click();
    await p.waitForTimeout(1500);
    await p.screenshot({ path: `/tmp/go-after/${SIZES[i]!.name}-3-hidden.png` });
    await p.getByRole('button', { name: 'Show replay' }).click();
    await replay.focus();
    await p.keyboard.press('End');
    await p.waitForTimeout(1500);
    await p.screenshot({ path: `/tmp/go-after/${SIZES[i]!.name}-4-cast.png` });
  }
});
