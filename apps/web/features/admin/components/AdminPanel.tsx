'use client';

import { useCallback, useState } from 'react';
import { setAdminToken, useAdminToken } from '../stores/adminToken';
import { ADMIN_ERROR_COPY } from '../utils/api';
import { Dashboard } from './Dashboard';
import { TokenForm } from './TokenForm';

/** `/admin`: asks for the token, then shows the dashboard. A rejected token comes back here. */
export function AdminPanel() {
  const token = useAdminToken();
  const [error, setError] = useState<string | null>(null);

  const onBadToken = useCallback(() => {
    setError(ADMIN_ERROR_COPY.badToken);
    setAdminToken(null);
  }, []);

  return (
    <main
      id="main"
      className="mx-auto flex min-h-dvh w-full max-w-6xl flex-col px-4 pt-safe pb-safe sm:px-6"
    >
      {token === undefined ? null : token ? (
        <Dashboard token={token} onLock={() => setAdminToken(null)} onBadToken={onBadToken} />
      ) : (
        <TokenForm
          error={error}
          onSubmit={(next) => {
            setError(null);
            setAdminToken(next);
          }}
        />
      )}
    </main>
  );
}
