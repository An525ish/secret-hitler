import { useId, useState, type FormEvent } from 'react';
import { Button } from '@/shared/components/ui/Button';
import { Input } from '@/shared/components/ui/Input';

type Props = { error: string | null; onSubmit: (token: string) => void };

export function TokenForm({ error, onSubmit }: Props) {
  const [token, setToken] = useState('');
  const id = useId();
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (token.trim()) onSubmit(token.trim());
  };

  return (
    <form onSubmit={submit} className="mx-auto flex w-full max-w-sm flex-col gap-4 pt-[18dvh]">
      <h1 className="font-display text-5xl leading-none font-black tracking-tight uppercase">
        Admin
      </h1>
      <label htmlFor={id} className="text-paper-muted">
        Paste the ADMIN_TOKEN from the server.
      </label>
      <Input
        id={id}
        type="password"
        autoComplete="off"
        spellCheck={false}
        value={token}
        onChange={(e) => setToken(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
      />
      {error && (
        <p id={`${id}-error`} role="alert" className="text-sm text-fascist">
          {error}
        </p>
      )}
      <Button type="submit" disabled={!token.trim()}>
        Open panel
      </Button>
    </form>
  );
}
