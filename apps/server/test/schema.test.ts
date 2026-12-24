import { readFileSync, readdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { beforeAll, expect, it } from "vitest";
import { ARCHETYPES, ratingChange } from "@p1/shared";
// Runs the real migrations on real Postgres (in-process), with small stand-ins for the parts Supabase provides.
const db = new PGlite(), A = "aaaaaaaa-0000-4000-8000-000000000001", B = "bbbbbbbb-0000-4000-8000-000000000002", C = "cccccccc-0000-4000-8000-000000000003";
const as = async <T,>(uid: string | null, sql: string, role = uid ? "authenticated" : "anon", admin = false) => db.transaction(async (t) => { await t.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({ sub: uid, app_metadata: admin ? { role: "admin" } : {} })]); await t.exec(`set local role ${role}`); return (await t.query<T>(sql)).rows; });
beforeAll(async () => {
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls; create schema auth; create schema storage;
    create table auth.users (id uuid primary key, raw_user_meta_data jsonb);
    create function auth.jwt() returns jsonb language sql stable as $$ select nullif(current_setting('request.jwt.claims', true), '')::jsonb $$;
    create function auth.uid() returns uuid language sql stable as $$ select (auth.jwt() ->> 'sub')::uuid $$;
    create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
    create table storage.objects (id uuid default gen_random_uuid(), bucket_id text, name text); alter table storage.objects enable row level security;
    create function storage.foldername(n text) returns text[] language sql immutable as $$ select (string_to_array(n, '/'))[1:array_length(string_to_array(n, '/'), 1) - 1] $$;
    grant usage on schema auth, storage to anon, authenticated, service_role; grant all on storage.objects to authenticated, anon; grant execute on all functions in schema auth, storage to public;`);
  const dir = new URL("../../../supabase/migrations/", import.meta.url); for (const f of readdirSync(dir).sort()) await db.exec(readFileSync(new URL(f, dir), "utf8"));
  await db.exec(`insert into auth.users values ('${A}', '{"username":"ann"}'), ('${B}', '{"username":"ANN"}'), ('${C}', '{}')`);
});
it("sign-up creates profiles, even for taken or missing names", async () => { const r = (await db.query<{ username: string }>("select username from profiles order by id")).rows.map((x) => x.username); expect(r[0]).toBe("ann"); expect(r[1]).toMatch(/^ANN-/); expect(r[2]).toMatch(/^PLAYER-/); });
it("only the owner or an admin changes a character", async () => {
  const [{ id }] = await as<{ id: string }>(A, `insert into characters (owner_id, name) values ('${A}', 'HERO') returning id`);
  await expect(as(B, `insert into characters (owner_id, name) values ('${A}', 'FAKE')`)).rejects.toThrow(/row-level/);
  expect(await as(B, "select * from characters")).toHaveLength(0); expect(await as(B, `update characters set name = 'X' where id = '${id}' returning id`)).toHaveLength(0);
  await expect(as(B, `insert into character_costumes (character_id, costume_name) values ('${id}', 'X')`)).rejects.toThrow(/row-level/); await as(A, `insert into character_costumes (character_id, costume_name) values ('${id}', 'RED')`);
  await as(A, `update characters set is_public = true where id = '${id}'`); expect(await as(null, "select * from character_costumes")).toHaveLength(1); expect(await as(B, `delete from characters where id = '${id}' returning id`)).toHaveLength(0);
  expect(await as(C, `update characters set name = 'MOD' where id = '${id}' returning id`, "authenticated", true)).toHaveLength(1);
});
it("players cannot write results, the server can", async () => {
  await expect(as(A, `insert into matches (room_id, player_one_id, player_one_character, player_two_character) values ('X', '${A}', 'a', 'b')`)).rejects.toThrow(/permission denied/);
  const [{ id }] = await as<{ id: string }>(null, `insert into matches (room_id, player_one_id, player_two_id, player_one_character, player_two_character) values ('X', '${A}', '${B}', 'a', 'b') returning id`, "service_role");
  await as(null, `insert into match_history (match_id, player_id, rounds_won, match_result) values ('${id}', '${A}', 2, 'win')`, "service_role");
  expect(await as(A, "select * from match_history")).toHaveLength(1); expect(await as(B, "select * from match_history")).toHaveLength(0); expect(await as(C, "select * from matches")).toHaveLength(0); await expect(as(A, "update match_history set match_result = 'win'")).rejects.toThrow(/permission denied/);
});
it("storage folders belong to their user", async () => { await as(A, `insert into storage.objects (bucket_id, name) values ('references', '${A}/c/reference.webp')`); await expect(as(B, `insert into storage.objects (bucket_id, name) values ('sprites', '${A}/c/x.png')`)).rejects.toThrow(/row-level/); expect(await as(B, "select * from storage.objects")).toHaveLength(0); });
it("profiles cannot be taken over", async () => { expect(await as(B, `update profiles set username = 'hax' where id = '${A}' returning id`)).toHaveLength(0); await expect(as(B, `update profiles set id = '${C}' where id = '${B}'`)).rejects.toThrow(/permission denied/); });

it("a stored result moves experience, records and rating once, and only the server can store it", async () => {
  const call = (id: string) => `select record_result('${id}', 'completed', 0, '{2,1}', '{zahara,kage}', '{ELITE,ORIGINAL}', '{150,60}') as ok`, start = async (ranked: boolean, b = `'${B}'`) => (await as<{ id: string }>(null, `insert into matches (room_id, player_one_id, player_two_id, player_one_character, player_two_character, ranked) values ('R', '${A}', ${b}, 'ZAHARA', 'KAGE', ${ranked}) returning id`, "service_role"))[0].id, id = await start(true);
  await expect(as(A, call(id))).rejects.toThrow(/permission denied/);
  expect(await as(null, call(id), "service_role")).toEqual([{ ok: true }]); expect(await as(null, call(id), "service_role")).toEqual([{ ok: false }]);
  expect(await as(A, "select xp, wins, losses, streak from player_progress")).toEqual([{ xp: 150, wins: 1, losses: 0, streak: 1 }]); expect(await as(B, "select xp, wins, losses, streak from player_progress")).toEqual([{ xp: 60, wins: 0, losses: 1, streak: 0 }]);
  expect(await as(A, "select rating, games from ratings")).toEqual([{ rating: 1000 + ratingChange(1000, 1000, 1), games: 1 }]); expect(await as(B, "select rating from ratings")).toEqual([{ rating: 1000 + ratingChange(1000, 1000, 0) }]);
  const two = await start(true); await as(null, call(two), "service_role"); expect((await as<{ rating: number }>(A, "select rating from ratings"))[0].rating).toBe(1016 + ratingChange(1016, 984, 1));
  const casual = await start(false, "null"); await as(null, call(casual), "service_role"); expect(await as(A, "select rating, games from ratings")).toEqual([{ rating: 1016 + ratingChange(1016, 984, 1), games: 2 }]);
  expect(await as(A, "select wins from fighter_records where archetype = 'zahara'")).toEqual([{ wins: 3 }]);
  const board = await as<{ username: string; place: number }>(null, "select * from leaderboard()"); expect(board.map((r) => r.username)[0]).toBe("ann"); expect(Object.keys(board[0])).not.toContain("player_id");
  await expect(as(A, "update player_progress set xp = 99999")).rejects.toThrow(/permission denied/); await expect(as(A, `insert into player_unlocks (player_id, item) values ('${A}', 'fighter:zero')`)).rejects.toThrow(/permission denied/);
});
it("saved fighters accept all twelve styles and nothing else", async () => { for (const a of ARCHETYPES) await as(A, `insert into characters (owner_id, name, archetype) values ('${A}', 'X', '${a}')`); await expect(as(A, `insert into characters (owner_id, name, archetype) values ('${A}', 'X', 'shadow')`)).rejects.toThrow(/check/); });
