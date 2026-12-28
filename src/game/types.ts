import type { AbilityKind } from './abilities';
import type { Lang } from '../i18n';
import type { RiskId } from './risks';

export type GameState =
  | 'TITLE_MENU'
  | 'INTRO_CUTSCENE'
  | 'COUNTDOWN'
  | 'PLAYING'
  | 'PAUSED'
  | 'UPGRADE'
  | 'GAME_OVER';

export type EnemyType =
  | 'SCOUT'
  | 'STRIKER'
  | 'BASTION'
  | 'SPLITTER'
  | 'MINI_SCOUT'
  | 'WRAITH'
  | 'LANCER'
  | 'AEGIS'
  | 'PRISM'
  | 'MINI_BOSS'
  | 'BOSS';

export const ENEMY_TYPE_LIST: readonly EnemyType[] = [
  'SCOUT',
  'STRIKER',
  'BASTION',
  'SPLITTER',
  'MINI_SCOUT',
  'WRAITH',
  'LANCER',
  'AEGIS',
  'PRISM',
  'MINI_BOSS',
  'BOSS',
] as const;

export const ENEMY_TYPE_INDEX: Record<EnemyType, number> = {
  SCOUT: 0,
  STRIKER: 1,
  BASTION: 2,
  SPLITTER: 3,
  MINI_SCOUT: 4,
  WRAITH: 5,
  LANCER: 6,
  AEGIS: 7,
  PRISM: 8,
  MINI_BOSS: 9,
  BOSS: 10,
};

export const ENEMY_TYPE_COUNT = ENEMY_TYPE_LIST.length;

export type AchievementId =
  | 'firstMiniBoss'
  | 'bossHunter'
  | 'untouchable'
  | 'wave10'
  | 'wave20'
  | 'maxCombo'
  | 'collector'
  | 'survivor'
  | 'legendaryLuck'
  | 'strategist';

export interface UpgradeRarityCounts {
  common: number;
  rare: number;
  legendary: number;
}

export type ShipId = 'SOLARIS' | 'VESPA' | 'BASTILHA' | 'PRISMA';
export type SkinId = 'coral' | 'iceBlue' | 'jade' | 'violet' | 'gold';
export type ShieldColorId = 'amber' | 'cyan' | 'jade' | 'coral' | 'violet' | 'ivory';
export type ThrusterColorId = 'skin' | 'amber' | 'cyan' | 'jade' | 'coral' | 'violet' | 'white';

export interface HangarUnlockToast {
  kind: 'ship' | 'skin';
  id: ShipId | SkinId;
}

export interface RunSummaryData {
  wave: number;
  maxWave: number;
  score: number;
  highScore: number;
  newRecord: boolean;
  timeSec: number;
  kills: number;
  killsByType: number[];
  miniBossesDefeated: number;
  bossesDefeated: number;
  maxCombo: number;
  damageTaken: number;
  sparksCollected: number;
  dashesUsed: number;
  grazes: number;
  shotsFired: number;
  shotsHit: number;
  accuracyPct: number;
  upgrades: Record<string, number>;
  upgradeRarityCounts: UpgradeRarityCounts;
  rerollsUsed: number;
  shipId: ShipId;
  unlockedHangarItems: HangarUnlockToast[];
  causeEnemyType: EnemyType | null;
  unlockedAchievements: AchievementId[];
  finishedAt: number;
}

export type BossKind =
  | 'SENTINEL'
  | 'REAPER'
  | 'PRISM_MOTHER'
  | 'DREADNOUGHT'
  | 'HYDRA'
  | 'ECLIPSE';

export function isMainBossKind(kind: BossKind | null | undefined): boolean {
  return kind === 'DREADNOUGHT' || kind === 'HYDRA' || kind === 'ECLIPSE';
}

export function getBossKindForWave(waveNum: number): BossKind {
  const bossTier = Math.max(1, Math.floor(waveNum / 5));
  if (bossTier % 2 === 1) {
    const miniIdx = Math.floor((bossTier - 1) / 2) % 3;
    return miniIdx === 0 ? 'SENTINEL' : miniIdx === 1 ? 'REAPER' : 'PRISM_MOTHER';
  }
  const mainIdx = (Math.floor(waveNum / 10) - 1) % 3;
  return mainIdx === 0 ? 'DREADNOUGHT' : mainIdx === 1 ? 'HYDRA' : 'ECLIPSE';
}

export type ParticleKind = 'spark' | 'shard' | 'smoke' | 'star' | 'arc';

