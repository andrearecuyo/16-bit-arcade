import { create } from "zustand";
import { ARCHETYPES, FIGHTERS, applyVariant, archetypeOf, sanitizeAppearance, sanitizeLoadout, type Appearance, type Archetype, type Loadout, type OutfitColors, type Variant } from "@p1/shared";
import { buildAnims, layoutOf } from "@p1/sprites";
import { spriteSet } from "./sprites.ts";
import { supabase, useAuth } from "./supabase.ts";

export interface Costume { id: string; name: string; appearance: Appearance }
export interface Character {
  id: string; ownerId: string | null; builtin: boolean; name: string; description: string; archetype: Archetype;
  /** first entry is the original outfit */
  costumes: Costume[];
  reference: string; portrait: string;
  /** the player's own painted sheet, empty when the generated one is used */
  sheet: string; isPublic: boolean;
}
export const BUILTIN: Character[] = ARCHETYPES.map((a) => ({ id: a, ownerId: null, builtin: true, name: FIGHTERS[a].name, description: FIGHTERS[a].description, archetype: a, costumes: FIGHTERS[a].costumes, reference: "", portrait: "", sheet: "", isPublic: true }));

// ---------- device storage ----------
const open = () => new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open("player1", 1); r.onupgradeneeded = () => r.result.createObjectStore("characters", { keyPath: "id" }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
async function idb<T>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> { const db = await open(); try { return await new Promise<T>((ok, no) => { const t = db.transaction("characters", mode), r = f(t.objectStore("characters")); t.oncomplete = () => ok(r.result); t.onerror = () => no(t.error); }); } finally { db.close(); } }

// ---------- cloud storage ----------
const blobOf = async (dataUrl: string) => (await fetch(dataUrl)).blob();
const must = <T,>(r: { data: T; error: { message: string } | null }): T => { if (r.error) throw new Error(r.error.message); return r.data; };
async function put(bucket: string, path: string, data: string): Promise<string> {
  const body = await blobOf(data); must(await supabase!.storage.from(bucket).upload(path, body, { upsert: true, contentType: body.type }));
  return bucket === "references" ? path : `${supabase!.storage.from(bucket).getPublicUrl(path).data.publicUrl}?v=${Date.now()}`;
}
async function cloudSave(c: Character, uid: string): Promise<Character> {
  const db = supabase!, dir = `${uid}/${c.id}`; let refPath: string | undefined;
  if (c.reference.startsWith("data:")) refPath = await put("references", `${dir}/reference.webp`, c.reference);
  const portrait = c.portrait.startsWith("data:") ? await put("sprites", `${dir}/portrait.png`, c.portrait) : c.portrait;
  const own = c.sheet.startsWith("data:") ? await put("sprites", `${dir}/custom.png`, c.sheet) : c.sheet;
  const sheets = await Promise.all(c.costumes.map((k) => put("sprites", `${dir}/${k.id}.png`, spriteSet(k.appearance, c.archetype).canvas.toDataURL())));
  must(await db.from("characters").upsert({ id: c.id, owner_id: uid, name: c.name, description: c.description, archetype: c.archetype, portrait_url: portrait || null, sprite_sheet_url: own || sheets[0], has_custom_sheet: !!own, is_public: c.isPublic, ...(refPath ? { reference_image_url: refPath } : {}) }));
  must(await db.from("character_costumes").upsert(c.costumes.map((k, i) => ({ id: k.id, character_id: c.id, costume_name: k.name, costume_asset_url: sheets[i], color_configuration: k.appearance, sort_order: i }))));
  must(await db.from("character_costumes").delete().eq("character_id", c.id).not("id", "in", `(${c.costumes.map((k) => k.id).join(",")})`));
  const layout = layoutOf(buildAnims(c.costumes[0].appearance, c.archetype));
  must(await db.from("character_animations").upsert(layout.map((a) => ({ character_id: c.id, animation_type: a.name, sprite_sheet_url: own || sheets[0], frame_configuration: { start: a.start, count: a.count, mode: a.mode, ticksPerFrame: a.every, split: a.split ?? null } })), { onConflict: "character_id,animation_type" }));
  return { ...c, ownerId: uid, portrait, sheet: own };
}
async function cloudLoad(uid: string): Promise<Character[]> {
  const rows = must(await supabase!.from("characters").select("*, character_costumes(*)").eq("owner_id", uid).order("created_at")) as any[];
  return Promise.all(rows.map(async (r) => ({
    id: r.id, ownerId: r.owner_id, builtin: false, name: r.name, description: r.description ?? "", archetype: archetypeOf(r.archetype),
    costumes: r.character_costumes.sort((a: any, b: any) => a.sort_order - b.sort_order).map((k: any) => ({ id: k.id, name: k.costume_name, appearance: sanitizeAppearance(k.color_configuration) })),
    reference: r.reference_image_url ? (await supabase!.storage.from("references").createSignedUrl(r.reference_image_url, 3600)).data?.signedUrl ?? "" : "", portrait: r.portrait_url ?? "", sheet: r.has_custom_sheet ? r.sprite_sheet_url : "", isPublic: r.is_public,
  } as Character))).then((l) => l.filter((c) => c.costumes.length));
}

export interface Pick { characterId: string; costumeId: string; variant: Variant; custom: Partial<OutfitColors> }
interface Roster { mine: Character[]; loading: boolean; error: string; pick: Pick; load(): Promise<void>; save(c: Character): Promise<void>; remove(id: string): Promise<void>; setPick(p: Partial<Pick>): void }
const FIRST: Pick = { characterId: "player1", costumeId: "original", variant: "original", custom: {} };
const read = <T,>(key: string, d: T): T => { try { return { ...d, ...JSON.parse(localStorage.getItem(key) ?? "{}") }; } catch { return d; } };
const keep = (key: string, v: unknown) => { try { localStorage.setItem(key, JSON.stringify(v)); } catch { /* private mode */ } };
/** Every fighter remembers its own costume and colours. */
export type Outfit = Omit<Pick, "characterId">;
const wardrobe = read<Record<string, Outfit>>("p1.wardrobe", {});
/** A fighter wearing what the player last chose for it. */
export const wearing = (characterId: string): Pick => ({ characterId, ...(wardrobe[characterId] ?? { costumeId: findCharacter(characterId).costumes[0].id, variant: "original", custom: {} }) });
const readPick = (): Pick => { const p = read("p1.pick", FIRST); return { ...p, characterId: archetypeOf(p.characterId) !== "player1" ? archetypeOf(p.characterId) : p.characterId }; };
export const useRoster = create<Roster>((set, get) => ({
  mine: [], loading: false, error: "", pick: readPick(),
  async load() { set({ loading: true, error: "" }); try { const uid = useAuth.getState().userId; set({ mine: uid ? await cloudLoad(uid) : ((await idb("readonly", (s) => s.getAll())) as Character[]).map((c) => ({ ...c, archetype: archetypeOf(c.archetype), costumes: c.costumes.map((k) => ({ ...k, appearance: sanitizeAppearance(k.appearance) })) })) }); } catch (e) { set({ error: (e as Error).message }); } finally { set({ loading: false }); } },
  async save(c) { const uid = useAuth.getState().userId; if (uid && c.ownerId && c.ownerId !== uid) throw new Error("Only the owner can change this fighter."); const saved = uid ? await cloudSave(c, uid) : (await idb("readwrite", (s) => s.put(c)), c); const l = get().mine, i = l.findIndex((x) => x.id === c.id); set({ mine: i < 0 ? [...l, saved] : l.map((x) => (x.id === c.id ? saved : x)) }); },
  async remove(id) { const uid = useAuth.getState().userId; if (uid) { must(await supabase!.from("characters").delete().eq("id", id).eq("owner_id", uid)); for (const b of ["sprites", "references"]) { const { data } = await supabase!.storage.from(b).list(`${uid}/${id}`); if (data?.length) await supabase!.storage.from(b).remove(data.map((f) => `${uid}/${id}/${f.name}`)); } } else await idb("readwrite", (s) => s.delete(id)); set({ mine: get().mine.filter((c) => c.id !== id) }); if (get().pick.characterId === id) get().setPick(FIRST); },
  setPick(p) { const pick = { ...get().pick, ...p }; set({ pick }); const { characterId, ...outfit } = pick; wardrobe[characterId] = outfit; keep("p1.pick", pick); keep("p1.wardrobe", wardrobe); },
}));
export const allCharacters = () => [...BUILTIN, ...useRoster.getState().mine];
export const findCharacter = (id: string) => allCharacters().find((c) => c.id === id) ?? BUILTIN[0];
export const costumeOf = (c: Character, id: string) => c.costumes.find((k) => k.id === id) ?? c.costumes[0];
export const lookOf = (p: Pick) => applyVariant(costumeOf(findCharacter(p.characterId), p.costumeId).appearance, p.variant, p.custom);

const inline = new Map<string, string>();
/** Portraits travel inside the loadout so guests can show theirs too. Cloud portraits are inlined once. */
export async function toLoadout(p: Pick): Promise<Loadout> {
  const c = findCharacter(p.characterId), k = costumeOf(c, p.costumeId); let portrait = c.portrait;
  if (portrait.startsWith("http")) { if (!inline.has(portrait)) { try { const b = await (await fetch(portrait)).blob(); inline.set(portrait, await new Promise<string>((r) => { const f = new FileReader(); f.onload = () => r(f.result as string); f.readAsDataURL(b); })); } catch { inline.set(portrait, ""); } } portrait = inline.get(portrait)!; }
  const sheetUrl = p.variant === "original" && k === c.costumes[0] ? c.sheet : "";
  return { ...sanitizeLoadout({ archetype: c.archetype, characterId: c.id, name: c.name, costume: k.name, appearance: lookOf(p), portrait }), sheetUrl };
}
