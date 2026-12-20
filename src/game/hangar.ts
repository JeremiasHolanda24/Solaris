import type {
  HangarUnlockToast,
  ShieldColorId,
  ShipId,
  SkinId,
  ThrusterColorId,
} from './types';

// Hangar persistence & defaults (easy to tune)
export const HANGAR_STORAGE_KEY = 'solaris_hangar_v1';
export const HANGAR_SCHEMA_VERSION = 1;
export const DEFAULT_SHIP_ID: ShipId = 'SOLARIS';
export const DEFAULT_SKIN_ID: SkinId = 'coral';
export const DEFAULT_SHIELD_COLOR_ID: ShieldColorId = 'amber';
export const DEFAULT_THRUSTER_COLOR_ID: ThrusterColorId = 'skin';
export const MAX_SKIN_CACHE_PAIRS = 5;

export const SHIP_IDS: readonly ShipId[] = ['SOLARIS', 'VESPA', 'BASTILHA', 'PRISMA'] as const;
export const SKIN_IDS: readonly SkinId[] = ['coral', 'iceBlue', 'jade', 'violet', 'gold'] as const;
export const SHIELD_COLOR_IDS: readonly ShieldColorId[] = [
  'amber',
  'cyan',
  'jade',
  'coral',
  'violet',
  'ivory',
] as const;
export const THRUSTER_COLOR_IDS: readonly ThrusterColorId[] = [
  'skin',
  'amber',
  'cyan',
  'jade',
  'coral',
  'violet',
  'white',
] as const;

export interface ShipStats {
  maxHp: number;
  speedMult: number;
  fireRateMult: number; // applied to fireTimer (lower = faster)
  dashCooldownMult: number; // applied to dashMaxCooldown (lower = faster)
  bulletDamageMult: number;
  bulletCount: number; // base volley count
  spreadAngle: number; // radians between side shots
  pierceBonus: number;
  contactShieldPerWave: number; // absorbs contact damage N times per wave
  sideShotScoreBonus: number; // bonus multiplier on kills from side shots (e.g. 0.1 = +10%)
  grazeOverdriveBonus: number; // extra overdrive % on bullet graze
}

export interface ShipDef {
  id: ShipId;
  spriteUrl?: string; // optional custom sprite per ship (falls back to default player sprite)
  markKind: 'ring' | 'wings' | 'shield' | 'prism';
  markColor: string;
  stats: ShipStats;
  bars: {
    hull: number; // 1..5
    speed: number; // 1..5
    fireRate: number; // 1..5
    dash: number; // 1..5
  };
  unlockWave?: number;
  unlockBosses?: number;
  unlockTotalBosses?: number;
}