export type UpgradeTier = 'common' | 'superior';
export type UpgradeRarity = 'common' | 'rare' | 'legendary';

export interface UpgradeChoice {
  id: UpgradeId;
  rarity: UpgradeRarity;
}

export type UpgradeId =
  | 'fireRate'
  | 'damage'
  | 'hull1'
  | 'dashCooldown'
  | 'moveSpeed'
  | 'overdriveCharge'
  | 'sentinelBastion'
  | 'reaperCore'
  | 'prismLens'
  | 'multiShot'
  | 'piercing'
  | 'hull2'
  | 'overdrivePlus'
  | 'dashTrail'
  | 'emergencyRepair'
  | 'sparkMagnet'
  | 'dreadnoughtSalvo'
  | 'hydraFangs'
  | 'eclipseSingularity';

export interface UpgradeDef {
  id: UpgradeId;
  tier: UpgradeTier;
  maxLevel: number;
  isRepair?: boolean;
  exclusiveBoss?: BossKind;
}

export const UPGRADE_CATALOG: readonly UpgradeDef[] = [
  // Common upgrades (Mini Boss)
  { id: 'fireRate', tier: 'common', maxLevel: 4 },
  { id: 'damage', tier: 'common', maxLevel: 3 },
  { id: 'hull1', tier: 'common', maxLevel: 4, isRepair: true },
  { id: 'dashCooldown', tier: 'common', maxLevel: 3 },
  { id: 'moveSpeed', tier: 'common', maxLevel: 3 },
  { id: 'overdriveCharge', tier: 'common', maxLevel: 3 },
  // Exclusive Mini Boss rewards (max 1 per run, unlocked after defeating that boss)
  { id: 'sentinelBastion', tier: 'common', maxLevel: 1, isRepair: true, exclusiveBoss: 'SENTINEL' },
  { id: 'reaperCore', tier: 'common', maxLevel: 1, exclusiveBoss: 'REAPER' },
  { id: 'prismLens', tier: 'common', maxLevel: 1, exclusiveBoss: 'PRISM_MOTHER' },
  // Superior upgrades (Boss)
  { id: 'multiShot', tier: 'superior', maxLevel: 2 },
  { id: 'piercing', tier: 'superior', maxLevel: 2 },
  { id: 'hull2', tier: 'superior', maxLevel: 5, isRepair: true },
  { id: 'overdrivePlus', tier: 'superior', maxLevel: 2 },
  { id: 'dashTrail', tier: 'superior', maxLevel: 2 },
  { id: 'emergencyRepair', tier: 'superior', maxLevel: 1, isRepair: true },
  { id: 'sparkMagnet', tier: 'superior', maxLevel: 2 },
  // Exclusive Boss rewards (max 1 per run, unlocked after defeating that boss)
  { id: 'dreadnoughtSalvo', tier: 'superior', maxLevel: 1, exclusiveBoss: 'DREADNOUGHT' },
  { id: 'hydraFangs', tier: 'superior', maxLevel: 1, exclusiveBoss: 'HYDRA' },
  { id: 'eclipseSingularity', tier: 'superior', maxLevel: 1, exclusiveBoss: 'ECLIPSE' },
] as const;

export const UPGRADE_DEFS_BY_ID: Record<UpgradeId, UpgradeDef> = {
  fireRate: UPGRADE_CATALOG[0],
  damage: UPGRADE_CATALOG[1],
  hull1: UPGRADE_CATALOG[2],
  dashCooldown: UPGRADE_CATALOG[3],
  moveSpeed: UPGRADE_CATALOG[4],
  overdriveCharge: UPGRADE_CATALOG[5],
  sentinelBastion: UPGRADE_CATALOG[6],
  reaperCore: UPGRADE_CATALOG[7],
  prismLens: UPGRADE_CATALOG[8],
  multiShot: UPGRADE_CATALOG[9],
  piercing: UPGRADE_CATALOG[10],
  hull2: UPGRADE_CATALOG[11],
  overdrivePlus: UPGRADE_CATALOG[12],
  dashTrail: UPGRADE_CATALOG[13],
  emergencyRepair: UPGRADE_CATALOG[14],
  sparkMagnet: UPGRADE_CATALOG[15],
  dreadnoughtSalvo: UPGRADE_CATALOG[16],
  hydraFangs: UPGRADE_CATALOG[17],
  eclipseSingularity: UPGRADE_CATALOG[18],
};

