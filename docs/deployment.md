# Deployment

Order: Supabase, Railway, Vercel, then back to Railway for the allowed site. Push the repository to GitHub first.

## 1. Supabase
1. Create a project at supabase.com.
2. SQL Editor: run the three files in `supabase/migrations` in this order: `20261223000001_init.sql`, `20261223000002_storage.sql`, `20261224000001_world_warriors.sql`. (Or `npx supabase link` and `npx supabase db push`.)
   If the first two were already run, run only the third. Run it before deploying the new game server, which needs it to store results.
3. Authentication > URL Configuration: set Site URL to the Vercel address once you have it.
4. Project Settings > API: note the URL, the `anon` key and the `service_role` key.

To make someone an administrator, run in the SQL Editor:
`update auth.users set raw_app_meta_data = raw_app_meta_data || '{"role":"admin"}' where email = '...';`

## 2. Railway (game server)
1. New Project > Deploy from GitHub repo. `railway.json` sets build, start and health check. Leave the root directory at the repository root.
2. Variables: `NODE_ENV=production`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`. Railway sets `PORT`.
3. Settings > Networking > Generate Domain. `https://<domain>/health` should answer `"ok":true` and `"database":true`.
4. Keep one replica.

## 3. Vercel (site)
1. Import the same repository. `vercel.json` sets everything. Leave the root directory at the repository root.
2. Variables: `VITE_GAME_SERVER_URL=https://<railway domain>`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`. They are built into the page, so redeploy after changing them. The build stops if the server address is missing.
3. Name the project `16-bit-arcade` to get `16-bit-arcade.vercel.app`, if it is free.

## 4. Lock the server to your site
Railway variable `ALLOWED_ORIGINS=https://16-bit-arcade.vercel.app`. Separate several with commas. `https://*.example.com` allows subdomains.

## Environment variables
| Name | Where | Secret | Purpose |
|---|---|---|---|
| `VITE_GAME_SERVER_URL` | Vercel | no | Game server address. Empty: same host, port 2567 |
| `VITE_SUPABASE_URL` | Vercel | no | Supabase project |
| `VITE_SUPABASE_ANON_KEY` | Vercel | no | Public key, protected by the security rules |
| `PORT` | Railway | no | Set by Railway |
| `SUPABASE_URL` | Railway | no | Same project |
| `SUPABASE_SERVICE_ROLE_KEY` | Railway | **yes** | Writes match results, records and ratings. Never give it a `VITE_` name |
| `ALLOWED_ORIGINS` | Railway | no | Sites that may connect |
| `INTERNAL_KEY` | Railway | **yes** | Only for several server instances |

On a redeploy Railway sends a stop signal: rooms close and open fights end. Deploy when few people play.

## GitHub Pages (offline play only)

`.github/workflows/pages.yml` builds the game on each push to `main` and publishes it to https://andrearecuyo.github.io/16-bit-arcade/. It needs **Settings > Pages > Source: GitHub Actions**, with **Custom domain** left empty. Online matches and the leaderboard are hidden there, since Pages cannot run the game server.
