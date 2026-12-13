import { z } from 'zod';

/** `KEY=` in a .env file is a blank string: treat it like the line isn't there. */
const blankIsUnset = <T extends z.ZodType>(schema: T) =>
  z.preprocess((v) => (v === '' ? undefined : v), schema);

const schema = z.object({
  PORT: z.coerce.number().int().min(0).max(65535).default(4000),
  /** Bind address. Unset listens on every interface; 127.0.0.1 behind a reverse proxy on a VM. */
  HOST: z.string().min(1).optional(),
  WEB_ORIGIN: z
    .string()
    .default('http://localhost:3000')
    .transform((s) =>
      s
        .split(',')
        .map((o) => o.trim())
        .filter(Boolean),
    )
    .pipe(z.array(z.url()).min(1)),
  MAX_ROOMS: z.coerce.number().int().min(1).default(2000),
  /** Reverse proxies in front of us. 0 ignores `x-forwarded-for`, which anyone can forge. */
  TRUST_PROXY: z.coerce.number().int().min(0).max(5).default(0),
  /** Turns on the admin routes. Blank is off; anything shorter than 32 characters is refused. */
  ADMIN_TOKEN: blankIsUnset(z.string().min(32).optional()),
  /** Where the admin panel's 7-day history is saved. Unset keeps it in memory only. */
  STATS_FILE: blankIsUnset(z.string().min(1).optional()),
});

export type Env = z.infer<typeof schema>;

/** The only reader of process.env. Fails fast on bad config. */
export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  return schema.parse(source);
}
