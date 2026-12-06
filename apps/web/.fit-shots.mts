import { chromium, devices, expect, type Page } from '@playwright/test';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import {
  WINNER,
  createRoom,
  hold,
  playUntil,
  seatButtons,
  skipTutorial,
  takeTurn,
} from './test/helpers/players.ts';

const OUT = '/tmp/room-shots';
const TAG = process.env.TAG ?? 'fit';
mkdirSync(OUT, { recursive: true });

const PERF_ONLY = process.env.PERF_ONLY === '1';
const NAMES = ['Ada', 'Ben', 'Cy', 'Dee', 'Eve', 'Fay'].slice(0, PERF_ONLY ? 5 : 6);
const phone = { ...devices['Pixel 7'] };
const ALL_SIZES = [
  { label: 'pixel7', opts: phone },
  { label: '320x568', opts: { ...phone, viewport: { width: 320, height: 568 } } },
  { label: '1280x800', opts: { viewport: { width: 1280, height: 800 } } },
  { label: '1440x900', opts: { viewport: { width: 1440, height: 900 } } },
  { label: '915x412', opts: { ...phone, viewport: { width: 915, height: 412 } } },
  { label: 'pixel7b', opts: phone },
];
const SIZES = PERF_ONLY ? ALL_SIZES.filter((s) => s.label !== '915x412') : ALL_SIZES;

const browser = await chromium.launch();
const phones: Page[] = [];
for (const { opts } of SIZES) {
  const ctx = await browser.newContext({ ...opts, baseURL: 'http://localhost:3000' });
  phones.push(await ctx.newPage());
}
const labelOf = (p: Page) => SIZES[phones.indexOf(p)]!.label;

async function shotAll(name: string, only?: Page[], wait = 1400) {
  await phones[0]!.waitForTimeout(wait);
  for (const p of only ?? phones) {
    await p.screenshot({ path: `${OUT}/${TAG}-${name}-${labelOf(p)}.png` });
  }
}

async function firstShowing(pred: (p: Page) => Promise<boolean>): Promise<Page> {
  for (let i = 0; i < 150; i++) {
    for (const p of phones) if (await pred(p)) return p;
    await phones[0]!.waitForTimeout(100);
  }
  throw new Error('nobody shows it');
}

const ja = (p: Page) =>
  p.locator('[role="radiogroup"]:not([inert])').getByRole('radio', { name: 'Ja!' }).first();

async function skipMoment(p: Page) {
  const skip = p.getByRole('button', { name: 'Skip', exact: true }).first();
  if (await skip.isVisible()) await skip.click().catch(() => {});
}

const url = await createRoom(phones[0]!, NAMES[0]!);
for (const [i, p] of phones.slice(1).entries()) {
  await p.goto(url);
  await p.getByLabel('Your name').fill(NAMES[i + 1]!);
  await p.getByRole('button', { name: 'Join room' }).click();
  await expect(p.getByText(/to start/).first()).toBeVisible({ timeout: 15000 });
}
await phones[0]!.getByRole('button', { name: 'Start game' }).click();
for (const p of phones) {
  await skipTutorial(p);
  await p.getByRole('dialog', { name: 'Your role' }).getByRole('button', { name: 'Close' }).click();
}
console.log('started');

const president = await firstShowing((p) => seatButtons(p).first().isVisible());
await seatButtons(president).first().click();
if (!PERF_ONLY) await shotAll('nominate');
await hold(president, president.getByRole('button', { name: /^Nominate / }), 900);
await expect(ja(phones[0]!)).toBeVisible();

for (const p of phones.slice(0, -1)) await takeTurn(p);

const watched = phones[0]!;
const cdp = await watched.context().newCDPSession(watched);
await cdp.send('Performance.enable');
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
const before = (await cdp.send('Performance.getMetrics')).metrics;
const events: { name: string; dur?: number; ph: string }[] = [];
cdp.on('Tracing.dataCollected', (e) => events.push(...(e.value as typeof events)));
await cdp.send('Tracing.start', {
  categories: 'devtools.timeline,disabled-by-default-devtools.timeline.frame',
});
await takeTurn(phones.at(-1)!);
await watched.waitForTimeout(4000);
const done = new Promise((r) => cdp.once('Tracing.tracingComplete', r));
await cdp.send('Tracing.end');
await done;
const after = (await cdp.send('Performance.getMetrics')).metrics;
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
const metric = (list: typeof after, n: string) => list.find((m) => m.name === n)?.value ?? 0;
const sum = (n: string) =>
  events.filter((e) => e.name === n).reduce((s, e) => s + (e.dur ?? 0), 0) / 1000;
const perf = {
  tag: TAG,
  nodes: metric(after, 'Nodes'),
  layoutCount: metric(after, 'LayoutCount') - metric(before, 'LayoutCount'),
  recalcStyleCount: metric(after, 'RecalcStyleCount') - metric(before, 'RecalcStyleCount'),
  scriptMs: Math.round((metric(after, 'ScriptDuration') - metric(before, 'ScriptDuration')) * 1000),
  traceLayoutMs: Math.round(sum('Layout')),
  traceStyleMs: Math.round(sum('UpdateLayoutTree')),
  tracePaintMs: Math.round(sum('Paint')),
  longTasks: events.filter((e) => e.name === 'RunTask' && (e.dur ?? 0) > 50_000).length,
};
console.log(JSON.stringify(perf));
const perfFile = `${OUT}/perf.json`;
let all: unknown[] = [];
try {
  all = JSON.parse(readFileSync(perfFile, 'utf8'));
} catch {}
writeFileSync(perfFile, JSON.stringify([...all, perf], null, 2));
if (PERF_ONLY) {
  await browser.close();
  process.exit(0);
}
await shotAll('reveal', undefined, 0);

for (const p of phones) await skipMoment(p);
await firstShowing((p) => p.getByRole('region', { name: 'Your policies' }).isVisible());
await shotAll('turn');

const anyText = (re: RegExp) => async () => {
  for (const p of phones) if ((await p.getByText(re).count()) > 0) return true;
  return false;
};
try {
  await playUntil(phones, anyText(/ executed /), { maxSteps: 300 });
  for (const p of phones) await skipMoment(p);
  await shotAll('executed');
  await shotAll('executed-late', undefined, 3000);
} catch (e) {
  console.log('no execution', String(e));
}
await playUntil(phones, () => phones[0]!.getByRole('heading', { name: WINNER }).isVisible());
for (const p of phones) await skipMoment(p);
await shotAll('gameover', undefined, 2500);
await browser.close();
console.log('done');
