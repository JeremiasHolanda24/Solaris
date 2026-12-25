import { PALETTE } from './palette';
import type { BossKind } from './types';

// Dados e parâmetros de mini chefes e chefes (HP, velocidade, tabelas de fases de ataque).
// Tunable Boss & Mini Boss parameters
export const MINI_BOSS_BASE_HP = 40;
export const MINI_BOSS_HP_STEP = 12;
export const MINI_BOSS_RADIUS = 34;
export const MINI_BOSS_SPEED = 78;
export const MINI_BOSS_WINDUP = 0.7;
export const MINI_BOSS_SCORE_PER_TIER = 600;

export const BOSS_BASE_HP = 120;
export const BOSS_HP_STEP = 40;
export const BOSS_RADIUS = 52;
export const BOSS_SPEED = 66;
export const BOSS_WINDUP = 0.75;
export const BOSS_SCORE_PER_TIER = 1500;

// Cycle scaling & shared pattern parameters
export const BOSS_CYCLE_HP_BONUS = 0.25;
export const BOSS_CYCLE_BULLET_SPEED_BONUS = 0.08;
export const BOSS_CYCLE_BULLET_SPEED_CAP = 1.5;
export const BOSS_ESCORT_BASE = 4;
export const BOSS_ESCORT_MAX = 10;
export const BOSS_INTER_PATTERN_GAP = 1.2;
export const BOSS_CONTACT_COOLDOWN = 0.6;
export const BOSS_LOW_QUALITY_BULLET_MULT = 0.6;
export const BOSS_LOW_QUALITY_MAX_ENEMIES = 16;
export const BOSS_MEDIUM_QUALITY_MAX_ENEMIES = 28;
export const BOSS_HIGH_QUALITY_MAX_ENEMIES = 44;

// Per-boss attack tuning
export const REAPER_DASH_COUNT = 3;
export const REAPER_WINDUP = 0.55;
export const REAPER_DASH_SPEED = 560;
export const REAPER_DASH_DURATION = 0.36;
export const PRISM_MOTHER_WINDUP = 0.62;
export const HYDRA_WINDUP = 0.68;
export const ECLIPSE_WINDUP = 0.8;
export const ECLIPSE_PULL_STRENGTH = 115;
export const ECLIPSE_PULL_RADIUS = 380;
export const ECLIPSE_LASER_LENGTH = 560;
export const ECLIPSE_LASER_HALF_WIDTH = 14;
export const ECLIPSE_LASER_SWEEP_ARC = 0.68;
export const ECLIPSE_LASER_DURATION = 1.15;

export const BOSS_PALETTE_COLOR: Record<BossKind, string> = {
  SENTINEL: PALETTE.brass,
  REAPER: PALETTE.teal,
  PRISM_MOTHER: PALETTE.cyanBright,
  DREADNOUGHT: PALETTE.coralBright,
  HYDRA: PALETTE.violet,
  ECLIPSE: PALETTE.bronze,
};

export const BOSS_RADIUS_BY_KIND: Record<BossKind, number> = {
  SENTINEL: MINI_BOSS_RADIUS,
  REAPER: 30,
  PRISM_MOTHER: 38,
  DREADNOUGHT: BOSS_RADIUS,
  HYDRA: 50,
  ECLIPSE: 56,
};

export const BOSS_NAME_KEYS: Record<
  BossKind,
  | 'boss.SENTINEL.name'
  | 'boss.REAPER.name'
  | 'boss.PRISM_MOTHER.name'
  | 'boss.DREADNOUGHT.name'
  | 'boss.HYDRA.name'
  | 'boss.ECLIPSE.name'
> = {
  SENTINEL: 'boss.SENTINEL.name',
  REAPER: 'boss.REAPER.name',
  PRISM_MOTHER: 'boss.PRISM_MOTHER.name',
  DREADNOUGHT: 'boss.DREADNOUGHT.name',
  HYDRA: 'boss.HYDRA.name',
  ECLIPSE: 'boss.ECLIPSE.name',
};

export type BossPatternId = 'fan' | 'ring' | 'spiral' | 'aimed' | 'dash' | 'laser' | 'rain';
export type BossPhaseStep = {
  readonly pattern: BossPatternId;
  readonly windup: number;
  readonly actionDur: number;
  readonly cooldown: number;
};

