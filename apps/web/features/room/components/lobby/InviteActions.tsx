'use client';

import { useState } from 'react';
import { QrCode as QrIcon, Share2 } from 'lucide-react';
import { Button, Dialog, QrCode } from '@/shared/components/ui';
import { toast } from '@/shared/lib/toast';
import { joinUrl } from '@/shared/utils/urls';
import { shareRoom } from '../../utils/shareRoom';

/**
 * Ways in: the share sheet and a QR code. Desktop shows the QR beside the button; phones keep it
 * a tap away, full size, so it scans from across the table.
 */
export function InviteActions({ code }: { code: string }) {
  const [qrOpen, setQrOpen] = useState(false);
  const url = joinUrl(location.origin, code);
  const qrLabel = `QR code to join room ${code}`;

  const share = async () => {
    const outcome = await shareRoom(code);
    if (outcome === 'copied') toast('Link copied. Send it to your friends.');
    if (outcome === 'failed') toast(`Share the code ${code} instead.`, 'error');
  };

  return (
    <div className="flex items-center gap-5">
      <QrCode value={url} label={qrLabel} className="size-28 shrink-0 max-lg:hidden" />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <p className="text-sm text-paper-muted max-lg:hidden">Scan to join, or send the link.</p>
        <div className="flex gap-2">
          <Button
            variant="secondary"
            icon={<Share2 aria-hidden className="size-5" />}
            onClick={share}
            className="min-w-0 flex-1"
          >
            Invite players
          </Button>
          <Button
            variant="secondary"
            size="icon"
            aria-label="Show QR code"
            onClick={() => setQrOpen(true)}
            className="lg:hidden"
          >
            <QrIcon aria-hidden className="size-5" />
          </Button>
        </div>
      </div>

      <Dialog
        open={qrOpen}
        onClose={() => setQrOpen(false)}
        title="Scan to join"
        description={`Point a camera here to join room ${code}.`}
      >
        <div className="flex flex-col gap-4">
          <QrCode value={url} label={qrLabel} className="mx-auto aspect-square w-full max-w-72" />
          <Button variant="ghost" onClick={() => setQrOpen(false)}>
            Done
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
