'use client';

import { useEffect, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { Button, type ButtonVariant } from '@/shared/components/ui';
import { toast } from '@/shared/lib/toast';
import { joinUrl } from '@/shared/utils/urls';

const CONFIRM_MS = 2000;

type Props = { code: string; variant: ButtonVariant; className?: string };

/** Copies the join link and confirms in place: the icon turns to a check for a moment. */
export function CopyLinkButton({ code, variant, className }: Props) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), CONFIRM_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(joinUrl(location.origin, code));
      setCopied(true);
    } catch {
      toast(`Couldn't copy. Share the code ${code} instead.`, 'error');
    }
  };

  return (
    <>
      <Button
        variant={variant}
        size="icon"
        aria-label="Copy link"
        onClick={copy}
        className={className}
      >
        {copied ? (
          <Check
            aria-hidden
            className="size-5 text-brass transition-[scale,opacity] duration-150 starting:scale-50 starting:opacity-0"
          />
        ) : (
          <Copy aria-hidden className="size-5" />
        )}
      </Button>
      <span className="sr-only" aria-live="polite">
        {copied ? 'Link copied' : ''}
      </span>
    </>
  );
}
