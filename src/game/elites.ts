/** Inimigos elite: parâmetros de sorteio e visual. Os efeitos ficam no engine. */
import type { EliteMod } from './types';

export const ELITE_MIN_WAVE = 6;
export const ELITE_BASE_CHANCE = 0.05;
export const ELITE_CHANCE_PER_WAVE = 0.012;
export const ELITE_MAX_CHANCE = 0.2;
export const ELITE_MAX_ALIVE = 3;
export const ELITE_SWIFT_SPEED_MULT = 1.4;
export const ELITE_VOLATILE_BULLETS = 8;

export const ELITE_COLORS: Record<EliteMod, string> = {
  ARMORED: '#F4EFE6',
  VOLATILE: '#FF7B66',
  SWIFT: '#7AE4FF',
};
