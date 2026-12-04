type Level = 'info' | 'warn' | 'error';
type Fields = Record<string, string | number | boolean | null | undefined>;

let silent = false;

/** Tests silence logs; production writes one JSON line per event. */
export function setLogSilent(value: boolean): void {
  silent = value;
}

function write(level: Level, msg: string, fields: Fields = {}): void {
  if (silent) return;
  const line = JSON.stringify({ time: new Date().toISOString(), level, msg, ...fields });
  (level === 'error' ? process.stderr : process.stdout).write(`${line}\n`);
}

export const logger = {
  info: (msg: string, fields?: Fields) => write('info', msg, fields),
  warn: (msg: string, fields?: Fields) => write('warn', msg, fields),
  error: (msg: string, error: unknown, fields?: Fields) =>
    write('error', msg, {
      ...fields,
      error: error instanceof Error ? (error.stack ?? error.message) : String(error),
    }),
};
