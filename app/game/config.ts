import type { CargoType, Difficulty, PowerUpId, SpeedMode } from "./types";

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
  speedMode: {
    slow: { speed: 1, label: "Current relaxed pace" },
    normal: { speed: 1.32, label: "Faster arcade pace" },
    expert: { speed: 1.68, label: "Maximum skyway rush" },
  } satisfies Record<SpeedMode, { speed: number; label: string }>,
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
  tailwind: { name: "Tailwind Feather", icon: "➤", short: "Dash safely through hazards", color: 0xf1c950 },
  "bubble-bloom": { name: "Bubble Bloom", icon: "◉", short: "Two-hit floating shield", color: 0x69cfe0 },
  "time-dew": { name: "Time Dew", icon: "◇", short: "Slow the skyway for four seconds", color: 0xa996db },
};

export const POWER_UP_IDEAS = [
  { id: "tailwind", name: "Tailwind Feather", description: "A high-speed invulnerable dash that prunes hazards in your path.", live: true },
  { id: "bubble-bloom", name: "Bubble Bloom", description: "Wrap the helicopter in a buoyant two-hit bubble shield.", live: true },
  { id: "time-dew", name: "Time Dew", description: "Temporarily slows the scrolling world while flight input stays responsive.", live: true },
  { id: "pocket-storm", name: "Pocket Storm", description: "Release a miniature rain cloud that clears thorns and waters plants.", live: false },
  { id: "vine-grapple", name: "Vine Grapple", description: "Swing toward a safe vine anchor and slingshot through narrow gaps.", live: false },
  { id: "decoy-cloudling", name: "Decoy Cloudling", description: "A fluffy decoy draws moving hazards away from the courier.", live: false },
  { id: "seed-trail", name: "Golden Seed Trail", description: "Leave a temporary path that turns nearby obstacles into fruit.", live: false },
  { id: "flipwing", name: "Flipwing", description: "Invert gravity briefly to fly along the ceiling of the route.", live: false },
  { id: "mirror-rotor", name: "Mirror Rotor", description: "Create a ghost courier that collects a second line of pickups.", live: false },
  { id: "sunflare", name: "Sunflare Lantern", description: "Reveal hidden routes and freeze shadow creatures in place.", live: false },
] as const;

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
