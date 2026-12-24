import { Room, matchMaker, type AuthContext, type Client } from "@colyseus/core";
import { ROOM_FIGHT, START_RATING, ratingWindow } from "@p1/shared";
import type { Identity } from "./db.ts";
import { INTERNAL_KEY, authenticate } from "./FightRoom.ts";

interface Waiting { client: Client; auth: Identity; since: number }
const TIMEOUT_MS = 60_000;

/** Public matchmaking. The longest waiting player gets the closest rating, and the allowed gap grows while they wait. Guests count as a starting rating. Pairs players and hands both a seat in a new fight room. */
export class QueueRoom extends Room {
  maxClients = 500;
  maxMessagesPerSecond = 10;
  private waiting: Waiting[] = [];
  private pairing = false;

  onCreate() {
    this.onMessage("*", () => { /* the queue takes no commands: leaving the room cancels */ });
    this.clock.setInterval(() => this.sweep(), 1000);
  }
  onAuth(_c: Client, options: any, ctx: AuthContext) { return authenticate(options, ctx); }
  onJoin(client: Client, _o: any, auth: Identity) {
    // One place in the queue per account.
    if (auth.userId) for (const w of this.waiting.filter((x) => x.auth.userId === auth.userId)) { w.client.send("status", { status: "replaced" }); w.client.leave(4000); }
    this.waiting.push({ client, auth, since: Date.now() });
    this.tell();
    void this.pair();
  }
  onLeave(client: Client) { this.waiting = this.waiting.filter((w) => w.client !== client); this.tell(); }

  private tell() { this.broadcast("status", { status: "searching", waiting: this.waiting.length }); }
  private sweep() {
    for (const w of this.waiting.filter((x) => Date.now() - x.since > TIMEOUT_MS)) {
      this.waiting = this.waiting.filter((x) => x !== w);
      w.client.send("status", { status: "timeout" }); w.client.leave(4000);
    }
    void this.pair();
  }
  /** Takes the next two players who suit each other out of the queue. */
  private nextPair(): Waiting[] | null {
    const now = Date.now(), rate = (w: Waiting) => w.auth.rating ?? START_RATING, room = (w: Waiting) => ratingWindow((now - w.since) / 1000);
    for (const a of this.waiting) {
      const b = this.waiting.filter((x) => x !== a && Math.abs(rate(x) - rate(a)) <= Math.max(room(a), room(x))).sort((x, y) => Math.abs(rate(x) - rate(a)) - Math.abs(rate(y) - rate(a)))[0];
      if (b) { this.waiting = this.waiting.filter((x) => x !== a && x !== b); return [a, b]; }
    }
    return null;
  }
  private async pair() {
    if (this.pairing) return;
    this.pairing = true;
    try {
      for (let two = this.nextPair(); two; two = this.nextPair()) {
        for (const w of two) w.client.send("status", { status: "found" });
        try {
          const room = await matchMaker.createRoom(ROOM_FIGHT, { key: INTERNAL_KEY });
          const seats = await Promise.all(two.map((w) => matchMaker.reserveSeatFor(room, { name: w.auth.name }, w.auth)));
          two.forEach((w, i) => w.client.send("match", seats[i]));
        } catch (e) {
          console.error("[queue] pairing failed", e);
          this.waiting.unshift(...two!.filter((w) => this.clients.includes(w.client)));
          break;
        }
      }
    } finally { this.pairing = false; }
  }
}
