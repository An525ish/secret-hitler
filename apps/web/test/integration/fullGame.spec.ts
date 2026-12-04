import { expect, test, type Page } from '@playwright/test';
import { createRoom, hold, joinRoom, openPhone, sheetTitle } from '../helpers/players';

const NAMES = ['Ada', 'Ben', 'Cy', 'Dee', 'Eve'];
const ROLE_CARD = /^Your role: (Liberal|Fascist|Hitler)$/;
const WINNER = /^(Liberals|Fascists) win$/;

/**
 * Plays whatever this phone is being asked to do, using only what a person sees.
 * Returns false when there's nothing to do here.
 */
async function takeTurn(page: Page): Promise<boolean> {
  const before = await sheetTitle(page).textContent();
  const visible = (l: ReturnType<Page['getByRole']>) => l.first().isVisible();

  const target = page.getByRole('list', { name: 'Players' }).getByRole('button');
  const ja = page.getByRole('radio', { name: 'Ja!' });
  const firstCard = page.getByRole('button', { name: /^(Discard|Enact) 1$/ });
  const refuseVeto = page.getByRole('button', { name: /^Refuse veto/ });
  const done = page.getByRole('button', { name: 'Done', exact: true });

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
  } else {
    return false;
  }
  await expect(sheetTitle(page)).not.toHaveText(before ?? '');
  return true;
}

async function closeInvestigation(page: Page): Promise<void> {
  const dialog = page.getByRole('dialog', { name: /'s party$/ });
  if (await dialog.isVisible()) await dialog.getByRole('button', { name: 'Close' }).click();
}

test('five phones play a full game from the lobby to a winner', async ({ browser }) => {
  const phones = await Promise.all(NAMES.map(() => openPhone(browser)));
  const [host, ...guests] = phones as [Page, ...Page[]];

  const url = await createRoom(host, NAMES[0]!);
  for (const [i, phone] of guests.entries()) await joinRoom(phone, url, NAMES[i + 1]!);
  await expect(host.getByText('5 players. Everyone in?')).toBeVisible();
  await host.getByRole('button', { name: 'Start game' }).click();

  for (const phone of phones) {
    const dialog = phone.getByRole('dialog', { name: 'Your role' });
    await expect(dialog).toBeVisible();
    const card = dialog.getByRole('img', { name: ROLE_CARD });
    await expect(card, 'role stays hidden until held').toHaveCount(0);

    const cover = dialog.getByRole('button', { name: 'Hold to see your role' });
    await cover.focus();
    await phone.keyboard.down(' ');
    await expect(card).toBeVisible();
    await phone.keyboard.up(' ');
    await expect(card, 'role hides again on release').toHaveCount(0);
    await dialog.getByRole('button', { name: 'Close' }).click();
  }

  for (let step = 0; step < 400; step++) {
    if (await host.getByRole('heading', { name: WINNER }).isVisible()) break;
    let acted = false;
    for (const phone of phones) {
      await closeInvestigation(phone);
      if (await takeTurn(phone)) {
        acted = true;
        break;
      }
    }
    if (!acted) await host.waitForTimeout(100);
  }

  for (const phone of phones) {
    await expect(phone.getByRole('heading', { name: WINNER })).toBeVisible();
    const grid = phone.getByRole('list', { name: 'Players' });
    await expect(
      grid.getByText('Hitler', { exact: true }),
      'roles revealed at the end',
    ).toHaveCount(1);
  }

  await host.getByRole('button', { name: 'Back to lobby' }).click();
  for (const phone of phones) {
    await expect(phone.getByRole('heading', { name: /Players/ })).toBeVisible();
  }
});
