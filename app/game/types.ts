export type ControlMode = "keyboard" | "touchpad" | "mobile";
export type GameMode = "mission" | "endless" | "daily" | "seasonal" | "storybook" | "anime";
export type Difficulty = "gentle" | "balanced" | "wild";
export type SpeedMode = "slow" | "normal" | "expert";
export type SeasonalId = "halloween" | "july-fourth" | "christmas" | "spring-hop" | "new-year";
export type StorybookId = "arcane-academy" | "baker-street" | "sky-fellowship" | "clockwork-tomorrow";
export type AnimeId = "cursed-current" | "jade-apothecary" | "soulblade-city" | "slime-realm" | "psychic-skyline";
export type ThemeRouteId = SeasonalId | StorybookId | AnimeId;
export type NormalMusicId = "cloud-drift" | "rotor-rush" | "moonlit-mail";
export type ChristmasMusicId = "jingle-bells" | "deck-the-halls" | "o-christmas-tree" | "we-wish-you" | "silent-night";
export type MusicTrackId = NormalMusicId | ChristmasMusicId | "midnight-mischief" | "skyway-salute" | "petal-parade" | "midnight-countdown" | "arcane-whimsy" | "fogbound-clues" | "sky-fellowship" | "clockwork-tomorrow" | "cursed-current" | "jade-apothecary" | "moonlit-soulblade" | "dragon-slime-parade" | "psychic-skyline";
export type CargoType = "sunseed" | "pollen" | "dew" | "cloudling" | "starbloom";
export type PowerUpId = "shield" | "boost" | "prune" | "sunseed" | "magnet" | "tailwind" | "bubble-bloom" | "time-dew";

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
  speedMode: SpeedMode;
  riseSensitivity: number;
  reducedMotion: boolean;
  screenShake: boolean;
  colorblind: boolean;
  volumes: { music: number; sfx: number; ambience: number; rotor: number };
  muted: boolean;
  normalMusic: NormalMusicId;
  christmasMusic: ChristmasMusicId;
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
  routeId?: ThemeRouteId;
  musicTrack: MusicTrackId;
  controlMode: ControlMode;
  difficulty: Difficulty;
  speedMode: SpeedMode;
  riseSensitivity: number;
  reducedMotion: boolean;
  screenShake: boolean;
  colorblind: boolean;
  cargoCapacity: number;
  ghost: number[];
  seed: number;
  cosmetics: SaveData["equipped"];
}

export type AppScreen = "home" | "map" | "seasonal" | "storybook" | "anime" | "hangar" | "collection" | "achievements" | "settings" | "help" | "playing" | "paused" | "results";
