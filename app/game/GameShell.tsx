"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { gardenAudio } from "./audio";
import { ACHIEVEMENTS, CARGO, POWER_UP_IDEAS, POWER_UPS, dateSeed } from "./config";
import { emitGame, onGame } from "./events";
import {
  googleAuthMessage,
  observeGooglePlayer,
  signInGooglePlayer,
  signOutGooglePlayer,
  type GooglePlayer,
} from "./googleAuth";
import { CREATURES, MISSIONS, PLANTS } from "./missions";
import { MUSIC_TRACKS, NORMAL_MUSIC } from "./music";
import { applyRun, exportSave, importSave, loadSave, writeSave } from "./save";
import { ALL_THEME_ROUTES, ANIME_LEVELS, getThemeRoute, STORYBOOK_LEVELS, type ThemeRoute } from "./themedRoutes";
import type { AppScreen, ChristmasMusicId, ControlMode, Difficulty, GameMode, MusicTrackId, NormalMusicId, PowerUpId, RunSummary, SaveData, SpeedMode, ThemeRouteId, StartRunOptions } from "./types";

type Hud = { score: number; distance: number; fruit: number; integrity: number; power: PowerUpId; charges: number; cargo: string; objective: string; wind: string };

const CONTROLS: Array<{ id: ControlMode; icon: string; name: string; note: string }> = [
  { id: "keyboard", icon: "⌨", name: "Keyboard + Mouse", note: "Space, W, ↑, or mouse hold · E for power-up" },
  { id: "touchpad", icon: "▣", name: "Laptop Touchpad", note: "Press and hold the garden · use the large power button" },
  { id: "mobile", icon: "▯", name: "Mobile", note: "Hold the left 70% · power button on the lower right" },
];

const HANGAR = {
  bodies: [["petal-post", "Petal Post"], ["bubble-cab", "Bubble Cab"], ["acorn-dart", "Acorn Dart"]],
  rotors: [["daisy", "Daisy Rotor"], ["sunflower", "Sunflower Rotor"], ["moonpetal", "Moonpetal Rotor"]],
  pilots: [["pip", "Pip Petalmouse"], ["mizzle", "Mizzle Cloudling"], ["saffron", "Saffron Glowmoth"]],
  trails: [["pollen", "Pollen Trail"], ["stardust", "Stardust Trail"], ["rainbow-dew", "Rainbow Dew"]],
  themes: [["spring", "Spring Skies"], ["summer", "Summer Storms"], ["aurora", "Aurora Season"]],
} as const;

const SEASONAL_ROUTES = ALL_THEME_ROUTES.filter((route) => route.collection === "Seasonal Skyways");

function totalStars(save: SaveData): number {
  return Object.values(save.stars).reduce((sum, stars) => sum + stars, 0);
}

function missionSeed(id: string): number {
  let hash = 1779033703;
  for (const char of id) hash = Math.imul(hash ^ char.charCodeAt(0), 3432918353);
  return hash >>> 0;
}

