import {
  UPGRADE_CATALOG,
  UPGRADE_DEFS_BY_ID,
  UpgradeChoice,
  UpgradeDef,
  UpgradeId,
  UpgradeRarity,
  UpgradeTier,
} from './types';

// Rarity weights (easy to tune)
export interface RarityWeights {
  common: number;
  rare: number;
  legendary: number;
}

export const MINI_BOSS_RARITY_WEIGHTS: Readonly<RarityWeights> = {
  common: 78,
  rare: 20,
  legendary: 2,
};

export const BOSS_RARITY_WEIGHTS: Readonly<RarityWeights> = {
  common: 40,
  rare: 45,
  legendary: 15,
};

export const CYCLE_RARE_BONUS_PER_CYCLE = 3;
export const CYCLE_LEGENDARY_BONUS_PER_CYCLE = 1;
export const MAX_RARE_WEIGHT = 50;
export const MAX_LEGENDARY_WEIGHT = 20;

export const STARTING_UPGRADE_REROLLS = 1;
export const MAX_UPGRADE_REROLLS = 2;
export const PITY_SCREEN_THRESHOLD = 2;

export const RARITY_LEVEL_GAIN: Readonly<Record<UpgradeRarity, number>> = {
  common: 1,
  rare: 2,
  legendary: 3,
};

export const RARITY_SINGLE_VALUE_MULT: Readonly<Record<UpgradeRarity, number>> = {
  common: 1,
  rare: 1.5,
  legendary: 2,
};

export const MAX_HULL_GAIN_PER_CARD = 3;

export function getBossCycleForWave(waveNum: number): number {
  const bossTier = Math.max(1, Math.floor(waveNum / 5));
  if (bossTier % 2 === 1) {
    return Math.floor(Math.floor((bossTier - 1) / 2) / 3);
  }
  return Math.floor((Math.floor(waveNum / 10) - 1) / 3);
}

export function getRarityWeightsForTier(tier: UpgradeTier, bossCycle: number): RarityWeights {
  const cycle = Math.max(0, Math.floor(bossCycle));
  const base = tier === 'superior' ? BOSS_RARITY_WEIGHTS : MINI_BOSS_RARITY_WEIGHTS;
  const rare = Math.min(MAX_RARE_WEIGHT, base.rare + cycle * CYCLE_RARE_BONUS_PER_CYCLE);
  const legendary = Math.min(
    MAX_LEGENDARY_WEIGHT,
    base.legendary + cycle * CYCLE_LEGENDARY_BONUS_PER_CYCLE
  );
  const common = Math.max(0, 100 - rare - legendary);
  return { common, rare, legendary };
}

export function rollRarity(weights: RarityWeights, rand: () => number): UpgradeRarity {
  const total = weights.common + weights.rare + weights.legendary;
  if (total <= 0) return 'common';
  const r = rand() * total;
  if (r < weights.legendary) return 'legendary';
  if (r < weights.legendary + weights.rare) return 'rare';
  return 'common';
}

export function isSingleEffectRepairCard(def: UpgradeDef): boolean {
  return Boolean(def.isRepair) && def.maxLevel === 1;
}

export function clampRarityForCard(
  def: UpgradeDef,
  currentLevel: number,
  rarity: UpgradeRarity
): UpgradeRarity {
  // Single-effect repair cards (e.g. emergencyRepair, sentinelBastion) scale their effect value by rarity.
  if (isSingleEffectRepairCard(def)) {
    return rarity;
  }
  const freeLevels = Math.max(0, def.maxLevel - currentLevel);
  if (rarity === 'legendary' && freeLevels < 3) {
    return freeLevels >= 2 ? 'rare' : 'common';
  }
  if (rarity === 'rare' && freeLevels < 2) {
    return 'common';
  }
  return rarity;
}

export function computeLevelGainForChoice(
  def: UpgradeDef,
  currentLevel: number,
  rarity: UpgradeRarity
): number {
  const freeLevels = Math.max(0, def.maxLevel - currentLevel);
  if (freeLevels <= 0) return 0;
  return Math.min(freeLevels, RARITY_LEVEL_GAIN[rarity]);
}

export function computeEmergencyRepairHeal(rarity: UpgradeRarity): number {
  return Math.round(3 * RARITY_SINGLE_VALUE_MULT[rarity]);
}

export function computeHullMaxHpDelta(
  id: 'hull1' | 'hull2' | 'sentinelBastion',
  rarity: UpgradeRarity,
  levelGain: number
): number {
  const mult = RARITY_SINGLE_VALUE_MULT[rarity];
  if (id === 'hull1') {
    return Math.max(1, Math.min(MAX_HULL_GAIN_PER_CARD, levelGain > 0 ? levelGain : Math.round(1 * mult)));
  }
  if (id === 'hull2') {
    return Math.max(1, Math.min(MAX_HULL_GAIN_PER_CARD, Math.round(2 * mult)));
  }
  return Math.max(1, Math.min(MAX_HULL_GAIN_PER_CARD, Math.round(1 * mult)));
}

