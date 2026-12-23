import { createServer } from "./app.ts";
import { dbEnabled } from "./db.ts";
import { env } from "./env.ts";

const server = createServer();
await server.listen(env.port, "0.0.0.0");
console.log(`PLAYER 1 server on :${env.port}  database=${dbEnabled ? "on" : "off (guest mode)"}  origins=${env.origins.join(",") || "any"}`);
