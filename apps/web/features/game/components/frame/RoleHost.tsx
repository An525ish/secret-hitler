'use client';

import { useCallback, useImperativeHandle, useState, type Ref } from 'react';
import type { LobbySeat, PlayerId, PlayerView } from '@secret-hitler/core';
import type { Opener } from '../../types';
import { RoleDialog } from '../RoleDialog';

type Props = {
  game: PlayerView;
  youId: PlayerId;
  roster: readonly LobbySeat[];
  /** Holds the dialog back (the tutorial plays first); it opens once this turns false. */
  held: boolean;
  /** The sealed envelope on your desk opens it. */
  ref?: Ref<Opener>;
};

/** Your role dialog, open by itself at the start of the game and again from your envelope. */
export function RoleHost({ game, youId, roster, held, ref }: Props) {
  const [open, setOpen] = useState(() => game.log.length <= 1);
  const close = useCallback(() => setOpen(false), []);
  useImperativeHandle(ref, () => ({ open: () => setOpen(true) }), []);

  return (
    <RoleDialog
      game={game}
      youId={youId}
      roster={roster}
      open={open && !held}
      onClose={close}
    />
  );
}
