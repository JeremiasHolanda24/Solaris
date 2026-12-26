export type GameMode = 'standard' | 'bossRush' | 'daily';

export type ModifierId = 'fragileHull' | 'fastWaves' | 'sparkRain';

export interface ModifierDef {
  id: ModifierId;
  scoreBonusPct: number;
}

export const MODIFIER_DEFS: readonly ModifierDef[] = [
  { id: 'fragileHull', scoreBonusPct: 35 },
  { id: 'fastWaves', scoreBonusPct: 25 },
  { id: 'sparkRain', scoreBonusPct: 15 },
] as const;

export const DAILY_BEST_STORAGE_KEY = 'solaris_daily_best_v1';

export interface DailyBestRecord {
  dateKey: string;
  score: number;
  wave: number;
}

export function getDailyDateKey(date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDailySeed(date = new Date()): number {
  const y = date.getUTCFullYear();
  const m = date.getUTCMonth() + 1;
  const d = date.getUTCDate();
  return (y * 10000 + m * 100 + d) >>> 0;
}

/** Deterministic fast PRNG (Mulberry32) used for Daily Challenge seeds. */
export function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function computeScoreMultiplier(modifiers: readonly ModifierId[]): number {
  let bonus = 0;
  for (let i = 0; i < modifiers.length; i++) {
    const def = MODIFIER_DEFS.find((d) => d.id === modifiers[i]);
    if (def) bonus += def.scoreBonusPct;
  }
  return 1 + bonus / 100;
}

export function loadDailyBest(date = new Date()): DailyBestRecord | null {
  const today = getDailyDateKey(date);
  try {
    const raw = localStorage.getItem(DAILY_BEST_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<DailyBestRecord>;
    if (parsed.dateKey !== today) return null;
    return {
      dateKey: today,
      score: typeof parsed.score === 'number' && Number.isFinite(parsed.score) ? Math.max(0, Math.floor(parsed.score)) : 0,
      wave: typeof parsed.wave === 'number' && Number.isFinite(parsed.wave) ? Math.max(0, Math.floor(parsed.wave)) : 0,
    };
  } catch {
    return null;
  }
}

export function recordDailyBest(score: number, wave: number, date = new Date()): DailyBestRecord {
  const today = getDailyDateKey(date);
  const existing = loadDailyBest(date);
  const next: DailyBestRecord = {
    dateKey: today,
    score: Math.max(existing?.score ?? 0, Math.max(0, Math.floor(score))),
    wave: Math.max(existing?.wave ?? 0, Math.max(0, Math.floor(wave))),
  };
  try {
    localStorage.setItem(DAILY_BEST_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}