export const SHIP_DEFS: Record<ShipId, ShipDef> = {
  SOLARIS: {
    id: 'SOLARIS',
    markKind: 'ring',
    markColor: '#E8B84B',
    stats: {
      maxHp: 4,
      speedMult: 1.0,
      fireRateMult: 1.0,
      dashCooldownMult: 1.0,
      bulletDamageMult: 1.0,
      bulletCount: 1,
      spreadAngle: 0,
      pierceBonus: 0,
      contactShieldPerWave: 0,
      sideShotScoreBonus: 0,
      grazeOverdriveBonus: 0,
    },
    bars: { hull: 3, speed: 3, fireRate: 3, dash: 3 },
  },
  VESPA: {
    id: 'VESPA',
    markKind: 'wings',
    markColor: '#7AE4FF',
    stats: {
      maxHp: 3,
      speedMult: 1.15,
      fireRateMult: 1 / 1.08, // +8% fire rate
      dashCooldownMult: 0.85, // -15% dash cooldown
      bulletDamageMult: 1.0,
      bulletCount: 1,
      spreadAngle: 0,
      pierceBonus: 0,
      contactShieldPerWave: 0,
      sideShotScoreBonus: 0,
      grazeOverdriveBonus: 2, // 'Ferrão': +2% extra Overdrive per graze
    },
    bars: { hull: 2, speed: 5, fireRate: 4, dash: 5 },
    unlockWave: 10,
  },
  BASTILHA: {
    id: 'BASTILHA',
    markKind: 'shield',
    markColor: '#F4EFE6',
    stats: {
      maxHp: 5, // +1 over Solaris
      speedMult: 0.9, // -10% speed
      fireRateMult: 1.0,
      dashCooldownMult: 1.15, // +15% dash cooldown
      bulletDamageMult: 1.0,
      bulletCount: 1,
      spreadAngle: 0,
      pierceBonus: 0,
      contactShieldPerWave: 1, // 'Casco reforçado': absorbs 1 contact hit per wave
      sideShotScoreBonus: 0,
      grazeOverdriveBonus: 0,
    },
    bars: { hull: 5, speed: 2, fireRate: 3, dash: 2 },
    unlockBosses: 1,
  },
  PRISMA: {
    id: 'PRISMA',
    markKind: 'prism',
    markColor: '#E888FF',
    stats: {
      maxHp: 4,
      speedMult: 1.0,
      fireRateMult: 1 / 0.9, // -10% fire rate
      dashCooldownMult: 1.0,
      bulletDamageMult: 0.6, // 3 x 60% damage narrow fan
      bulletCount: 3,
      spreadAngle: 0.135,
      pierceBonus: 0,
      contactShieldPerWave: 0,
      sideShotScoreBonus: 0.1, // 'Facetas': +10% score on side-shot kills
      grazeOverdriveBonus: 0,
    },
    bars: { hull: 3, speed: 3, fireRate: 2, dash: 3 },
    unlockWave: 20,
    unlockTotalBosses: 3,
  },
};

export interface SkinDef {
  id: SkinId;
  swatchHex: string;
  trailColor: string;
  comboGlowColor: string;
  targetHueDeg: number | null; // null = keep original coral sprite
  satScale: number;
  lightShift: number;
}

export const SKIN_DEFS: Record<SkinId, SkinDef> = {
  coral: {
    id: 'coral',
    swatchHex: '#E86F5A',
    trailColor: '#E8B84B',
    comboGlowColor: '#FF7B66',
    targetHueDeg: null,
    satScale: 1,
    lightShift: 0,
  },
  iceBlue: {
    id: 'iceBlue',
    swatchHex: '#63D2FF',
    trailColor: '#7AE4FF',
    comboGlowColor: '#9CEBFF',
    targetHueDeg: 198,
    satScale: 1.08,
    lightShift: 0.04,
  },
  jade: {
    id: 'jade',
    swatchHex: '#3EC190',
    trailColor: '#52E0A8',
    comboGlowColor: '#7AEAC0',
    targetHueDeg: 156,
    satScale: 1.05,
    lightShift: 0.02,
  },
  violet: {
    id: 'violet',
    swatchHex: '#B684FF',
    trailColor: '#C89EFF',
    comboGlowColor: '#E2C4FF',
    targetHueDeg: 274,
    satScale: 1.08,
    lightShift: 0.04,
  },
  gold: {
    id: 'gold',
    swatchHex: '#E8B84B',
    trailColor: '#FFD56B',
    comboGlowColor: '#FFE599',
    targetHueDeg: 43,
    satScale: 1.15,
    lightShift: 0.06,
  },
};

export interface ShieldColorDef {
  id: ShieldColorId;
  fill: string;
  stroke: string;
  swatchHex: string;
  badgeColor: string;
}

export const SHIELD_COLOR_DEFS: Record<ShieldColorId, ShieldColorDef> = {
  amber: {
    id: 'amber',
    fill: '#E8B84B',
    stroke: '#F4EFE6',
    swatchHex: '#E8B84B',
    badgeColor: '#7AE4FF',
  },
  cyan: {
    id: 'cyan',
    fill: '#5CE1FF',
    stroke: '#E0F8FF',
    swatchHex: '#5CE1FF',
    badgeColor: '#5CE1FF',
  },
  jade: {
    id: 'jade',
    fill: '#3EC190',
    stroke: '#D2F8E8',
    swatchHex: '#3EC190',
    badgeColor: '#52E0A8',
  },
  coral: {
    id: 'coral',
    fill: '#E86F5A',
    stroke: '#FFDCD4',
    swatchHex: '#E86F5A',
    badgeColor: '#FF947D',
  },
  violet: {
    id: 'violet',
    fill: '#B684FF',
    stroke: '#EDE0FF',
    swatchHex: '#B684FF',
    badgeColor: '#C89EFF',
  },
  ivory: {
    id: 'ivory',
    fill: '#F4EFE6',
    stroke: '#FFFFFF',
    swatchHex: '#F4EFE6',
    badgeColor: '#E8B84B',
  },
};

