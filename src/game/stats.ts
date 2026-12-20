import { AchievementId, ENEMY_TYPE_COUNT, RunSummaryData, UpgradeRarityCounts } from './types';

export const STATS_STORAGE_KEY = 'solaris_stats_v1';
export const STATS_SCHEMA_VERSION = 1;

export const ACHIEVEMENT_IDS: readonly AchievementId[] = [
  'firstMiniBoss',
  'bossHunter',
  'untouchable',
  'wave10',
  'wave20',
  'maxCombo',
  'collector',
  'survivor',
  'legendaryLuck',
  'strategist',
] as const;

export interface LastRunSnapshot {
  finishedAt: number;
  wave: number;
  score: number;
  kills: number;
  timeSec: number;
  accuracyPct: number;
}

export interface StoredStats {
  v: 1;
  updatedAt: number;
  gamesPlayed: number;
  totalTimeSec: number;
  bestWave: number;
  bestScore: number;
  totalKills: number;
  totalBossesDefeated: number;
  totalMainBossesDefeated?: number;
  bestCombo: number;
  bestAccuracyPct: number;
  upgradesByRarity: UpgradeRarityCounts;
  totalRerollsUsed: number;
  lastRun: LastRunSnapshot | null;
  achievements: Record<AchievementId, number | null>;
}

function createEmptyAchievements(): Record<AchievementId, number | null> {
  return {
    firstMiniBoss: null,
    bossHunter: null,
    untouchable: null,
    wave10: null,
    wave20: null,
    maxCombo: null,
    collector: null,
    survivor: null,
    legendaryLuck: null,
    strategist: null,
  };
}

export function createEmptyStats(): StoredStats {
  return {
    v: STATS_SCHEMA_VERSION,
    updatedAt: 0,
    gamesPlayed: 0,
    totalTimeSec: 0,
    bestWave: 0,
    bestScore: 0,
    totalKills: 0,
    totalBossesDefeated: 0,
    totalMainBossesDefeated: 0,
    bestCombo: 0,
    bestAccuracyPct: 0,
    upgradesByRarity: { common: 0, rare: 0, legendary: 0 },
    totalRerollsUsed: 0,
    lastRun: null,
    achievements: createEmptyAchievements(),
  };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function safeNonNegNum(value: unknown, max = 1_000_000_000_000): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return 0;
  return Math.min(max, value);
}

function safeNonNegInt(value: unknown, max = 1_000_000_000_000): number {
  return Math.floor(safeNonNegNum(value, max));
}

export function validateStats(raw: unknown): StoredStats | null {
  if (!isPlainObject(raw)) return null;
  if (raw.v !== STATS_SCHEMA_VERSION) return null;

  const achievements = createEmptyAchievements();
  if (isPlainObject(raw.achievements)) {
    for (let i = 0; i < ACHIEVEMENT_IDS.length; i++) {
      const id = ACHIEVEMENT_IDS[i];
      const ts = raw.achievements[id];
      if (typeof ts === 'number' && Number.isFinite(ts) && ts > 0) {
        achievements[id] = Math.floor(ts);
      }
    }
  }

  let lastRun: LastRunSnapshot | null = null;
  if (isPlainObject(raw.lastRun)) {
    lastRun = {
      finishedAt: safeNonNegInt(raw.lastRun.finishedAt),
      wave: safeNonNegInt(raw.lastRun.wave, 9999),
      score: safeNonNegInt(raw.lastRun.score),
      kills: safeNonNegInt(raw.lastRun.kills),
      timeSec: Math.round(safeNonNegNum(raw.lastRun.timeSec, 10_000_000) * 10) / 10,
      accuracyPct: Math.min(100, safeNonNegInt(raw.lastRun.accuracyPct, 100)),
    };
  }

  const upgradesByRarity: UpgradeRarityCounts = { common: 0, rare: 0, legendary: 0 };
  if (isPlainObject(raw.upgradesByRarity)) {
    upgradesByRarity.common = safeNonNegInt(raw.upgradesByRarity.common);
    upgradesByRarity.rare = safeNonNegInt(raw.upgradesByRarity.rare);
    upgradesByRarity.legendary = safeNonNegInt(raw.upgradesByRarity.legendary);
  }

  return {
    v: 1,
    updatedAt: safeNonNegInt(raw.updatedAt),
    gamesPlayed: safeNonNegInt(raw.gamesPlayed),
    totalTimeSec: Math.round(safeNonNegNum(raw.totalTimeSec, 100_000_000) * 10) / 10,
    bestWave: safeNonNegInt(raw.bestWave, 9999),
    bestScore: safeNonNegInt(raw.bestScore),
    totalKills: safeNonNegInt(raw.totalKills),
    totalBossesDefeated: safeNonNegInt(raw.totalBossesDefeated),
    totalMainBossesDefeated: safeNonNegInt(raw.totalMainBossesDefeated),
    bestCombo: safeNonNegInt(raw.bestCombo, 1000),
    bestAccuracyPct: Math.min(100, safeNonNegInt(raw.bestAccuracyPct, 100)),
    upgradesByRarity,
    totalRerollsUsed: safeNonNegInt(raw.totalRerollsUsed),
    lastRun,
    achievements,
  };
}

