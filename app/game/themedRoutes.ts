import { SEASONAL_LEVELS, type SeasonalLevel } from "./seasonal";
import type { AnimeId, MusicTrackId, StorybookId, ThemeRouteId } from "./types";

export interface ThemeRoute extends Omit<SeasonalLevel, "id" | "season" | "weather"> {
  id: ThemeRouteId;
  collection: "Seasonal Skyways" | "Storybook Legends" | "Animated Dreamways";
  season: string;
  weather: "night" | "fireworks" | "snow" | "spring" | "confetti" | "mist" | "aurora" | "wind";
  inspiration: string;
}

export const STORYBOOK_LEVELS: ThemeRoute[] = [
  { id: "arcane-academy" satisfies StorybookId, collection: "Storybook Legends", season: "Arcane Academy", title: "The Owlpost Observatory", artCell: 5, tagline: "A magical-school mystery written in the stars", description: "Carry a bundle of moonlit textbooks past floating libraries, brass telescopes, potion gardens, and a very serious owl professor.", objective: "Collect 12 runaway spell pages", cargo: "Starlight Textbooks", targetDistance: 2900, accent: "#74568f", weather: "night", music: ["arcane-whimsy"], inspiration: "Original magical-school and boarding-school fantasy archetypes." },
  { id: "baker-street" satisfies StorybookId, collection: "Storybook Legends", season: "Victorian Mystery", title: "The Baker Street Skycase", artCell: 6, tagline: "Fog, footprints, and one clever mouse detective", description: "Trace a trail through gaslit cloud lanes, magnifying-glass gardens, coded parcels, and suspiciously tidy footprints.", objective: "Recover 5 missing clues", cargo: "The Sealed Casebook", targetDistance: 2850, accent: "#8d6c4c", weather: "mist", music: ["fogbound-clues"], inspiration: "Victorian detective fiction and public-domain mystery archetypes." },
  { id: "sky-fellowship" satisfies StorybookId, collection: "Storybook Legends", season: "Epic Fantasy", title: "Fellowship of the Skylands", artCell: 7, tagline: "A tiny dragon, a long map, and a very big journey", description: "Cross rune-stone islands, crystal caverns, ancient towers, and windswept mountain gardens with a brave little dragon guide.", objective: "Light 5 mountain beacons", cargo: "The Dawnward Crystal", targetDistance: 3100, accent: "#518270", weather: "wind", music: ["sky-fellowship"], inspiration: "Original quest-fantasy, folklore, and fellowship archetypes." },
  { id: "clockwork-tomorrow" satisfies StorybookId, collection: "Storybook Legends", season: "Time Traveler", title: "Tomorrow's Clockwork Post", artCell: 8, tagline: "Every second is a new skyway", description: "Pilot beside a brass time capsule, clockwork birds, comet trails, and spiral clocks while yesterday and tomorrow overlap.", objective: "Stabilize 5 time ripples", cargo: "The Tomorrow Letter", targetDistance: 3000, accent: "#4a8ba0", weather: "aurora", music: ["clockwork-tomorrow"], inspiration: "Original time-travel science-fantasy archetypes." },
];

export const ANIME_LEVELS: ThemeRoute[] = [
  { id: "cursed-current" satisfies AnimeId, collection: "Animated Dreamways", season: "Spirit Academy", title: "The Cursed Current", artCell: 9, tagline: "Paper wards against a playful ink-shadow storm", description: "Thread teal energy ribbons through a school of friendly shadow spirits, abstract paper wards, and moonlit training gardens.", objective: "Calm 5 ink-shadow spirits", cargo: "A Satchel of Quiet Charms", targetDistance: 3000, accent: "#436e74", weather: "night", music: ["cursed-current"], inspiration: "Original supernatural-school and spirit-folklore archetypes." },
  { id: "jade-apothecary" satisfies AnimeId, collection: "Animated Dreamways", season: "Palace Apothecary", title: "The Jade Apothecary", artCell: 10, tagline: "Herbs, riddles, and a cat who knows too much", description: "Deliver rare medicine through flowering palace gardens, herb markets, glass-bottle groves, and a cat-guided diagnostic mystery.", objective: "Gather 12 moon herbs", cargo: "The Imperial Remedy", targetDistance: 2850, accent: "#619269", weather: "spring", music: ["jade-apothecary"], inspiration: "Original palace mystery and historical apothecary archetypes." },
  { id: "soulblade-city" satisfies AnimeId, collection: "Animated Dreamways", season: "Lantern Spirits", title: "Soulblade Lantern City", artCell: 11, tagline: "Guide shy lantern spirits home by moonlight", description: "Glide beneath red gates and paper moths, past practice gardens and gentle blue spirits carrying the city's lost lanterns.", objective: "Rescue 3 lantern spirits", cargo: "The Moonlit Practice Blade", targetDistance: 3050, accent: "#7c5867", weather: "night", music: ["moonlit-soulblade"], inspiration: "Original soul-guide, spirit-city, and sword-fantasy archetypes." },
  { id: "slime-realm" satisfies AnimeId, collection: "Animated Dreamways", season: "Reborn Slime Realm", title: "The Slime & Dragon Jubilee", artCell: 12, tagline: "Bouncy blue slime, baby dragons, maximum friendship", description: "Bounce across crystal mushroom caves and cloud villages with a cheerful slime courier and a tiny dragon who sneezes sparkles.", objective: "Collect 12 crystal mushrooms", cargo: "The Friendship Crownflower", targetDistance: 2950, accent: "#4fa9a2", weather: "aurora", music: ["dragon-slime-parade"], inspiration: "Original reincarnation-fantasy, slime, and friendly-dragon archetypes." },
  { id: "psychic-skyline" satisfies AnimeId, collection: "Animated Dreamways", season: "Psychic City", title: "The Psychic Skyline", artCell: 13, tagline: "A calm mind in a very floaty city", description: "Navigate lavender aura rings, bent street signs, floating spoons, rooftop gardens, and emotional weather over a charming psychic city.", objective: "Balance 5 aura rings", cargo: "The Still-Mind Thermos", targetDistance: 2900, accent: "#7868a8", weather: "confetti", music: ["psychic-skyline"], inspiration: "Original psychic-coming-of-age and urban supernatural archetypes." },
];

export const ALL_THEME_ROUTES: ThemeRoute[] = [
  ...SEASONAL_LEVELS.map((level) => ({ ...level, collection: "Seasonal Skyways" as const, inspiration: "Original seasonal celebration artwork." })),
  ...STORYBOOK_LEVELS,
  ...ANIME_LEVELS,
];

export function getThemeRoute(id?: ThemeRouteId): ThemeRoute | undefined {
  return ALL_THEME_ROUTES.find((route) => route.id === id);
}

export function routeMusic(route: ThemeRoute): MusicTrackId {
  return route.music[0];
}
