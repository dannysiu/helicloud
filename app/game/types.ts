export type ControlMode = "keyboard" | "touchpad" | "mobile";
export type GameMode = "mission" | "endless" | "daily";
export type Difficulty = "gentle" | "balanced" | "wild";
export type CargoType = "sunseed" | "pollen" | "dew" | "cloudling" | "starbloom";
export type PowerUpId = "shield" | "boost" | "prune" | "sunseed" | "magnet";

export interface MissionDefinition {
  id: string;
  garden: string;
  title: string;
  description: string;
  cargo: CargoType;
  targetDistance: number;
  weather: "sunrise" | "rain" | "night" | "wind" | "aurora";
  objective: string;
  unlockStars: number;
  accent: string;
}

export interface RunSummary {
  mode: GameMode;
  missionId?: string;
  score: number;
  distance: number;
  fruit: number;
  plants: number;
  rescues: number;
  damage: number;
  stars: number;
  completed: boolean;
  seed: number;
  duration: number;
}

export interface SaveData {
  version: number;
  controlMode: ControlMode;
  difficulty: Difficulty;
  reducedMotion: boolean;
  screenShake: boolean;
  colorblind: boolean;
  volumes: { music: number; sfx: number; ambience: number; rotor: number };
  muted: boolean;
  stars: Record<string, number>;
  restoredGardens: string[];
  highScores: Record<GameMode, number>;
  bestDistance: number;
  ghost: number[];
  achievements: string[];
  stats: { flights: number; deliveries: number; fruit: number; plants: number; rescues: number; distance: number };
  unlocks: { bodies: string[]; rotors: string[]; pilots: string[]; trails: string[]; themes: string[] };
  equipped: { body: string; rotor: string; pilot: string; trail: string; theme: string };
  cargoCapacity: number;
  collection: string[];
  tutorialComplete: boolean;
}

export interface StartRunOptions {
  mode: GameMode;
  missionId?: string;
  controlMode: ControlMode;
  difficulty: Difficulty;
  reducedMotion: boolean;
  screenShake: boolean;
  colorblind: boolean;
  cargoCapacity: number;
  ghost: number[];
  seed: number;
  cosmetics: SaveData["equipped"];
}

export type AppScreen = "home" | "map" | "hangar" | "collection" | "achievements" | "settings" | "help" | "playing" | "paused" | "results";
