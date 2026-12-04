import {
  devices,
  expect,
  type Browser,
  type BrowserContextOptions,
  type Locator,
  type Page,
} from '@playwright/test';

/** Each player is a separate phone: own context, own localStorage, own socket. */
export async function openPhone(
  browser: Browser,
  options: BrowserContextOptions = {},
): Promise<Page> {
  const context = await browser.newContext({ ...devices['Pixel 7'], ...options });
  return context.newPage();
}

export async function createRoom(page: Page, name: string): Promise<string> {
  await page.goto('/');
  await page.getByLabel('Your name').fill(name);
  await page.getByRole('button', { name: 'Create room' }).click();
  await page.waitForURL(/\/r\/[A-Z]{4}$/);
  return page.url();
}

export async function joinRoom(page: Page, url: string, name: string): Promise<void> {
  await page.goto(url);
  await page.getByLabel('Your name').fill(name);
  await page.getByRole('button', { name: 'Join room' }).click();
  await expect(page.getByRole('heading', { name: /Players/ })).toBeVisible();
}

/** Press and hold, like a thumb. Keyboard hold drives the same code path as a pointer hold. */
export async function hold(page: Page, target: Locator, ms: number): Promise<void> {
  await target.focus();
  await page.keyboard.down(' ');
  await page.waitForTimeout(ms);
  await page.keyboard.up(' ');
}

/** The action sheet title: what this phone is being asked to do right now. */
export function sheetTitle(page: Page): Locator {
  return page.locator('[data-sheet]').getByRole('heading', { level: 2 });
}

export const WINNER = /^(Liberals|Fascists) win$/;

/**
 * Plays whatever this phone is being asked to do, using only what a person sees.
 * Returns false when there's nothing to do here. Claims are optional extras: skip them
 * with `claims: false` to reach a session's end untouched.
 */
export async function takeTurn(page: Page, { claims = true } = {}): Promise<boolean> {
  const before = await sheetTitle(page).textContent();
  const visible = (l: Locator) => l.first().isVisible();

  const target = page.getByRole('list', { name: 'Players' }).getByRole('button');
  const ja = page.getByRole('radio', { name: 'Ja!' });
  const firstCard = page.getByRole('button', { name: /^(Discard|Enact) 1$/ });
  const refuseVeto = page.getByRole('button', { name: /^Refuse veto/ });
  const done = page.getByRole('button', { name: 'Done', exact: true });
  const claim = page.getByRole('list', { name: 'Claim what you saw' }).getByRole('button');

  if (await visible(target)) {
    await target.first().click();
    const execute = page.getByRole('button', { name: /^Execute / });
    if (await execute.isVisible()) await hold(page, execute, 1800);
    else await page.getByRole('button', { name: /^(Nominate|Investigate|Make) / }).click();
  } else if (await visible(ja)) {
    await ja.click();
    await page.getByRole('button', { name: 'Vote Ja!' }).click();
  } else if (await firstCard.isVisible()) {
    await firstCard.click();
    await page.getByRole('button', { name: /^(Discard|Enact) policy 1$/ }).click();
  } else if (await refuseVeto.isVisible()) {
    await hold(page, refuseVeto, 1500);
  } else if (await done.isVisible()) {
    await done.click();
  } else if (claims && (await visible(claim))) {
    // Claims do not advance the phase, so the sheet title stays put.
    await claim.first().click();
    return true;
  } else {
    return false;
  }
  await expect(sheetTitle(page)).not.toHaveText(before ?? '');
  return true;
}

/** The investigation result is modal, so close it before skipping a big moment behind it. */
async function clearOverlays(page: Page): Promise<void> {
  const dialog = page.getByRole('dialog', { name: /'s party$/ });
  if (await dialog.isVisible()) await dialog.getByRole('button', { name: 'Close' }).click();
  const skip = page.getByRole('button', { name: 'Skip', exact: true });
  if (await skip.isVisible()) await skip.click().catch(() => {});
}

/** Fresh phones see the first-game tutorial before anything else. */
export async function skipTutorial(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Skip tutorial' }).click();
}

/** One move by whichever phone has one. `check` runs between moves; return true to stop. */
export async function playUntil(
  phones: Page[],
  check: () => Promise<boolean>,
  { claims = true, maxSteps = 400 } = {},
): Promise<void> {
  for (let step = 0; step < maxSteps; step++) {
    if (await check()) return;
    let acted = false;
    for (const phone of phones) {
      await clearOverlays(phone);
      if (await takeTurn(phone, { claims })) {
        acted = true;
        break;
      }
    }
    if (!acted) await phones[0]!.waitForTimeout(100);
  }
  throw new Error(`No end after ${maxSteps} steps`);
}

/** Host creates, the rest join, host starts, everyone skips the tutorial and closes the role dialog unread. */
export async function startGame(phones: Page[], names: string[]): Promise<string> {
  const [host, ...guests] = phones;
  const url = await createRoom(host!, names[0]!);
  for (const [i, phone] of guests.entries()) await joinRoom(phone, url, names[i + 1]!);
  await host!.getByRole('button', { name: 'Start game' }).click();
  for (const phone of phones) {
    await skipTutorial(phone);
    await phone
      .getByRole('dialog', { name: 'Your role' })
      .getByRole('button', { name: 'Close' })
      .click();
  }
  return url;
}
