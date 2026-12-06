'use client';

import { useState } from 'react';
import { QrCode as QrIcon, Share2 } from 'lucide-react';
import { Button, Dialog, QrCode } from '@/shared/components/ui';
import { toast } from '@/shared/lib/toast';
import { cn } from '@/shared/utils/cn';
import { joinUrl } from '@/shared/utils/urls';
import { shareRoom } from '@/shared/utils/shareRoom';
import { CopyLinkButton } from './CopyLinkButton';

/**
 * The summons: the share sheet, the link and a QR code. Desktop frames the QR in brass beside
 * the link; phones keep it a tap away, full size, so it scans from across the table.
 */
export function InviteActions({ code, className }: { code: string; className?: string }) {
  const [qrOpen, setQrOpen] = useState(false);
  const url = joinUrl(location.origin, code);
  const qrLabel = `QR code to join room ${code}`;

  const share = async () => {
    const outcome = await shareRoom(code);
    if (outcome === 'copied') toast('Link copied. Send it to your friends.');
    if (outcome === 'failed') toast(`Share the code ${code} instead.`, 'error');
  };

  return (
    <div
      className={cn(
        'lg:grid lg:grid-cols-[auto_minmax(0,1fr)] lg:items-center lg:gap-x-5 lg:gap-y-2',
        className,
      )}
    >
      <div className="row-span-3 deco-frame p-2.5 [--notch:0.625rem] max-lg:hidden">
        <QrCode value={url} label={qrLabel} className="block size-24 xl:size-28" />
      </div>
      <h2 className="font-display text-sm font-semibold tracking-[0.24em] text-brass uppercase max-lg:hidden">
        Scan to join
      </h2>
      <div className="flex min-w-0 items-center rounded-pill border border-ink-700 field-engraved pl-4 max-lg:hidden">
        <span className="min-w-0 flex-1 truncate text-sm text-paper tabular-nums">
          {joinUrl(location.host, code)}
        </span>
        <CopyLinkButton code={code} variant="ghost" />
      </div>

      <div className="@container flex gap-2">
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
        <CopyLinkButton code={code} variant="secondary" className="lg:hidden @max-2xs:hidden" />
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
