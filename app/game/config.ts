import type { CargoType, Difficulty, PowerUpId } from "./types";

export const GAME_WIDTH = 1280;
export const GAME_HEIGHT = 720;

export const BALANCE = {
  flight: {
    gravity: 900,
    lift: -1450,
    momentum: 0.885,
    maxRise: -535,
    maxFall: 570,
    startSpeed: 285,
    maxSpeed: 520,
    accelerationPerSecond: 4.2,
    forgivingHitbox: { width: 64, height: 29 },
  },
  spawn: {
    firstObstacleX: 980,
    baseInterval: 1550,
    minimumInterval: 920,
    gapStart: 295,
    gapMinimum: 205,
  },
  scoring: {
    distanceMultiplier: 1,
    fruit: 120,
    plant: 175,
    rescue: 650,
    delivery: 1500,
    secretRoute: 900,
  },
  difficulty: {
    gentle: { gravity: 0.9, speed: 0.88, gap: 1.13, fragility: 0.65 },
    balanced: { gravity: 1, speed: 1, gap: 1, fragility: 1 },
    wild: { gravity: 1.08, speed: 1.16, gap: 0.9, fragility: 1.35 },
  } satisfies Record<Difficulty, { gravity: number; speed: number; gap: number; fragility: number }>,
};

export const CARGO: Record<CargoType, { name: string; icon: string; weight: number; handling: number; fragility: number; rarity: string }> = {
  sunseed: { name: "Sunseed Satchel", icon: "✦", weight: 0.92, handling: 1.08, fragility: 0.7, rarity: "common" },
  pollen: { name: "Moon Pollen", icon: "❋", weight: 0.84, handling: 1.16, fragility: 1.3, rarity: "delicate" },
  dew: { name: "Dewdrop Flasks", icon: "◉", weight: 1.15, handling: 0.92, fragility: 1.05, rarity: "common" },
  cloudling: { name: "Cloudling Passenger", icon: "☁", weight: 1.05, handling: 1.02, fragility: 0.85, rarity: "living" },
  starbloom: { name: "Starbloom Heart", icon: "✺", weight: 1.22, handling: 0.88, fragility: 1.45, rarity: "mythic" },
};

export const POWER_UPS: Record<PowerUpId, { name: string; icon: string; short: string; color: number }> = {
  shield: { name: "Dewdrop Shield", icon: "◉", short: "Absorb one collision", color: 0x8bdce6 },
  boost: { name: "Hummingbird Boost", icon: "➤", short: "Burst + nimble steering", color: 0xf4c95d },
  prune: { name: "Pruning Pulse", icon: "✂", short: "Cut nearby hazards", color: 0xe69b70 },
  sunseed: { name: "Sunseed", icon: "✦", short: "Befriend hostile plants", color: 0xffd65a },
  magnet: { name: "Pollen Magnet", icon: "❋", short: "Draw fruit close", color: 0xd79ae8 },
};

export const ACHIEVEMENTS = [
  { id: "first-flight", name: "First Flutter", description: "Complete your first flight." },
  { id: "green-thumb", name: "Green Thumb", description: "Restore 25 plants." },
  { id: "cloud-shepherd", name: "Cloud Shepherd", description: "Rescue 5 cloudlings." },
  { id: "untouched", name: "Soft Landing", description: "Finish a delivery without damage." },
  { id: "secret-gardener", name: "Behind the Vines", description: "Discover a secret route." },
  { id: "mythic-mail", name: "Mythic Mail", description: "Deliver the Starbloom Heart." },
  { id: "fruitful", name: "Fruitful Journey", description: "Collect 100 garden fruit." },
  { id: "distance", name: "Beyond the Blue", description: "Fly 10,000 meters in one run." },
] as const;

export function dateSeed(date = new Date()): number {
  const key = `${date.getUTCFullYear()}-${date.getUTCMonth() + 1}-${date.getUTCDate()}`;
  let hash = 2166136261;
  for (const char of key) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return hash >>> 0;
}