export interface HudSnapshot {
  state: GameState;
  score: number;
  highScore: number;
  combo: number;
  comboTimerRatio: number; // 0..1
  wave: number;
  hp: number;
  maxHp: number;
  overdriveRatio: number; // 0..1
  overdriveActive: boolean;
  dashReadyRatio: number; // 0..1
  abilityReadyRatio: number; // 0..1 (recarga da habilidade ativa da nave)
  abilityActive: boolean; // efeito com duração em andamento
  abilityKind: AbilityKind;
  kills: number;
  maxCombo: number;
  waveBanner: string | null;
  newRecord: boolean;
  damageFlashRatio: number; // 0..1
  damagePulseId: number;
  repairAnimRatio: number; // 0..1
  repairPulseId: number;
  hullHealProgress: number; // 0..1
  isBoss: boolean;
  bossKind: BossKind | null;
  bossHpRatio: number; // 0..1 quantized in 0.02 steps
  bossPhase: number; // 1..3
  upgradeTier: UpgradeTier | null;
  upgradeChoices: readonly UpgradeChoice[];
  upgradeRerolls: number;
  upgradeRerollSeq: number;
  riskOffer: RiskId | null; // contrato de risco oferecido nesta tela de upgrade
  risks: readonly RiskId[]; // contratos ativos na partida
  upgrades: Readonly<Record<string, number>>;
  upgradesVersion: number;
  shipId: ShipId;
  bastilhaShieldActive: boolean;
  countdown: number; // integer 5..0
  tutorialStep: 0 | 1 | 2 | 3; // 0 = inactive, 1 = move, 2 = shoot target, 3 = dash
  tutorialProgress: number; // 0..1 quantized
}

/** Modificador de inimigo elite: Blindado (mais vida), Instável (explode ao morrer) ou Veloz. */
export type EliteMod = 'ARMORED' | 'VOLATILE' | 'SWIFT';

export interface Enemy {
  id: number;
  /** Estado do gerador aleatório próprio do inimigo (usado só no Desafio Diário). */
  rngState: number;
  /** Elite (ondas avançadas): bônus de pontos em troca de um perigo extra. */
  elite?: EliteMod;
  type: EnemyType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  radius: number;
  hp: number;
  maxHp: number;
  hitFlash: number;
  aiState: 'APPROACH' | 'WINDUP' | 'ACTION' | 'COOLDOWN';
  aiTimer: number;
  targetAngle: number;
  spin: number;
  phase?: number;
  lastPhaseFx?: number;
  phaseSparkTimer?: number;
  bossKind?: BossKind;
  patternIndex?: number;
  dashHitCooldown?: number;
  bossContactCooldown?: number;
  bossSubStep?: number;
  bossTimer?: number;
  bossAngle2?: number;
}

export interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  fromPlayer: boolean;
  life: number;
  color: string;
  pierceLeft: number;
  lastHitEnemyId: number;
  prevHitEnemyId: number;
  sourceType?: EnemyType;
  isSideShot?: boolean;
  grazed?: boolean;
}

export interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  value: number;
  kind: 'overdrive' | 'repair';
}

export interface Particle {
  active: boolean;
  kind: ParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  growth: number;
  angle: number;
  vAngle: number;
  life: number;
  maxLife: number;
  color: string;
  drag: number;
}

