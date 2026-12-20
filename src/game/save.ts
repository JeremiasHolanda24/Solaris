import {
  DEFAULT_SHIP_ID,
  DEFAULT_SKIN_ID,
  isValidShipId,
  isValidSkinId,
} from './hangar';
import {
  ShipId,
  SkinId,
  UPGRADE_DEFS_BY_ID,
  UpgradeChoice,
  UpgradeId,
  UpgradeRarity,
  UpgradeRarityCounts,
  UpgradeTier,
} from './types';

export const SAVE_STORAGE_KEY = 'solaris_save_v1';
export const SAVE_SCHEMA_VERSION = 1;
export const SAVE_MAX_BYTES = 3072;

export interface PendingUpgradeSave {
  tier: UpgradeTier;
  choices: UpgradeChoice[];
}

export interface SolarisSaveData {
  v: 1;
  savedAt: number;
  appVersion: string;
  wave: number;
  score: number;
  kills: number;
  maxCombo: number;
  hp: number;
  maxHp: number;
  upgrades: Record<string, number>;
  dashMaxCooldown: number;
  overdriveDuration: number;
  overdriveCharge: number;
  emergencyRepairCooldownWaves: number;
  emergencyRepairHeal?: number;
  hullHealProgress: number;
  upgradeRerolls?: number;
  upgradeNoRareStreak?: number;
  pendingUpgrade?: PendingUpgradeSave;
  runTimeSec?: number;
  miniBossesDefeated?: number;
  bossesDefeated?: number;
  damageTaken?: number;
  sparksCollected?: number;
  dashesUsed?: number;
  shotsFired?: number;
  shotsHit?: number;
  rerollsUsed?: number;
  upgradeRarityCounts?: UpgradeRarityCounts;
  shipId?: ShipId;
  skinId?: SkinId;
}