export function loadStats(): StoredStats {
  try {
    const raw = localStorage.getItem(STATS_STORAGE_KEY);
    if (!raw) return createEmptyStats();
    const parsed: unknown = JSON.parse(raw);
    const validated = validateStats(parsed);
    if (!validated) {
      localStorage.removeItem(STATS_STORAGE_KEY);
      return createEmptyStats();
    }
    return validated;
  } catch {
    try {
      localStorage.removeItem(STATS_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    return createEmptyStats();
  }
}

export function saveStats(stats: StoredStats): boolean {
  try {
    localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(stats));
    return true;
  } catch {
    return false;
  }
}

export function clearStats(): void {
  try {
    localStorage.removeItem(STATS_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function hasCollectorUpgradeSet(upgrades: Readonly<Record<string, number>>): boolean {
  let countAtFourPlus = 0;
  const keys = Object.keys(upgrades);
  for (let i = 0; i < keys.length; i++) {
    if ((upgrades[keys[i]] ?? 0) >= 4) {
      countAtFourPlus += 1;
      if (countAtFourPlus >= 3) return true;
    }
  }
  return false;
}

export function unlockAchievementNow(id: AchievementId): boolean {
  const stats = loadStats();
  if (stats.achievements[id] !== null) return false;
  const now = Date.now();
  stats.achievements[id] = now;
  stats.updatedAt = now;
  saveStats(stats);
  return true;
}

export function computeAccuracyPct(shotsFired: number, shotsHit: number): number {
  if (shotsFired <= 0 || shotsHit <= 0) return 0;
  return Math.min(100, Math.round((shotsHit / shotsFired) * 100));
}

export function recordCompletedRun(
  summary: RunSummaryData,
  midRunUnlocked: readonly AchievementId[]
): { stats: StoredStats; newlyUnlocked: AchievementId[] } {
  const stats = loadStats();
  const now = summary.finishedAt || Date.now();

  const totalBossesThisRun = summary.miniBossesDefeated + summary.bossesDefeated;
  stats.gamesPlayed += 1;
  stats.totalTimeSec = Math.round((stats.totalTimeSec + Math.max(0, summary.timeSec)) * 10) / 10;
  stats.bestWave = Math.max(stats.bestWave, summary.maxWave);
  stats.bestScore = Math.max(stats.bestScore, summary.score);
  stats.totalKills += Math.max(0, summary.kills);
  stats.totalBossesDefeated += Math.max(0, totalBossesThisRun);
  stats.totalMainBossesDefeated =
    (stats.totalMainBossesDefeated ?? 0) + Math.max(0, summary.bossesDefeated);
  stats.bestCombo = Math.max(stats.bestCombo, summary.maxCombo);
  if (summary.shotsFired > 0) {
    stats.bestAccuracyPct = Math.max(stats.bestAccuracyPct, summary.accuracyPct);
  }
  stats.upgradesByRarity.common += Math.max(0, summary.upgradeRarityCounts.common);
  stats.upgradesByRarity.rare += Math.max(0, summary.upgradeRarityCounts.rare);
  stats.upgradesByRarity.legendary += Math.max(0, summary.upgradeRarityCounts.legendary);
  stats.totalRerollsUsed += Math.max(0, summary.rerollsUsed);
  stats.lastRun = {
    finishedAt: now,
    wave: summary.maxWave,
    score: summary.score,
    kills: summary.kills,
    timeSec: Math.round(Math.max(0, summary.timeSec) * 10) / 10,
    accuracyPct: summary.accuracyPct,
  };

  const newlyUnlocked: AchievementId[] = [];
  const tryUnlock = (id: AchievementId, condition: boolean) => {
    if (!condition) return;
    if (stats.achievements[id] === null) {
      stats.achievements[id] = now;
      newlyUnlocked.push(id);
    }
  };

  tryUnlock('firstMiniBoss', summary.miniBossesDefeated > 0);
  tryUnlock('bossHunter', summary.bossesDefeated > 0);
  tryUnlock('wave10', summary.maxWave >= 10);
  tryUnlock('wave20', summary.maxWave >= 20);
  tryUnlock('maxCombo', summary.maxCombo >= 8);
  tryUnlock('collector', hasCollectorUpgradeSet(summary.upgrades));

  stats.updatedAt = now;
  saveStats(stats);

  // Merge achievements unlocked mid-run (so summary displays all unlocked this run)
  const mergedSet = new Set<AchievementId>(midRunUnlocked);
  for (let i = 0; i < newlyUnlocked.length; i++) {
    mergedSet.add(newlyUnlocked[i]);
  }
  return { stats, newlyUnlocked: Array.from(mergedSet) };
}

export function createZeroKillsByType(): number[] {
  return new Array<number>(ENEMY_TYPE_COUNT).fill(0);
}

export function formatDurationCompact(totalSec: number): string {
  const clamped = Math.max(0, Math.floor(totalSec));
  const hours = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;
  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  if (hours > 0) {
    return `${hours}:${pad(mins)}:${pad(secs)}`;
  }
  return `${pad(mins)}:${pad(secs)}`;
}
