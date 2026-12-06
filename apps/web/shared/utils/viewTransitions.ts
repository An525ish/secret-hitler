import type { CSSProperties } from 'react';

/**
 * View transitions for the cut between the landing and the lobby, styled in
 * `shared/styles/transitions.css`. Every other navigation keeps `none`, so nothing else animates.
 */

/** `router.push` transition types: into a room from the landing, and back out. */
export const SESSION_OPEN = ['session-open'];
export const SESSION_CLOSE = ['session-close'];

/** The chamber on both screens is one object: it glides from one spot to the other. */
export const CHAMBER_TRANSITION = { name: 'chamber', share: 'chamber', default: 'none' } as const;

/** The header holds still while the page changes under it. */
export const HEADER_TRANSITION = { name: 'site-header', share: 'still', default: 'none' } as const;

/**
 * A part that leaves and arrives through `edge` on the session types. Named in its style, not
 * with `<ViewTransition enter exit>`: React runs those only on a boundary above every DOM node
 * the navigation inserts, and these parts sit inside the page.
 */
export function sessionPart(name: string, edge: 'above' | 'right'): CSSProperties {
  return { viewTransitionName: name, viewTransitionClass: `from-${edge}` };
}
