'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { CLIENT_EVENTS } from '@secret-hitler/core';
import { Button, HOME_LINK } from '@/shared/components/ui';
import { request } from '@/shared/lib/socket';
import { errorMessage } from '@/shared/utils/errorMessage';
import { ProfileFields, useIdentity, validateName } from '@/features/identity';
import { preferFreeAvatar, takenFromPeek } from '../utils/characters';
import { RoomMessage } from './RoomMessage';

const PEEK_MS = 4_000;

export function JoinRoomForm({ code }: { code: string }) {
  const name = useIdentity((s) => s.name);
  const avatar = useIdentity((s) => s.avatar);
  const setProfile = useIdentity((s) => s.setProfile);
  const [nameError, setNameError] = useState<string | null>(null);
  const [takenBy, setTakenBy] = useState<ReadonlyMap<number, string>>(() => new Map());
  const [missing, setMissing] = useState(false);
  const takenNames = new Set([...takenBy.values()].map((n) => n.toLocaleLowerCase()));

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      const ack = await request(CLIENT_EVENTS.roomPeek, { code });
      if (cancelled) return;
      if (!ack.ok) {
        if (ack.code === 'roomNotFound') {
          setMissing(true);
          setTakenBy(new Map());
        }
        return;
      }
      setMissing(false);
      const taken = takenFromPeek(ack.data.seats);
      setTakenBy(taken);
      const identity = useIdentity.getState();
      const next = preferFreeAvatar(identity.avatar, taken);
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

  if (missing) {
    return (
      <RoomMessage title={`Can't join ${code}`} body={errorMessage('roomNotFound')}>
        <Link href="/" className={HOME_LINK}>
          Back home
        </Link>
      </RoomMessage>
    );
  }

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const result = validateName(name);
    if ('error' in result) return setNameError(result.error);
    if (takenNames.has(result.name.toLocaleLowerCase())) {
      return setNameError(errorMessage('nameTaken'));
    }
    const nextAvatar = preferFreeAvatar(avatar, takenBy);
    setProfile(result.name, nextAvatar);
    useIdentity.getState().confirmFor(code);
  };

  return (
    <RoomMessage title={`Join room ${code}`}>
      <form onSubmit={submit} className="flex flex-col gap-8" noValidate>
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
        <Button type="submit" size="lg">
          Join room
        </Button>
      </form>
    </RoomMessage>
  );
}