export default function GameShell() {
  const canvasHost = useRef<HTMLDivElement>(null);
  const gameRef = useRef<{ destroy: (removeCanvas: boolean, noReturn?: boolean) => void } | null>(null);
  const [save, setSave] = useState<SaveData>(loadSave);
  const [screen, setScreen] = useState<AppScreen>("home");
  const [loading, setLoading] = useState(7);
  const [loaded, setLoaded] = useState(false);
  const [selectedMission, setSelectedMission] = useState(MISSIONS[0].id);
  const [hud, setHud] = useState<Hud>({ score: 0, distance: 0, fruit: 0, integrity: 100, power: "shield", charges: 1, cargo: "Sunseed Satchel", objective: "Wake the garden", wind: "Steady" });
  const [toast, setToast] = useState("");
  const [result, setResult] = useState<RunSummary | null>(null);
  const [lastRun, setLastRun] = useState<StartRunOptions | null>(null);
  const [tutorialPage, setTutorialPage] = useState(-1);
  const [modal, setModal] = useState<"save" | "help" | "powerups" | "attributions" | null>(null);
  const [saveCode, setSaveCode] = useState("");
  const [importMessage, setImportMessage] = useState("");
  const [settingsTab, setSettingsTab] = useState<"play" | "audio" | "access">("play");
  const [googlePlayer, setGooglePlayer] = useState<GooglePlayer | null>(null);
  const [authStatus, setAuthStatus] = useState<"loading" | "ready" | "working">("loading");
  const [authError, setAuthError] = useState("");
  const [activeTrack, setActiveTrack] = useState<MusicTrackId>(save.normalMusic);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const persist = useCallback((next: SaveData) => {
    setSave(next);
    writeSave(next);
    gardenAudio.configure(next);
  }, []);

  useEffect(() => {
    let disposed = false;
    let stopObserving: (() => void) | undefined;
    observeGooglePlayer((player) => {
      if (disposed) return;
      setGooglePlayer(player);
      setAuthStatus("ready");
      setAuthError("");
    }).then((stop) => {
      if (disposed) stop();
      else stopObserving = stop;
    }).catch((error) => {
      if (disposed) return;
      setAuthStatus("ready");
      setAuthError(googleAuthMessage(error));
    });
    return () => {
      disposed = true;
      stopObserving?.();
    };
  }, []);

  useEffect(() => {
    if (!canvasHost.current || gameRef.current) return;
    let cancelled = false;
    setLoading(18);
    fetch("./assets/manifest.json").catch(() => null).finally(() => setLoading(46));
    import("./createGame").then(({ createCloudgardenGame }) => {
      if (cancelled || !canvasHost.current) return;
      gameRef.current = createCloudgardenGame(canvasHost.current);
      setLoading(82);
    });
    return () => {
      cancelled = true;
      gameRef.current?.destroy(true);
      gameRef.current = null;
    };
  }, []);

  useEffect(() => {
    gardenAudio.configure(save);
  }, [save]);

  const finishRun = useCallback((summary: RunSummary, ghost: number[]) => {
    setResult(summary);
    setSave((current) => applyRun(current, summary, ghost));
    setScreen("results");
  }, []);

  useEffect(() => {
    const showToast = (message: string) => {
      setToast(message);
      if (toastTimer.current) clearTimeout(toastTimer.current);
      toastTimer.current = setTimeout(() => setToast(""), 2900);
    };
    const unsubs = [
      onGame("ready", () => { setLoading(100); setTimeout(() => setLoaded(true), 380); }),
      onGame<Hud>("hud", setHud),
      onGame<string>("toast", showToast),
      onGame("request-pause", () => { setScreen("paused"); emitGame("pause"); }),
      onGame("request-resume", () => { setScreen("playing"); emitGame("resume"); }),
      onGame<{ summary: RunSummary; ghost: number[] }>("complete", ({ summary, ghost }) => finishRun(summary, ghost)),
      onGame<{ summary: RunSummary; ghost: number[] }>("crash", ({ summary, ghost }) => finishRun(summary, ghost)),
    ];
    return () => unsubs.forEach((fn) => fn());
  }, [finishRun]);

  const startRun = async (mode: GameMode, missionId?: string, routeId?: ThemeRouteId) => {
    await gardenAudio.unlock();
    const route = routeId ? getThemeRoute(routeId) : undefined;
    const musicTrack = route?.id === "christmas" ? save.christmasMusic : route?.music[0] ?? save.normalMusic;
    gardenAudio.setTrack(musicTrack);
    setActiveTrack(musicTrack);
    const options: StartRunOptions = {
      mode,
      missionId,
      routeId,
      musicTrack,
      controlMode: save.controlMode,
      difficulty: save.difficulty,
      speedMode: save.speedMode,
      riseSensitivity: save.riseSensitivity,
      reducedMotion: save.reducedMotion,
      screenShake: save.screenShake,
      colorblind: save.colorblind,
      cargoCapacity: save.cargoCapacity,
      ghost: save.ghost,
      seed: mode === "daily" ? dateSeed() : mode === "mission" ? missionSeed(missionId ?? MISSIONS[0].id) : (Date.now() ^ Math.floor(Math.random() * 999999)) >>> 0,
      cosmetics: save.equipped,
    };
    setLastRun(options);
    setResult(null);
    setScreen("playing");
    emitGame("start", options);
    if (!save.tutorialComplete) {
      setTutorialPage(0);
      setTimeout(() => emitGame("pause"), 70);
    }
  };

  const restart = async () => {
    if (!lastRun) return;
    await gardenAudio.unlock();
    gardenAudio.setTrack(lastRun.musicTrack);
    setActiveTrack(lastRun.musicTrack);
    setScreen("playing");
    setResult(null);
    emitGame("start", { ...lastRun, controlMode: save.controlMode, difficulty: save.difficulty, seed: lastRun.mode === "daily" ? dateSeed() : lastRun.seed });
  };

  const leaveRun = () => {
    emitGame("quit");
    gardenAudio.setTrack(save.normalMusic);
    setActiveTrack(save.normalMusic);
    setScreen("home");
    setResult(null);
  };

  const setControl = (controlMode: ControlMode) => persist({ ...save, controlMode });
  const setDifficulty = (difficulty: Difficulty) => persist({ ...save, difficulty });
  const setSpeedMode = (speedMode: SpeedMode) => persist({ ...save, speedMode });
  const chooseNormalMusic = async (normalMusic: NormalMusicId) => {
    await gardenAudio.unlock();
    gardenAudio.setTrack(normalMusic);
    setActiveTrack(normalMusic);
    persist({ ...save, normalMusic });
  };
  const chooseChristmasMusic = async (christmasMusic: ChristmasMusicId) => {
    await gardenAudio.unlock();
    gardenAudio.setTrack(christmasMusic);
    setActiveTrack(christmasMusic);
    persist({ ...save, christmasMusic });
  };
  const mission = MISSIONS.find((item) => item.id === selectedMission) ?? MISSIONS[0];
  const stars = totalStars(save);
  const playing = screen === "playing" || screen === "paused" || tutorialPage >= 0;
  const currentMusic = MUSIC_TRACKS[activeTrack];

  const continueAfterResult = () => {
    emitGame("quit");
    const nextScreen: AppScreen = result?.mode === "seasonal" ? "seasonal" : result?.mode === "storybook" ? "storybook" : result?.mode === "anime" ? "anime" : result?.completed ? "map" : "home";
    setScreen(nextScreen);
    gardenAudio.setTrack(save.normalMusic);
    setActiveTrack(save.normalMusic);
  };

  const nextTutorial = () => {
    if (tutorialPage < 2) { setTutorialPage(tutorialPage + 1); return; }
    const next = { ...save, tutorialComplete: true };
    persist(next);
    setTutorialPage(-1);
    setScreen("playing");
    emitGame("resume");
  };

  const togglePause = () => {
    if (screen === "playing") { setScreen("paused"); emitGame("pause"); }
    else if (screen === "paused") { setScreen("playing"); emitGame("resume"); }
  };

  const toggleMute = async () => {
    await gardenAudio.unlock();
    persist({ ...save, muted: !save.muted });
  };

  const fullscreen = async () => {
    const root = document.querySelector(".game-shell") as HTMLElement | null;
    if (!document.fullscreenElement) await root?.requestFullscreen?.();
    else await document.exitFullscreen?.();
  };

  const openExport = () => {
    setSaveCode(exportSave(save));
    setImportMessage("");
    setModal("save");
  };

  const doImport = () => {
    try {
      const next = importSave(saveCode);
      setSave(next);
      setImportMessage("Garden save restored successfully.");
    } catch (error) {
      setImportMessage(error instanceof Error ? error.message : "That save code could not be read.");
    }
  };

  const signIn = async () => {
    setAuthStatus("working");
    setAuthError("");
    try {
      await signInGooglePlayer();
    } catch (error) {
      setAuthError(googleAuthMessage(error));
      setAuthStatus("ready");
    }
  };

  const signOut = async () => {
    setAuthStatus("working");
    setAuthError("");
    try {
      await signOutGooglePlayer();
    } catch (error) {
      setAuthError(googleAuthMessage(error));
    } finally {
      setAuthStatus("ready");
    }
  };

  const equip = (category: keyof SaveData["unlocks"], id: string) => {
    if (!save.unlocks[category].includes(id)) return;
    const equippedKey = category.slice(0, -1) as keyof SaveData["equipped"];
    persist({ ...save, equipped: { ...save.equipped, [equippedKey]: id } });
  };

  const upgradeCapacity = () => {
    if (save.cargoCapacity >= 3 || stars < save.cargoCapacity * 5) return;
    persist({ ...save, cargoCapacity: save.cargoCapacity + 1 });
  };

  const seasonalGreeting = useMemo(() => {
    const hour = new Date().getHours();
    return hour < 6 || hour > 19 ? "Lanterns are glowing over the night gardens." : "The skyways are bright and ready for mail.";
  }, []);

  return (
    <main className={`game-shell mode-${save.controlMode} ${save.reducedMotion ? "reduced-motion" : ""} ${save.colorblind ? "colorblind" : ""}`} onContextMenu={(event) => playing && event.preventDefault()}>
      <div className="paper-grain" aria-hidden="true" />
      <div className="game-stage" aria-label="Cloudgarden Courier game area">
        <div ref={canvasHost} className="phaser-host" />

        {!loaded && (
          <section className="loading-screen overlay-card" aria-live="polite">
            <div className="loading-flower" aria-hidden="true">✿</div>
            <p className="eyebrow">Preparing the skyways</p>
            <h1>Cloudgarden Courier</h1>
            <div className="loading-track"><span style={{ width: `${loading}%` }} /></div>
            <p>{loading < 50 ? "Painting the clouds…" : loading < 90 ? "Packing magical seeds…" : "Waking the rotor flowers…"}</p>
          </section>
        )}

        {loaded && screen === "home" && (
          <section className="home-screen screen-panel">
            <header className="brand-lockup">
              <p className="eyebrow">Special deliveries above the wild blue</p>
              <h1>Cloudgarden<br /><span>Courier</span></h1>
              <p className="brand-subtitle">Hold to rise. Release to fall. Leave every garden brighter than you found it.</p>
            </header>
            <div className="home-layout">
              <div className="primary-card paper-card">
                <div className="mission-preview-icon" aria-hidden="true"><span>✦</span><i>☁</i></div>
                <div>
                  <p className="kicker">Next delivery · {mission.garden}</p>
                  <h2>{mission.title}</h2>
                  <p>{mission.description}</p>
                  <div className="cargo-ribbon"><b>{CARGO[mission.cargo].icon}</b><span>{CARGO[mission.cargo].name}<small>{mission.targetDistance.toLocaleString()} m · {mission.objective}</small></span></div>
                  <div className="home-actions">
                    <button className="button primary" onClick={() => startRun("mission", mission.id)}>Fly this route <span>→</span></button>
                    <button className="button quiet" onClick={() => setScreen("map")}>Choose mission</button>
                  </div>
                </div>
              </div>
              <aside className="side-menu paper-card">
                <p className="eyebrow">Courier&apos;s desk</p>
                <div className="account-panel" aria-live="polite">
                  {googlePlayer ? (
                    <>
                      <span className="account-avatar" aria-hidden="true">{googlePlayer.displayName.charAt(0).toUpperCase()}</span>
                      <span className="account-name"><b>{googlePlayer.displayName}</b><small>{googlePlayer.email}</small></span>
                      <button className="account-action" onClick={signOut} disabled={authStatus === "working"}>Sign out</button>
                    </>
                  ) : (
                    <>
                      <span className="google-mark" aria-hidden="true">G</span>
                      <span className="account-name"><b>Courier account</b><small>Sign in with Gmail or Google</small></span>
                      <button className="account-action google-action" onClick={signIn} disabled={authStatus !== "ready"}>{authStatus === "loading" ? "Loading…" : authStatus === "working" ? "Opening…" : "Sign in"}</button>
                    </>
                  )}
                  {authError && <small className="account-error">{authError}</small>}
                </div>
                <button className="seasonal-menu-button" onClick={() => setScreen("seasonal")}><span>S</span><b>Seasonal skyways</b><small>5 festive routes & special music</small></button>
                <button className="storybook-menu-button" onClick={() => setScreen("storybook")}><span>B</span><b>Storybook legends</b><small>4 original literary-homage routes</small></button>
                <button className="anime-menu-button" onClick={() => setScreen("anime")}><span>A</span><b>Animated dreamways</b><small>5 original anime-homage routes</small></button>
                <button onClick={() => startRun("endless")}><span>∞</span><b>Endless skyway</b><small>Best {save.bestDistance.toLocaleString()} m</small></button>
                <button onClick={() => startRun("daily")}><span>☼</span><b>Daily dream route</b><small>Same garden for everyone</small></button>
                <button onClick={() => setScreen("hangar")}><span>⚙</span><b>Garden hangar</b><small>Bodies, pilots & trails</small></button>
                <button onClick={() => setScreen("collection")}><span>❦</span><b>Garden almanac</b><small>{save.collection.length}/{PLANTS.length + CREATURES.length} discoveries</small></button>
                <div className="desk-stats"><span><b>{stars}</b> stars</span><span><b>{save.restoredGardens.length}</b> restored</span><span><b>{save.stats.deliveries}</b> delivered</span></div>
              </aside>
            </div>
            <div className="control-picker compact-picker" aria-label="Control mode">
              {CONTROLS.map((control) => <button key={control.id} className={save.controlMode === control.id ? "selected" : ""} onClick={() => setControl(control.id)} title={control.note}><span>{control.icon}</span>{control.name}</button>)}
            </div>
            <nav className="utility-nav" aria-label="Game menus">
              <button onClick={() => setScreen("achievements")}>Achievements</button>
              <button onClick={() => setScreen("settings")}>Settings</button>
              <button onClick={() => setModal("powerups")}>Power-up lab</button>
              <button onClick={() => setModal("attributions")}>Attributions</button>
              <button onClick={() => setModal("help")}>How to fly</button>
            </nav>
            <p className="season-note">{seasonalGreeting}</p>
          </section>
        )}

        {loaded && screen === "map" && (
          <section className="screen-panel map-screen">
            <ScreenHeader eyebrow="The restored skyways" title="Garden map" onBack={() => setScreen("home")} extra={`${stars} ✦`} />
            <div className="map-canvas paper-card">
              <div className="map-path" aria-hidden="true" />
              {MISSIONS.map((item, index) => {
                const unlocked = stars >= item.unlockStars;
                const itemStars = save.stars[item.id] ?? 0;
                return (
                  <button key={item.id} className={`map-node node-${index} ${selectedMission === item.id ? "selected" : ""} ${unlocked ? "" : "locked"}`} onClick={() => unlocked && setSelectedMission(item.id)} disabled={!unlocked} style={{ "--accent": item.accent } as React.CSSProperties}>
                    <span className="island-mark">{unlocked ? ["❀", "◉", "☾", "☁", "♜", "✺"][index] : "⌁"}</span>
                    <b>{item.garden}</b>
                    <small>{unlocked ? `${"★".repeat(itemStars)}${"☆".repeat(3 - itemStars)}` : `${item.unlockStars} stars`}</small>
                  </button>
                );
              })}
            </div>
            <article className="mission-detail paper-card">
              <div><p className="kicker">{mission.garden} · {mission.weather}</p><h2>{mission.title}</h2><p>{mission.description}</p></div>
              <div className="mission-facts"><span><b>{CARGO[mission.cargo].icon}</b>{CARGO[mission.cargo].name}</span><span><b>◇</b>{mission.targetDistance.toLocaleString()} m</span><span><b>✦</b>{mission.objective}</span></div>
              <button className="button primary" onClick={() => startRun("mission", mission.id)} disabled={stars < mission.unlockStars}>Begin delivery →</button>
            </article>
          </section>
        )}

        {loaded && screen === "seasonal" && (
          <ThemeRouteCollection title="Seasonal skyways" eyebrow="Festivals above the clouds" intro="Five celebrations with illustrated scenery, route-specific characters, and their own live procedural music." routes={SEASONAL_ROUTES} mode="seasonal" save={save} onBack={() => setScreen("home")} onStart={startRun} onChooseChristmas={chooseChristmasMusic} />
        )}

        {loaded && screen === "storybook" && (
          <ThemeRouteCollection title="Storybook legends" eyebrow="Original tales above the clouds" intro="Literary genre homages with wholly original characters and scenery—magical school, Victorian detective, epic sky quest, and time-travel adventure." routes={STORYBOOK_LEVELS} mode="storybook" save={save} onBack={() => setScreen("home")} onStart={startRun} onChooseChristmas={chooseChristmasMusic} />
        )}

        {loaded && screen === "anime" && (
          <ThemeRouteCollection title="Animated dreamways" eyebrow="Original high-energy sky tales" intro="Five anime-inspired genre homages using original characters, props, names, music, and visual identities." routes={ANIME_LEVELS} mode="anime" save={save} onBack={() => setScreen("home")} onStart={startRun} onChooseChristmas={chooseChristmasMusic} />
        )}

        {loaded && screen === "hangar" && (
          <section className="screen-panel library-screen">
            <ScreenHeader eyebrow="Paint, petals & pilots" title="Garden hangar" onBack={() => setScreen("home")} extra={`Capacity ${save.cargoCapacity}/3`} />
            <div className="hangar-layout">
              <div className="hangar-preview paper-card"><div className="preview-heli"><span className="preview-rotor">❀</span><i>●</i><b>◒</b><em>· · ·</em></div><p>{save.equipped.body} · {save.equipped.rotor}<br />Piloted by {save.equipped.pilot}</p><button className="button quiet" onClick={upgradeCapacity} disabled={save.cargoCapacity >= 3 || stars < save.cargoCapacity * 5}>Upgrade cargo bay · {save.cargoCapacity * 5} ✦</button></div>
              <div className="hangar-options">
                {(Object.keys(HANGAR) as Array<keyof typeof HANGAR>).map((category) => (
                  <div key={category} className="option-row"><h3>{category}</h3><div>{HANGAR[category].map(([id, name]) => {
                    const unlocked = save.unlocks[category].includes(id);
                    const equipped = save.equipped[category.slice(0, -1) as keyof SaveData["equipped"]] === id;
                    return <button key={id} disabled={!unlocked} className={equipped ? "equipped" : ""} onClick={() => equip(category, id)}><span>{unlocked ? category === "pilots" ? "◕" : category === "rotors" ? "❀" : category === "trails" ? "∴" : "✦" : "⌁"}</span><b>{name}</b><small>{equipped ? "Equipped" : unlocked ? "Select" : "Restore more gardens"}</small></button>;
                  })}</div></div>
                ))}
              </div>
            </div>
          </section>
        )}

        {loaded && screen === "collection" && (
          <section className="screen-panel library-screen">
            <ScreenHeader eyebrow="Every friend and flower" title="Garden almanac" onBack={() => setScreen("home")} extra={`${save.collection.length} found`} />
            <div className="collection-grid">
              {[...PLANTS, ...CREATURES].map(([id, name, description], index) => {
                const found = save.collection.includes(id) || index === 0;
                return <article key={id} className={`collection-card paper-card ${found ? "" : "undiscovered"}`}><div>{found ? index < PLANTS.length ? ["❀", "❧", "♧", "✾", "♨", "●", "≋", "✺"][index] : ["◕", "☁", "◒", "▲"][index - PLANTS.length] : "?"}</div><p className="kicker">{index < PLANTS.length ? "Plant" : "Creature"}</p><h3>{found ? name : "Undiscovered"}</h3><p>{found ? description : "Restore more gardens to reveal this almanac page."}</p></article>;
              })}
            </div>
          </section>
        )}

        {loaded && screen === "achievements" && (
          <section className="screen-panel library-screen">
            <ScreenHeader eyebrow="Small wonders, brave journeys" title="Courier achievements" onBack={() => setScreen("home")} extra={`${save.achievements.length}/${ACHIEVEMENTS.length}`} />
            <div className="achievement-grid">
              {ACHIEVEMENTS.map((achievement, index) => { const earned = save.achievements.includes(achievement.id); return <article key={achievement.id} className={`achievement-card paper-card ${earned ? "earned" : ""}`}><span>{earned ? ["❀", "♧", "☁", "◉", "❦", "✺", "●", "∞"][index] : "◇"}</span><div><p className="kicker">{earned ? "Earned" : "In progress"}</p><h3>{achievement.name}</h3><p>{achievement.description}</p></div></article>; })}
            </div>
            <div className="stats-strip paper-card"><span><b>{save.stats.flights}</b> flights</span><span><b>{save.stats.distance.toLocaleString()}</b> total m</span><span><b>{save.stats.plants}</b> plants</span><span><b>{save.stats.fruit}</b> fruit</span><span><b>{save.stats.rescues}</b> rescues</span></div>
          </section>
        )}

        {loaded && screen === "settings" && (
          <section className="screen-panel settings-screen">
            <ScreenHeader eyebrow="Make the skyways yours" title="Settings" onBack={() => setScreen("home")} />
            <div className="settings-layout paper-card">
              <div className="settings-tabs"><button className={settingsTab === "play" ? "active" : ""} onClick={() => setSettingsTab("play")}>Controls & play</button><button className={settingsTab === "audio" ? "active" : ""} onClick={() => setSettingsTab("audio")}>Sound garden</button><button className={settingsTab === "access" ? "active" : ""} onClick={() => setSettingsTab("access")}>Comfort & saves</button></div>
              <div className="settings-content">
                {settingsTab === "play" && <><h2>How will you fly?</h2><div className="control-picker">{CONTROLS.map((control) => <button key={control.id} className={save.controlMode === control.id ? "selected" : ""} onClick={() => setControl(control.id)}><span>{control.icon}</span><b>{control.name}</b><small>{control.note}</small></button>)}</div><h2>Horizontal speed</h2><div className="speed-picker">{(["slow", "normal", "expert"] as SpeedMode[]).map((speedMode) => <button key={speedMode} className={save.speedMode === speedMode ? "selected" : ""} onClick={() => setSpeedMode(speedMode)}><b>{speedMode}</b><small>{speedMode === "slow" ? "The previous game pace" : speedMode === "normal" ? "32% faster scrolling" : "68% faster scrolling"}</small></button>)}</div><label className="sensitivity-row"><span><b>Rise sensitivity</b><small>Higher values make the helicopter climb more quickly while input is held.</small></span><input type="range" min="0.6" max="1.6" step="0.05" value={save.riseSensitivity} onChange={(event) => persist({ ...save, riseSensitivity: Number(event.target.value) })} /><output>{Math.round(save.riseSensitivity * 100)}%</output></label><h2>Garden difficulty</h2><div className="difficulty-picker">{(["gentle", "balanced", "wild"] as Difficulty[]).map((difficulty) => <button key={difficulty} className={save.difficulty === difficulty ? "selected" : ""} onClick={() => setDifficulty(difficulty)}><b>{difficulty}</b><small>{difficulty === "gentle" ? "Wider paths, softer cargo" : difficulty === "wild" ? "Tighter gaps, faster winds" : "The intended storybook flight"}</small></button>)}</div></>}
                {settingsTab === "audio" && <><h2>Gameplay soundtrack</h2><div className="music-mood-picker">{NORMAL_MUSIC.map((id) => { const track = MUSIC_TRACKS[id]; return <button key={id} className={save.normalMusic === id ? "selected" : ""} onClick={() => chooseNormalMusic(id as NormalMusicId)}><span>{track.mood === "Relaxing" ? "~" : track.mood === "Energetic" ? ">>" : "?"}</span><b>{track.mood}</b><small>{track.name}</small></button>; })}</div><p className="music-note">All three are original, endlessly looping in-game compositions. Themed routes switch to their own score automatically.</p><h2>Mix the garden</h2>{(Object.keys(save.volumes) as Array<keyof SaveData["volumes"]>).map((key) => <label className="slider-row" key={key}><span><b>{key}</b><small>{key === "rotor" ? "Rotor-flower hum" : key === "ambience" ? "Wind, rain & leaves" : key === "sfx" ? "Growth, fruit & impacts" : "Storybook score"}</small></span><input type="range" min="0" max="1" step="0.01" value={save.volumes[key]} onChange={(event) => persist({ ...save, volumes: { ...save.volumes, [key]: Number(event.target.value) } })} /><output>{Math.round(save.volumes[key] * 100)}%</output></label>)}<button className="button quiet" onClick={toggleMute}>{save.muted ? "Unmute all sound" : "Mute all sound"}</button></>}
                {settingsTab === "access" && <><h2>Flight comfort</h2><Toggle label="Reduced motion" note="Removes shakes, fades, and most large animations." checked={save.reducedMotion} onChange={(value) => persist({ ...save, reducedMotion: value })} /><Toggle label="Screen shake" note="Small camera response on collisions." checked={save.screenShake} onChange={(value) => persist({ ...save, screenShake: value })} /><Toggle label="Colorblind-friendly signals" note="Adds high-contrast forms to gameplay indicators." checked={save.colorblind} onChange={(value) => persist({ ...save, colorblind: value })} /><div className="save-tools"><button className="button quiet" onClick={openExport}>Export / import save</button><button className="button quiet" onClick={fullscreen}>Toggle fullscreen</button></div></>}
              </div>
            </div>
          </section>
        )}

        {loaded && screen === "playing" && (
          <div className="game-hud" aria-live="polite">
            <div className="hud-top-left"><div className="cargo-chip"><span>{hud.cargo.includes("Dew") ? "◉" : hud.cargo.includes("Pollen") ? "❋" : hud.cargo.includes("Cloud") ? "☁" : "✦"}</span><p><small>Cargo</small><b>{hud.cargo}</b></p><i><em style={{ width: `${hud.integrity}%` }} /></i></div><div className="objective-chip"><small>Route task</small><b>{hud.objective}</b></div></div>
            <div className="hud-score"><span><small>Distance</small><b>{hud.distance.toLocaleString()} m</b></span><span><small>Fruit</small><b>● {hud.fruit}</b></span><span><small>Score</small><b>{hud.score.toLocaleString()}</b></span></div>
            <div className="flight-indicator"><span className={hud.wind.toLowerCase()}>{hud.wind === "Rising" ? "↑" : hud.wind === "Falling" ? "↓" : "↔"}</span>{hud.wind}</div>
          </div>
        )}

        {loaded && screen === "paused" && (
          <section className="pause-screen overlay-card">
            <p className="eyebrow">Rotor flower resting</p><h2>Flight paused</h2><p>Your cargo is safely suspended in a very patient patch of sky.</p>
            <button className="button primary" onClick={togglePause}>Keep flying</button>
            <div className="pause-actions"><button onClick={restart}>Restart route</button><button onClick={() => setModal("help")}>Flight help</button><button onClick={fullscreen}>Fullscreen</button></div>
            <p className="kicker">Change controls</p><div className="control-picker pause-picker">{CONTROLS.map((control) => <button key={control.id} className={save.controlMode === control.id ? "selected" : ""} onClick={() => setControl(control.id)}><span>{control.icon}</span>{control.name}</button>)}</div>
            <button className="text-button danger" onClick={leaveRun}>Return to courier&apos;s desk</button>
          </section>
        )}

        {loaded && screen === "results" && result && (
          <section className="result-screen overlay-card">
            <div className={`result-seal ${result.completed ? "complete" : "lost"}`}>{result.completed ? "❀" : "☁"}</div>
            <p className="eyebrow">{result.completed ? "Garden post delivered" : "Cargo returned to the depot"}</p>
            <h2>{result.completed ? "The garden is growing!" : "A brave little flight"}</h2>
            <div className="result-stars" aria-label={`${result.stars} stars`}>{[0, 1, 2].map((index) => <span key={index} className={index < result.stars ? "filled" : ""}>★</span>)}</div>
            <p>{result.completed ? "Your cargo arrived with enough magic to wake a whole new corner of the sky." : "The garden kept your parcel safe. Every courier learns the wind one wobble at a time."}</p>
            <div className="result-grid"><span><b>{result.distance.toLocaleString()} m</b>distance</span><span><b>{result.score.toLocaleString()}</b>score</span><span><b>{result.fruit}</b>fruit</span><span><b>{result.plants}</b>plants grown</span></div>
            <div className="result-actions"><button className="button primary" onClick={restart}>Fly again</button><button className="button quiet" onClick={continueAfterResult}>Continue</button></div>
          </section>
        )}

        {tutorialPage >= 0 && (
          <section className="tutorial-card overlay-card">
            <span className="tutorial-step">{tutorialPage + 1} / 3</span>
            <div className="tutorial-art">{tutorialPage === 0 ? "↟" : tutorialPage === 1 ? "❀" : "✦"}</div>
            <p className="eyebrow">Courier school</p>
            <h2>{tutorialPage === 0 ? "Float, don't fight" : tutorialPage === 1 ? "Wake the garden" : "Protect the parcel"}</h2>
            <p>{tutorialPage === 0 ? "Hold your active input to rise; release to let gravity lower you. Short, calm taps make the smoothest path." : tutorialPage === 1 ? "Fly close to sleeping sprouts. Friendly plants open routes and grow fruit; prickly ones may need a power-up." : "Cargo changes your weight and handling. Watch its integrity, collect fruit, and use your equipped power when the sky gets crowded."}</p>
            <button className="button primary" onClick={nextTutorial}>{tutorialPage === 2 ? "Begin the delivery" : "Next lesson"} →</button>
          </section>
        )}

        {loaded && playing && save.controlMode !== "keyboard" && screen === "playing" && (
          <button className={`power-button ${hud.charges === 0 ? "empty" : ""}`} onPointerDown={(event) => { event.stopPropagation(); emitGame("power", hud.power); }} disabled={hud.charges === 0} aria-label={`Activate ${POWER_UPS[hud.power].name}`}><span>{POWER_UPS[hud.power].icon}</span><b>{POWER_UPS[hud.power].name}</b><small>{hud.charges} charge{hud.charges === 1 ? "" : "s"}</small></button>
        )}

        {toast && <div className="toast" role="status">{toast}</div>}

        {modal === "help" && <HelpModal control={save.controlMode} onClose={() => setModal(null)} />}
        {modal === "powerups" && <PowerUpLab onClose={() => setModal(null)} />}
        {modal === "attributions" && <AttributionsModal onClose={() => setModal(null)} />}
        {modal === "save" && <section className="modal-backdrop"><div className="modal-card paper-card"><button className="modal-close" onClick={() => setModal(null)} aria-label="Close">×</button><p className="eyebrow">No account needed</p><h2>Carry your garden save</h2><p>Copy this code to move your progress to another browser. Paste a code here and choose Import to replace the local save.</p><textarea value={saveCode} onChange={(event) => setSaveCode(event.target.value)} aria-label="Save code" /><div className="modal-actions"><button className="button quiet" onClick={() => navigator.clipboard?.writeText(saveCode)}>Copy code</button><button className="button primary" onClick={doImport}>Import code</button></div>{importMessage && <p className="import-message">{importMessage}</p>}</div></section>}

        {loaded && <div className="persistent-controls">{!playing && <div className="music-credit" title={currentMusic.credit}><span>Now playing</span><b>{currentMusic.name}</b><small>{currentMusic.credit}</small></div>}<button onClick={toggleMute} aria-label={save.muted ? "Unmute" : "Mute"} title={save.muted ? "Unmute" : "Mute"}>{save.muted ? "♩×" : "♫"}</button><button onClick={fullscreen} aria-label="Fullscreen" title="Fullscreen">⛶</button>{screen === "playing" && <button onClick={togglePause} aria-label="Pause" title="Pause">Ⅱ</button>}</div>}
      </div>
    </main>
  );
}

