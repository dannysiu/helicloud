import { MISSIONS } from "./missions";
import type { RunSummary, SaveData } from "./types";

const KEY = "cloudgarden-courier-save-v1";

export const DEFAULT_SAVE: SaveData = {
  version: 1,
  controlMode: "keyboard",
  difficulty: "balanced",
  speedMode: "slow",
  riseSensitivity: 1,
  reducedMotion: false,
  screenShake: true,
  colorblind: false,
  volumes: { music: 0.42, sfx: 0.75, ambience: 0.48, rotor: 0.36 },
  muted: false,
  normalMusic: "cloud-drift",
  christmasMusic: "jingle-bells",
  stars: {},
  restoredGardens: [],
  highScores: { mission: 0, endless: 0, daily: 0, seasonal: 0, storybook: 0, anime: 0 },
  bestDistance: 0,
  ghost: [],
  achievements: [],
  stats: { flights: 0, deliveries: 0, fruit: 0, plants: 0, rescues: 0, distance: 0 },
  unlocks: { bodies: ["petal-post"], rotors: ["daisy"], pilots: ["pip"], trails: ["pollen"], themes: ["spring"] },
  equipped: { body: "petal-post", rotor: "daisy", pilot: "pip", trail: "pollen", theme: "spring" },
  cargoCapacity: 1,
  collection: ["pip"],
  tutorialComplete: false,
};

export function loadSave(): SaveData {
  if (typeof window === "undefined") return structuredClone(DEFAULT_SAVE);
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return structuredClone(DEFAULT_SAVE);
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return {
      ...structuredClone(DEFAULT_SAVE),
      ...parsed,
      volumes: { ...DEFAULT_SAVE.volumes, ...parsed.volumes },
      highScores: { ...DEFAULT_SAVE.highScores, ...parsed.highScores },
      stats: { ...DEFAULT_SAVE.stats, ...parsed.stats },
      unlocks: { ...DEFAULT_SAVE.unlocks, ...parsed.unlocks },
      equipped: { ...DEFAULT_SAVE.equipped, ...parsed.equipped },
    };
  } catch {
    return structuredClone(DEFAULT_SAVE);
  }
}

export function writeSave(save: SaveData): void {
  localStorage.setItem(KEY, JSON.stringify(save));
}

export function applyRun(save: SaveData, run: RunSummary, ghost: number[]): SaveData {
  const next = structuredClone(save);
  next.stats.flights += 1;
  next.stats.distance += Math.round(run.distance);
  next.stats.fruit += run.fruit;
  next.stats.plants += run.plants;
  next.stats.rescues += run.rescues;
  next.highScores[run.mode] = Math.max(next.highScores[run.mode], run.score);
  if (run.distance > next.bestDistance) {
    next.bestDistance = Math.round(run.distance);
    next.ghost = ghost.slice(0, 360);
  }
  if (run.completed && run.missionId) {
    next.stats.deliveries += 1;
    next.stars[run.missionId] = Math.max(next.stars[run.missionId] ?? 0, run.stars);
    const mission = MISSIONS.find((item) => item.id === run.missionId);
    if (mission && !next.restoredGardens.includes(mission.garden)) next.restoredGardens.push(mission.garden);
    if (mission && !next.collection.includes(mission.cargo)) next.collection.push(mission.cargo);
  }
  const award = (id: string, condition: boolean) => condition && !next.achievements.includes(id) && next.achievements.push(id);
  award("first-flight", true);
  award("green-thumb", next.stats.plants >= 25);
  award("cloud-shepherd", next.stats.rescues >= 5);
  award("untouched", run.completed && run.damage === 0);
  award("secret-gardener", run.plants >= 8 && run.score >= 3500);
  award("mythic-mail", run.completed && run.missionId === "starbloom-crown");
  award("fruitful", next.stats.fruit >= 100);
  award("distance", run.distance >= 10000);
  const stars = Object.values(next.stars).reduce((sum, value) => sum + value, 0);
  if (stars >= 3 && !next.unlocks.bodies.includes("bubble-cab")) next.unlocks.bodies.push("bubble-cab");
  if (stars >= 6 && !next.unlocks.rotors.includes("sunflower")) next.unlocks.rotors.push("sunflower");
  if (stars >= 9 && !next.unlocks.pilots.includes("mizzle")) next.unlocks.pilots.push("mizzle");
  if (stars >= 12 && !next.unlocks.trails.includes("stardust")) next.unlocks.trails.push("stardust");
  if (stars >= 15 && !next.unlocks.themes.includes("aurora")) next.unlocks.themes.push("aurora");
  writeSave(next);
  return next;
}

export function exportSave(save: SaveData): string {
  return btoa(unescape(encodeURIComponent(JSON.stringify(save))));
}

export function importSave(encoded: string): SaveData {
  const parsed = JSON.parse(decodeURIComponent(escape(atob(encoded.trim()))));
  if (!parsed || parsed.version !== 1 || typeof parsed.stats !== "object") throw new Error("That save code is not valid.");
  const next = {
    ...structuredClone(DEFAULT_SAVE),
    ...parsed,
    volumes: { ...DEFAULT_SAVE.volumes, ...parsed.volumes },
    highScores: { ...DEFAULT_SAVE.highScores, ...parsed.highScores },
  } as SaveData;
  writeSave(next);
  return next;
}
