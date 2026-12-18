import { expect, test, type Page } from '@playwright/test';
import { WINNER, openPhone, playUntil, startGame } from '../helpers/players';

const NAMES = ['Ada', 'Ben', 'Cy', 'Dee', 'Eve'];

/**
 * Px of the corner row a role sign may still occupy: the desk-sign border and the display font's
 * overshoot past the box `benchBox` frames. Not a stand-in for the HUD height (that grows with
 * the tier; measure `.stage-box` instead of a magic 52).
 */
const CORNER_FOG = 8;

/** Role signs vs the stage box and the replay tray. */
async function signsInView(phone: Page) {
  return phone.evaluate((fog) => {
    const box = document.querySelector('.stage-box')!.getBoundingClientRect();
    const tray = document.querySelector('[data-closeup]')!.getBoundingClientRect().top;
    const signs = [...document.querySelectorAll('[data-role-sign]')].map((s) =>
      s.getBoundingClientRect(),
    );
    const framed =
      signs.length > 0 &&
      signs.every((s) => s.height > 0 && s.top >= box.top - fog && s.bottom <= tray + 1);
    return {
      framed,
      count: signs.length,
      top: signs.length ? Math.min(...signs.map((s) => s.top)) : -1,
      bottom: signs.length ? Math.max(...signs.map((s) => s.bottom)) : -1,
      tray,
      boxTop: box.top,
    };
  }, CORNER_FOG);
}

test('game over: the win waits for Continue and names both teams; the replay lowers, every role stays in view', async ({
  browser,
}) => {
  test.setTimeout(300_000);
  const phones = await Promise.all(NAMES.map(() => openPhone(browser)));
  const [phone, landscape, desktop] = phones as [Page, Page, Page, Page, Page];
  await startGame(phones, NAMES);
  await playUntil(phones, () => phone.getByRole('heading', { name: WINNER }).isVisible());

  const go = phone.getByRole('button', { name: 'Continue', exact: true });
  await expect(go, 'the win plays after any policy beat').toBeVisible({ timeout: 15_000 });
  await expect(go, 'keyboard players land on Continue').toBeFocused();
  // The win is portalled to the end of `body`, after the replay's own cast frame.
  const fascists = phone.getByRole('list', { name: 'Fascists' }).last();
  await expect(fascists.getByRole('listitem').first(), 'Hitler leads the Fascists').toContainText(
    'Hitler',
  );
  await expect(fascists.getByRole('listitem')).toHaveCount(2);
  await expect(
    phone.getByRole('list', { name: 'Liberals' }).last().getByRole('listitem'),
  ).toHaveCount(3);
  await phone.mouse.click(8, 8);
  await phone.waitForTimeout(6_000);
  await expect(go, 'the win stays until someone continues').toBeVisible();
  await go.click();
  await expect(go).toBeHidden();

  await landscape.setViewportSize({ width: 844, height: 390 });
  await desktop.setViewportSize({ width: 1440, height: 900 });
  for (const p of phones) {
    const go = p.getByRole('button', { name: 'Continue', exact: true });
    if (await go.isVisible()) await go.click();
  }

  for (const p of [phone, desktop]) {
    const replay = p.getByRole('region', { name: 'Game replay' });
    await expect(replay).toBeVisible();
    // Poll through the crane move and any resize reframes. Assert against the measured box,
    // not a hardcoded HUD height that left under a pixel of slack on Pixel 7.
    await expect
      .poll(
        async () => {
          const signs = await signsInView(p);
          return signs.count === NAMES.length && signs.framed;
        },
        {
          message: 'a role sign over every head, under the corner row and clear of the replay',
          timeout: 20_000,
        },
      )
      .toBe(true);

    const hide = p.getByRole('button', { name: 'Hide replay' });
    await expect(hide).toHaveAttribute('aria-expanded', 'true');
    await hide.click();
    const show = p.getByRole('button', { name: 'Show replay' });
    await expect(show).toHaveAttribute('aria-expanded', 'false');
    await expect(replay, 'a lowered replay keeps only its title row').toBeHidden();
    await expect(p.getByRole('heading', { name: 'Replay', exact: true })).toBeVisible();
    await show.click();
    await expect(replay).toBeVisible();
  }

  const strip = landscape.getByRole('region', { name: 'Game replay' });
  await expect(strip).toBeVisible();
  const height = await strip.evaluate((el) => el.getBoundingClientRect().height);
  expect(
    height,
    'on its side the round buttons flank the strip, so frames keep the box',
  ).toBeGreaterThan(160);
  await strip.focus();
  await landscape.keyboard.press('End');
  const names = landscape.getByRole('list', { name: 'Fascists' }).last();
  await expect(names).toBeVisible();
  for (const name of await names.getByRole('listitem').all()) {
    const cut = await name
      .locator('span.truncate')
      .first()
      .evaluate((el) => el.scrollWidth > el.clientWidth);
    expect(cut, 'cast names read in full').toBe(false);
  }
});
