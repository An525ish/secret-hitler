import { expect, test, type Locator, type Page } from '@playwright/test';
import { openPhone, playUntil, startGame, takeTurn } from '../helpers/players';

const NAMES = ['Ada', 'Ben', 'Cy', 'Dee', 'Eve'];

type Frame = { left: number; top: number; right: number; bottom: number };

/**
 * Closes the open dialog with `close` while sampling its box every frame until it stops
 * rendering, then checks it only ever moved away from the screen's centre: a closing sheet
 * leaves from where it was and never jumps to the middle.
 */
async function expectLeavesInPlace(page: Page, dialog: Locator, close: () => Promise<void>) {
  await expect(dialog).toBeVisible();
  // Settled first, so the entrance's slide is not read as movement.
  await page.waitForFunction(
    () => document.querySelector('dialog[open]')?.getAnimations().length === 0,
  );
  await page.evaluate(() => {
    const el = document.querySelector('dialog[open]')!;
    const frames: Frame[] = [];
    Object.assign(window, { closeFrames: frames });
    const tick = () => {
      if (getComputedStyle(el).display === 'none') return;
      const { left, top, right, bottom } = el.getBoundingClientRect();
      frames.push({ left, top, right, bottom });
      requestAnimationFrame(tick);
    };
    tick();
  });
  await close();
  await expect(dialog).toBeHidden();
  await page.waitForTimeout(400);
  const { frames, width, height } = await page.evaluate(() => ({
    frames: (window as unknown as { closeFrames: Frame[] }).closeFrames,
    width: innerWidth,
    height: innerHeight,
  }));
  const off = (f: Frame) =>
    Math.hypot((f.left + f.right) / 2 - width / 2, (f.top + f.bottom) / 2 - height / 2);
  const start = off(frames[0]!);
  for (const [i, f] of frames.entries()) {
    expect(off(f), `frame ${i}: ${JSON.stringify(f)}`).toBeGreaterThanOrEqual(start - 2);
  }
  return frames;
}

test('the menu and the game log close from where they are, never via the centre', async ({
  browser,
}) => {
  const phones = await Promise.all(NAMES.map(() => openPhone(browser)));
  await startGame(phones, NAMES);
  const host = phones[0]!;
  const menu = host.getByRole('dialog', { name: 'Menu' });
  const log = host.getByRole('dialog', { name: 'Game log' });
  const openMenu = () => host.getByRole('button', { name: 'Menu' }).click();
  const openLog = () => host.getByRole('button', { name: /^Game log/ }).click();

  for (const size of [
    { width: 320, height: 568 },
    { width: 1280, height: 800 },
  ]) {
    await host.setViewportSize(size);

    await openMenu();
    await expectLeavesInPlace(host, menu, () =>
      host.getByRole('button', { name: 'Back to the game' }).click(),
    );
    await openMenu();
    await expectLeavesInPlace(host, menu, () => host.keyboard.press('Escape'));
    await openMenu();
    await expectLeavesInPlace(host, menu, () => host.mouse.click(4, 4));
    await openMenu();
    await host.getByRole('button', { name: 'Invite players' }).click();
    await expectLeavesInPlace(host, menu, () =>
      host.getByRole('button', { name: 'Back to the game' }).click(),
    );
    await openMenu();
    await host.getByRole('button', { name: 'End game' }).click();
    const ending = host.getByRole('dialog', { name: 'End the game?' });
    await expectLeavesInPlace(host, ending, () =>
      host.getByRole('button', { name: 'Keep playing' }).click(),
    );

    await openLog();
    await expectLeavesInPlace(host, log, () => log.getByRole('button', { name: 'Close' }).click());
    await openLog();
    await expectLeavesInPlace(host, log, () => host.keyboard.press('Escape'));
    await openLog();
    await expectLeavesInPlace(host, log, () => host.mouse.click(4, 4));

    await host.getByRole('button', { name: /^Liberal policies/ }).click();
    const boards = host.getByRole('dialog', { name: 'Board' });
    await expectLeavesInPlace(host, boards, () =>
      boards.getByRole('button', { name: 'Back to the game' }).click(),
    );
  }

  await host.emulateMedia({ reducedMotion: 'reduce' });
  await openMenu();
  const frames = await expectLeavesInPlace(host, menu, () => host.keyboard.press('Escape'));
  // Sampling starts a frame or two before Escape; without an exit transition the rest is one
  // paint. Allow a couple of idle frames so a slow CI runner is not read as a real exit.
  expect(frames.length, 'reduced motion closes at once').toBeLessThanOrEqual(6);
});

test("a tap on a sheet's own edge never closes it", async ({ browser }) => {
  const phones = await Promise.all(NAMES.map(() => openPhone(browser)));
  await startGame(phones, NAMES);
  const host = phones[0]!;

  await host.getByRole('button', { name: /^Liberal policies/ }).click();
  const sheet = host.getByRole('dialog', { name: 'Board' });
  await expect(sheet).toBeVisible();
  // A point inside the sheet that hits the <dialog> itself: its padding, not its content.
  const edge = await host.evaluate(() => {
    const el = document.querySelector('dialog[open]')!;
    const r = el.getBoundingClientRect();
    for (let y = r.top + 3; y < r.bottom - 3; y += 4) {
      for (const x of [r.left + 3, r.right - 3]) {
        if (document.elementFromPoint(x, y) === el) return { x, y };
      }
    }
    return null;
  });
  expect(edge, 'the sheet has an edge of its own to tap').not.toBeNull();
  await host.mouse.click(edge!.x, edge!.y);
  // A closing sheet stays visible while it leaves, so ask the dialog itself.
  await host.waitForTimeout(300);
  await expect(sheet).toHaveJSProperty('open', true);
  await host.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
});

test('a big moment closes an open sheet, so it is seen and not hidden behind it', async ({
  browser,
}) => {
  const phones = await Promise.all(NAMES.map(() => openPhone(browser)));
  await startGame(phones, NAMES);
  let chancellor: Page | undefined;
  await playUntil(
    phones,
    async () => {
      for (const phone of phones) {
        if (await phone.getByText(/Tap one to enact/).isVisible()) chancellor = phone;
      }
      return chancellor !== undefined;
    },
    { claims: false },
  );
  const watcher = phones.find((phone) => phone !== chancellor)!;
  await watcher.getByRole('button', { name: /^Game log/ }).click();
  const log = watcher.getByRole('dialog', { name: 'Game log' });
  await expect(log).toBeVisible();

  await takeTurn(chancellor!, { claims: false });
  await expect(log).toBeHidden();
  await expect(watcher.getByRole('button', { name: 'Skip', exact: true })).toBeVisible();
});
