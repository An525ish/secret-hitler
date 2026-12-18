'use client';

import { useState, type FormEvent } from 'react';
import { ExternalLink, Video } from 'lucide-react';
import { CLIENT_EVENTS, callUrlSchema } from '@secret-hitler/core';
import { Button, Dialog, Input } from '@/shared/components/ui';
import { useIntent } from '@/shared/hooks/useIntent';
import { cn } from '@/shared/utils/cn';

type Props = {
  /** The link the room has now, or null. */
  current: string | null;
  open: boolean;
  onClose: () => void;
};

/**
 * The host's call link. `meet.new` makes the meeting on Google's side, so there is no API and no
 * sign-in here: the host opens it, copies the link and pastes it back. A bad paste only shows a
 * line under the field. The room is already open and stays open either way.
 */
export function CallDialog({ current, open, onClose }: Props) {
  const { send, pending } = useIntent();
  const [value, setValue] = useState(current ?? '');
  const [error, setError] = useState<string | null>(null);
  const [wasOpen, setWasOpen] = useState(open);

  // Seed the field when the sheet opens, so Edit shows the saved link.
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setValue(current ?? '');
      setError(null);
    }
  }

  const close = () => {
    setError(null);
    onClose();
  };

  const save = (e: FormEvent) => {
    e.preventDefault();
    const parsed = callUrlSchema.safeParse(value);
    if (!parsed.success) return setError("That's not a Meet link. Paste it again.");
    setError(null);
    send(CLIENT_EVENTS.lobbyCall, { url: parsed.data }, close);
  };

  const dismiss = current ? 'Close' : 'Skip';

  return (
    <Dialog
      open={open}
      onClose={close}
      title="Talk while you play?"
      description="A Meet link for the table. Everyone gets Join."
      className="call-fade relative text-center [--sheet-w:24rem]"
      art={
        <div
          aria-hidden
          className="mx-auto mt-1 mb-1 grid size-14 place-items-center rounded-pill border-2 border-brass/70 bg-ink-950 text-brass shadow-card"
        >
          <Video className="size-6" />
        </div>
      }
    >
      <button
        type="button"
        onClick={close}
        className="absolute top-5 right-3 z-10 cursor-pointer px-2 py-1 font-display text-xs font-semibold tracking-wider text-paper-muted uppercase hover:text-paper"
      >
        {dismiss}
      </button>

      <form noValidate onSubmit={save} className="flex flex-col gap-4 text-left">
        <Button
          type="button"
          variant="secondary"
          icon={<ExternalLink aria-hidden className="size-4" />}
          onClick={() => window.open('https://meet.new', '_blank', 'noopener,noreferrer')}
          className="w-full"
        >
          Start a Meet
        </Button>
        <p className="-mt-2 text-center text-xs text-ink-600">
          Opens in a new tab. Copy the link, and paste it below.
        </p>

        <label className="flex flex-col gap-1.5 text-sm text-paper-muted">
          Meet link
          <Input
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              if (error) setError(null);
            }}
            placeholder="meet.google.com/abc-defg-hij"
            inputMode="url"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? 'call-error' : undefined}
          />
        </label>
        {error && (
          <p id="call-error" role="alert" className="-mt-2 text-sm text-fascist">
            {error}
          </p>
        )}

        <div className={cn('mt-2', current && 'grid grid-cols-3 gap-2')}>
          {current && (
            <Button
              type="button"
              variant="ghost"
              disabled={pending}
              onClick={() => send(CLIENT_EVENTS.lobbyCall, { url: null }, close)}
              className="w-full px-2 text-fascist hover:text-fascist"
            >
              Remove
            </Button>
          )}
          <Button
            type="submit"
            loading={pending}
            disabled={value.trim() === ''}
            className={current ? 'col-span-2 w-full' : 'w-full'}
          >
            Save link
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
