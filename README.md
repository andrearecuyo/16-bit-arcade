# 16-BIT ARCADE

Online 1v1 16-bit fighting game for the browser. React + Phaser 3 client, Colyseus server, Supabase for accounts and storage.

![Reference](docs/reference/player1.webp)

## Run it

Needs Node 22+ and pnpm.

```
pnpm install
pnpm dev
```

Open http://localhost:5173. The game server runs on port 2567. No accounts or keys are needed: without Supabase the game runs in guest mode and saves fighters on the device.

## Commands

| Command | What it does |
|---|---|
| `pnpm dev` | Server and client with live reload |
| `pnpm build` | Production builds of both |
| `pnpm typecheck` | Type check every package |
| `pnpm test` | Engine, netcode, server, sprite and database tests |
| `pnpm test:e2e` | Real browsers against a running `pnpm dev` (needs Edge or Chrome) |
| `pnpm --filter @p1/sprites exec tsx scripts/preview.ts out` | Contact sheets of the fighters |
| `pnpm --filter @p1/sprites exec tsx scripts/zoom.ts out.png titan idle:0 sp:4` | Chosen frames of one fighter, enlarged |
| `pnpm commit-log` | Rebuild `docs/commit-log.md` |

## Layout

| Folder | Contents |
|---|---|
| `packages/shared` | Fight engine, moves, CPU, netcode, input validation. Runs on server and client |
| `packages/sprites` | Pixel-art generator, animations, reference picture reader |
| `apps/server` | Colyseus rooms, matchmaking, result recording |
| `apps/web` | Menus, lobby, creator, Phaser scenes |
| `supabase/migrations` | Tables, security rules, storage buckets |
| `e2e` | Two-browser and phone tests |

More in [docs](docs/README.md): [architecture](docs/architecture.md), [deployment](docs/deployment.md), [fighters and art](docs/fighters-and-art.md), [testing](docs/testing.md), [checklist](docs/checklist.md).
