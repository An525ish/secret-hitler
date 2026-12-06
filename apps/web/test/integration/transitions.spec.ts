import { expect, test, type Page } from '@playwright/test';
import { createRoom, openPhone } from '../helpers/players';

type Cut = { types: string[]; parts: string[] };

/** Records every view transition: its types and the pseudo-elements that animate in it. */
function spyOnTransitions(page: Page) {
  return page.addInitScript(() => {
    const cuts: Cut[] = [];
    Object.assign(window, { cuts });
    const start = document.startViewTransition.bind(document);
    document.startViewTransition = ((arg: StartViewTransitionOptions) => {
      const transition = start(arg);
      const cut: Cut = { types: [...(arg.types ?? [])], parts: [] };
      cuts.push(cut);
      void transition.ready.then(() => {
        cut.parts = document.documentElement
          .getAnimations({ subtree: true })
          .map((a) => (a.effect as KeyframeEffect).pseudoElement ?? '')
          .filter((p) => p.startsWith('::view-transition-'));
      });
      return transition;
    }) as typeof document.startViewTransition;
  });
}

const lastCut = (page: Page) =>
  page.evaluate(() => (window as unknown as { cuts: Cut[] }).cuts.at(-1));

test('the chamber glides from the landing into the lobby and back', async ({ browser }) => {
  const phone = await openPhone(browser);
  await spyOnTransitions(phone);

  await createRoom(phone, 'Ada');
  await expect.poll(async () => (await lastCut(phone))?.parts.length).toBeGreaterThan(0);
  const open = await lastCut(phone);
  expect(open?.types).toEqual(['session-open']);
  expect(open?.parts).toContain('::view-transition-group(chamber)');
  expect(open?.parts).toContain('::view-transition-new(lobby-panel)');
  await expect(phone.getByRole('heading', { name: /Players/ })).toContainText('1/10');

  await phone.getByRole('button', { name: 'Leave room' }).click();
  await expect(phone.getByRole('button', { name: 'Create room' })).toBeVisible();
  await expect.poll(async () => (await lastCut(phone))?.types).toEqual(['session-close']);
  await expect
    .poll(async () => (await lastCut(phone))?.parts)
    .toContain('::view-transition-group(chamber)');
});
