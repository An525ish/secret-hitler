'use client';

import { useEffect, useState, useTransition, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { CLIENT_EVENTS, ROOM_CODE_LENGTH, roomCodeSchema } from '@secret-hitler/core';
import { Button } from '@/shared/components/ui';
import { toast } from '@/shared/lib/toast';
import { errorMessage } from '@/shared/utils/errorMessage';
import { SESSION_OPEN } from '@/shared/utils/viewTransitions';
import { ProfileFields, useIdentity, useIdentityHydrated, validateName } from '@/features/identity';
import { ModeSwitch, type HomeMode } from './ModeSwitch';
import { ActionBar } from '../ActionBar';
import { Divider } from '../Divider';
import { RoomCodeField } from './RoomCodeField';

export function HomeActions() {
  const hydrated = useIdentityHydrated();
  if (!hydrated) return <div aria-busy className="min-h-96" />;
  return <HomeForm />;
}

function HomeForm() {
  const router = useRouter();
  const name = useIdentity((s) => s.name);
  const avatar = useIdentity((s) => s.avatar);
  const setProfile = useIdentity((s) => s.setProfile);
  const [mode, setMode] = useState<HomeMode>('host');
  const [nameError, setNameError] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState<string | null>(null);
  const [creating, startCreate] = useTransition();

  // The room's code isn't in the landing's first load. Fetch it now: if it were still loading at
  // navigation, the room would mount behind a Suspense fallback and the chamber couldn't glide.
  useEffect(() => router.prefetch('/r/ABCD'), [router]);

  const checkName = () => {
    const result = validateName(name);
    setNameError('error' in result ? result.error : null);
    return 'name' in result ? result.name : null;
  };

  const handleModeChange = (next: HomeMode) => {
    setMode(next);
    setCodeError(null);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (mode === 'host') {
      startCreate(async () => {
        const valid = checkName();
        if (!valid) return;
        // Loaded on tap: the landing page stays free of socket code.
        const { request } = await import('@/shared/lib/socket');
        const ack = await request(CLIENT_EVENTS.roomCreate, { name: valid, avatar });
        if (!ack.ok) return toast(errorMessage(ack.code), 'error');
        useIdentity.getState().saveSeat(ack.data.code, {
          playerId: ack.data.playerId,
          token: ack.data.seatToken,
        });
        router.push(`/r/${ack.data.code}`, { transitionTypes: SESSION_OPEN });
      });
    } else {
      const parsed = roomCodeSchema.safeParse(code);
      setCodeError(parsed.success ? null : `Room codes are ${ROOM_CODE_LENGTH} letters.`);
      const valid = checkName();
      if (!valid || !parsed.success) return;
      setProfile(valid, avatar);
      useIdentity.getState().confirmFor(parsed.data);
      router.push(`/r/${parsed.data}`, { transitionTypes: SESSION_OPEN });
    }
  };

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-6">
      <ModeSwitch mode={mode} onChange={handleModeChange} />

      <ProfileFields
        name={name}
        avatar={avatar}
        nameError={nameError}
        onChange={(n, a) => {
          setProfile(n, a);
          if (nameError) setNameError(null);
        }}
      />

      <ActionBar>
        <Divider
          label={mode === 'host' ? 'Start a new room' : "Enter the host's code"}
          className="mb-4.5"
        />
        {/* The code shares the button's row, so switching modes never changes the height. */}
        <div className="flex items-start gap-2 sm:gap-3">
          {mode === 'join' && (
            <RoomCodeField id="room-code" value={code} onChange={setCode} error={codeError} />
          )}
          <Button
            type="submit"
            size="lg"
            loading={creating}
            className={mode === 'host' ? 'w-full' : 'shrink-0 px-5'}
          >
            {mode === 'host' ? 'Create room' : 'Join room'}
          </Button>
        </div>
      </ActionBar>
    </form>
  );
}
