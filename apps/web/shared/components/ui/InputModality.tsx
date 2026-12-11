'use client';

import { useEffect } from 'react';

/**
 * Tells CSS how the player last interacted: `<html data-input="pointer|keyboard">`. Browsers decide
 * `:focus-visible` for focus moved by script (a dialog opening, focus handed back on close) from
 * guesses that differ per engine, so a tap often left a keyboard ring behind. With this, rings
 * show for keyboard use only (see the `data-input` rule in globals.css).
 */
export function InputModality() {
  useEffect(() => {
    const root = document.documentElement;
    const set = (mode: 'pointer' | 'keyboard') => () => {
      if (root.dataset.input !== mode) root.dataset.input = mode;
    };
    const pointer = set('pointer');
    const keyboard = (e: KeyboardEvent) => {
      // Modifier-only presses and shortcuts are not navigation.
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      set('keyboard')();
    };
    document.addEventListener('pointerdown', pointer, true);
    document.addEventListener('keydown', keyboard, true);
    return () => {
      document.removeEventListener('pointerdown', pointer, true);
      document.removeEventListener('keydown', keyboard, true);
    };
  }, []);
  return null;
}
