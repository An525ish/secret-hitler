import { expect, test, type Page } from '@playwright/test';
import { openPhone } from '../helpers/players';

/** Keeps every music element the page plays, so the test can see what is audible. */
function spyOnMusic(page: Page) {
  return page.addInitScript(() => {
    const tracks: HTMLMediaElement[] = [];
    Object.assign(window, { musicTracks: tracks });
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) {
      if (this.src.includes('/music/') && !tracks.includes(this)) tracks.push(this);
      return play.call(this);
    };
  });
}

const music = (page: Page) =>
  page.evaluate(() =>
    (window as unknown as { musicTracks: HTMLMediaElement[] }).musicTracks.map((t) => ({
      playing: !t.paused,
      at: t.currentTime,
    })),
  );

test('Sound on the landing starts the music, and the lobby carries the same track on', async ({
  browser,
}) => {
  const phone = await openPhone(browser);
  await spyOnMusic(phone);
  await phone.goto('/');
  await expect(phone.getByRole('button', { name: 'Sound' })).toHaveAttribute(
    'aria-pressed',
    'false',
  );
  expect(await music(phone)).toEqual([]);

  await phone.getByRole('button', { name: 'Sound' }).click();
  await expect.poll(async () => (await music(phone))[0]?.playing).toBe(true);
  const before = (await music(phone))[0]!.at;

  await phone.getByLabel('Your name').fill('Ada');
  await phone.getByRole('button', { name: 'Create room' }).click();
  await expect(phone.getByRole('heading', { name: /Players/ })).toBeVisible();
  await expect(phone.getByRole('button', { name: 'Sound' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect
    .poll(async () => {
      const tracks = await music(phone);
      return tracks.length === 1 && tracks[0]!.playing && tracks[0]!.at > before;
    })
    .toBe(true);
});
