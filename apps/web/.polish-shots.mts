// Throwaway: in-game polish screenshots. Delete after use; never git add.
import { chromium, devices, expect, type Page } from '@playwright/test';
import { WINNER, createRoom, playUntil, skipTutorial, takeTurn } from './test/helpers/players.ts';

const OUT = '/tmp/hud-shots';
const TAG = process.env.TAG ? `-${process.env.TAG}` : '';
const NAMES = ['Ada', 'Ben', 'Cy', 'Dee', 'Eve'];
const phone = (width: number, height: number) => ({
  viewport: { width, height },
  hasTouch: true,
  isMobile: true,
  deviceScaleFactor: 2,
});
const SIZES = [
  { label: '320x568', opts: phone(320, 568) },
  { label: 'pixel7', opts: devices['Pixel 7'] },
  { label: '375x667', opts: phone(375, 667) },
  { label: '1280x800', opts: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 } },
  { label: '1440x900', opts: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 } },
];

const browser = await chromium.launch();
const phones: Page[] = [];
const labels = new Map<Page, string>();
for (const { label, opts } of SIZES) {
  const ctx = await browser.newContext({ ...opts, baseURL: 'http://localhost:3000' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('pageerror', label, e.message.slice(0, 300)));
  phones.push(page);
  labels.set(page, label);
}

const shotAll = async (name: string, only?: Page[]) => {
  for (const p of only ?? phones) {
    await p.screenshot({ path: `${OUT}/polish-${name}-${labels.get(p)}${TAG}.png` });
  }
};
const skipMoment = async (p: Page) => {
  const skip = p.getByRole('button', { name: 'Skip', exact: true }).first();
  if (await skip.isVisible()) await skip.click().catch(() => {});
};
/** Where the rails sit in the band between the corner row and the caption. */
const geometry = async (p: Page, when: string) => {
  const g = await p.evaluate(() => {
    const box = document.querySelector('.stage-box')!.getBoundingClientRect();
    const rails = [...document.querySelectorAll('.policy-rail')].map((r) => {
      const b = r.getBoundingClientRect();
      return { top: Math.round(b.top), bottom: Math.round(b.bottom), w: Math.round(b.width) };
    });
    const tray = document.querySelector('[data-closeup], .closeup-tray');
    const t = tray?.getBoundingClientRect();
    return {
      band: { top: Math.round(box.top), bottom: Math.round(box.bottom) },
      rails,
      trayTop: t ? Math.round(t.top) : null,
    };
  });
  console.log('geom', when, labels.get(p), JSON.stringify(g));
};

const url = await createRoom(phones[0]!, NAMES[0]!);
for (const [i, p] of phones.slice(1).entries()) {
  await p.goto(url);
  await p.getByLabel('Your name').fill(NAMES[i + 1]!);
  await p.getByRole('button', { name: 'Join room' }).click();
  await expect(p.getByRole('button', { name: 'Leave room' })).toBeVisible();
}
await expect(phones[0]!.getByText('5 players in')).toBeVisible();
await phones[0]!.getByRole('button', { name: 'Start game' }).click();
for (const p of phones) {
  await skipTutorial(p);
  const role = p.getByRole('dialog', { name: 'Your role' });
  if (await role.isVisible().catch(() => false)) {
    await role.getByRole('button', { name: 'Close' }).click().catch(() => p.keyboard.press('Escape'));
  }
}
await phones[0]!.waitForTimeout(1500);
for (const p of phones) await skipMoment(p);
await shotAll('waiting');
for (const p of phones) await geometry(p, 'waiting');

await playUntil(phones, async () =>
  (await Promise.all(phones.map((p) => p.getByRole('radio', { name: 'Ja!' }).first().isVisible()))).some(Boolean),
);
await phones[0]!.waitForTimeout(1200);
await shotAll('vote');
for (const p of phones) await geometry(p, 'vote');

const top = { position: { x: 14, y: 60 } };
for (const p of phones) await p.getByRole('button', { name: /^Fascist policies: / }).click(top);
await phones[0]!.waitForTimeout(500);
await shotAll('boards');
for (const p of phones) await p.keyboard.press('Escape');

for (const p of phones) await takeTurn(p);
await phones[0]!.waitForTimeout(800);
for (const p of phones) await skipMoment(p);
const anyShows = async (name: string | RegExp, role: 'region' | 'list') => {
  for (const p of phones) if (await p.getByRole(role, { name }).isVisible()) return p;
  return null;
};
for (let i = 0; i < 40 && !(await anyShows('Your policies', 'region')); i++) {
  await phones[0]!.waitForTimeout(250);
}
await phones[0]!.waitForTimeout(900);
await shotAll('closeup');
for (const p of phones) await geometry(p, 'closeup');

const over = () => phones[0]!.getByRole('heading', { name: WINNER }).isVisible();
const step = async () => {
  for (const p of phones) await skipMoment(p);
  for (const p of phones) {
    try {
      if (await takeTurn(p, { claims: false })) return;
    } catch (e) {
      console.log('turn hiccup', labels.get(p), String(e).slice(0, 120));
    }
  }
  await phones[0]!.waitForTimeout(150);
};
// Play until the 320 phone holds a claims tray (any phone after 120 steps), or the game ends.
const small = phones[0]!.getByRole('list', { name: 'Claim what you saw' });
let shotClaims = false;
for (let i = 0; i < 160 && !(await over()); i++) {
  if ((await small.isVisible()) || (i > 120 && (await anyShows('Claim what you saw', 'list')))) {
    await phones[0]!.waitForTimeout(1200);
    for (const p of phones) await skipMoment(p);
    await phones[0]!.waitForTimeout(900);
    await shotAll('claims');
    for (const p of phones) await geometry(p, 'claims');
    shotClaims = true;
    break;
  }
  await step();
}
console.log('claims on 320:', await small.isVisible(), 'shot:', shotClaims);

for (const p of phones) await skipMoment(p);
for (const p of phones) {
  await p.getByRole('button', { name: /^Fascist policies: / }).click(top).catch(() => {});
}
await phones[0]!.waitForTimeout(600);
await shotAll('boards-late');
for (const p of phones) await p.keyboard.press('Escape');

for (let i = 0; i < 400 && !(await over()); i++) await step();
for (let i = 0; i < 12; i++) {
  await phones[0]!.waitForTimeout(500);
  for (const p of phones) await skipMoment(p);
}
await phones[0]!.waitForTimeout(800);
await shotAll('gameover');
await browser.close();
