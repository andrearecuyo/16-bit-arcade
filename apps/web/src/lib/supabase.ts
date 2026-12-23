import { createClient } from "@supabase/supabase-js";
import { create } from "zustand";
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined, key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
/** Null when no project is configured: the game then runs in guest mode and saves on this device. */
export const supabase = url && key ? createClient(url, key) : null;

interface Auth { ready: boolean; userId: string | null; username: string; guest: string; setGuest(n: string): void }
const guestName = () => { try { return localStorage.getItem("p1.guest") ?? ""; } catch { return ""; } };
export const useAuth = create<Auth>((set) => ({ ready: !supabase, userId: null, username: "", guest: guestName() || `GUEST-${1000 + Math.floor(Math.random() * 9000)}`, setGuest: (n) => { const guest = n.replace(/[^\w \-.!]/g, "").slice(0, 14); set({ guest }); try { localStorage.setItem("p1.guest", guest); } catch { /* private mode */ } } }));
export const playerName = () => { const a = useAuth.getState(); return a.userId ? a.username : a.guest.trim() || "GUEST"; };
export const accessToken = async () => (supabase ? (await supabase.auth.getSession()).data.session?.access_token : undefined);

export function watchAuth(onChange: () => void) {
  supabase?.auth.onAuthStateChange((_e, session) => {
    // Deferred: Supabase deadlocks if its client is called inside this callback.
    setTimeout(async () => {
      const id = session?.user.id ?? null; let username = "";
      if (id) username = (await supabase.from("profiles").select("username").eq("id", id).maybeSingle()).data?.username ?? "PLAYER";
      const changed = useAuth.getState().userId !== id || !useAuth.getState().ready; useAuth.setState({ ready: true, userId: id, username }); if (changed) onChange();
    }, 0);
  });
}
export async function signUp(email: string, password: string, username: string): Promise<string> {
  if (!supabase) return "Accounts are not set up on this server.";
  const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { username }, emailRedirectTo: location.origin } });
  return error ? error.message : data.session ? "" : "CHECK";
}
export async function signIn(email: string, password: string): Promise<string> { if (!supabase) return "Accounts are not set up on this server."; const { error } = await supabase.auth.signInWithPassword({ email, password }); return error?.message ?? ""; }
export const signOut = () => supabase?.auth.signOut();
