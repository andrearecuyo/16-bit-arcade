import { Server, matchMaker } from "@colyseus/core";
import { WebSocketTransport } from "@colyseus/ws-transport";
import { ROOM_FIGHT, ROOM_QUEUE } from "@p1/shared";
import { FightRoom } from "./FightRoom.ts";
import { QueueRoom } from "./QueueRoom.ts";
import { dbEnabled } from "./db.ts";
import { originAllowed } from "./env.ts";

export function createServer(opts: { gracefullyShutdown?: boolean } = {}) {
  const server = new Server({
    greet: false, gracefullyShutdown: opts.gracefullyShutdown ?? true,
    transport: new WebSocketTransport({
      pingInterval: 3000, pingMaxRetries: 3, maxPayload: 64 * 1024,
      beforeUpgrade: (_req, ctx) => (originAllowed(ctx.headers.get("origin")) ? undefined : new Response("Origin not allowed", { status: 403 })),
    }),
    express: (app) => {
      app.disable("x-powered-by");
      app.get("/", (_q, r) => { r.json({ service: "16-bit-arcade", ok: true }); });
      app.get("/health", async (_q, r) => {
        const rooms = await matchMaker.query({});
        r.json({ ok: true, uptime: Math.round(process.uptime()), rooms: rooms.length, players: rooms.reduce((n, x) => n + x.clients, 0), database: dbEnabled });
      });
    },
  });
  server.define(ROOM_FIGHT, FightRoom);
  server.define(ROOM_QUEUE, QueueRoom);
  server.onBeforeShutdown(() => { console.log("shutting down: closing rooms"); });
  return server;
}
