import { expect, test, type Page } from '@playwright/test';
import {
  WINNER,
  createRoom,
  joinRoom,
  openPhone,
  playUntil,
  skipTutorial,
} from '../helpers/players';

const NAMES = ['Ada', 'Ben', 'Cy', 'Dee', 'Eve'];
const ROLE = /^(Liberal|Fascist|Hitler)$/;

async function openTable(page: Page, code: string): Promise<void> {
  await page.goto(`/table/${code}`);
  await expect(page.getByRole('img', { name: `QR code to join room ${code}` })).toBeVisible();
}

test('a table screen shows the public board next to five phones, and nothing private', async ({
  browser,
}) => {
  const phones = await Promise.all(NAMES.map(() => openPhone(browser)));
  const [host, ...guests] = phones as [Page, ...Page[]];
  const tv = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();

  const url = await createRoom(host, NAMES[0]!);
  const code = url.slice(-4);
  await expect(host.getByRole('img', { name: `QR code to join room ${code}` })).toBeVisible();
  await expect(host.getByRole('link', { name: 'Open table view' })).toHaveAttribute(
    'href',
    `/table/${code}`,
  );

  await openTable(tv, code);
  for (const [i, phone] of guests.entries()) await joinRoom(phone, url, NAMES[i + 1]!);
  await expect(tv.getByRole('list', { name: 'Players' }).getByRole('listitem')).toHaveCount(5);
  await expect(tv.getByText(`Waiting on ${NAMES[0]} to start.`)).toBeVisible();

  await host.getByRole('button', { name: 'Start game' }).click();
  for (const phone of phones) {
    await skipTutorial(phone);
    await phone
      .getByRole('dialog', { name: 'Your role' })
      .getByRole('button', { name: 'Close' })
      .click();
  }
  await expect(tv.getByRole('region', { name: 'Board' })).toBeVisible();
  await expect(tv.getByRole('region', { name: 'Game log' })).toBeVisible();

  const tvRoles = tv.getByRole('list', { name: 'Players' }).getByText(ROLE);
  let sawVote = false;
  let sawMoment = false;
  await playUntil(phones, async () => {
    if (await tv.getByRole('heading', { name: WINNER }).isVisible()) return true;
    const leaked = await tvRoles.count();
    if (leaked > 0 && !(await tv.getByRole('heading', { name: WINNER }).isVisible())) {
      throw new Error('the table showed a role before the game ended');
    }
    expect(await tv.getByRole('dialog').count(), 'no private dialogs on the table').toBe(0);
    expect(await tv.getByRole('button', { name: /^Hold to see/ }).count()).toBe(0);
    expect(await tv.locator('[data-closeup]').count(), 'no close-ups on the table').toBe(0);
    sawVote ||= await tv.getByRole('region', { name: 'Last vote' }).isVisible();
    sawMoment ||= await tv.getByRole('button', { name: 'Skip', exact: true }).isVisible();
    return false;
  });

  expect(sawVote, 'the table revealed a vote').toBe(true);
  expect(sawMoment, 'the table plays big moments too').toBe(true);
  await expect(tv.getByRole('heading', { name: WINNER })).toBeVisible();
  await expect(
    tv.getByRole('list', { name: 'Players' }).getByText('Hitler', { exact: true }),
    'all roles revealed on the table at the end',
  ).toHaveCount(1);
  await expect(
    tv.getByRole('region', { name: 'Game replay' }),
    'the table plays the replay',
  ).toBeVisible();
  expect(await tv.locator('[data-closeup]').count(), 'the replay is not a close-up').toBe(0);
});
