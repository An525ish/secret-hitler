# Secret Hitler

Play Secret Hitler with 5 to 10 friends, one phone each. Share a code, get a secret role, find Hitler.

Free and non-commercial. Based on [Secret Hitler](https://www.secrethitler.com) by Goat, Wolf & Cabbage, licensed [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). No ads, no payments, ever.

## Run it locally

Needs Node 24.

```sh
npm ci
cp apps/server/.env.example apps/server/.env
cp apps/web/.env.example apps/web/.env
npm run dev      # web on :3000, game server on :4000
npm run check    # typecheck, lint, all tests, prettier
```

To play on phones over Wi-Fi, open `http://<your-LAN-IP>:3000` and add that origin to `WEB_ORIGIN` in `apps/server/.env`.

Layout and design decisions: [`docs/PLAN.md`](docs/PLAN.md). Rules the engine implements: [`docs/GAME_RULES.md`](docs/GAME_RULES.md).

## Deploy ($0 a month)

Two pieces:

| Piece                     | Host                                             | Why                                                        |
| ------------------------- | ------------------------------------------------ | ---------------------------------------------------------- |
| `apps/web` (Next.js)      | Vercel Hobby                                     | Static pages, SEO, client JS. Free for non-commercial use. |
| `apps/server` (Socket.IO) | Oracle Always Free VM (preferred) or Render free | Needs one long-running process. Rooms live in memory.      |

Rooms die on server restart. A room nobody is connected to expires after 10 minutes; a room that empties closes at once.

### Preferred: game server on Oracle (always on)

Use this when you already have an Always Free ARM VM (for example next to another app) and want no Render cold starts.

1. DNS **A** record for a hostname (e.g. `secrethitler.example.com`) → VM public IP.
2. On the VM: Node **24**, deploy user, clone this repo under `/var/www/secret-hitler` with `git clone <url> .` (note the trailing `.`).
3. Install server deps only:

   ```sh
   npm ci --omit=dev -w apps/server --include-workspace-root=false
   ```

4. `apps/server/.env`:

   ```env
   PORT=4100
   HOST=127.0.0.1
   TRUST_PROXY=1
   WEB_ORIGIN=https://<your-vercel-url>
   MAX_ROOMS=2000
   ```

   `WEB_ORIGIN` is the **web** origin (Vercel or custom domain), exact match, no trailing slash. Not the game hostname. `HOST=127.0.0.1` keeps the port reachable only through Caddy. `TRUST_PROXY=1` lets the per-IP limit read the player's address from Caddy (use `2` if Cloudflare proxies in front of Caddy).

5. Caddy (alongside any other sites; never expose `:4100` in OCI/UFW):

   ```caddy
   secrethitler.example.com {
   	encode gzip
   	reverse_proxy 127.0.0.1:4100
   }
   ```

6. systemd unit `secret-hitler` running `node --env-file-if-exists=.env src/index.ts` as the deploy user from `apps/server`. `Restart=always`. Optional `MemoryMax=512M` on a shared box.
7. Check: `curl -s https://secrethitler.example.com/healthz` → `{"ok":true,"rooms":0}`.

### Alternative: game server on Render

1. Push this repo to GitHub.
2. In Render: **New > Blueprint**, pick the repo. It reads [`render.yaml`](render.yaml): free plan, Node 24, server-only install, `/healthz` health check.
3. When asked for `WEB_ORIGIN`, put a placeholder like `https://example.com` for now. You'll set the real Vercel URL after step “Web on Vercel”.
4. Open `https://<your-service>.onrender.com/healthz`. You should see `{"ok":true,"rooms":0}`.

Render sleeps after about 15 idle minutes. The first room after a sleep waits 30 to 60 s. Live games keep it awake.

### Web on Vercel

1. In Vercel: **Add New > Project**, import the repo.
2. Set **Root Directory** to `apps/web`.
3. Environment variables (Production):

   | Variable                 | Example                            | Notes                                                                                                |
   | ------------------------ | ---------------------------------- | ---------------------------------------------------------------------------------------------------- |
   | `NEXT_PUBLIC_SERVER_URL` | `https://secrethitler.example.com` | Game server HTTPS URL. Use `https://`, not `wss://`. Baked in at build time; redeploy after changes. |
   | `NEXT_PUBLIC_SITE_URL`   | `https://secret-hitler.vercel.app` | Canonical site origin for SEO (sitemap, OG, canonical, `/llms.txt`). No trailing slash.              |

4. Deploy and note the production URL.
5. Set the game server's `WEB_ORIGIN` to that exact URL (comma-separate a custom domain too), then restart the server / let Render redeploy.
6. Optional smoke:

   ```sh
   cd apps/web && BASE_URL=https://<your-app>.vercel.app npx playwright test fullGame
   npx lighthouse https://<your-app>.vercel.app --form-factor=mobile --only-categories=performance,accessibility --view
   ```

Vercel preview URLs are not in `WEB_ORIGIN` by default, so previews cannot talk to the game server. That is deliberate.

### SEO (web)

Public pages (`/`, `/how-to-play`) ship full meta, Open Graph, Twitter cards, JSON-LD, `sitemap.xml`, `robots.txt`, and `/llms.txt`. Room routes (`/r/*`) and `/dev/*` are `noindex`. Copy and schema live in `apps/web/shared/constants/seo.ts`. Set `NEXT_PUBLIC_SITE_URL` in Vercel so canonicals and the sitemap use your real host.

### If something's off

- **"No answer from the server" / CORS on `socket.io`:** the browser `Origin` must match `WEB_ORIGIN` exactly. Check `NEXT_PUBLIC_SERVER_URL`, redeploy web, then fix `WEB_ORIGIN` and restart the game server. `strict-origin-when-cross-origin` in DevTools is Referrer-Policy, not the CORS failure.
- **First room takes a minute on Render:** the free instance was asleep.
- **Oracle `/healthz` fails over HTTPS:** DNS, Caddy reload, and `systemctl status secret-hitler`. Port 4100 must stay localhost-only.
- **Logs:** one JSON line per event on the game server. Never names, seat tokens, or roles. A `stats` line every 5 minutes shows rooms, connections and distinct IPs; if `ipBuckets` stays at 1 while many people play, `TRUST_PROXY` is wrong for your host.
- **"Slow down a little" for a whole group:** everyone is behind one address and the per-IP limit is shared. Check `TRUST_PROXY` first (see above).

### Deploy game server later (Oracle)

```sh
cd /var/www/secret-hitler
git pull
npm ci --omit=dev -w apps/server --include-workspace-root=false
sudo systemctl restart secret-hitler
```

Restart drops every in-memory room.
