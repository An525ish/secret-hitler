export type AdminError = 'badToken' | 'rateLimited' | 'blocked' | 'offline' | 'failed';
export type AdminResult<T> = { ok: true; data: T } | { ok: false; error: AdminError };

export const ADMIN_ERROR_COPY: Record<AdminError, string> = {
  badToken: "That token doesn't work. Check ADMIN_TOKEN on the server.",
  rateLimited: 'Too many tries. Wait a minute, then try again.',
  blocked:
    "Admin is off or this site isn't allowed. Check ADMIN_TOKEN and WEB_ORIGIN on the server.",
  offline: "Can't reach the server. Check it's running.",
  failed: 'The server hit a problem. Try again.',
};

/** 403 and 404 both mean "not here for you": a wrong origin, or ADMIN_TOKEN unset. */
export function errorFor(status: number): AdminError {
  if (status === 401) return 'badToken';
  if (status === 429) return 'rateLimited';
  if (status === 403 || status === 404) return 'blocked';
  return 'failed';
}

export async function adminRequest<T = undefined>(
  base: string,
  token: string,
  path: string,
  method: 'GET' | 'POST' = 'GET',
): Promise<AdminResult<T>> {
  let res: Response;
  try {
    res = await fetch(`${base}${path}`, {
      method,
      headers: { authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
  } catch {
    return { ok: false, error: (await reachable(base)) ? 'blocked' : 'offline' };
  }
  if (!res.ok) return { ok: false, error: errorFor(res.status) };
  return { ok: true, data: (res.status === 204 ? undefined : await res.json()) as T };
}

/**
 * A CORS failure hides the status, so tell "admin is off or the origin is wrong" (the server
 * answers a plain no-cors request) apart from "the server is down" (nothing answers).
 */
async function reachable(base: string): Promise<boolean> {
  try {
    await fetch(`${base}/healthz`, { mode: 'no-cors', cache: 'no-store' });
    return true;
  } catch {
    return false;
  }
}