function ThemeRouteCollection({ title, eyebrow, intro, routes, mode, save, onBack, onStart, onChooseChristmas }: {
  title: string;
  eyebrow: string;
  intro: string;
  routes: ThemeRoute[];
  mode: "seasonal" | "storybook" | "anime";
  save: SaveData;
  onBack: () => void;
  onStart: (mode: GameMode, missionId?: string, routeId?: ThemeRouteId) => Promise<void>;
  onChooseChristmas: (id: ChristmasMusicId) => Promise<void>;
}) {
  return <section className={`screen-panel seasonal-screen route-collection-${mode}`}>
    <ScreenHeader eyebrow={eyebrow} title={title} onBack={onBack} extra={`${routes.length} routes`} />
    <p className="seasonal-intro">{intro}</p>
    <div className="seasonal-grid">
      {routes.map((level) => (
        <article className={`seasonal-card seasonal-${level.id}`} key={level.id} style={{ "--season-accent": level.accent } as React.CSSProperties}>
          <div className="seasonal-art" aria-hidden="true"><RouteSprite cell={level.artCell} /></div>
          <div className="seasonal-copy">
            <p className="kicker">{level.season}</p><h2>{level.title}</h2><b className="seasonal-tagline">{level.tagline}</b><p>{level.description}</p>
            <div className="seasonal-facts"><span>◇ {level.targetDistance.toLocaleString()} m</span><span>✦ {level.objective}</span></div>
            {level.id === "christmas" ? (
              <div className="carol-picker" aria-label="Christmas music">
                <small>Choose a public-domain carol arrangement</small>
                <div>{level.music.map((id) => <button key={id} className={save.christmasMusic === id ? "selected" : ""} onClick={() => onChooseChristmas(id as ChristmasMusicId)}>{MUSIC_TRACKS[id].name}</button>)}</div>
              </div>
            ) : <p className="route-music">♫ {MUSIC_TRACKS[level.music[0]].name} · {MUSIC_TRACKS[level.music[0]].credit}</p>}
            <button className="button primary seasonal-fly" onClick={() => onStart(mode, undefined, level.id)}>Fly this route →</button>
          </div>
        </article>
      ))}
    </div>
  </section>;
}

