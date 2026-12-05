'use client';

import { useState, useTransition, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { CLIENT_EVENTS, ROOM_CODE_LENGTH, roomCodeSchema } from '@secret-hitler/core';
import { Button } from '@/shared/components/ui';
import { request } from '@/shared/lib/socket';
import { toast } from '@/shared/lib/toast';
import { errorMessage } from '@/shared/utils/errorMessage';
import { ProfileFields, useIdentity, useIdentityHydrated, validateName } from '@/features/identity';
import { ModeSwitch, type HomeMode } from './ModeSwitch';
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
        const ack = await request(CLIENT_EVENTS.roomCreate, { name: valid, avatar });
        if (!ack.ok) return toast(errorMessage(ack.code), 'error');
        useIdentity.getState().saveSeat(ack.data.code, {
          playerId: ack.data.playerId,
          token: ack.data.seatToken,
        });
        router.push(`/r/${ack.data.code}`);
      });
    } else {
      const parsed = roomCodeSchema.safeParse(code);
      setCodeError(parsed.success ? null : `Room codes are ${ROOM_CODE_LENGTH} letters.`);
      const valid = checkName();
      if (!valid || !parsed.success) return;
      setProfile(valid, avatar);
      useIdentity.getState().confirmFor(parsed.data);
      router.push(`/r/${parsed.data}`);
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

      <div className="max-sm:sticky max-sm:bottom-0 max-sm:z-10 max-sm:-mx-5 max-sm:bg-ink-950 max-sm:px-5 max-sm:pt-2 max-sm:pb-safe max-sm:before:pointer-events-none max-sm:before:absolute max-sm:before:inset-x-0 max-sm:before:bottom-full max-sm:before:h-8 max-sm:before:bg-linear-to-t max-sm:before:from-ink-950 max-sm:before:to-transparent">
        <Divider label={mode === 'host' ? 'Start a new room' : "Enter the host's code"} />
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
      </div>
    </form>
  );
}

/** Gold hairlines and diamonds around a small-caps line naming the action below. */
function Divider({ label }: { label: string }) {
  return (
    <div aria-hidden className="mb-4.5 flex items-center gap-2.5">
      <span className="h-px flex-1 bg-linear-to-r from-transparent to-brass/60" />
      <span className="size-1 rotate-45 bg-brass/70" />
      <span
        key={label}
        className="font-display text-xs font-semibold tracking-[0.24em] whitespace-nowrap text-brass uppercase transition-opacity duration-300 starting:opacity-0"
      >
        {label}
      </span>
      <span className="size-1 rotate-45 bg-brass/70" />
      <span className="h-px flex-1 bg-linear-to-l from-transparent to-brass/60" />
    </div>
  );
}
