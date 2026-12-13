'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { CLIENT_EVENTS, MIN_PLAYERS } from '@secret-hitler/core';
import { Chamber, SuspectMark } from '@/shared/components/art';
import { Button } from '@/shared/components/ui';
import { request } from '@/shared/lib/socket';
import { errorMessage } from '@/shared/utils/errorMessage';
import { ProfileFields, SoundToggle, useIdentity, validateName } from '@/features/identity';
import { useRoomStore } from '../stores/roomStore';
import { preferFreeAvatar, takenFromPeek } from '../utils/characters';
import { hostLine, joinStatus } from '../utils/joinStatus';
import { lobbyBenches } from '../utils/lobbyBenches';
import { RoomCodeBoard } from './lobby/RoomCodeBoard';
import { MissingRoom } from './RoomNotices';

const PEEK_MS = 4_000;
const EMPTY_PLATE = 'Your seat';

/**
 * Where a shared link lands: the lobby as it stands, with you at the front desk. Phones: code,
 * chamber, then the form. Desktop: code and chamber on the left, the form on the right, like the
 * landing. The chamber sits where the lobby's does, so joining only swaps the panel.
 */
export function JoinRoomForm({ code }: { code: string }) {
  const name = useIdentity((s) => s.name);
  const avatar = useIdentity((s) => s.avatar);
  const setProfile = useIdentity((s) => s.setProfile);
  const peek = useRoomStore((s) => (s.preview?.code === code ? s.preview : null));
  const [nameError, setNameError] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  const takenBy = takenFromPeek(peek?.seats ?? []);
  const takenNames = new Set([...takenBy.values()].map((n) => n.toLocaleLowerCase()));
  const status = joinStatus(peek);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      const ack = await request(CLIENT_EVENTS.roomPeek, { code });
      if (cancelled) return;
      if (!ack.ok) {
        if (ack.code === 'roomNotFound') {
          setMissing(true);
          useRoomStore.getState().setPreview(null);
        }
        return;
      }
      setMissing(false);
      useRoomStore.getState().setPreview(ack.data);
      const identity = useIdentity.getState();
      const next = preferFreeAvatar(identity.avatar, takenFromPeek(ack.data.seats));
      if (next !== identity.avatar) identity.setProfile(identity.name, next);
    };

    void load();
    const timer = setInterval(() => void load(), PEEK_MS);
    const onFocus = () => void load();
    window.addEventListener('focus', onFocus);
    return () => {
      cancelled = true;
      clearInterval(timer);
      window.removeEventListener('focus', onFocus);
    };
  }, [code]);

  if (missing) return <MissingRoom code={code} />;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!status.open) return;
    const result = validateName(name);
    if ('error' in result) return setNameError(result.error);
    if (takenNames.has(result.name.toLocaleLowerCase())) {
      return setNameError(errorMessage('nameTaken'));
    }
    setProfile(result.name, preferFreeAvatar(avatar, takenBy));
    useIdentity.getState().confirmFor(code);
  };

  return (
    <div className="mx-auto flex min-h-dvh max-w-[100rem] flex-col overflow-x-clip lg:grid lg:h-dvh lg:grid-cols-[minmax(0,1.35fr)_minmax(26rem,1fr)] lg:grid-rows-[auto_minmax(0,1fr)] lg:overflow-hidden">
      <header className="relative z-10 flex items-center justify-between px-5 pt-safe pb-2 lg:col-span-2 lg:px-10 lg:pt-6">
        <SuspectMark className="size-10" />
        <div className="flex items-center gap-2">
          <Link
            href="/how-to-play"
            className="flex min-h-11 items-center text-sm font-medium text-paper-muted underline-offset-4 hover:text-paper hover:underline"
          >
            How to play
          </Link>
          <SoundToggle music />
        </div>
      </header>

      <main
        id="main"
        className="flex flex-col lg:col-span-2 lg:grid lg:min-h-0 lg:grid-cols-subgrid"
      >
        <div className="flex flex-col lg:min-h-0 lg:pt-2">
          <RoomCodeBoard
            code={code}
            title={`Join room ${code}`}
            caption={hostLine(peek)}
            className="px-5"
          />
          <Chamber
            benches={lobbyBenches(null, peek)}
            seat={{ avatar, name: name.trim() || EMPTY_PLATE }}
            lit={!!peek && peek.seats.length + 1 >= MIN_PLAYERS}
            className="-mt-2 h-[38dvh] max-h-[26rem] min-h-56 w-full sm:h-[44dvh] sm:max-h-[32rem] lg:mt-0 lg:h-auto lg:max-h-none lg:min-h-0 lg:flex-1"
          />
        </div>

        <div className="px-5 pt-4 pb-10 lg:flex lg:min-h-0 lg:items-center lg:justify-center lg:overflow-y-auto lg:px-10 lg:py-6">
          <form
            onSubmit={submit}
            noValidate
            className="flex flex-col gap-6 sm:mx-auto sm:max-w-lg sm:p-8 sm:deco-frame lg:w-full lg:max-w-md 2xl:max-w-lg 2xl:p-10"
          >
            <ProfileFields
              name={name}
              avatar={avatar}
              takenBy={takenBy}
              nameError={nameError}
              onChange={(n, a) => {
                if (takenBy.has(a)) return;
                setProfile(n, a);
                if (nameError) setNameError(null);
              }}
            />
            <div className="flex flex-col gap-3">
              <p role="status" className="text-center text-sm text-paper-muted">
                {status.line}
              </p>
              <Button type="submit" size="lg" disabled={!status.open}>
                Join room
              </Button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
