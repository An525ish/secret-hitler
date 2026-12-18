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
  // The host is asked about a call link on arrival, and the sheet makes the room inert.
  await page
    .getByRole('dialog', { name: 'Talk while you play?' })
    .getByRole('button', { name: 'Skip' })
    .click();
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

/** Hold times with headroom over the app's 700 ms commit and 1500 ms execution holds. */
const HOLD = { commit: 900, grave: 1800 } as const;

/** The turn banner: what is happening right now, as this phone tells it. */
export function bannerTitle(page: Page): Locator {
  return page.locator('[data-banner]').getByRole('heading', { level: 2 });
}

/** The players around the table. Seats are buttons only while this phone is picking one. */
export function seatButtons(page: Page): Locator {
  return page.getByRole('list', { name: 'Players' }).getByRole('button');
}

export const WINNER = /^(Liberals|Fascists) win$/;

/**
 * Plays whatever this phone is being asked to do, using only what a person sees: tap to pick,
 * hold to commit. Returns false when there's nothing to do here. Claims are optional extras:
 * skip them with `claims: false` to reach a session's end untouched.
 */
export async function takeTurn(page: Page, { claims = true } = {}): Promise<boolean> {
  const before = await bannerTitle(page).textContent();
  const visible = (l: Locator) => l.first().isVisible();

  const target = seatButtons(page);
  // A cast ballot flies out inside an inert radiogroup for a moment; it is not a turn.
  const ja = page.locator('[role="radiogroup"]:not([inert])').getByRole('radio', { name: 'Ja!' });
  const firstCard = page
    .getByRole('region', { name: 'Your policies' })
    .getByRole('button', { name: /^Policy 1$/ });
  const refuseVeto = page.getByRole('button', { name: /^Refuse veto/ });
  const done = page.getByRole('button', { name: 'Done', exact: true });
  const claimList = page.getByRole('list', { name: 'Claim what you saw' });
  const claim = claimList.getByRole('button');

  if (await visible(target)) {
    await target.first().click();
    const commit = page.getByRole('button', { name: /^(Nominate|Investigate|Make|Execute) / });
    const grave = /^Execute /.test((await commit.textContent()) ?? '');
    await hold(page, commit, grave ? HOLD.grave : HOLD.commit);
  } else if (await visible(ja)) {
    await ja.click();
    await hold(page, page.getByRole('button', { name: /^Vote Ja!/ }), HOLD.commit);
  } else if (await firstCard.isVisible()) {
    await firstCard.click();
    await hold(page, page.getByRole('button', { name: /^(Discard|Enact) policy 1/ }), HOLD.commit);
  } else if (await refuseVeto.isVisible()) {
    await hold(page, refuseVeto, HOLD.commit);
  } else if (await done.isVisible()) {
    await done.click();
  } else if (claims && (await visible(claim))) {
    // Claims do not advance the phase, so the banner stays put.
    await claim.first().click();
    // The tiles stay on screen, disabled, until the server answers and the "Claimed" stamp has
    // been seen; the next pass must not see them.
    await expect(claimList).toBeHidden();
    return true;
  } else {
    return false;
  }
  await expect(bannerTitle(page)).not.toHaveText(before ?? '');
  return true;
}

/**
 * Skips a big moment (the full-cover poster, or the vote line in the banner), then closes the
 * investigation result. The result is a tray, not a modal, so a poster on top would block it.
 */
async function clearOverlays(page: Page): Promise<void> {
  const skip = page.getByRole('button', { name: 'Skip', exact: true }).first();
  if (await skip.isVisible()) await skip.click().catch(() => {});
  const dossier = page.getByRole('region', { name: /'s party$/ });
  if (await dossier.isVisible()) await dossier.getByRole('button', { name: 'Close' }).click();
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
