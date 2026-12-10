import { expect, test, type APIRequestContext } from '@playwright/test';

/** Every script a page loads before anyone taps anything. */
async function scriptsOf(request: APIRequestContext, path: string): Promise<string[]> {
  const html = await (await request.get(path)).text();
  const srcs = new Set(html.match(/\/_next\/static\/chunks\/[^"'\\\s]+\.js/g) ?? []);
  return Promise.all([...srcs].map(async (src) => (await request.get(src)).text()));
}

test('the landing page ships no room screen and no socket client', async ({ request }) => {
  const scripts = await scriptsOf(request, '/');
  expect(scripts.length).toBeGreaterThan(0);
  for (const js of scripts) {
    expect(js).not.toContain('engine.io');
    expect(js).not.toContain('Connection lost. Reconnecting');
  }
});

test('the room page loads the game screen only once a game starts', async ({ request }) => {
  const scripts = await scriptsOf(request, '/r/ABCD');
  expect(scripts.some((js) => js.includes('Connection lost. Reconnecting'))).toBe(true);
  for (const js of scripts) {
    expect(js).not.toContain('What happened this game, round by round.');
  }
});