export interface SaveSummary {
  savedAt: number;
  wave: number;
  score: number;
  hasPendingUpgrade: boolean;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteIntInRange(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && Number.isInteger(value) && value >= min && value <= max;
}

function isFiniteNumInRange(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;
}

function isValidUpgradeId(id: string): id is UpgradeId {
  return Object.prototype.hasOwnProperty.call(UPGRADE_DEFS_BY_ID, id);
}

function isValidRarity(value: unknown): value is UpgradeRarity {
  return value === 'common' || value === 'rare' || value === 'legendary';
}

export function toSaveSummary(data: SolarisSaveData): SaveSummary {
  return {
    savedAt: data.savedAt,
    wave: data.wave,
    score: data.score,
    hasPendingUpgrade: Boolean(data.pendingUpgrade),
  };
}

export function validateSaveData(raw: unknown): SolarisSaveData | null {
  if (!isPlainObject(raw)) return null;
  if (raw.v !== SAVE_SCHEMA_VERSION) return null;
  if (typeof raw.savedAt !== 'number' || !Number.isFinite(raw.savedAt) || raw.savedAt <= 0) {
    return null;
  }
  if (typeof raw.appVersion !== 'string' || raw.appVersion.length === 0 || raw.appVersion.length > 64) {
    return null;
  }

  if (!isFiniteIntInRange(raw.wave, 1, 9999)) return null;
  if (!isFiniteIntInRange(raw.score, 0, 1_000_000_000_000)) return null;
  if (!isFiniteIntInRange(raw.kills, 0, 1_000_000_000)) return null;
  if (!isFiniteIntInRange(raw.maxCombo, 1, 1000)) return null;
  if (!isFiniteIntInRange(raw.maxHp, 1, 100)) return null;
  if (!isFiniteIntInRange(raw.hp, 1, raw.maxHp)) return null;

  if (!isFiniteNumInRange(raw.dashMaxCooldown, 0.05, 10)) return null;
  if (!isFiniteNumInRange(raw.overdriveDuration, 0.5, 60)) return null;
  if (!isFiniteNumInRange(raw.overdriveCharge, 0, 100)) return null;
  if (!isFiniteIntInRange(raw.emergencyRepairCooldownWaves, 0, 20)) return null;
  if (!isFiniteNumInRange(raw.hullHealProgress, 0, 1)) return null;

  if (!isPlainObject(raw.upgrades)) return null;
  const cleanUpgrades: Record<string, number> = {};
  const upgradeKeys = Object.keys(raw.upgrades);
  for (let i = 0; i < upgradeKeys.length; i++) {
    const key = upgradeKeys[i];
    if (!isValidUpgradeId(key)) return null;
    const def = UPGRADE_DEFS_BY_ID[key];
    const level = raw.upgrades[key];
    if (!isFiniteIntInRange(level, 0, def.maxLevel)) return null;
    if (level > 0) {
      cleanUpgrades[key] = level;
    }
  }

  let cleanPending: PendingUpgradeSave | undefined;
  if (raw.pendingUpgrade !== undefined && raw.pendingUpgrade !== null) {
    if (!isPlainObject(raw.pendingUpgrade)) return null;
    const { tier, choices } = raw.pendingUpgrade;
    if (tier !== 'common' && tier !== 'superior') return null;
    if (!Array.isArray(choices) || choices.length < 1 || choices.length > 3) return null;

    const seen = new Set<string>();
    const validChoices: UpgradeChoice[] = [];
    for (let i = 0; i < choices.length; i++) {
      const entry = choices[i];
      let choiceId: string;
      let choiceRarity: UpgradeRarity = 'common';
      if (typeof entry === 'string') {
        // Legacy save format compatibility: missing rarity defaults to 'common'
        choiceId = entry;
        choiceRarity = 'common';
      } else if (isPlainObject(entry) && typeof entry.id === 'string') {
        choiceId = entry.id;
        if (entry.rarity !== undefined) {
          if (!isValidRarity(entry.rarity)) return null;
          choiceRarity = entry.rarity;
        }
      } else {
        return null;
      }

      if (!isValidUpgradeId(choiceId)) return null;
      if (seen.has(choiceId)) return null;
      const def = UPGRADE_DEFS_BY_ID[choiceId];
      if (def.tier !== tier) return null;
      const isRepairFallback =
        Boolean(def.isRepair) && choices.length === 1 && (cleanUpgrades[choiceId] ?? 0) >= def.maxLevel;
      if (!isRepairFallback && (cleanUpgrades[choiceId] ?? 0) >= def.maxLevel) return null;
      seen.add(choiceId);
      validChoices.push({ id: choiceId, rarity: choiceRarity });
    }
    cleanPending = { tier, choices: validChoices };
  }

  // Legacy saves without upgradeRerolls default to 1 reroll
  let cleanRerolls = 1;
  if (raw.upgradeRerolls !== undefined && raw.upgradeRerolls !== null) {
    if (!isFiniteIntInRange(raw.upgradeRerolls, 0, 2)) return null;
    cleanRerolls = raw.upgradeRerolls;
  }

  let cleanNoRareStreak = 0;
  if (raw.upgradeNoRareStreak !== undefined && raw.upgradeNoRareStreak !== null) {
    if (isFiniteIntInRange(raw.upgradeNoRareStreak, 0, 100)) {
      cleanNoRareStreak = raw.upgradeNoRareStreak;
    }
  }

  const sanitized: SolarisSaveData = {
    v: 1,
    savedAt: raw.savedAt,
    appVersion: raw.appVersion,
    wave: raw.wave,
    score: raw.score,
    kills: raw.kills,
    maxCombo: raw.maxCombo,
    hp: raw.hp,
    maxHp: raw.maxHp,
    upgrades: cleanUpgrades,
    dashMaxCooldown: raw.dashMaxCooldown,
    overdriveDuration: raw.overdriveDuration,
    overdriveCharge: raw.overdriveCharge,
    emergencyRepairCooldownWaves: raw.emergencyRepairCooldownWaves,
    hullHealProgress: raw.hullHealProgress,
    upgradeRerolls: cleanRerolls,
    upgradeNoRareStreak: cleanNoRareStreak,
  };

  if (isFiniteIntInRange(raw.emergencyRepairHeal, 1, 12)) {
    sanitized.emergencyRepairHeal = raw.emergencyRepairHeal;
  }

  if (cleanPending) {
    sanitized.pendingUpgrade = cleanPending;
  }

  if (typeof raw.runTimeSec === 'number' && Number.isFinite(raw.runTimeSec) && raw.runTimeSec >= 0 && raw.runTimeSec <= 10_000_000) {
    sanitized.runTimeSec = raw.runTimeSec;
  }
  if (isFiniteIntInRange(raw.miniBossesDefeated, 0, 100_000)) {
    sanitized.miniBossesDefeated = raw.miniBossesDefeated;
  }
  if (isFiniteIntInRange(raw.bossesDefeated, 0, 100_000)) {
    sanitized.bossesDefeated = raw.bossesDefeated;
  }
  if (isFiniteIntInRange(raw.damageTaken, 0, 1_000_000)) {
    sanitized.damageTaken = raw.damageTaken;
  }
  if (isFiniteIntInRange(raw.sparksCollected, 0, 10_000_000)) {
    sanitized.sparksCollected = raw.sparksCollected;
  }
  if (isFiniteIntInRange(raw.dashesUsed, 0, 10_000_000)) {
    sanitized.dashesUsed = raw.dashesUsed;
  }
  if (isFiniteIntInRange(raw.shotsFired, 0, 100_000_000)) {
    sanitized.shotsFired = raw.shotsFired;
  }
  if (isFiniteIntInRange(raw.shotsHit, 0, 100_000_000)) {
    sanitized.shotsHit = raw.shotsHit;
  }
  if (isFiniteIntInRange(raw.rerollsUsed, 0, 100_000)) {
    sanitized.rerollsUsed = raw.rerollsUsed;
  }
  if (isPlainObject(raw.upgradeRarityCounts)) {
    const c = raw.upgradeRarityCounts;
    if (
      isFiniteIntInRange(c.common, 0, 100_000) &&
      isFiniteIntInRange(c.rare, 0, 100_000) &&
      isFiniteIntInRange(c.legendary, 0, 100_000)
    ) {
      sanitized.upgradeRarityCounts = {
        common: c.common,
        rare: c.rare,
        legendary: c.legendary,
      };
    }
  }

  sanitized.shipId = isValidShipId(raw.shipId) ? raw.shipId : DEFAULT_SHIP_ID;
  sanitized.skinId = isValidSkinId(raw.skinId) ? raw.skinId : DEFAULT_SKIN_ID;

  return sanitized;
}

type IdleWindow = Window & {
  requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
  cancelIdleCallback?: (id: number) => void;
};

let pendingSavePayload: SolarisSaveData | null = null;
let pendingSaveCallback: ((summary: SaveSummary | null) => void) | null = null;
let pendingIdleId: number | null = null;
let pendingTimeoutId: number | null = null;

export function cancelScheduledSave(): void {
  pendingSavePayload = null;
  pendingSaveCallback = null;
  if (typeof window !== 'undefined') {
    const idleWin = window as IdleWindow;
    if (pendingIdleId !== null && typeof idleWin.cancelIdleCallback === 'function') {
      idleWin.cancelIdleCallback(pendingIdleId);
    }
    if (pendingTimeoutId !== null) {
      window.clearTimeout(pendingTimeoutId);
    }
  }
  pendingIdleId = null;
  pendingTimeoutId = null;
}

export function clearSave(): void {
  cancelScheduledSave();
  try {
    localStorage.removeItem(SAVE_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function writeSaveNow(data: SolarisSaveData): boolean {
  cancelScheduledSave();
  const validated = validateSaveData(data);
  if (!validated) return false;
  try {
    const json = JSON.stringify(validated);
    if (json.length > SAVE_MAX_BYTES) return false;
    localStorage.setItem(SAVE_STORAGE_KEY, json);
    return true;
  } catch {
    return false;
  }
}

export function scheduleSave(
  data: SolarisSaveData,
  onSaved?: (summary: SaveSummary | null) => void
): void {
  cancelScheduledSave();
  pendingSavePayload = data;
  pendingSaveCallback = onSaved ?? null;

  const flush = () => {
    const payload = pendingSavePayload;
    const cb = pendingSaveCallback;
    pendingIdleId = null;
    pendingTimeoutId = null;
    pendingSavePayload = null;
    pendingSaveCallback = null;
    if (!payload) return;
    const ok = writeSaveNow(payload);
    if (ok && cb) {
      cb(toSaveSummary(payload));
    }
  };

  if (typeof window !== 'undefined') {
    const idleWin = window as IdleWindow;
    if (typeof idleWin.requestIdleCallback === 'function') {
      pendingIdleId = idleWin.requestIdleCallback(flush, { timeout: 1500 });
      return;
    }
    pendingTimeoutId = window.setTimeout(flush, 0);
  }
}

export function loadSave(): SolarisSaveData | null {
  try {
    const rawText = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!rawText) return null;
    if (rawText.length > SAVE_MAX_BYTES * 2) {
      clearSave();
      return null;
    }
    const parsed: unknown = JSON.parse(rawText);
    const validated = validateSaveData(parsed);
    if (!validated) {
      clearSave();
      return null;
    }
    return validated;
  } catch {
    clearSave();
    return null;
  }
}

export function loadSaveSummary(): SaveSummary | null {
  const data = loadSave();
  return data ? toSaveSummary(data) : null;
}
