import { expect, test, type Locator, type Page } from '@playwright/test';
import {
  WINNER,
  bannerTitle,
  openPhone,
  playUntil,
  seatButtons,
  startGame,
} from '../helpers/players';

const NAMES = ['Ada', 'Ben', 'Cy', 'Dee', 'Eve'];
/** Faces sit in the card's `aria-hidden` art (screen readers hear a live line), so match the DOM. */
const POLICY_FACE = '[aria-label="Liberal policy"], [aria-label="Fascist policy"]';

type Box = { x: number; y: number; width: number; height: number };

async function boxOf(locator: Locator): Promise<Box> {
  const box = await locator.boundingBox();
  if (!box) throw new Error('not rendered');
  return box;
}

/** Inside `outer`, give or take a pixel of subpixel rounding. */
function expectInside(inner: Box, outer: Box, what: string): void {
  expect(inner.x, `${what}: left edge`).toBeGreaterThanOrEqual(outer.x - 1);
  expect(inner.y, `${what}: top edge`).toBeGreaterThanOrEqual(outer.y - 1);
  expect(inner.x + inner.width, `${what}: right edge`).toBeLessThanOrEqual(
    outer.x + outer.width + 1,
  );
  expect(inner.y + inner.height, `${what}: bottom edge`).toBeLessThanOrEqual(
    outer.y + outer.height + 1,
  );
}

/** The first phone that shows `locator`, polling for up to 10 s. */
async function phoneShowing(phones: Page[], locator: (phone: Page) => Locator): Promise<Page> {
  for (let attempt = 0; attempt < 100; attempt++) {
    for (const phone of phones) {
      if (await locator(phone).first().isVisible()) return phone;
    }
    await phones[0]!.waitForTimeout(100);
  }
  throw new Error('no phone shows it');
}

test('on a 320 × 568 phone every seat is on the stage and every target is thumb-sized', async ({
  browser,
}) => {
  const phones = await Promise.all(
    NAMES.map(() => openPhone(browser, { viewport: { width: 320, height: 568 } })),
  );
  await startGame(phones, NAMES);
  const president = await phoneShowing(phones, seatButtons);

  const seats = president.getByRole('list', { name: 'Players' }).getByRole('listitem');
  await expect(seats).toHaveCount(NAMES.length);
  // The camera moves on your turn, so measure once it has settled.
  await expect(async () => {
    const stage = await boxOf(president.getByRole('main'));
    for (const [i, seat] of (await seats.all()).entries()) {
      expectInside(await boxOf(seat), stage, `seat ${i + 1}`);
    }
    const you = await boxOf(seats.filter({ hasText: '(you)' }));
    const caption = await boxOf(president.locator('[data-caption]'));
    expect(you.y + you.height, 'your seat sits above the caption').toBeLessThanOrEqual(
      caption.y + 1,
    );
    for (const button of await seatButtons(president).all()) {
      const { width, height } = await boxOf(button);
      expect(width, 'target width').toBeGreaterThanOrEqual(44);
      expect(height, 'target height').toBeGreaterThanOrEqual(44);
    }
  }).toPass();
});

test('on a 320 × 568 phone the turn banner keeps 12 px from the menu and shows its whole line', async ({
  browser,
}) => {
  const names = ['Ada', 'Ben', 'Fay', 'Gus', 'Eve'];
  const phones = await Promise.all(
    names.map(() => openPhone(browser, { viewport: { width: 320, height: 568 } })),
  );
  await startGame(phones, names);
  const ribbon = (phone: Page) => phone.locator('[data-banner] [data-tone]').last();
  const expectClear = async (phone: Page, what: string) => {
    await expect(async () => {
      const banner = await boxOf(ribbon(phone));
      const menu = await boxOf(phone.getByRole('button', { name: 'Menu' }));
      expect(menu.x - (banner.x + banner.width), `${what}: gap to the menu`).toBeGreaterThanOrEqual(
        12,
      );
      const clipped = await ribbon(phone)
        .locator('span[aria-hidden]')
        .first()
        .evaluate((line) => line.scrollHeight > line.clientHeight + 1);
      expect(clipped, `${what}: the line is whole`).toBe(false);
    }).toPass();
  };

  const waiting = await phoneShowing(phones, (phone) =>
    bannerTitle(phone).filter({ hasText: /^Waiting on / }),
  );
  await expectClear(waiting, 'waiting');

  const voting = (phone: Page) => bannerTitle(phone).filter({ hasText: /^Vote on / });
  await playUntil(phones, async () => {
    for (const phone of phones) if (await voting(phone).isVisible()) return true;
    return false;
  });
  await expectClear(await phoneShowing(phones, voting), 'vote');
});

test('a phone with reduced motion plays a full game to a winner', async ({ browser }) => {
  const phones = await Promise.all(NAMES.map(() => openPhone(browser)));
  const still = phones[0]!;
  await still.emulateMedia({ reducedMotion: 'reduce' });
  await startGame(phones, NAMES);

  await playUntil(phones, () => still.getByRole('heading', { name: WINNER }).isVisible());

  await expect(still.getByRole('heading', { name: 'Replay', exact: true })).toBeVisible();
  await expect(still.getByRole('region', { name: 'Game replay' })).toBeVisible();
});

test('a policy card shows its face only while held', async ({ browser }) => {
  const phones = await Promise.all(NAMES.map(() => openPhone(browser)));
  await startGame(phones, NAMES);
  const handOf = (phone: Page) => phone.getByRole('region', { name: 'Your policies' });

  const anyHand = async () =>
    (await Promise.all(phones.map((phone) => handOf(phone).isVisible()))).some(Boolean);
  await playUntil(phones, anyHand, { claims: false });
  const president = await phoneShowing(phones, handOf);

  const hand = handOf(president);
  const card = hand.getByRole('button', { name: /^Policy 1$/ });
  const faces = hand.locator(POLICY_FACE);
  await expect(card).toBeVisible();
  await expect(faces, 'every card lies face down').toHaveCount(0);

  await card.focus();
  await president.keyboard.down(' ');
  await expect(card.locator(POLICY_FACE), 'held: the face shows').toBeVisible();
  await expect(faces, 'only the held card turns up').toHaveCount(1);
  await president.keyboard.up(' ');
  await expect(faces, 'released: face down again').toHaveCount(0);
});