export interface Shockwave {
  active: boolean;
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
  lineWidth: number;
  astrolabe: boolean;
  rotation: number;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface Star {
  x: number;
  y: number;
  size: number;
  depth: number;
  alpha: number;
  twinklePhase: number;
}

export interface TouchPoint {
  x: number;
  y: number;
}

export interface MobileControlSettings {
  movePos: TouchPoint;
  aimPos: TouchPoint;
  dashPos: TouchPoint;
  abilityPos: TouchPoint;
  stickScale: number; // 0.65..1.45
  dashScale: number; // 0.75..1.45
  fixedSticks: boolean;
  opacity: number; // 0.35..1.0
}

export const DEFAULT_MOBILE_CONTROL_SETTINGS: MobileControlSettings = {
  movePos: { x: 0.16, y: 0.72 },
  aimPos: { x: 0.76, y: 0.72 },
  dashPos: { x: 0.91, y: 0.82 },
  abilityPos: { x: 0.91, y: 0.58 },
  stickScale: 1,
  dashScale: 1,
  fixedSticks: false,
  opacity: 0.88,
};

export interface KeyBindingSlot {
  primary: string;
  secondary: string;
}

export type KeyboardAction =
  | 'moveUp'
  | 'moveDown'
  | 'moveLeft'
  | 'moveRight'
  | 'shoot'
  | 'dash'
  | 'ability'
  | 'pause'
  | 'mute';

export interface KeyboardControlSettings {
  moveUp: KeyBindingSlot;
  moveDown: KeyBindingSlot;
  moveLeft: KeyBindingSlot;
  moveRight: KeyBindingSlot;
  shoot: KeyBindingSlot;
  dash: KeyBindingSlot;
  ability: KeyBindingSlot;
  pause: KeyBindingSlot;
  mute: KeyBindingSlot;
}

export const DEFAULT_KEYBOARD_CONTROL_SETTINGS: KeyboardControlSettings = {
  moveUp: { primary: 'KeyW', secondary: 'ArrowUp' },
  moveDown: { primary: 'KeyS', secondary: 'ArrowDown' },
  moveLeft: { primary: 'KeyA', secondary: 'ArrowLeft' },
  moveRight: { primary: 'KeyD', secondary: 'ArrowRight' },
  shoot: { primary: 'Space', secondary: 'Mouse0' },
  dash: { primary: 'ShiftLeft', secondary: 'Mouse2' },
  ability: { primary: 'KeyE', secondary: '' },
  pause: { primary: 'KeyP', secondary: 'Escape' },
  mute: { primary: 'KeyM', secondary: '' },
};

export type GraphicsQuality = 'auto' | 'high' | 'medium' | 'low';
export type EffectiveQuality = 'high' | 'medium' | 'low';
export type FpsLimit = 0 | 60 | 30;
export type HudMode = 'full' | 'compact' | 'minimal';

export interface GraphicsSettings {
  quality: GraphicsQuality;
  fpsLimit: FpsLimit;
  showFps: boolean;
}

export interface FpsSample {
  fps: number;
  frameMs: number;
  peakFrameMs: number;
  peakCause: string | null;
  updateMs: number;
  renderMs: number;
  effectiveQuality: EffectiveQuality;
}

export const DEFAULT_GRAPHICS_SETTINGS: GraphicsSettings = {
  quality: 'auto',
  fpsLimit: 0,
  showFps: false,
};

export interface GameplaySettings {
  screenShake: number;
  hudScale: number;
  hudOpacity: number;
  hudMode: HudMode;
  hudMargin: number;
  offscreenIndicators: boolean;
  cockpitDamageFx: boolean;
  reducedFlashes: boolean;
  highContrastCombat: boolean;
  hapticsEnabled: boolean;
  visualCaptions: boolean;
  mobileControls: MobileControlSettings;
  keyboardControls: KeyboardControlSettings;
  graphics: GraphicsSettings;
}

export const DEFAULT_GAMEPLAY_SETTINGS: GameplaySettings = {
  screenShake: 1,
  hudScale: 1,
  hudOpacity: 1,
  hudMode: 'full',
  hudMargin: 0,
  offscreenIndicators: true,
  cockpitDamageFx: true,
  reducedFlashes: false,
  highContrastCombat: false,
  hapticsEnabled: true,
  visualCaptions: true,
  mobileControls: {
    movePos: { ...DEFAULT_MOBILE_CONTROL_SETTINGS.movePos },
    aimPos: { ...DEFAULT_MOBILE_CONTROL_SETTINGS.aimPos },
    dashPos: { ...DEFAULT_MOBILE_CONTROL_SETTINGS.dashPos },
    abilityPos: { ...DEFAULT_MOBILE_CONTROL_SETTINGS.abilityPos },
    stickScale: DEFAULT_MOBILE_CONTROL_SETTINGS.stickScale,
    dashScale: DEFAULT_MOBILE_CONTROL_SETTINGS.dashScale,
    fixedSticks: DEFAULT_MOBILE_CONTROL_SETTINGS.fixedSticks,
    opacity: DEFAULT_MOBILE_CONTROL_SETTINGS.opacity,
  },
  keyboardControls: {
    moveUp: { ...DEFAULT_KEYBOARD_CONTROL_SETTINGS.moveUp },
    moveDown: { ...DEFAULT_KEYBOARD_CONTROL_SETTINGS.moveDown },
    moveLeft: { ...DEFAULT_KEYBOARD_CONTROL_SETTINGS.moveLeft },
    moveRight: { ...DEFAULT_KEYBOARD_CONTROL_SETTINGS.moveRight },
    shoot: { ...DEFAULT_KEYBOARD_CONTROL_SETTINGS.shoot },
    dash: { ...DEFAULT_KEYBOARD_CONTROL_SETTINGS.dash },
    ability: { ...DEFAULT_KEYBOARD_CONTROL_SETTINGS.ability },
    pause: { ...DEFAULT_KEYBOARD_CONTROL_SETTINGS.pause },
    mute: { ...DEFAULT_KEYBOARD_CONTROL_SETTINGS.mute },
  },
  graphics: { ...DEFAULT_GRAPHICS_SETTINGS },
};

export function formatKeyCode(code: string, lang: Lang = 'pt'): string {
  if (!code) return '—';
  switch (code) {
    case 'Space':
      return lang === 'en' ? 'Space' : 'Espaço';
    case 'ShiftLeft':
    case 'ShiftRight':
      return 'Shift';
    case 'ControlLeft':
    case 'ControlRight':
      return 'Ctrl';
    case 'AltLeft':
    case 'AltRight':
      return 'Alt';
    case 'Mouse0':
      return lang === 'en' ? 'Left Click' : 'Mouse Esq.';
    case 'Mouse1':
      return lang === 'en' ? 'Middle Click' : 'Mouse Meio';
    case 'Mouse2':
      return lang === 'en' ? 'Right Click' : 'Mouse Dir.';
    case 'Mouse3':
      return 'Mouse 4';
    case 'Mouse4':
      return 'Mouse 5';
    case 'ArrowUp':
      return '↑';
    case 'ArrowDown':
      return '↓';
    case 'ArrowLeft':
      return '←';
    case 'ArrowRight':
      return '→';
    case 'Escape':
      return 'Esc';
    case 'Enter':
    case 'NumpadEnter':
      return 'Enter';
    case 'Tab':
      return 'Tab';
    case 'Backspace':
      return 'Backspace';
    case 'CapsLock':
      return 'Caps';
    case 'Comma':
      return ',';
    case 'Period':
      return '.';
    case 'Slash':
      return '/';
    case 'Semicolon':
      return ';';
    case 'Quote':
      return "'";
    case 'BracketLeft':
      return '[';
    case 'BracketRight':
      return ']';
    case 'Backslash':
      return '\\';
    case 'Minus':
      return '-';
    case 'Equal':
      return '=';
    default:
      if (code.startsWith('Key') && code.length === 4) {
        return code.slice(3);
      }
      if (code.startsWith('Digit') && code.length === 6) {
        return code.slice(5);
      }
      if (code.startsWith('Numpad') && code.length > 6) {
        return `Num ${code.slice(6)}`;
      }
      return code;
  }
}

export function formatBindingPair(slot: KeyBindingSlot, lang: Lang = 'pt'): string {
  const first = slot.primary ? formatKeyCode(slot.primary, lang) : '';
  const second = slot.secondary ? formatKeyCode(slot.secondary, lang) : '';
  if (first && second) return `${first}/${second}`;
  if (first) return first;
  if (second) return second;
  return '—';
}

function slotHasCode(slot: KeyBindingSlot, code: string): boolean {
  return slot.primary === code || slot.secondary === code;
}

export function formatMovementLabel(
  keyboardControls: KeyboardControlSettings,
  lang: Lang = 'pt'
): string {
  const hasWasd =
    slotHasCode(keyboardControls.moveUp, 'KeyW') &&
    slotHasCode(keyboardControls.moveDown, 'KeyS') &&
    slotHasCode(keyboardControls.moveLeft, 'KeyA') &&
    slotHasCode(keyboardControls.moveRight, 'KeyD');

  const hasArrows =
    slotHasCode(keyboardControls.moveUp, 'ArrowUp') &&
    slotHasCode(keyboardControls.moveDown, 'ArrowDown') &&
    slotHasCode(keyboardControls.moveLeft, 'ArrowLeft') &&
    slotHasCode(keyboardControls.moveRight, 'ArrowRight');

  if (hasWasd) return 'WASD';
  if (hasArrows) return lang === 'en' ? 'Arrows' : 'Setas';

  const up = formatKeyCode(
    keyboardControls.moveUp.primary || keyboardControls.moveUp.secondary,
    lang
  );
  const left = formatKeyCode(
    keyboardControls.moveLeft.primary || keyboardControls.moveLeft.secondary,
    lang
  );
  const down = formatKeyCode(
    keyboardControls.moveDown.primary || keyboardControls.moveDown.secondary,
    lang
  );
  const right = formatKeyCode(
    keyboardControls.moveRight.primary || keyboardControls.moveRight.secondary,
    lang
  );
  return `${up}/${left}/${down}/${right}`;
}
