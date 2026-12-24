import { schema, t, type SchemaType } from "@colyseus/schema";

export const Seat = schema({
  sessionId: t.string().default(""),
  name: t.string().default(""),
  guest: t.boolean().default(true),
  occupied: t.boolean().default(false),
  connected: t.boolean().default(false),
  ready: t.boolean().default(false),
  /** said yes to the final setup */
  agreed: t.boolean().default(false),
  loaded: t.boolean().default(false),
  rematch: t.boolean().default(false),
  /** Validated loadout as JSON. Changes rarely, so one string is cheaper than dozens of synced fields. */
  loadout: t.string().default(""),
  stageVote: t.string().default(""),
  ping: t.uint16().default(0),
}, "Seat");
export type Seat = SchemaType<typeof Seat>;

export const LobbyState = schema({
  phase: t.string().default("waiting"),
  code: t.string().default(""),
  isPrivate: t.boolean().default(false),
  stage: t.string().default(""),
  time: t.string().default(""),
  countdown: t.uint8().default(0),
  paused: t.boolean().default(false),
  reconnectLeft: t.uint8().default(0),
  winner: t.int8().default(-1),
  notice: t.string().default(""),
  matchNo: t.uint16().default(0),
  seats: t.array(Seat),
}, "LobbyState");
export type LobbyState = SchemaType<typeof LobbyState>;