function RouteSprite({ cell }: { cell: number }) {
  const column = cell % 4;
  const row = Math.floor(cell / 4);
  return <span className="route-sprite" style={{ backgroundImage: "url('./assets/route-sprite-atlas.png')", backgroundPosition: `${column * 100 / 3}% ${row * 100 / 3}%` }} />;
}

function ScreenHeader({ eyebrow, title, onBack, extra }: { eyebrow: string; title: string; onBack: () => void; extra?: string }) {
  return <header className="screen-header"><button className="back-button" onClick={onBack}>← <span>Back</span></button><div><p className="eyebrow">{eyebrow}</p><h1>{title}</h1></div>{extra ? <div className="header-extra">{extra}</div> : <span />}</header>;
}

function Toggle({ label, note, checked, onChange }: { label: string; note: string; checked: boolean; onChange: (value: boolean) => void }) {
  return <label className="toggle-row"><span><b>{label}</b><small>{note}</small></span><input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} /><i aria-hidden="true" /></label>;
}

function HelpModal({ control, onClose }: { control: ControlMode; onClose: () => void }) {
  return <section className="modal-backdrop"><div className="modal-card help-card paper-card"><button className="modal-close" onClick={onClose} aria-label="Close">×</button><p className="eyebrow">Field notes</p><h2>How to fly the garden routes</h2><div className="help-grid"><article><span>↟</span><h3>Rise & settle</h3><p>{control === "keyboard" ? "Hold Space, W, Up Arrow, or the left mouse button to rise. Release to fall." : control === "mobile" ? "Hold anywhere in the left 70% of the garden to rise. Release to fall." : "Press and hold anywhere inside the garden to rise. Release to fall."}</p></article><article><span>✦</span><h3>Use your power</h3><p>{control === "keyboard" ? "Press E to use the equipped power-up." : "Tap the large lower-right power button."} Fruit recharges it.</p></article><article><span>❀</span><h3>Grow close</h3><p>Skim past dormant sprouts to wake them. Some offer fruit or routes; hostile plants can sprout thorns.</p></article><article><span>◇</span><h3>Mind the cargo</h3><p>Heavy cargo falls faster. Fragile cargo loses more integrity on collisions. A softer route can earn three stars.</p></article></div><div className="power-legend">{(Object.keys(POWER_UPS) as PowerUpId[]).map((id) => <span key={id}><b>{POWER_UPS[id].icon}</b>{POWER_UPS[id].name}</span>)}</div><button className="button primary" onClick={onClose}>Back to the sky</button></div></section>;
}

