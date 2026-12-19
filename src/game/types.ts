import type { Lang } from '../i18n';

export type GameState =
  | 'TITLE_MENU'
  | 'INTRO_CUTSCENE'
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

export type BossKind = 'MINI_BOSS' | 'BOSS';

export type ParticleKind = 'spark' | 'shard' | 'smoke' | 'star' | 'arc';

export type UpgradeTier = 'common' | 'superior';

export type UpgradeId =
  | 'fireRate'
  | 'damage'
  | 'hull1'
  | 'dashCooldown'
  | 'moveSpeed'
  | 'overdriveCharge'
  | 'multiShot'
  | 'piercing'
  | 'hull2'
  | 'overdrivePlus'
  | 'dashTrail'
  | 'emergencyRepair'
  | 'sparkMagnet';

export interface UpgradeDef {
  id: UpgradeId;
  tier: UpgradeTier;
  maxLevel: number;
  isRepair?: boolean;
}

export const UPGRADE_CATALOG: readonly UpgradeDef[] = [
  // Common upgrades (Mini Boss)
  { id: 'fireRate', tier: 'common', maxLevel: 4 },
  { id: 'damage', tier: 'common', maxLevel: 3 },
  { id: 'hull1', tier: 'common', maxLevel: 4, isRepair: true },
  { id: 'dashCooldown', tier: 'common', maxLevel: 3 },
  { id: 'moveSpeed', tier: 'common', maxLevel: 3 },
  { id: 'overdriveCharge', tier: 'common', maxLevel: 3 },
  // Superior upgrades (Boss)
  { id: 'multiShot', tier: 'superior', maxLevel: 2 },
  { id: 'piercing', tier: 'superior', maxLevel: 2 },
  { id: 'hull2', tier: 'superior', maxLevel: 5, isRepair: true },
  { id: 'overdrivePlus', tier: 'superior', maxLevel: 2 },
  { id: 'dashTrail', tier: 'superior', maxLevel: 2 },
  { id: 'emergencyRepair', tier: 'superior', maxLevel: 1, isRepair: true },
  { id: 'sparkMagnet', tier: 'superior', maxLevel: 2 },
] as const;

export const UPGRADE_DEFS_BY_ID: Record<UpgradeId, UpgradeDef> = {
  fireRate: UPGRADE_CATALOG[0],
  damage: UPGRADE_CATALOG[1],
  hull1: UPGRADE_CATALOG[2],
  dashCooldown: UPGRADE_CATALOG[3],
  moveSpeed: UPGRADE_CATALOG[4],
  overdriveCharge: UPGRADE_CATALOG[5],
  multiShot: UPGRADE_CATALOG[6],
  piercing: UPGRADE_CATALOG[7],
  hull2: UPGRADE_CATALOG[8],
  overdrivePlus: UPGRADE_CATALOG[9],
  dashTrail: UPGRADE_CATALOG[10],
  emergencyRepair: UPGRADE_CATALOG[11],
  sparkMagnet: UPGRADE_CATALOG[12],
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
  upgradeChoices: readonly UpgradeId[];
  upgrades: Readonly<Record<string, number>>;
  upgradesVersion: number;
}

export interface Enemy {
  id: number;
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
  stickScale: number; // 0.65..1.45
  dashScale: number; // 0.75..1.45
  fixedSticks: boolean;
  opacity: number; // 0.35..1.0
}

export const DEFAULT_MOBILE_CONTROL_SETTINGS: MobileControlSettings = {
  movePos: { x: 0.16, y: 0.72 },
  aimPos: { x: 0.76, y: 0.72 },
  dashPos: { x: 0.91, y: 0.82 },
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
  | 'pause'
  | 'mute';

export interface KeyboardControlSettings {
  moveUp: KeyBindingSlot;
  moveDown: KeyBindingSlot;
  moveLeft: KeyBindingSlot;
  moveRight: KeyBindingSlot;
  shoot: KeyBindingSlot;
  dash: KeyBindingSlot;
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
  pause: { primary: 'KeyP', secondary: 'Escape' },
  mute: { primary: 'KeyM', secondary: '' },
};

export type GraphicsQuality = 'auto' | 'high' | 'medium' | 'low';
export type EffectiveQuality = 'high' | 'medium' | 'low';
export type FpsLimit = 0 | 60 | 30;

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
  offscreenIndicators: boolean;
  cockpitDamageFx: boolean;
  mobileControls: MobileControlSettings;
  keyboardControls: KeyboardControlSettings;
  graphics: GraphicsSettings;
}

export const DEFAULT_GAMEPLAY_SETTINGS: GameplaySettings = {
  screenShake: 1,
  hudScale: 1,
  offscreenIndicators: true,
  cockpitDamageFx: true,
  mobileControls: {
    movePos: { ...DEFAULT_MOBILE_CONTROL_SETTINGS.movePos },
    aimPos: { ...DEFAULT_MOBILE_CONTROL_SETTINGS.aimPos },
    dashPos: { ...DEFAULT_MOBILE_CONTROL_SETTINGS.dashPos },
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
