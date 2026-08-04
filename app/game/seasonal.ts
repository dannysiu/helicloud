import type { MusicTrackId, SeasonalId } from "./types";

export interface SeasonalLevel {
  id: SeasonalId;
  season: string;
  title: string;
  icon: string;
  tagline: string;
  description: string;
  objective: string;
  cargo: string;
  targetDistance: number;
  accent: string;
  weather: "night" | "fireworks" | "snow" | "spring" | "confetti";
  music: MusicTrackId[];
  sights: string[];
}

export const SEASONAL_LEVELS: SeasonalLevel[] = [
  {
    id: "halloween", season: "Halloween", title: "Vampire Moon Express", icon: "🦇", tagline: "A sweetly spooky midnight delivery",
    description: "Dodge moonlit bats and deliver crimson cloudberries to a party of tiny vampires and friendly Frankenstein monsters.",
    objective: "Wake 5 moon-pumpkins", cargo: "Crimson Cloudberries", targetDistance: 2450, accent: "#9b6bc0", weather: "night",
    music: ["midnight-mischief"], sights: ["🦇", "🧛", "🧟", "🎃", "🕯️"],
  },
  {
    id: "july-fourth", season: "July Fourth", title: "Stars, Stripes & Skyways", icon: "🎆", tagline: "A picnic parcel under the fireworks",
    description: "Zip past waving flags, sparkling fireworks, and rooftop cookouts with a basket of cloud-corn for the grand picnic.",
    objective: "Collect 12 firework stars", cargo: "Sky-High Picnic Basket", targetDistance: 2550, accent: "#dc5b65", weather: "fireworks",
    music: ["skyway-salute"], sights: ["🇺🇸", "🎆", "🍔", "🌭", "🧺"],
  },
  {
    id: "christmas", season: "Christmas", title: "The North-Pole Mail Run", icon: "🎄", tagline: "Five carols, one very merry route",
    description: "Carry Santa's star parcels past polar bears, penguins, wreaths, twinkling trees, and soft storybook snow.",
    objective: "Deliver Santa's star parcel", cargo: "Santa's Star Parcel", targetDistance: 2700, accent: "#4d9975", weather: "snow",
    music: ["jingle-bells", "deck-the-halls", "o-christmas-tree", "we-wish-you", "silent-night"], sights: ["🐻‍❄️", "🐧", "🎅", "🎄", "🎀"],
  },
  {
    id: "spring-hop", season: "Springtime", title: "The Great Sky Egg Hunt", icon: "🐰", tagline: "Surprise route · hidden eggs ahead",
    description: "Follow bunny pilots through tulip clouds, painted egg groves, rainbow mist, and a parade of fluffy yellow chicks.",
    objective: "Find 12 painted sky eggs", cargo: "Basket of Blooming Eggs", targetDistance: 2400, accent: "#e78fb5", weather: "spring",
    music: ["petal-parade"], sights: ["🐰", "🐣", "🥚", "🌷", "🌈"],
  },
  {
    id: "new-year", season: "New Year's Eve", title: "Midnight Sky Gala", icon: "🪩", tagline: "Surprise route · race the midnight clock",
    description: "Fly through confetti clouds, party hats, chiming clocks, disco stars, and a sparkling midnight countdown.",
    objective: "Reach the gala before midnight", cargo: "Midnight Wish Lantern", targetDistance: 2600, accent: "#6d83c9", weather: "confetti",
    music: ["midnight-countdown"], sights: ["🪩", "🎉", "🕛", "🥳", "✨"],
  },
];

export function getSeasonalLevel(id?: SeasonalId): SeasonalLevel | undefined {
  return SEASONAL_LEVELS.find((level) => level.id === id);
}
