'use client';

import { useState, useTransition, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { CLIENT_EVENTS, ROOM_CODE_LENGTH, roomCodeSchema } from '@secret-hitler/core';
import { Button } from '@/shared/components/ui';
import { request } from '@/shared/lib/socket';
import { toast } from '@/shared/lib/toast';
import { errorMessage } from '@/shared/utils/errorMessage';
import { ProfileFields, useIdentity, useIdentityHydrated, validateName } from '@/features/identity';

export function HomeActions() {
  const hydrated = useIdentityHydrated();
  if (!hydrated) return <div aria-busy className="h-96" />;
  return <HomeForm />;
}

function HomeForm() {
  const router = useRouter();
  const name = useIdentity((s) => s.name);
  const avatar = useIdentity((s) => s.avatar);
  const setProfile = useIdentity((s) => s.setProfile);
  const [nameError, setNameError] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);
  const [creating, startCreate] = useTransition();

  const checkName = () => {
    const result = validateName(name);
    setNameError('error' in result ? result.error : null);
    return 'name' in result ? result.name : null;
  };

  const create = () =>
    startCreate(async () => {
      const valid = checkName();
      if (!valid) return;
      const ack = await request(CLIENT_EVENTS.roomCreate, { name: valid, avatar });
      if (!ack.ok) return toast(errorMessage(ack.code), 'error');
      useIdentity.getState().saveSeat(ack.data.code, {
        playerId: ack.data.playerId,
        token: ack.data.seatToken,
      });
      router.push(`/r/${ack.data.code}`);
    });

  const join = (e: FormEvent) => {
    e.preventDefault();
    const parsed = roomCodeSchema.safeParse(code);
    setCodeError(parsed.success ? null : `Room codes are ${ROOM_CODE_LENGTH} letters.`);
    const valid = checkName();
    if (!valid || !parsed.success) return;
    setProfile(valid, avatar);
    useIdentity.getState().confirmFor(parsed.data);
    router.push(`/r/${parsed.data}`);
  };

  return (
    <div className="flex flex-col gap-8">
      <ProfileFields
        name={name}
        avatar={avatar}
        nameError={nameError}
        onChange={(n, a) => {
          setProfile(n, a);
          if (nameError) setNameError(null);
        }}
      />
      <Button size="lg" loading={creating} onClick={create}>
        Create room
      </Button>
      <form onSubmit={join} className="flex flex-col gap-2" noValidate>
        <label htmlFor="room-code" className="text-sm font-medium text-paper-muted">
          Got a code?
        </label>
        <div className="flex gap-2">
          <input
            id="room-code"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            maxLength={ROOM_CODE_LENGTH}
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="go"
            placeholder="ABCD"
            aria-invalid={codeError ? true : undefined}
            aria-describedby={codeError ? 'room-code-error' : undefined}
            className="min-h-12 w-0 flex-1 rounded-card border-2 border-ink-600 bg-ink-900 px-4 font-display text-2xl tracking-[0.3em] text-paper uppercase placeholder:text-ink-600 focus:border-brass aria-invalid:border-fascist"
          />
          <Button type="submit" variant="secondary">
            Join
          </Button>
        </div>
        {codeError && (
          <p id="room-code-error" className="text-sm text-fascist">
            {codeError}
          </p>
        )}
      </form>
    </div>
  );
}
