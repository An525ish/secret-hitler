import { expect, test } from '@playwright/test';
import { createRoom, joinRoom, openPhone } from '../helpers/players';

test('a refresh keeps your seat instead of adding a second one', async ({ browser }) => {
  const host = await openPhone(browser);
  const guest = await openPhone(browser);
  const url = await createRoom(host, 'Ada');
  await joinRoom(guest, url, 'Ben');

  await guest.reload();
  await expect(guest.getByRole('heading', { name: /Players/ })).toBeVisible();
  await expect(host.getByRole('heading', { name: /Players/ })).toContainText('2/10');
  await expect(host.getByRole('listitem').getByText('Ben', { exact: true })).toHaveCount(1);
});

test('the host can kick a player, who is told why', async ({ browser }) => {
  const host = await openPhone(browser);
  const guest = await openPhone(browser);
  const url = await createRoom(host, 'Ada');
  await joinRoom(guest, url, 'Ben');

  await host.getByRole('button', { name: 'Kick Ben' }).click();
  await host.getByRole('dialog').getByRole('button', { name: 'Kick', exact: true }).click();
  await expect(guest.getByRole('heading', { name: 'Removed' })).toBeVisible();
  await expect(host.getByRole('heading', { name: /Players/ })).toContainText('1/10');
});

test('a new room never flashes the reconnect banner or the last room', async ({ browser }) => {
  const phone = await openPhone(browser);
  const guest = await openPhone(browser);
  await phone.addInitScript(() => {
    const seen = new Set<string>();
    Object.assign(window, { seen });
    new MutationObserver(() => {
      for (const el of document.querySelectorAll('li, [role="status"]')) {
        seen.add(el.textContent ?? '');
      }
    }).observe(document, { subtree: true, childList: true, characterData: true });
  });
  const seen = (clear = false) =>
    phone.evaluate((reset) => {
      const set = (window as unknown as { seen: Set<string> }).seen;
      const texts = [...set];
      if (reset) set.clear();
      return texts;
    }, clear);

  const firstUrl = await createRoom(phone, 'Ada');
  const first = firstUrl.slice(-4);
  await joinRoom(guest, firstUrl, 'Ben');
  await expect(phone.getByRole('heading', { name: /Players/ })).toContainText('2/10');
  await phone.getByRole('button', { name: 'Leave room' }).click();
  const create = phone.getByRole('button', { name: 'Create room' });
  await expect(create).toBeVisible();
  const before = await seen(true);
  await create.click();
  await phone.waitForURL(
    (url) => /^\/r\/[A-Z]{4}$/.test(url.pathname) && !url.pathname.endsWith(first),
  );
  await expect(phone.getByRole('heading', { name: /Players/ })).toBeVisible();

  const texts = [...before, ...(await seen())];
  expect(texts.filter((t) => t.includes('Connection lost'))).toEqual([]);
  expect((await seen()).filter((t) => t.includes('Ben'))).toEqual([]);
});

test('a wrong code says so and offers a way back', async ({ browser }) => {
  const phone = await openPhone(browser);
  await phone.goto('/');
  await phone.getByLabel('Your name').fill('Ada');
  await phone.getByText('Join a game').click();
  await phone.getByLabel('Room code').fill('ZZZZ');
  await phone.getByRole('button', { name: 'Join room' }).click();
  await expect(phone.getByText('Room not found. Check the code.')).toBeVisible();
  await phone.getByRole('button', { name: 'Back home' }).click();
  await expect(phone.getByLabel('Room code')).toHaveValue('ZZZZ');
  await expect(phone.getByRole('button', { name: 'Join room' })).toBeVisible();
});

test('an empty name is caught before anything is sent', async ({ browser }) => {
  const phone = await openPhone(browser);
  await phone.goto('/');
  await phone.getByRole('button', { name: 'Create room' }).click();
  await expect(phone.getByText('Add your name first.')).toBeVisible();
  await expect(phone).toHaveURL(/\/$/);
});
