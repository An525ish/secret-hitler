'use client';

import { useState, type FormEvent } from 'react';
import { Button } from '@/shared/components/ui';
import { ProfileFields, useIdentity, validateName } from '@/features/identity';
import { RoomMessage } from './RoomMessage';

export function JoinRoomForm({ code }: { code: string }) {
  const name = useIdentity((s) => s.name);
  const avatar = useIdentity((s) => s.avatar);
  const setProfile = useIdentity((s) => s.setProfile);
  const [nameError, setNameError] = useState<string | null>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const result = validateName(name);
    if ('error' in result) return setNameError(result.error);
    setProfile(result.name, avatar);
    useIdentity.getState().confirmFor(code);
  };

  return (
    <RoomMessage title={`Join room ${code}`}>
      <form onSubmit={submit} className="flex flex-col gap-8" noValidate>
        <ProfileFields
          name={name}
          avatar={avatar}
          nameError={nameError}
          onChange={(n, a) => {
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