export interface ThrusterColorDef {
  id: ThrusterColorId;
  swatchHex: string;
  coreColor: string | null; // null = follow active skin trailColor
  glowColor: string | null; // null = follow active skin comboGlowColor
}

export const THRUSTER_COLOR_DEFS: Record<ThrusterColorId, ThrusterColorDef> = {
  skin: {
    id: 'skin',
    swatchHex: 'linear-gradient(135deg, #E86F5A 0%, #63D2FF 50%, #E8B84B 100%)',
    coreColor: null,
    glowColor: null,
  },
  amber: {
    id: 'amber',
    swatchHex: '#E8B84B',
    coreColor: '#E8B84B',
    glowColor: '#FFD56B',
  },
  cyan: {
    id: 'cyan',
    swatchHex: '#5CE1FF',
    coreColor: '#5CE1FF',
    glowColor: '#A8F0FF',
  },
  jade: {
    id: 'jade',
    swatchHex: '#3EC190',
    coreColor: '#3EC190',
    glowColor: '#7AEAC0',
  },
  coral: {
    id: 'coral',
    swatchHex: '#E86F5A',
    coreColor: '#E86F5A',
    glowColor: '#FF9E8A',
  },
  violet: {
    id: 'violet',
    swatchHex: '#B684FF',
    coreColor: '#B684FF',
    glowColor: '#E2C4FF',
  },
  white: {
    id: 'white',
    swatchHex: '#E8F0FF',
    coreColor: '#DCE8FF',
    glowColor: '#FFFFFF',
  },
};

export interface HangarData {
  v: 1;
  selectedShip: ShipId;
  selectedSkin: SkinId;
  shieldColor: ShieldColorId;
  thrusterColor: ThrusterColorId;
  unlockedShips: ShipId[];
  unlockedSkins: SkinId[];
  bestWaveByShip: Partial<Record<ShipId, number>>;
}

export function isValidShipId(value: unknown): value is ShipId {
  return value === 'SOLARIS' || value === 'VESPA' || value === 'BASTILHA' || value === 'PRISMA';
}

export function isValidSkinId(value: unknown): value is SkinId {
  return (
    value === 'coral' ||
    value === 'iceBlue' ||
    value === 'jade' ||
    value === 'violet' ||
    value === 'gold'
  );
}

export function isValidShieldColorId(value: unknown): value is ShieldColorId {
  return (
    value === 'amber' ||
    value === 'cyan' ||
    value === 'jade' ||
    value === 'coral' ||
    value === 'violet' ||
    value === 'ivory'
  );
}

export function isValidThrusterColorId(value: unknown): value is ThrusterColorId {
  return (
    value === 'skin' ||
    value === 'amber' ||
    value === 'cyan' ||
    value === 'jade' ||
    value === 'coral' ||
    value === 'violet' ||
    value === 'white'
  );
}

