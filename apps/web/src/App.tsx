import { useEffect, useRef, useState } from "react";
import { CODE_RE } from "@p1/shared";
import { playSong, unlockAudio } from "./lib/audio.ts";
import { useRoster } from "./lib/characters.ts";
import { supabase, watchAuth } from "./lib/supabase.ts";
import { resumeOnline, useOnline } from "./net/online.ts";
import { useUi } from "./store.ts";
import { CreatorScreen } from "./screens/Creator.tsx";
import { OnlineFight, PracticeFight } from "./screens/Fight.tsx";
import { AccountScreen, HowTo, LeaderboardScreen, MainMenu, OnlineScreen, PrivateScreen, SettingsScreen } from "./screens/Menus.tsx";
import { ShowcaseScreen } from "./screens/Showcase.tsx";
import { LobbyScreen, PracticeScreen, SelectScreen, StageScreen } from "./screens/Select.tsx";

export function App() {
  const { screen, go } = useUi(), online = useOnline(), [invite, setInvite] = useState(""), [boot, setBoot] = useState(true), once = useRef(false);
  useEffect(() => {
    if (once.current) return; once.current = true;
    const load = () => void useRoster.getState().load(); supabase ? watchAuth(load) : load(); playSong("menu");
    const wake = () => unlockAudio(); addEventListener("pointerdown", wake); addEventListener("keydown", wake);
    const code = new URLSearchParams(location.search).get("room")?.toUpperCase() ?? ""; if (location.search) history.replaceState(null, "", "/");
    void resumeOnline().then((back) => { if (!back && CODE_RE.test(code)) { setInvite(code); go("private"); } setBoot(false); });
  }, [go]);
  useEffect(() => { scrollTo(0, 0); }, [screen, online.lobby?.phase]);
  if (boot) return <p className="center blink">LOADING…</p>;
  // An active room always wins over the menu screens.
  if (online.lobby) return online.driver ? <OnlineFight /> : <LobbyScreen />;
  switch (screen) {
    case "online": return <OnlineScreen />; case "private": return <PrivateScreen code={invite} />; case "select": return <SelectScreen />; case "practice": return <PracticeScreen />; case "stage": return <StageScreen />; case "leaderboard": return <LeaderboardScreen />; case "fight": return <PracticeFight />;
    case "showcase": return <ShowcaseScreen />; case "creator": return <CreatorScreen />; case "howto": return <HowTo />; case "settings": return <SettingsScreen />; case "account": return <AccountScreen />; default: return <MainMenu />;
  }
}
