import { useId, useState, type FormEvent } from 'react';
import { Eye, EyeOff, LockKeyhole } from 'lucide-react';
import { Button } from '@/shared/components/ui/Button';
import { Input } from '@/shared/components/ui/Input';

type Props = { error: string | null; onSubmit: (token: string) => void };

export function TokenForm({ error, onSubmit }: Props) {
  const [token, setToken] = useState('');
  const [shown, setShown] = useState(false);
  const id = useId();
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (token.trim()) onSubmit(token.trim());
  };

  return (
    <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12">
      <form
        onSubmit={submit}
        className="flex flex-col gap-4 rounded-card bg-ink-900 p-6 shadow-card ring-1 ring-brass/20 ring-inset"
      >
        <span
          aria-hidden
          className="grid size-12 place-items-center rounded-pill bg-ink-800 text-brass ring-1 ring-brass/30 ring-inset"
        >
          <LockKeyhole className="size-6" />
        </span>
        <div className="flex flex-col gap-1">
          <p className="text-xs font-semibold tracking-[0.18em] text-brass uppercase">Restricted</p>
          <h1 className="font-display text-5xl leading-none font-black tracking-tight uppercase">
            Admin
          </h1>
        </div>
        <label htmlFor={id} className="text-paper-muted">
          Password
        </label>
        <div className="relative">
          <Input
            id={id}
            type={shown ? 'text' : 'password'}
            autoComplete="off"
            spellCheck={false}
            className="pr-12"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${id}-error` : undefined}
          />
          <button
            type="button"
            aria-label={shown ? 'Hide password' : 'Show password'}
            aria-pressed={shown}
            onClick={() => setShown((v) => !v)}
            className="absolute inset-y-0 right-0 grid w-12 cursor-pointer place-items-center text-paper-muted hover:text-paper"
          >
            {shown ? (
              <EyeOff aria-hidden className="size-5" />
            ) : (
              <Eye aria-hidden className="size-5" />
            )}
          </button>
        </div>
        {error && (
          <p id={`${id}-error`} role="alert" className="text-sm text-fascist">
            {error}
          </p>
        )}
        <Button type="submit" disabled={!token.trim()}>
          Open panel
        </Button>
      </form>
    </div>
  );
}
