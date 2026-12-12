'use client';

import { useState } from 'react';
import type { LobbySeat } from '@secret-hitler/core';
import { Button, Dialog, PortraitMedallion } from '@/shared/components/ui';

type Props = {
  /** Who the host asked to kick; `null` once answered. */
  seat: LobbySeat | null;
  onKick: (seat: LobbySeat) => void;
  onClose: () => void;
};

/**
 * The host's last word on a seat: the player's portrait in a brass medallion over their name
 * plate, then Kick or Cancel. A compact sheet, so the choice sits under the thumb.
 */
export function KickDialog({ seat, onKick, onClose }: Props) {
  // The sheet leaves showing who it asked about, not an empty plate.
  const [shown, setShown] = useState(seat);
  if (seat && seat !== shown) setShown(seat);

  return (
    <Dialog
      open={seat !== null}
      onClose={onClose}
      title={`Kick ${shown?.name ?? ''}?`}
      description="They can join again with the code."
      className="[--sheet-w:24rem]"
      art={
        shown && (
          <div aria-hidden className="flex shrink-0 flex-col items-center pt-3">
            <PortraitMedallion avatar={shown.avatar} className="size-24" />
            <span className="relative -mt-3 record-nameplate text-xl">{shown.name}</span>
          </div>
        )
      }
    >
      <div className="flex flex-col gap-3">
        <Button variant="danger" onClick={() => seat && onKick(seat)}>
          Kick {shown?.name}
        </Button>
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
      </div>
    </Dialog>
  );
}
