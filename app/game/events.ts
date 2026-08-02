import type { PowerUpId, RunSummary, StartRunOptions } from "./types";

export const gameEvents = new EventTarget();

export function emitGame<T>(name: string, detail?: T): void {
  gameEvents.dispatchEvent(new CustomEvent(name, { detail }));
}

export function onGame<T>(name: string, handler: (detail: T) => void): () => void {
  const listener = (event: Event) => handler((event as CustomEvent<T>).detail);
  gameEvents.addEventListener(name, listener);
  return () => gameEvents.removeEventListener(name, listener);
}

export type GameEventMap = {
  start: StartRunOptions;
  pause: undefined;
  resume: undefined;
  restart: undefined;
  quit: undefined;
  power: PowerUpId | undefined;
  ready: undefined;
  hud: { score: number; distance: number; fruit: number; integrity: number; power: PowerUpId; charges: number; cargo: string; objective: string; wind: string };
  complete: RunSummary;
  crash: RunSummary;
  toast: string;
};