export function createDefaultHangarData(): HangarData {
  return {
    v: HANGAR_SCHEMA_VERSION,
    selectedShip: DEFAULT_SHIP_ID,
    selectedSkin: DEFAULT_SKIN_ID,
    shieldColor: DEFAULT_SHIELD_COLOR_ID,
    thrusterColor: DEFAULT_THRUSTER_COLOR_ID,
    unlockedShips: [DEFAULT_SHIP_ID],
    unlockedSkins: [DEFAULT_SKIN_ID],
    bestWaveByShip: {},
  };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function validateHangarData(raw: unknown): HangarData {
  const fallback = createDefaultHangarData();
  if (!isPlainObject(raw)) return fallback;
  if (raw.v !== HANGAR_SCHEMA_VERSION) return fallback;

  const unlockedShipsSet = new Set<ShipId>([DEFAULT_SHIP_ID]);
  if (Array.isArray(raw.unlockedShips)) {
    for (let i = 0; i < raw.unlockedShips.length; i++) {
      const id = raw.unlockedShips[i];
      if (isValidShipId(id)) unlockedShipsSet.add(id);
    }
  }

  const unlockedSkinsSet = new Set<SkinId>([DEFAULT_SKIN_ID]);
  if (Array.isArray(raw.unlockedSkins)) {
    for (let i = 0; i < raw.unlockedSkins.length; i++) {
      const id = raw.unlockedSkins[i];
      if (isValidSkinId(id)) unlockedSkinsSet.add(id);
    }
  }

  const selectedShip: ShipId =
    isValidShipId(raw.selectedShip) && unlockedShipsSet.has(raw.selectedShip)
      ? raw.selectedShip
      : DEFAULT_SHIP_ID;

  const selectedSkin: SkinId =
    isValidSkinId(raw.selectedSkin) && unlockedSkinsSet.has(raw.selectedSkin)
      ? raw.selectedSkin
      : DEFAULT_SKIN_ID;

  const bestWaveByShip: Partial<Record<ShipId, number>> = {};
  if (isPlainObject(raw.bestWaveByShip)) {
    for (let i = 0; i < SHIP_IDS.length; i++) {
      const id = SHIP_IDS[i];
      const w = raw.bestWaveByShip[id];
      if (typeof w === 'number' && Number.isFinite(w) && w >= 1 && w <= 9999) {
        bestWaveByShip[id] = Math.floor(w);
      }
    }
  }

  const shieldColor: ShieldColorId = isValidShieldColorId(raw.shieldColor)
    ? raw.shieldColor
    : DEFAULT_SHIELD_COLOR_ID;

  const thrusterColor: ThrusterColorId = isValidThrusterColorId(raw.thrusterColor)
    ? raw.thrusterColor
    : DEFAULT_THRUSTER_COLOR_ID;

  return {
    v: HANGAR_SCHEMA_VERSION,
    selectedShip,
    selectedSkin,
    shieldColor,
    thrusterColor,
    unlockedShips: Array.from(unlockedShipsSet),
    unlockedSkins: Array.from(unlockedSkinsSet),
    bestWaveByShip,
  };
}

export function loadHangarData(): HangarData {
  try {
    const text = localStorage.getItem(HANGAR_STORAGE_KEY);
    if (!text) return createDefaultHangarData();
    const parsed: unknown = JSON.parse(text);
    const clean = validateHangarData(parsed);
    return clean;
  } catch {
    try {
      localStorage.removeItem(HANGAR_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    return createDefaultHangarData();
  }
}

export function saveHangarData(data: HangarData): boolean {
  try {
    const clean = validateHangarData(data);
    localStorage.setItem(HANGAR_STORAGE_KEY, JSON.stringify(clean));
    return true;
  } catch {
    return false;
  }
}

export interface HangarUnlockContext {
  shipId: ShipId;
  maxWave: number;
  runMainBossesDefeated: number;
  runMiniBossesDefeated: number;
  totalBossesDefeated: number;
  totalAnyBossesDefeated: number;
  miniBossNoDamage: boolean;
  maxComboHitsInRun: number;
}

export function evaluateHangarUnlocks(
  current: HangarData,
  ctx: HangarUnlockContext
): { next: HangarData; newlyUnlocked: HangarUnlockToast[]; changed: boolean } {
  const ships = new Set<ShipId>(current.unlockedShips);
  ships.add(DEFAULT_SHIP_ID);
  const skins = new Set<SkinId>(current.unlockedSkins);
  skins.add(DEFAULT_SKIN_ID);
  const newlyUnlocked: HangarUnlockToast[] = [];
  let changed = false;

  const unlockShip = (id: ShipId): void => {
    if (!ships.has(id)) {
      ships.add(id);
      newlyUnlocked.push({ kind: 'ship', id });
      changed = true;
    }
  };
  const unlockSkin = (id: SkinId): void => {
    if (!skins.has(id)) {
      skins.add(id);
      newlyUnlocked.push({ kind: 'skin', id });
      changed = true;
    }
  };

  // Ships
  if (ctx.maxWave >= 10) unlockShip('VESPA');
  if (ctx.runMainBossesDefeated >= 1 || ctx.totalBossesDefeated >= 1) unlockShip('BASTILHA');
  if (ctx.maxWave >= 20 || ctx.totalAnyBossesDefeated >= 3) unlockShip('PRISMA');

  // Skins
  if (ctx.maxWave >= 5) unlockSkin('iceBlue');
  if (ctx.miniBossNoDamage) unlockSkin('jade');
  if (ctx.runMainBossesDefeated >= 2 || ctx.totalBossesDefeated >= 2) unlockSkin('violet');
  if (ctx.maxWave >= 30 || ctx.maxComboHitsInRun >= 5) unlockSkin('gold');

  // Best wave per ship
  const bestWaveByShip: Partial<Record<ShipId, number>> = { ...current.bestWaveByShip };
  if (ctx.maxWave >= 1) {
    const prevBest = bestWaveByShip[ctx.shipId] ?? 0;
    if (ctx.maxWave > prevBest) {
      bestWaveByShip[ctx.shipId] = Math.floor(ctx.maxWave);
      changed = true;
    }
  }

  if (!changed) {
    return { next: current, newlyUnlocked, changed: false };
  }

  return {
    next: {
      v: HANGAR_SCHEMA_VERSION,
      selectedShip: current.selectedShip,
      selectedSkin: current.selectedSkin,
      shieldColor: current.shieldColor,
      thrusterColor: current.thrusterColor,
      unlockedShips: Array.from(ships),
      unlockedSkins: Array.from(skins),
      bestWaveByShip,
    },
    newlyUnlocked,
    changed: true,
  };
}

// Compute balanced Prisma bullet count & per-bullet damage so multiShot upgrades never double total damage
export function computePrismaVolley(
  multiLvl: number,
  isOverdrive: boolean,
  baseDamage: number
): { count: number; damagePerBullet: number; spreadStep: number } {
  if (isOverdrive) {
    const count = multiLvl >= 2 ? 7 : multiLvl === 1 ? 6 : 5;
    const totalMult = multiLvl >= 2 ? 2.8 : multiLvl === 1 ? 2.55 : 2.25;
    return {
      count,
      damagePerBullet: (baseDamage * totalMult) / count,
      spreadStep: 0.085,
    };
  }
  if (multiLvl >= 2) {
    return { count: 5, damagePerBullet: baseDamage * 0.44, spreadStep: 0.095 }; // 2.20 total
  }
  if (multiLvl === 1) {
    return { count: 4, damagePerBullet: baseDamage * 0.5, spreadStep: 0.11 }; // 2.00 total
  }
  return { count: 3, damagePerBullet: baseDamage * 0.6, spreadStep: 0.135 }; // 1.80 total
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) * 0.5;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) {
    h = (gn - bn) / d + (gn < bn ? 6 : 0);
  } else if (max === gn) {
    h = (bn - rn) / d + 2;
  } else {
    h = (rn - gn) / d + 4;
  }
  return [h * 60, s, l];
}

function hueToRgb(p: number, q: number, t: number): number {
  let tt = t;
  if (tt < 0) tt += 1;
  if (tt > 1) tt -= 1;
  if (tt < 1 / 6) return p + (q - p) * 6 * tt;
  if (tt < 1 / 2) return q;
  if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
  return p;
}

function hslToRgb(hDeg: number, s: number, l: number): [number, number, number] {
  if (s === 0) {
    const v = Math.round(l * 255);
    return [v, v, v];
  }
  const h = ((hDeg % 360) + 360) % 360 / 360;
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [
    Math.round(hueToRgb(p, q, h + 1 / 3) * 255),
    Math.round(hueToRgb(p, q, h) * 255),
    Math.round(hueToRgb(p, q, h - 1 / 3) * 255),
  ];
}

function drawShipMarkOnCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  ship: ShipDef
): void {
  const cx = w * 0.5;
  const cy = h * 0.5;
  const s = Math.min(w, h);
  ctx.save();
  ctx.strokeStyle = ship.markColor;
  ctx.fillStyle = ship.markColor;
  ctx.lineWidth = Math.max(2, s * 0.02);

  if (ship.markKind === 'wings') {
    // Sleek angled chevron winglets for Vespa
    ctx.beginPath();
    ctx.moveTo(cx - s * 0.34, cy + s * 0.04);
    ctx.lineTo(cx - s * 0.43, cy + s * 0.24);
    ctx.moveTo(cx + s * 0.34, cy + s * 0.04);
    ctx.lineTo(cx + s * 0.43, cy + s * 0.24);
    ctx.stroke();
  } else if (ship.markKind === 'shield') {
    // Heavy arc armor brackets for Bastilha
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.42, -Math.PI * 0.82, -Math.PI * 0.18);
    ctx.stroke();
    ctx.lineWidth = Math.max(2.5, s * 0.024);
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.42, Math.PI * 0.18, Math.PI * 0.82);
    ctx.stroke();
  } else if (ship.markKind === 'prism') {
    // Faceted crystal diamond accents for Prisma
    ctx.globalAlpha = 0.9;
    const d = s * 0.065;
    const ox = s * 0.36;
    const oy = s * 0.02;
    for (const sign of [-1, 1] as const) {
      const px = cx + ox * sign;
      ctx.beginPath();
      ctx.moveTo(px, cy + oy - d);
      ctx.lineTo(px + d * 0.7, cy + oy);
      ctx.lineTo(px, cy + oy + d);
      ctx.lineTo(px - d * 0.7, cy + oy);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

export interface SpritePairCanvas {
  normal: HTMLCanvasElement;
  flash: HTMLCanvasElement;
}

// Offscreen recolor cache builder: ONLY shifts coral/red pixels, preserves ivory/white, brass & dark outlines.
export function buildShipSkinSpritePair(
  baseNormal: HTMLCanvasElement,
  skin: SkinDef,
  ship: ShipDef
): SpritePairCanvas | null {
  const w = baseNormal.width;
  const h = baseNormal.height;
  if (w <= 0 || h <= 0) return null;

  const normal = document.createElement('canvas');
  normal.width = w;
  normal.height = h;
  const nctx = normal.getContext('2d');
  if (!nctx) return null;

  nctx.drawImage(baseNormal, 0, 0);

  if (skin.targetHueDeg !== null) {
    const imgData = nctx.getImageData(0, 0, w, h);
    const data = imgData.data;
    const targetHue = skin.targetHueDeg;
    const satScale = skin.satScale;
    const lightShift = skin.lightShift;

    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3];
      if (a < 16) continue;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const [hue, sat, lum] = rgbToHsl(r, g, b);
      // Target ONLY coral/red accent pixels; preserve white/ivory, brass (36..58 deg), and dark outlines
      const isCoralOrRed = (hue <= 28 || hue >= 330) && sat >= 0.24 && lum >= 0.14 && lum <= 0.88;
      if (!isCoralOrRed) continue;
      const nextSat = Math.min(1, sat * satScale);
      const nextLum = Math.max(0.08, Math.min(0.92, lum + lightShift));
      const [nr, ng, nb] = hslToRgb(targetHue, nextSat, nextLum);
      data[i] = nr;
      data[i + 1] = ng;
      data[i + 2] = nb;
    }
    nctx.putImageData(imgData, 0, 0);
  }

  if (ship.markKind !== 'ring') {
    drawShipMarkOnCanvas(nctx, w, h, ship);
  }

  // Build crisp white flash silhouette once
  const flash = document.createElement('canvas');
  flash.width = w;
  flash.height = h;
  const fctx = flash.getContext('2d');
  if (!fctx) return null;
  fctx.drawImage(normal, 0, 0);
  fctx.globalCompositeOperation = 'source-in';
  fctx.fillStyle = '#F4EFE6';
  fctx.fillRect(0, 0, w, h);
  fctx.globalCompositeOperation = 'source-over';

  return { normal, flash };
}
