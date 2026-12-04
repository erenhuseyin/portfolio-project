// Seeded RNG (mulberry32). The state lives in GameState.rng, so the same seed and the
// same player moves always give the same game. Tests and Maestro flows rely on this.
import type { GameState } from './types';

/** Returns a float in [0, 1) and advances the state. */
export function nextFloat(holder: { rng: number }): number {
  let t = (holder.rng = (holder.rng + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export const randomInt = (holder: { rng: number }, n: number) => Math.floor(nextFloat(holder) * n);

export function shuffle<T>(holder: { rng: number }, items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = randomInt(holder, i + 1);
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

export const randomSeed = () => (Math.random() * 2 ** 32) >>> 0;

export type RandomSource = Pick<GameState, 'rng'>;
