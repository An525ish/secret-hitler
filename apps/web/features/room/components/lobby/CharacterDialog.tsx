'use client';

import { CLIENT_EVENTS, type RoomView } from '@secret-hitler/core';
import { Button, Dialog } from '@/shared/components/ui';
import { useIntent } from '@/shared/hooks/useIntent';
import { avatarTakenMessage, errorMessage } from '@/shared/utils/errorMessage';
import { CharacterPicker, useIdentity } from '@/features/identity';
import { useRoomStore } from '../../stores/roomStore';
import { holderOf, takenCharacters } from '../../utils/characters';

type Props = { room: RoomView; open: boolean; onClose: () => void };

/** Your seat's character picker. Characters other players hold show their name and can't be picked. */
export function CharacterDialog({ room, open, onClose }: Props) {
  const { send, pending } = useIntent();
  const you = room.seats.find((seat) => seat.id === room.youId);
  if (!you) return null;

  const pick = (avatar: number) =>
    send(
      CLIENT_EVENTS.lobbyAvatar,
      { avatar },
      () => {
        const identity = useIdentity.getState();
        identity.setProfile(identity.name, avatar);
        onClose();
      },
      (code) => {
        const holder = code === 'avatarTaken' && holderOf(useRoomStore.getState().view, avatar);
        return holder ? avatarTakenMessage(holder) : errorMessage(code);
      },
    );

  return (
    <Dialog open={open} onClose={onClose} title="Pick your character">
      <div aria-busy={pending || undefined} className="flex flex-col gap-6">
        <CharacterPicker
          avatar={you.avatar}
          onPick={pick}
          takenBy={takenCharacters(room)}
          legend="Pick your character"
          hideLegend
        />
        <Button variant="ghost" onClick={onClose}>
          Done
        </Button>
      </div>
    </Dialog>
  );
}
