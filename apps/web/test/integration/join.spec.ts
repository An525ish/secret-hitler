import { expect, test } from '@playwright/test';
import { createRoom, joinRoom, openPhone, startGame } from '../helpers/players';

test('a shared link shows who hosts and who is waiting, then seats you', async ({ browser }) => {
  const host = await openPhone(browser);
  const ben = await openPhone(browser);
  const guest = await openPhone(browser);
  const url = await createRoom(host, 'Ada');
  await joinRoom(ben, url, 'Ben');
  const code = new URL(url).pathname.slice(3);

  await guest.goto(url);
  await expect(guest.getByRole('heading', { name: `Join room ${code}` })).toBeVisible();
  await expect(guest.getByText('Ada is hosting.')).toBeVisible();
  await expect(guest.getByRole('status')).toHaveText('2 seated. 5 needed to start.');
  await expect(guest.getByRole('radio', { name: /taken by Ben/ })).toBeVisible();

  await guest.getByLabel('Your name').fill('Cy');
  await guest.getByRole('button', { name: 'Join room' }).click();
  await expect(guest.getByRole('heading', { name: /Players/ })).toContainText('3/10');
  await expect(host.getByRole('heading', { name: /Players/ })).toContainText('3/10');
});

test('the host wears the Host band over their bench on phones and desktop', async ({ browser }) => {
  const host = await openPhone(browser);
  const url = await createRoom(host, 'Ada');
  const phone = await openPhone(browser);
  const desk = await openPhone(browser, { viewport: { width: 1440, height: 900 } });

  for (const page of [phone, desk]) {
    await page.goto(url);
    await expect(page.getByText('Ada is hosting.')).toBeVisible();
    await expect(page.locator('.chamber-bench').getByText('Host', { exact: true })).toBeVisible();
  }
  await expect(host.locator('.chamber-bench').getByText('Host', { exact: true })).toBeVisible();

  // Just over the hat, not floating over the drawing's empty top, which grows with the bench.
  const gap = await desk
    .locator('.chamber-bench')
    .filter({ hasText: 'Host' })
    .evaluate(async (bench) => {
      // The character slides into its seat; measure where it settles.
      await Promise.all(document.getAnimations().map((a) => a.finished));
      const band = [...bench.querySelectorAll('span')].find(
        (s) => s.textContent === 'Host' && s.childElementCount === 0,
      )!;
      const art = bench.querySelector('svg')!;
      const top = Math.min(
        ...[...art.querySelectorAll('path, circle, ellipse, rect, polygon, line')].map(
          (el) => el.getBoundingClientRect().top,
        ),
      );
      return top - band.getBoundingClientRect().bottom;
    });
  expect(gap).toBeGreaterThanOrEqual(3);
  expect(gap).toBeLessThanOrEqual(10);
});

test('a link to a game in progress says so and keeps Join shut', async ({ browser }) => {
  const names = ['Ada', 'Ben', 'Cy', 'Di', 'Eve'];
  const phones = await Promise.all(names.map(() => openPhone(browser)));
  const url = await startGame(phones, names);

  const late = await openPhone(browser);
  await late.goto(url);
  await expect(late.getByRole('status')).toHaveText('A game is running. Join when it ends.');
  await expect(late.getByRole('button', { name: 'Join room' })).toBeDisabled();
});