export function computeSentinelRepairHeal(rarity: UpgradeRarity): number {
  return Math.round(2 * RARITY_SINGLE_VALUE_MULT[rarity]);
}

export interface RollUpgradeChoicesParams {
  tier: UpgradeTier;
  bossCycle: number;
  pityActive: boolean;
  candidates: readonly UpgradeId[];
  guaranteedIds?: readonly UpgradeId[];
  excludeIds?: readonly UpgradeId[];
  upgrades: Readonly<Record<string, number>>;
  rand: () => number;
}

function shuffleInPlace<T>(arr: T[], rand: () => number): void {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
}

function canPromoteToRare(def: UpgradeDef, currentLevel: number): boolean {
  if (isSingleEffectRepairCard(def)) return true;
  return def.maxLevel - currentLevel >= 2;
}

export function hasRareOrLegendary(choices: readonly UpgradeChoice[]): boolean {
  for (let i = 0; i < choices.length; i++) {
    if (choices[i].rarity === 'rare' || choices[i].rarity === 'legendary') {
      return true;
    }
  }
  return false;
}

export function rollUpgradeChoices(params: RollUpgradeChoicesParams): UpgradeChoice[] {
  const {
    tier,
    bossCycle,
    pityActive,
    candidates,
    guaranteedIds = [],
    excludeIds = [],
    upgrades,
    rand,
  } = params;

  const excluded = new Set<UpgradeId>(excludeIds);
  const pickedIds: UpgradeId[] = [];
  const pickedSet = new Set<UpgradeId>();

  const tryAdd = (id: UpgradeId): void => {
    if (pickedIds.length >= 3 || pickedSet.has(id)) return;
    pickedSet.add(id);
    pickedIds.push(id);
  };

  // First pass: respect exclusions strictly
  for (let i = 0; i < guaranteedIds.length && pickedIds.length < 3; i++) {
    const id = guaranteedIds[i];
    if (!excluded.has(id)) tryAdd(id);
  }

  const pool = candidates.filter((id) => !excluded.has(id) && !pickedSet.has(id));
  shuffleInPlace(pool, rand);
  for (let i = 0; i < pool.length && pickedIds.length < 3; i++) {
    tryAdd(pool[i]);
  }

  // Fallback: if excluding previous choices left fewer than 3 cards, refill from excluded valid cards
  if (pickedIds.length < 3 && excluded.size > 0) {
    const fallbackPool: UpgradeId[] = [];
    for (let i = 0; i < guaranteedIds.length; i++) {
      if (!pickedSet.has(guaranteedIds[i])) fallbackPool.push(guaranteedIds[i]);
    }
    for (let i = 0; i < candidates.length; i++) {
      if (!pickedSet.has(candidates[i]) && !fallbackPool.includes(candidates[i])) {
        fallbackPool.push(candidates[i]);
      }
    }
    shuffleInPlace(fallbackPool, rand);
    for (let i = 0; i < fallbackPool.length && pickedIds.length < 3; i++) {
      tryAdd(fallbackPool[i]);
    }
  }

  // Never empty: always provide a hull repair card if catalog is completely exhausted
  if (pickedIds.length === 0) {
    const fallbackId: UpgradeId = tier === 'superior' ? 'hull2' : 'hull1';
    pickedIds.push(fallbackId);
  }

  const weights = getRarityWeightsForTier(tier, bossCycle);
  const choices: UpgradeChoice[] = pickedIds.map((id) => {
    const def = UPGRADE_DEFS_BY_ID[id];
    const lvl = upgrades[id] ?? 0;
    const rawRarity = rollRarity(weights, rand);
    return {
      id,
      rarity: clampRarityForCard(def, lvl, rawRarity),
    };
  });

  // Boss always offers at least one rare; pity guarantees at least one rare after 2 dry screens
  const mustHaveRare = tier === 'superior' || pityActive;
  if (mustHaveRare && !hasRareOrLegendary(choices)) {
    const eligibleIndices: number[] = [];
    for (let i = 0; i < choices.length; i++) {
      const def = UPGRADE_DEFS_BY_ID[choices[i].id];
      const lvl = upgrades[choices[i].id] ?? 0;
      if (canPromoteToRare(def, lvl)) {
        eligibleIndices.push(i);
      }
    }
    if (eligibleIndices.length > 0) {
      const promoteIdx = eligibleIndices[Math.floor(rand() * eligibleIndices.length)];
      choices[promoteIdx].rarity = 'rare';
    }
  }

  // Shuffle final order so guaranteed repair card isn't always in slot 1
  shuffleInPlace(choices, rand);
  return choices;
}

export function isValidUpgradeIdForCatalog(id: string): id is UpgradeId {
  return Object.prototype.hasOwnProperty.call(UPGRADE_DEFS_BY_ID, id);
}

export function getMaxHullFallbackRepair(tier: UpgradeTier): UpgradeId {
  const target: UpgradeId = tier === 'superior' ? 'hull2' : 'hull1';
  if (UPGRADE_DEFS_BY_ID[target]) return target;
  return UPGRADE_CATALOG[0].id;
}
