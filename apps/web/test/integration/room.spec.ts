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
  await host
    .getByRole('dialog', { name: 'Kick Ben?' })
    .getByRole('button', { name: 'Kick Ben' })
    .click();
  await expect(guest.getByRole('heading', { name: 'Removed' })).toBeVisible();
  await expect(guest.getByText('Ada removed you.', { exact: false })).toBeVisible();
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

test('a change in another tab never erases the seat this tab holds', async ({ browser }) => {
  const host = await openPhone(browser);
  const guest = await openPhone(browser);
  const url = await createRoom(host, 'Ada');
  // Opened before the join, so it starts with no seat saved.
  const other = await guest.context().newPage();
  await other.goto('/');
  await expect(other.getByRole('button', { name: 'Sound' })).toBeVisible();
  await joinRoom(guest, url, 'Ben');

  await other.getByRole('button', { name: 'Sound' }).click();
  await guest.reload();
  await expect(guest.getByRole('heading', { name: /Players/ })).toBeVisible();
  await expect(guest.getByRole('button', { name: 'Join room' })).toHaveCount(0);
  await expect(host.getByRole('heading', { name: /Players/ })).toContainText('2/10');
});

test('Back after leaving never quietly takes a seat again', async ({ browser }) => {
  const host = await openPhone(browser);
  const guest = await openPhone(browser);
  const url = await createRoom(host, 'Ada');
  await guest.goto('/');
  await joinRoom(guest, url, 'Ben');
  await guest.getByRole('button', { name: 'Leave room' }).click();
  await expect(guest.getByRole('button', { name: 'Create room' })).toBeVisible();
  await expect(host.getByRole('heading', { name: /Players/ })).toContainText('1/10');

  await guest.goBack();
  await expect(guest.getByRole('button', { name: 'Create room' })).toBeVisible();
  await guest.waitForTimeout(1_000);
  await expect(guest.getByRole('heading', { name: /Players/ })).toHaveCount(0);
  await expect(host.getByRole('heading', { name: /Players/ })).toContainText('1/10');
});

test('Leave goes home at once, even when the server stops answering', async ({ browser }) => {
  const host = await openPhone(browser);
  const guest = await openPhone(browser);
  let silent = false;
  await guest.route('**/socket.io/**', (route) => (silent ? route.abort() : route.continue()));
  await guest.routeWebSocket(/\/socket\.io\//, (ws) => {
    const server = ws.connectToServer();
    ws.onMessage((message) => server.send(message));
    server.onMessage((message) => {
      if (!silent) ws.send(message);
    });
  });
  const url = await createRoom(host, 'Ada');
  await joinRoom(guest, url, 'Ben');

  silent = true;
  await guest.getByRole('button', { name: 'Leave room' }).click();
  await expect(guest.getByRole('button', { name: 'Create room' })).toBeVisible({ timeout: 2_000 });
});

test("a server that can't be reached says so, and Try again gets back in", async ({ browser }) => {
  const host = await openPhone(browser);
  const guest = await openPhone(browser);
  const url = await createRoom(host, 'Ada');
  await joinRoom(guest, url, 'Ben');

  await guest.route('**/socket.io/**', (route) => route.abort());
  await guest.reload();
  const banner = guest.getByText("Can't reach the server. Check your connection.");
  await expect(banner).toBeVisible({ timeout: 20_000 });

  await guest.unroute('**/socket.io/**');
  await guest.getByRole('button', { name: 'Try again' }).click();
  await expect(guest.getByRole('heading', { name: /Players/ })).toContainText('2/10');
  await expect(banner).toBeHidden();
});

test('an empty name is caught before anything is sent', async ({ browser }) => {
  const phone = await openPhone(browser);
  await phone.goto('/');
  await phone.getByRole('button', { name: 'Create room' }).click();
  await expect(phone.getByText('Add your name first.')).toBeVisible();
  await expect(phone).toHaveURL(/\/$/);
});

test('the host is offered a call link; a bad paste never blocks the room', async ({ browser }) => {
  const [host, guest] = await Promise.all([openPhone(browser), openPhone(browser)]);
  await host.goto('/');
  await host.getByLabel('Your name').fill('Ada');
  await host.getByRole('button', { name: 'Create room' }).click();
  await host.waitForURL(/\/r\/[A-Z]{4}$/);

  const dialog = host.getByRole('dialog', { name: 'Talk while you play?' });
  await expect(dialog).toBeVisible();
  await dialog.getByLabel('Meet link').fill('https://example.com/nope');
  await dialog.getByRole('button', { name: 'Save link' }).click();
  await expect(dialog.getByRole('alert')).toContainText('not a Meet link');

  await dialog.getByLabel('Meet link').fill('https://meet.google.com/abc-defg-hij?authuser=0');
  await dialog.getByRole('button', { name: 'Save link' }).click();
  await expect(dialog).toBeHidden();
  await expect(host.getByRole('link', { name: 'Join the call' })).toHaveAttribute(
    'href',
    'https://meet.google.com/abc-defg-hij',
  );

  await host.getByRole('button', { name: 'Change call link' }).click();
  await expect(dialog.getByLabel('Meet link'), 'Edit shows the saved link').toHaveValue(
    'https://meet.google.com/abc-defg-hij',
  );
  await dialog.getByRole('button', { name: 'Close' }).click();
  await expect(dialog).toBeHidden();

  await joinRoom(guest, host.url(), 'Ben');
  await expect(guest.getByRole('link', { name: 'Join the call' })).toHaveAttribute(
    'href',
    'https://meet.google.com/abc-defg-hij',
  );
  await expect(guest.getByRole('button', { name: 'Change call link' })).toHaveCount(0);

  await host.reload();
  await expect(
    host.getByRole('dialog', { name: 'Talk while you play?' }),
    'asked once',
  ).toBeHidden();
});
