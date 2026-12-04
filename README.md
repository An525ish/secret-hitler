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

Two pieces, two free hosts:

| Piece                     | Host         | Why                                                                                                                   |
| ------------------------- | ------------ | --------------------------------------------------------------------------------------------------------------------- |
| `apps/web` (Next.js)      | Vercel Hobby | Static pages and client JS. Free for non-commercial use.                                                              |
| `apps/server` (Socket.IO) | Render free  | Vercel functions can't hold a WebSocket open or keep rooms in memory. The game server needs one long-running process. |

Rooms live in memory. A server restart (deploy, or Render sleeping after 15 idle minutes) ends any rooms in progress. Live games keep the server awake, so this only bites between sessions. The first visit after a sleep waits 30 to 60 s for the server to wake.

### 1. Game server on Render

1. Push this repo to GitHub.
2. In Render: **New > Blueprint**, pick the repo. It reads [`render.yaml`](render.yaml): free plan, Node 24, server-only install, `/healthz` health check.
3. When asked for `WEB_ORIGIN`, put a placeholder like `https://example.com` for now. You'll set the real Vercel URL in step 3.
4. Wait for the deploy, then open `https://<your-service>.onrender.com/healthz`. You should see `{"ok":true,"rooms":0}`.

### 2. Web on Vercel

1. In Vercel: **Add New > Project**, import the repo.
2. Set **Root Directory** to `apps/web`. Vercel detects Next.js and installs the npm workspace from the repo root. `@types/node` and `typescript` live in `apps/web` (not only at the repo root), so Next's typecheck finds them during `next build`.
3. Add the environment variable `NEXT_PUBLIC_SERVER_URL` = `https://<your-service>.onrender.com`.
   Use `https://`, not `wss://`. Socket.IO upgrades to a secure WebSocket (`wss://`) on its own.
   It's baked in at build time, so redeploy after changing it.
4. Deploy and note the production URL, e.g. `https://secret-hitler.vercel.app`.

### 3. Connect them

1. In Render, set `WEB_ORIGIN` to the exact Vercel production URL: scheme, no trailing slash. Comma-separate several (say, a custom domain too). Render redeploys.
2. Open the Vercel URL, create a room, and join from a second phone.
3. Optional smoke test: five headless phones play a full game against production.

   ```sh
   cd apps/web && BASE_URL=https://<your-app>.vercel.app npx playwright test fullGame
   npx lighthouse https://<your-app>.vercel.app --form-factor=mobile --only-categories=performance,accessibility --view
   ```

Vercel preview deployments get their own URLs, which aren't in `WEB_ORIGIN`, so previews can't connect. That's deliberate: only production talks to the game server.

### If something's off

- **"No answer from the server" on the site:** check `NEXT_PUBLIC_SERVER_URL` in Vercel, then redeploy. Then check `WEB_ORIGIN` in Render matches the site's URL exactly.
- **First room takes a minute:** Render was asleep. It stays up while anyone is playing.
- **Logs:** Render's dashboard shows one JSON line per event: room codes, counts and errors. Never names, seat tokens or roles.