// Table-driven boss choreography: { bossKind -> phase (0=p1,1=p2,2=p3) -> pattern steps }
export const BOSS_PHASE_TABLES: Record<BossKind, readonly (readonly BossPhaseStep[])[]> = {
  SENTINEL: [
    [
      { pattern: 'fan', windup: MINI_BOSS_WINDUP, actionDur: 0.26, cooldown: BOSS_INTER_PATTERN_GAP },
      { pattern: 'aimed', windup: MINI_BOSS_WINDUP, actionDur: 0.26, cooldown: BOSS_INTER_PATTERN_GAP },
    ],
  ],
  REAPER: [
    [
      { pattern: 'dash', windup: REAPER_WINDUP, actionDur: REAPER_DASH_DURATION, cooldown: BOSS_INTER_PATTERN_GAP + 0.15 },
    ],
  ],
  PRISM_MOTHER: [
    [
      { pattern: 'spiral', windup: PRISM_MOTHER_WINDUP, actionDur: 1.45, cooldown: BOSS_INTER_PATTERN_GAP + 0.1 },
    ],
  ],
  DREADNOUGHT: [
    [
      { pattern: 'fan', windup: BOSS_WINDUP, actionDur: 0.25, cooldown: BOSS_INTER_PATTERN_GAP },
      { pattern: 'aimed', windup: BOSS_WINDUP, actionDur: 0.25, cooldown: BOSS_INTER_PATTERN_GAP },
    ],
    [
      { pattern: 'fan', windup: BOSS_WINDUP, actionDur: 0.25, cooldown: BOSS_INTER_PATTERN_GAP },
      { pattern: 'ring', windup: BOSS_WINDUP, actionDur: 0.28, cooldown: BOSS_INTER_PATTERN_GAP },
      { pattern: 'aimed', windup: BOSS_WINDUP, actionDur: 0.25, cooldown: BOSS_INTER_PATTERN_GAP },
    ],
    [
      { pattern: 'dash', windup: 0.62, actionDur: 0.48, cooldown: BOSS_INTER_PATTERN_GAP },
      { pattern: 'ring', windup: 0.62, actionDur: 0.28, cooldown: BOSS_INTER_PATTERN_GAP },
      { pattern: 'fan', windup: 0.62, actionDur: 0.25, cooldown: BOSS_INTER_PATTERN_GAP },
    ],
  ],
  HYDRA: [
    [
      { pattern: 'fan', windup: HYDRA_WINDUP, actionDur: 0.32, cooldown: BOSS_INTER_PATTERN_GAP },
      { pattern: 'aimed', windup: HYDRA_WINDUP, actionDur: 0.32, cooldown: BOSS_INTER_PATTERN_GAP },
    ],
    [
      { pattern: 'fan', windup: HYDRA_WINDUP, actionDur: 0.32, cooldown: BOSS_INTER_PATTERN_GAP },
      { pattern: 'aimed', windup: HYDRA_WINDUP, actionDur: 0.32, cooldown: BOSS_INTER_PATTERN_GAP },
    ],
    [
      { pattern: 'fan', windup: 0.62, actionDur: 0.32, cooldown: BOSS_INTER_PATTERN_GAP },
      { pattern: 'aimed', windup: 0.62, actionDur: 0.32, cooldown: BOSS_INTER_PATTERN_GAP },
    ],
  ],
  ECLIPSE: [
    [
      { pattern: 'laser', windup: ECLIPSE_WINDUP, actionDur: ECLIPSE_LASER_DURATION, cooldown: BOSS_INTER_PATTERN_GAP + 0.15 },
    ],
    [
      { pattern: 'laser', windup: ECLIPSE_WINDUP, actionDur: ECLIPSE_LASER_DURATION, cooldown: BOSS_INTER_PATTERN_GAP + 0.15 },
    ],
    [
      { pattern: 'laser', windup: ECLIPSE_WINDUP, actionDur: ECLIPSE_LASER_DURATION, cooldown: BOSS_INTER_PATTERN_GAP + 0.15 },
      { pattern: 'rain', windup: ECLIPSE_WINDUP, actionDur: 0.42, cooldown: BOSS_INTER_PATTERN_GAP + 0.15 },
    ],
  ],
};

export function getBossPhaseStep(kind: BossKind, phase: number, step: number): BossPhaseStep {
  const phases = BOSS_PHASE_TABLES[kind];
  const pIdx = Math.min(phases.length - 1, Math.max(0, phase - 1));
  const list = phases[pIdx];
  return list[step % list.length];
}