function PowerUpLab({ onClose }: { onClose: () => void }) {
  return <section className="modal-backdrop"><div className="modal-card powerup-lab paper-card"><button className="modal-close" onClick={onClose} aria-label="Close">×</button><p className="eyebrow">Courier research desk</p><h2>Ten power-up experiments</h2><p>Three new pickups are now hidden in every mission, endless flight, seasonal route, storybook legend, and animated dreamway.</p><div className="powerup-idea-grid">{POWER_UP_IDEAS.map((power, index) => <article key={power.id} className={power.live ? "live" : "concept"}><span>{String(index + 1).padStart(2, "0")}</span><div><small>{power.live ? "In flight now" : "Concept"}</small><h3>{power.name}</h3><p>{power.description}</p></div></article>)}</div><button className="button primary" onClick={onClose}>Back to the courier desk</button></div></section>;
}

function AttributionsModal({ onClose }: { onClose: () => void }) {
  return <section className="modal-backdrop"><div className="modal-card attribution-card paper-card"><button className="modal-close" onClick={onClose} aria-label="Close">×</button><p className="eyebrow">Sources & creative credits</p><h2>Attributions</h2><div className="attribution-list"><article><h3>Illustrated route atlas</h3><p>Original artwork generated for Helicloud with OpenAI image generation on August 3, 2026, then locally background-matted and integrated as a game sprite atlas. No third-party character art, logos, or franchise assets are used.</p></article><article><h3>Music</h3><p>All normal, seasonal, storybook, and animated-dreamway recordings are synthesized live in the browser from original Helicloud note sequences. No third-party recordings are bundled.</p></article><article><h3>Christmas melodies</h3><p>New in-game arrangements of public-domain compositions: Jingle Bells; Deck the Halls; O Christmas Tree; We Wish You a Merry Christmas; and Silent Night. <a href="https://www.loc.gov/collections/american-sheet-music-1820-to-1860/articles-and-essays/greatest-hits-1820-60-variety-music-cavalcade/1850-to-1860/" target="_blank" rel="noreferrer">Library of Congress: Jingle Bells (1857)</a>. <a href="https://www.copyright.gov/what-is-copyright/" target="_blank" rel="noreferrer">U.S. Copyright Office: public domain overview</a>.</p></article><article><h3>Homage routes</h3><p>Storybook Legends and Animated Dreamways use original names, plots, characters, costumes, props, and music inspired only by broad literary and animation genres. Helicloud is not affiliated with or endorsed by the owners of any referenced entertainment franchises.</p></article><article><h3>Game code & procedural scenery</h3><p>Original Helicloud implementation. Fonts use common system families; no externally hosted font or audio files are loaded.</p></article></div><button className="button primary" onClick={onClose}>Close attributions</button></div></section>;
}
