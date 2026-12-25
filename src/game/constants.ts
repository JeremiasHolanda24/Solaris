import type { UpgradeChoice } from './types';

// Constantes do motor de jogo (tamanhos de pool, câmera lenta, explosões em cadeia, marcadores de perfil).
export const HIGH_SCORE_KEY = 'solaris_highscore_v1';
export const PARTICLE_POOL_SIZE = 440;
export const SHOCKWAVE_POOL_SIZE = 32;
export const ENEMY_POOL_SIZE = 64;
export const BULLET_POOL_SIZE = 160;
export const SPARK_POOL_SIZE = 96;
export const FLOATING_TEXT_POOL_SIZE = 48;
export const DASH_TRAIL_POOL_SIZE = 28;
export const GRAZE_BASE_BONUS = 1.0; // Base overdrive % per grazed bullet for all ships
export const GRAZE_COMBO_COOLDOWN = 0.25; // Min seconds between +1 combo from graze
export const GRAZE_GLOW_POOL_SIZE = 8;
export const BOSS_SLOWMO_SCALE = 0.35;
export const BOSS_SLOWMO_HOLD_SEC = 0.9;
export const BOSS_SLOWMO_RECOVER_SEC = 0.5;
export const MINIBOSS_SLOWMO_SCALE = 0.6;
export const MINIBOSS_SLOWMO_HOLD_SEC = 0.4;
export const MINIBOSS_SLOWMO_RECOVER_SEC = 0.35;
export const LOW_QUALITY_SLOWMO_SCALE = 0.5;
export const LOW_QUALITY_SLOWMO_HOLD_SEC = 0.5;
export const LOW_QUALITY_SLOWMO_RECOVER_SEC = 0.35;
export const CHAIN_EXPLOSION_RADIUS = 70;
export const CHAIN_EXPLOSION_DELAY = 0.08;
export const CHAIN_MAX_LINKS = 3;
export const CHAIN_MAX_ACTIVE = 6;
export const CHAIN_QUEUE_CAPACITY = 32;
export const CHAIN_DAMAGE_MULT = 0.5; // 50% of base damage (1.0)
export const DECOMPRESSION_RUPTURE_TIMES = [0.32, 0.66, 0.94] as const;


export const BOSS_DEATH_DELAY = 1.2;
export const BOSS_EXPLOSION_TIMES = [0, 0.38, 0.76] as const;
export const EMPTY_UPGRADE_CHOICES: readonly UpgradeChoice[] = [];
export const EMPTY_UPGRADES: Readonly<Record<string, number>> = {};
export const REPAIR_VIBRATE_PATTERN: number[] = [12, 22, 14];
export const COMMON_SCORE_BASES = [10, 15, 20, 25, 35, 50, 75, 85, 100, 115, 135, 150, 160, 200, 300] as const;

export const MARKER_RESIZE = 1 << 0;
export const MARKER_QUALITY = 1 << 1;
export const MARKER_WAVE = 1 << 2;
export const MARKER_EMIT_HUD = 1 << 3;
export const MARKER_SPAWN_ENEMY = 1 << 4;
export const MARKER_SPAWN_BOSS = 1 << 5;
export const MARKER_BG_CACHE = 1 << 6;
export const MARKER_NEBULA_CACHE = 1 << 7;
export const MARKER_GLOW_SPRITE = 1 << 8;
export const MARKER_BOSS_CACHE = 1 << 9;
export const MARKER_SCENERY_CACHE = 1 << 10;
export const MARKER_IMAGE_LOAD = 1 << 11;
export const MARKER_AUDIO_FETCH = 1 << 12;
export const MARKER_DECODE_AUDIO = 1 << 13;
export const MARKER_SPARK_PICKUP = 1 << 14;
export const MARKER_DAMAGE = 1 << 15;
export const MARKER_REPAIR = 1 << 16;
