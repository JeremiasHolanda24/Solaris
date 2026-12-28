import {
  DEFAULT_SHIP_ID,
  DEFAULT_SKIN_ID,
  isValidShipId,
  isValidSkinId,
} from './hangar';
import {
  BossKind,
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
export const SAVE_MAX_BYTES = 6144;

const VALID_BOSS_KINDS: ReadonlySet<string> = new Set<BossKind>([
  'SENTINEL',
  'REAPER',
  'PRISM_MOTHER',
  'DREADNOUGHT',
  'HYDRA',
  'ECLIPSE',
]);

function isDevEnv(): boolean {
  try {
    return Boolean(import.meta.env?.DEV);
  } catch {
    return false;
  }
}

function warnSaveFailure(reason: string, err?: unknown): void {
  if (!isDevEnv()) return;
  if (err !== undefined) {
    console.warn(`[Solaris Save] ${reason}`, err);
  } else {
    console.warn(`[Solaris Save] ${reason}`);
  }
}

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
  grazes?: number;
  shotsFired?: number;
  shotsHit?: number;
  rerollsUsed?: number;
  upgradeRarityCounts?: UpgradeRarityCounts;
  shipId?: ShipId;
  skinId?: SkinId;
  defeatedBossKinds?: string[];
  offeredExclusiveCards?: string[];
  risks?: string[];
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

function isValidBossKind(id: string): id is BossKind {
  return VALID_BOSS_KINDS.has(id);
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

  // Essential fields: if any of these are invalid, the save itself is invalid
  if (raw.v !== SAVE_SCHEMA_VERSION) return null;
  if (!isFiniteIntInRange(raw.wave, 1, 9999)) return null;
  if (!isFiniteIntInRange(raw.score, 0, 1_000_000_000_000)) return null;
  if (!isFiniteIntInRange(raw.maxHp, 1, 100)) return null;
  if (!isFiniteIntInRange(raw.hp, 1, raw.maxHp)) return null;

  // Tolerant non-essential metadata (different appVersion loads normally)
  const cleanSavedAt =
    typeof raw.savedAt === 'number' && Number.isFinite(raw.savedAt) && raw.savedAt > 0
      ? raw.savedAt
      : Date.now();
  const cleanAppVersion =
    typeof raw.appVersion === 'string' && raw.appVersion.length > 0 && raw.appVersion.length <= 64
      ? raw.appVersion
      : '0.0.0';

  const cleanKills = isFiniteIntInRange(raw.kills, 0, 1_000_000_000) ? raw.kills : 0;
  const cleanMaxCombo = isFiniteIntInRange(raw.maxCombo, 1, 1000) ? raw.maxCombo : 1;
  const cleanDashMaxCooldown = isFiniteNumInRange(raw.dashMaxCooldown, 0.05, 10)
    ? raw.dashMaxCooldown
    : 1.3;
  const cleanOverdriveDuration = isFiniteNumInRange(raw.overdriveDuration, 0.5, 60)
    ? raw.overdriveDuration
    : 5.5;
  const cleanOverdriveCharge = isFiniteNumInRange(raw.overdriveCharge, 0, 100)
    ? raw.overdriveCharge
    : 0;
  const cleanEmergencyRepairCooldown = isFiniteIntInRange(raw.emergencyRepairCooldownWaves, 0, 20)
    ? raw.emergencyRepairCooldownWaves
    : 0;
  const cleanHullHealProgress = isFiniteNumInRange(raw.hullHealProgress, 0, 1)
    ? raw.hullHealProgress
    : 0;

  // Tolerant upgrades: discard unknown keys and clamp levels to def.maxLevel
  const cleanUpgrades: Record<string, number> = {};
  if (isPlainObject(raw.upgrades)) {
    const upgradeKeys = Object.keys(raw.upgrades);
    for (let i = 0; i < upgradeKeys.length; i++) {
      const key = upgradeKeys[i];
      if (!isValidUpgradeId(key)) continue;
      const def = UPGRADE_DEFS_BY_ID[key];
      const level = raw.upgrades[key];
      if (typeof level !== 'number' || !Number.isFinite(level)) continue;
      const clamped = Math.max(0, Math.min(def.maxLevel, Math.floor(level)));
      if (clamped > 0) {
        cleanUpgrades[key] = clamped;
      }
    }
  }

  // Tolerant pendingUpgrade: discard only pendingUpgrade if any entry is invalid
  let cleanPending: PendingUpgradeSave | undefined;
  if (raw.pendingUpgrade !== undefined && raw.pendingUpgrade !== null) {
    if (isPlainObject(raw.pendingUpgrade)) {
      const { tier, choices } = raw.pendingUpgrade;
      if (
        (tier === 'common' || tier === 'superior') &&
        Array.isArray(choices) &&
        choices.length >= 1 &&
        choices.length <= 3
      ) {
        const seen = new Set<string>();
        const validChoices: UpgradeChoice[] = [];
        let pendingValid = true;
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
              if (!isValidRarity(entry.rarity)) {
                pendingValid = false;
                break;
              }
              choiceRarity = entry.rarity;
            }
          } else {
            pendingValid = false;
            break;
          }

          if (!isValidUpgradeId(choiceId) || seen.has(choiceId)) {
            pendingValid = false;
            break;
          }
          const def = UPGRADE_DEFS_BY_ID[choiceId];
          if (def.tier !== tier) {
            pendingValid = false;
            break;
          }
          const isRepairFallback =
            Boolean(def.isRepair) &&
            choices.length === 1 &&
            (cleanUpgrades[choiceId] ?? 0) >= def.maxLevel;
          if (!isRepairFallback && (cleanUpgrades[choiceId] ?? 0) >= def.maxLevel) {
            pendingValid = false;
            break;
          }
          seen.add(choiceId);
          validChoices.push({ id: choiceId, rarity: choiceRarity });
        }
        if (pendingValid && validChoices.length > 0) {
          cleanPending = { tier, choices: validChoices };
        }
      }
    }
  }

  // Legacy saves without upgradeRerolls default to 1 reroll
  let cleanRerolls = 1;
  if (raw.upgradeRerolls !== undefined && raw.upgradeRerolls !== null) {
    if (isFiniteIntInRange(raw.upgradeRerolls, 0, 2)) {
      cleanRerolls = raw.upgradeRerolls;
    }
  }

  let cleanNoRareStreak = 0;
  if (raw.upgradeNoRareStreak !== undefined && raw.upgradeNoRareStreak !== null) {
    if (isFiniteIntInRange(raw.upgradeNoRareStreak, 0, 100)) {
      cleanNoRareStreak = raw.upgradeNoRareStreak;
    }
  }

  const sanitized: SolarisSaveData = {
    v: 1,
    savedAt: cleanSavedAt,
    appVersion: cleanAppVersion,
    wave: raw.wave,
    score: raw.score,
    kills: cleanKills,
    maxCombo: cleanMaxCombo,
    hp: raw.hp,
    maxHp: raw.maxHp,
    upgrades: cleanUpgrades,
    dashMaxCooldown: cleanDashMaxCooldown,
    overdriveDuration: cleanOverdriveDuration,
    overdriveCharge: cleanOverdriveCharge,
    emergencyRepairCooldownWaves: cleanEmergencyRepairCooldown,
    hullHealProgress: cleanHullHealProgress,
    upgradeRerolls: cleanRerolls,
    upgradeNoRareStreak: cleanNoRareStreak,
  };

  if (isFiniteIntInRange(raw.emergencyRepairHeal, 1, 20)) {
    sanitized.emergencyRepairHeal = raw.emergencyRepairHeal;
  }

  if (cleanPending) {
    sanitized.pendingUpgrade = cleanPending;
  }

  if (
    typeof raw.runTimeSec === 'number' &&
    Number.isFinite(raw.runTimeSec) &&
    raw.runTimeSec >= 0 &&
    raw.runTimeSec <= 10_000_000
  ) {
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
  if (isFiniteIntInRange(raw.grazes, 0, 10_000_000)) {
    sanitized.grazes = raw.grazes;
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

  if (Array.isArray(raw.defeatedBossKinds) && raw.defeatedBossKinds.length <= 32) {
    const seen = new Set<string>();
    const cleanBosses: string[] = [];
    for (let i = 0; i < raw.defeatedBossKinds.length; i++) {
      const entry = raw.defeatedBossKinds[i];
      if (typeof entry === 'string' && isValidBossKind(entry) && !seen.has(entry)) {
        seen.add(entry);
        cleanBosses.push(entry);
      }
    }
    sanitized.defeatedBossKinds = cleanBosses;
  }

  if (Array.isArray(raw.offeredExclusiveCards) && raw.offeredExclusiveCards.length <= 32) {
    const seen = new Set<string>();
    const cleanOffered: string[] = [];
    for (let i = 0; i < raw.offeredExclusiveCards.length; i++) {
      const entry = raw.offeredExclusiveCards[i];
      if (typeof entry === 'string' && isValidUpgradeId(entry) && !seen.has(entry)) {
        seen.add(entry);
        cleanOffered.push(entry);
      }
    }
    sanitized.offeredExclusiveCards = cleanOffered;
  }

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

export function writeSaveNow(
  data: SolarisSaveData,
  onResult?: (ok: boolean) => void
): boolean {
  cancelScheduledSave();
  const validated = validateSaveData(data);
  if (!validated) {
    warnSaveFailure('writeSaveNow rejected invalid save data');
    onResult?.(false);
    return false;
  }
  try {
    const json = JSON.stringify(validated);
    if (json.length > SAVE_MAX_BYTES) {
      warnSaveFailure(`writeSaveNow exceeded SAVE_MAX_BYTES (${json.length} > ${SAVE_MAX_BYTES})`);
      onResult?.(false);
      return false;
    }
    localStorage.setItem(SAVE_STORAGE_KEY, json);
    onResult?.(true);
    return true;
  } catch (err) {
    warnSaveFailure('writeSaveNow failed to write localStorage', err);
    onResult?.(false);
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
    if (cb) {
      cb(ok ? toSaveSummary(payload) : null);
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

export function peekSave(): SolarisSaveData | null {
  try {
    const rawText = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!rawText) return null;
    if (rawText.length > SAVE_MAX_BYTES * 2) return null;
    const parsed: unknown = JSON.parse(rawText);
    return validateSaveData(parsed);
  } catch {
    return null;
  }
}

export function loadSave(): SolarisSaveData | null {
  try {
    const rawText = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!rawText) return null;
    if (rawText.length > SAVE_MAX_BYTES * 2) {
      warnSaveFailure(`save exceeds max readable length (${rawText.length} bytes); clearing`);
      clearSave();
      return null;
    }
    const parsed: unknown = JSON.parse(rawText);
    const validated = validateSaveData(parsed);
    if (!validated) {
      warnSaveFailure('save failed essential field validation; clearing');
      clearSave();
      return null;
    }
    return validated;
  } catch (err) {
    warnSaveFailure('failed to parse save JSON; clearing', err);
    clearSave();
    return null;
  }
}

export function loadSaveSummary(): SaveSummary | null {
  const data = peekSave();
  return data ? toSaveSummary(data) : null;
}
