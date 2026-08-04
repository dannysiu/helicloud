import type { MusicTrackId } from "./types";

export interface MusicTrack {
  id: MusicTrackId;
  name: string;
  mood: string;
  credit: string;
  bpm: number;
  wave: OscillatorType;
  melody: number[];
  bass: number[];
}

const R = 0;

export const MUSIC_TRACKS: Record<MusicTrackId, MusicTrack> = {
  "cloud-drift": { id: "cloud-drift", name: "Cloud Drift", mood: "Relaxing", credit: "Original in-game composition", bpm: 76, wave: "sine", melody: [72,R,76,R,79,R,76,R,69,R,72,R,76,R,72,R], bass: [48,48,53,53] },
  "rotor-rush": { id: "rotor-rush", name: "Rotor Rush", mood: "Energetic", credit: "Original in-game composition", bpm: 138, wave: "triangle", melody: [72,76,79,84,79,76,74,77,81,86,81,77,76,79,83,88], bass: [48,55,53,57] },
  "moonlit-mail": { id: "moonlit-mail", name: "Moonlit Mail", mood: "Mysterious", credit: "Original in-game composition", bpm: 92, wave: "sine", melody: [69,R,72,73,72,R,68,R,69,76,73,R,71,68,64,R], bass: [45,41,46,40] },
  "midnight-mischief": { id: "midnight-mischief", name: "Midnight Mischief", mood: "Spooky", credit: "Original in-game composition", bpm: 118, wave: "square", melody: [69,R,68,69,72,71,68,R,64,68,71,74,73,70,66,R], bass: [45,44,40,42] },
  "skyway-salute": { id: "skyway-salute", name: "Skyway Salute", mood: "Patriotic", credit: "Original in-game composition", bpm: 124, wave: "triangle", melody: [67,72,76,79,76,72,69,74,77,81,77,74,71,76,79,83], bass: [48,53,55,52] },
  "petal-parade": { id: "petal-parade", name: "Petal Parade", mood: "Playful", credit: "Original in-game composition", bpm: 112, wave: "sine", melody: [72,74,76,79,76,74,72,R,74,76,77,81,77,76,74,R], bass: [48,53,50,55] },
  "midnight-countdown": { id: "midnight-countdown", name: "Midnight Countdown", mood: "Celebratory", credit: "Original in-game composition", bpm: 128, wave: "triangle", melody: [72,76,79,83,84,83,79,76,74,77,81,84,86,84,81,77], bass: [48,52,50,55] },
  "jingle-bells": { id: "jingle-bells", name: "Jingle Bells", mood: "Bright", credit: "James Lord Pierpont (1857) · new in-game arrangement", bpm: 126, wave: "triangle", melody: [64,64,64,R,64,64,64,R,64,67,60,62,64,R,R,R,65,65,65,65,65,64,64,64,64,62,62,64,62,R,67,R], bass: [48,48,53,55,48,48,55,55] },
  "deck-the-halls": { id: "deck-the-halls", name: "Deck the Halls", mood: "Festive", credit: "Traditional Welsh melody · new in-game arrangement", bpm: 132, wave: "triangle", melody: [67,65,64,62,60,62,64,60,62,64,65,62,64,62,60,59,60,R], bass: [48,53,55,48] },
  "o-christmas-tree": { id: "o-christmas-tree", name: "O Christmas Tree", mood: "Warm", credit: "Traditional German melody · new in-game arrangement", bpm: 94, wave: "sine", melody: [67,R,72,72,72,74,76,R,76,76,74,76,77,R,71,74,72,R], bass: [48,53,55,48] },
  "we-wish-you": { id: "we-wish-you", name: "We Wish You a Merry Christmas", mood: "Cheerful", credit: "Traditional English carol · new in-game arrangement", bpm: 122, wave: "triangle", melody: [60,65,65,67,65,64,62,62,62,67,67,69,67,65,64,60,60,69,69,70,69,67,65,62], bass: [48,53,55,48] },
  "silent-night": { id: "silent-night", name: "Silent Night", mood: "Peaceful", credit: "Franz Xaver Gruber & Joseph Mohr (1818) · new in-game arrangement", bpm: 68, wave: "sine", melody: [67,R,69,67,64,R,67,R,69,67,64,R,74,R,74,71,R,R,72,R,72,67,R,R], bass: [48,55,53,48] },
};

export const NORMAL_MUSIC: MusicTrackId[] = ["cloud-drift", "rotor-rush", "moonlit-mail"];

export function midiFrequency(note: number): number {
  return 440 * Math.pow(2, (note - 69) / 12);
}
