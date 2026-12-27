import { PALETTE, getAlphaRgba } from './palette';
import type { EffectiveQuality, Enemy, EnemyType, ParticleKind } from './types';

export type Act1ShipViewKey = 'front34' | 'side' | 'rear34' | 'rear';

const CUTSCENE_TRAIL_MAX = 18;
const CUTSCENE_DURATION = 6.35;

const CUTSCENE_ACT1_URLS: Record<Act1ShipViewKey, string> = {
  front34: '/assets/ship/ship_front34.webp',
  side: '/assets/ship/ship_side.webp',
  rear34: '/assets/ship/ship_rear34.webp',
  rear: '/assets/ship/ship_rear.webp',
};

// Segunda tentativa (mesmo WebP) caso a primeira carga falhe por rede instável.
const CUTSCENE_ACT1_FALLBACK_URLS: Record<Act1ShipViewKey, string> = {
  front34: '/assets/ship/ship_front34.webp',
  side: '/assets/ship/ship_side.webp',
  rear34: '/assets/ship/ship_rear34.webp',
  rear: '/assets/ship/ship_rear.webp',
};

// Relative px-per-unit scale factors (with ship_top.png = 1.0)
const CUTSCENE_ACT1_SCALE_FACTORS: Record<Act1ShipViewKey, number> = {
  front34: 1.30,
  side: 1.335,
  rear34: 1.30,
  rear: 1.252,
};

// Normalized thruster glow specs (0..1 within image bounds).
// Note: rear34 uses mirrored x (1 - rawX) because rear34Flipped is horizontally flipped.
const CUTSCENE_ACT1_NOZZLES: Record<
  Act1ShipViewKey,
  {
    readonly behindHull: boolean;
    readonly points: readonly { readonly x: number; readonly y: number; readonly r: number }[];
  }
> = {
  front34: {
    behindHull: true,
    points: [{ x: 0.880, y: 0.360, r: 0.034 }],
  },
  side: {
    behindHull: true,
    points: [{ x: 0.955, y: 0.450, r: 0.036 }],
  },
  rear34: {
    behindHull: false,
    points: [
      { x: 1 - 0.068, y: 0.586, r: 0.042 },
      { x: 1 - 0.166, y: 0.519, r: 0.042 },
      { x: 1 - 0.113, y: 0.694, r: 0.044 },
      { x: 1 - 0.246, y: 0.770, r: 0.052 },
      { x: 1 - 0.556, y: 0.870, r: 0.046 },
    ],
  },
  rear: {
    behindHull: false,
    points: [
      { x: 0.264, y: 0.721, r: 0.045 },
      { x: 0.736, y: 0.721, r: 0.045 },
      { x: 0.447, y: 0.497, r: 0.045 },
      { x: 0.553, y: 0.497, r: 0.045 },
      { x: 0.500, y: 0.808, r: 0.065 },
    ],
  },
};

export interface CutsceneHost {
  readonly width: number;
  readonly height: number;
  readonly dpr: number;
  readonly ambientTime: number;
  readonly effectiveQuality: EffectiveQuality;
  readonly player: {
    x: number;
    y: number;
    angle: number;
    recoil: number;
  };
  readonly warpStreaks: Array<{
    angle: number;
    z: number;
    speed: number;
    color: string;
    thickness: number;
    foreground: boolean;
  }>;
  readonly playerFrontSprite: { normal: HTMLCanvasElement; flash: HTMLCanvasElement } | undefined;
  getEnemySpriteNormal(type: EnemyType): HTMLCanvasElement | undefined;
  getGlowSprite(color: string, radius: number): HTMLCanvasElement;
  ensureCutsceneBeamSprites(): HTMLCanvasElement[];
  ensureCutsceneRingSprites(): HTMLCanvasElement[];
  clearParticlesAndShockwaves(): void;
  spawnShockwave(
    x: number,
    y: number,
    maxRadius: number,
    color: string,
    lineWidth?: number,
    maxLife?: number,
    astrolabe?: boolean
  ): void;
  spawnParticle(
    x: number,
    y: number,
    vx: number,
    vy: number,
    size: number,
    maxLife: number,
    color: string,
    drag?: number,
    kind?: ParticleKind,
    growth?: number,
    angle?: number,
    vAngle?: number,
    essential?: boolean
  ): void;
  spawnAstrolabeExplosion(
    x: number,
    y: number,
    primaryColor: string,
    secondaryColor: string,
    scale: 'small' | 'medium' | 'large' | 'supernova'
  ): void;
  updateParticlesAndWaves(dt: number): void;
  renderParticlesAndWaves(ctx: CanvasRenderingContext2D): void;
  renderBackdrop(ctx: CanvasRenderingContext2D, w: number, h: number): void;
  renderEnemyThrusters(ctx: CanvasRenderingContext2D, e: Enemy, drawSize: number): void;
  drawShipHull(ctx: CanvasRenderingContext2D, thrusting: boolean, boost: number, dying: boolean): void;
  setShakeIntensity(intensity: number): void;
  setViewTransform(
    ws: number,
    wtX: number,
    wtY: number,
    minX: number,
    maxX: number,
    minY: number,
    maxY: number
  ): void;
  playRiftExitSound(): void;
  playShootSound(overdrive: boolean): void;
  playSlowMoExplosionSound(): void;
  markImageLoaded(): void;
  onCutsceneEnded(skipped: boolean): void;
}

export class CutsceneController {
  private host: CutsceneHost;
  private cutsceneTime = 0;
  private readonly cutsceneDuration = CUTSCENE_DURATION;
  private cutsceneTimeScale = 1;
  private cutsceneFlash = 0;
  private cutsceneFlags = {
    launched: false,
    riftEntered: false,
    shot1: false,
    shot2: false,
    boom1: false,
    boom2: false,
  };
  private cutsceneBolts: Array<{
    active: boolean;
    x: number;
    y: number;
    vx: number;
    vy: number;
    tx: number;
    ty: number;
  }> = [
    { active: false, x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0 },
    { active: false, x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0 },
  ];
  private cutsceneSquadron: Array<{
    enemy: Enemy;
    alive: boolean;
    alpha: number;
    startX: number;
    startY: number;
    hoverX: number;
    hoverY: number;
    exitX: number;
    exitY: number;
  }> = [];
  private readonly cutsceneTrail: Array<{ x: number; y: number }> = Array.from(
    { length: CUTSCENE_TRAIL_MAX },
    () => ({ x: 0, y: 0 })
  );
  private cutsceneTrailHead = 0;
  private cutsceneTrailCount = 0;
  private cutsceneTrailTimer = 0;
  private readonly act2PoseScratch = { x: 0, y: 0, angle: 0 };

  private cutsceneAct1Views: Partial<
    Record<Act1ShipViewKey, { source: HTMLImageElement | HTMLCanvasElement; w: number; h: number }>
  > = {};
  private cutsceneAct1Ready = false;
  private cutsceneAct1Failed = false;
  private preloadStarted = false;
  private cutsceneBoltSprite: HTMLCanvasElement | null = null;
  private cutsceneVigCache: { canvas: HTMLCanvasElement; w: number; h: number } | null = null;

  constructor(host: CutsceneHost) {
    this.host = host;
  }

  public preloadImages(): void {
    if (this.preloadStarted) return;
    this.preloadStarted = true;
    const keys = Object.keys(CUTSCENE_ACT1_URLS) as Act1ShipViewKey[];
    let loadedCount = 0;

    for (let i = 0; i < keys.length; i++) {
      const key = keys[i];
      let triedFallback = false;
      const loadFromUrl = (url: string) => {
        const img = new Image();
        img.decoding = 'async';
        let settled = false;
        const onOk = () => {
          if (settled) return;
          settled = true;
          if (this.cutsceneAct1Failed || this.cutsceneAct1Views[key]) return;
          this.host.markImageLoaded();
          const nw = img.naturalWidth;
          const nh = img.naturalHeight;
          if (nw > 0 && nh > 0) {
            if (key === 'rear34') {
              const rear34Flipped = document.createElement('canvas');
              rear34Flipped.width = nw;
              rear34Flipped.height = nh;
              const octx = rear34Flipped.getContext('2d');
              if (octx) {
                octx.translate(nw, 0);
                octx.scale(-1, 1);
                octx.drawImage(img, 0, 0);
              }
              this.cutsceneAct1Views[key] = { source: rear34Flipped, w: nw, h: nh };
            } else {
              this.cutsceneAct1Views[key] = { source: img, w: nw, h: nh };
            }
            loadedCount++;
            if (loadedCount === keys.length) {
              this.cutsceneAct1Ready = true;
            }
          } else {
            if (!triedFallback) {
              triedFallback = true;
              loadFromUrl(CUTSCENE_ACT1_FALLBACK_URLS[key]);
              return;
            }
            this.cutsceneAct1Failed = true;
            this.cutsceneAct1Ready = false;
          }
        };
        const onFail = () => {
          if (settled) return;
          settled = true;
          if (!triedFallback) {
            triedFallback = true;
            loadFromUrl(CUTSCENE_ACT1_FALLBACK_URLS[key]);
            return;
          }
          this.cutsceneAct1Failed = true;
          this.cutsceneAct1Ready = false;
        };
        img.onerror = onFail;
        img.src = url;
        if (typeof img.decode === 'function') {
          img.decode().then(onOk).catch(() => {
            if (img.complete && img.naturalWidth > 0) {
              onOk();
            } else {
              onFail();
            }
          });
        } else {
          img.onload = onOk;
        }
      };
      loadFromUrl(CUTSCENE_ACT1_URLS[key]);
    }
  }

  public getElapsedTime(): number {
    return this.cutsceneTime;
  }

  public warmupSprites(w: number, h: number): void {
    this.ensureCutsceneVignetteCache(w, h);
    this.ensureCutsceneBoltSprite();
  }

  public reset(): void {
    this.cutsceneTimeScale = 1;
    this.cutsceneFlash = 0;
    this.cutsceneBolts[0].active = false;
    this.cutsceneBolts[1].active = false;
    this.cutsceneSquadron = [];
    this.clearCutsceneTrail();
    this.cutsceneTrailTimer = 0;
  }

  public init(): void {
    const w = this.host.width;
    const h = this.host.height;
    this.cutsceneTime = 0;
    this.cutsceneTimeScale = 1;
    this.cutsceneFlash = 0;
    this.cutsceneFlags = {
      launched: false,
      riftEntered: false,
      shot1: false,
      shot2: false,
      boom1: false,
      boom2: false,
    };
    this.cutsceneBolts[0].active = false;
    this.cutsceneBolts[1].active = false;
    this.clearCutsceneTrail();
    this.cutsceneTrailTimer = 0;
    const initialAct1 = this.getAct1ShipMotion(0, w, h);
    this.pushCutsceneTrail(initialAct1.shipDrawX, initialAct1.shipDrawY);

    const specs: Array<{
      id: number;
      type: EnemyType;
      sx: number;
      sy: number;
      hx: number;
      hy: number;
      ex: number;
      ey: number;
      r: number;
    }> = [
      { id: 901, type: 'SCOUT', sx: 1.06, sy: 0.16, hx: 0.67, hy: 0.34, ex: 0.67, ey: 0.34, r: 16 },
      { id: 902, type: 'SCOUT', sx: 1.12, sy: 0.30, hx: 0.74, hy: 0.44, ex: 0.74, ey: 0.44, r: 16 },
      { id: 903, type: 'STRIKER', sx: 1.16, sy: 0.12, hx: 0.80, hy: 0.27, ex: 1.16, ey: 0.14, r: 18 },
      { id: 904, type: 'BASTION', sx: 1.22, sy: 0.44, hx: 0.86, hy: 0.56, ex: 1.18, ey: 0.66, r: 25 },
    ];

    this.cutsceneSquadron = specs.map((s) => ({
      enemy: {
        id: s.id,
        type: s.type,
        x: w * s.sx,
        y: h * s.sy,
        vx: -180,
        vy: 90,
        angle: Math.PI * 0.82,
        radius: s.r,
        hp: 3,
        maxHp: 3,
        hitFlash: 0,
        aiState: 'APPROACH',
        aiTimer: 1,
        targetAngle: Math.PI * 0.82,
        spin: 0,
        rngState: 0,
      },
      alive: true,
      alpha: 1,
      startX: w * s.sx,
      startY: h * s.sy,
      hoverX: w * s.hx,
      hoverY: h * s.hy,
      exitX: w * s.ex,
      exitY: h * s.ey,
    }));
  }

  private ensureCutsceneBoltSprite(): HTMLCanvasElement {
    if (this.cutsceneBoltSprite) return this.cutsceneBoltSprite;
    const cw = 64;
    const ch = 16;
    const canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    const bctx = canvas.getContext('2d');
    if (bctx) {
      const grad = bctx.createLinearGradient(0, 0, cw, 0);
      grad.addColorStop(0, 'rgba(232, 184, 75, 0)');
      grad.addColorStop(0.6, '#E8B84B');
      grad.addColorStop(1, '#FFFDF7');
      bctx.fillStyle = grad;
      bctx.beginPath();
      bctx.ellipse(cw * 0.5, ch * 0.5, cw * 0.48, ch * 0.38, 0, 0, Math.PI * 2);
      bctx.fill();
    }
    this.cutsceneBoltSprite = canvas;
    return canvas;
  }

  private ensureCutsceneVignetteCache(w: number, h: number): HTMLCanvasElement {
    const iw = Math.max(2, Math.round(w * 0.5));
    const ih = Math.max(2, Math.round(h * 0.5));
    if (this.cutsceneVigCache && this.cutsceneVigCache.w === iw && this.cutsceneVigCache.h === ih) {
      return this.cutsceneVigCache.canvas;
    }
    const canvas = document.createElement('canvas');
    canvas.width = iw;
    canvas.height = ih;
    const vctx = canvas.getContext('2d');
    if (vctx) {
      const minD = Math.min(iw, ih);
      const grad = vctx.createRadialGradient(
        iw * 0.5,
        ih * 0.5,
        minD * 0.28,
        iw * 0.5,
        ih * 0.5,
        Math.hypot(iw, ih) * 0.58
      );
      grad.addColorStop(0, 'rgba(11, 19, 32, 0)');
      grad.addColorStop(1, 'rgba(6, 10, 20, 0.45)');
      vctx.fillStyle = grad;
      vctx.fillRect(0, 0, iw, ih);
    }
    this.cutsceneVigCache = { canvas, w: iw, h: ih };
    return canvas;
  }

  private clearCutsceneTrail(): void {
    this.cutsceneTrailHead = 0;
    this.cutsceneTrailCount = 0;
  }

  private pushCutsceneTrail(x: number, y: number): void {
    if (this.cutsceneTrailCount < CUTSCENE_TRAIL_MAX) {
      const idx = (this.cutsceneTrailHead + this.cutsceneTrailCount) % CUTSCENE_TRAIL_MAX;
      this.cutsceneTrail[idx].x = x;
      this.cutsceneTrail[idx].y = y;
      this.cutsceneTrailCount++;
    } else {
      this.cutsceneTrail[this.cutsceneTrailHead].x = x;
      this.cutsceneTrail[this.cutsceneTrailHead].y = y;
      this.cutsceneTrailHead = (this.cutsceneTrailHead + 1) % CUTSCENE_TRAIL_MAX;
    }
  }

  public update(dt: number): void {
    this.cutsceneTime += dt;
    const t = this.cutsceneTime;
    const w = this.host.width;
    const h = this.host.height;

    this.cutsceneFlash = Math.max(0, this.cutsceneFlash - dt * 2.0);

    // Act 1: Hyperspace warp launch (0.00s -> 3.35s)
    if (t < 3.35) {
      const warpSpeedMult = t < 1.75 ? 1.0 + (t / 1.75) * 0.65 : 3.85;
      const warpStreaks = this.host.warpStreaks;
      for (let i = 0; i < warpStreaks.length; i++) {
        const ws = warpStreaks[i];
        ws.z -= ws.speed * warpSpeedMult * dt;
        if (ws.z <= 0.02) {
          ws.z = 0.95 + Math.random() * 0.08;
          ws.angle = Math.random() * Math.PI * 2;
        }
      }

      this.cutsceneTrailTimer += dt;
      if (this.cutsceneTrailTimer >= 0.015) {
        this.cutsceneTrailTimer = 0;
        const motion = this.getAct1ShipMotion(t, w, h);
        this.pushCutsceneTrail(motion.shipDrawX, motion.shipDrawY);
      }

      if (t >= 1.75 && !this.cutsceneFlags.launched) {
        this.cutsceneFlags.launched = true;
        this.cutsceneFlash = 0.72;
        this.host.setShakeIntensity(13);
      }
      this.host.updateParticlesAndWaves(dt);
      return;
    }

    // Act 2: Rift exit into combat zone + squadron approach + slow-motion explosions (3.35s -> 6.35s)
    if (!this.cutsceneFlags.riftEntered) {
      this.cutsceneFlags.riftEntered = true;
      this.clearCutsceneTrail();
      this.cutsceneFlash = 0.95;
      this.host.setShakeIntensity(10.5);
      this.host.playRiftExitSound();
      this.host.clearParticlesAndShockwaves();
      this.host.spawnShockwave(w * 0.19, h * 0.76, Math.min(w, h) * 0.34, '#E888FF', 3.0, 0.65, true);
      this.host.spawnShockwave(w * 0.19, h * 0.76, Math.min(w, h) * 0.22, PALETTE.brass, 2.2, 0.48, false);
    }

    // Smooth slow-motion envelope during squadron engagement (4.50s -> 5.95s)
    if (t < 4.5) {
      this.cutsceneTimeScale = 1;
    } else if (t < 4.72) {
      const u = (t - 4.5) / 0.22;
      this.cutsceneTimeScale = 1 - 0.76 * (u * u * (3 - 2 * u));
    } else if (t < 5.58) {
      this.cutsceneTimeScale = 0.24;
    } else if (t < 5.98) {
      const u = (t - 5.58) / 0.4;
      this.cutsceneTimeScale = 0.24 + 0.76 * (u * u * (3 - 2 * u));
    } else {
      this.cutsceneTimeScale = 1;
    }

    const effDt = dt * this.cutsceneTimeScale;

    const pose = this.getAct2ShipPose(t, w, h);
    this.host.player.x = pose.x;
    this.host.player.y = pose.y;
    this.host.player.angle = pose.angle;

    // Thruster particle wake in Act 2 (skipped in 'low' quality)
    if (t < 6.26 && this.host.effectiveQuality !== 'low') {
      const spawnChance = (t < 5.05 ? 0.9 : 0.58) * Math.max(0.32, this.cutsceneTimeScale);
      if (Math.random() < spawnChance) {
        const backA = this.host.player.angle + Math.PI + (Math.random() - 0.5) * 0.36;
        const spd = (t < 5.05 ? 115 : 75) + Math.random() * 120;
        this.host.spawnParticle(
          this.host.player.x + Math.cos(this.host.player.angle + Math.PI) * 18,
          this.host.player.y + Math.sin(this.host.player.angle + Math.PI) * 18,
          Math.cos(backA) * spd,
          Math.sin(backA) * spd,
          2.2 + Math.random() * 2.2,
          0.34 + Math.random() * 0.24,
          Math.random() < 0.55 ? PALETTE.brass : '#E888FF',
          0.88,
          'spark'
        );
      }
    }

    // Update enemy squadron formation
    for (let i = 0; i < this.cutsceneSquadron.length; i++) {
      const m = this.cutsceneSquadron[i];
      if (!m.alive) continue;
      if (t >= 3.72 && t < 5.25) {
        const u = Math.min(1, (t - 3.72) / 1.15);
        const ease = 1 - Math.pow(1 - u, 3);
        m.enemy.x = m.startX + (m.hoverX - m.startX) * ease;
        m.enemy.y = m.startY + (m.hoverY - m.startY) * ease;
        m.enemy.angle = Math.atan2(this.host.player.y - m.enemy.y, this.host.player.x - m.enemy.x);
      } else if (t >= 5.25 && i >= 2) {
        const u = Math.min(1, (t - 5.25) / 0.75);
        const ease = u * u * (3 - 2 * u);
        m.enemy.x = m.hoverX + (m.exitX - m.hoverX) * ease;
        m.enemy.y = m.hoverY + (m.exitY - m.hoverY) * ease;
        m.enemy.angle = Math.atan2(m.exitY - m.hoverY, m.exitX - m.hoverX);
        m.alpha = Math.max(0, 1 - ease);
      }
    }

    // Fire two golden plasma bolts in slow motion at 4.60s and 4.78s
    if (t >= 4.6 && !this.cutsceneFlags.shot1 && this.cutsceneSquadron[0]) {
      this.cutsceneFlags.shot1 = true;
      const target = this.cutsceneSquadron[0].enemy;
      const ang = Math.atan2(target.y - this.host.player.y, target.x - this.host.player.x);
      this.host.player.angle = ang;
      this.host.player.recoil = 1;
      const b = this.cutsceneBolts[0];
      b.active = true;
      b.x = this.host.player.x + Math.cos(ang) * 20;
      b.y = this.host.player.y + Math.sin(ang) * 20;
      b.tx = target.x;
      b.ty = target.y;
      const dist = Math.hypot(b.tx - b.x, b.ty - b.y);
      const spd = dist / 0.27;
      b.vx = Math.cos(ang) * spd;
      b.vy = Math.sin(ang) * spd;
      this.host.playShootSound(true);
    }

    if (t >= 4.78 && !this.cutsceneFlags.shot2 && this.cutsceneSquadron[1]) {
      this.cutsceneFlags.shot2 = true;
      const target = this.cutsceneSquadron[1].enemy;
      const ang = Math.atan2(target.y - this.host.player.y, target.x - this.host.player.x);
      this.host.player.angle = ang;
      this.host.player.recoil = 1;
      const b = this.cutsceneBolts[1];
      b.active = true;
      b.x = this.host.player.x + Math.cos(ang) * 20;
      b.y = this.host.player.y + Math.sin(ang) * 20;
      b.tx = target.x;
      b.ty = target.y;
      const dist = Math.hypot(b.tx - b.x, b.ty - b.y);
      const spd = dist / 0.3;
      b.vx = Math.cos(ang) * spd;
      b.vy = Math.sin(ang) * spd;
      this.host.playShootSound(true);
    }

    this.host.player.recoil = Math.max(0, this.host.player.recoil - dt * 5);

    for (let i = 0; i < this.cutsceneBolts.length; i++) {
      const b = this.cutsceneBolts[i];
      if (!b.active) continue;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      const m = this.cutsceneSquadron[i];
      if (m && m.alive) {
        const d = Math.hypot(m.enemy.x - b.x, m.enemy.y - b.y);
        if (d < 24 || (i === 0 && t >= 4.88) || (i === 1 && t >= 5.1)) {
          b.active = false;
          m.alive = false;
          if (i === 0) this.cutsceneFlags.boom1 = true;
          else this.cutsceneFlags.boom2 = true;
          this.host.spawnAstrolabeExplosion(
            m.enemy.x,
            m.enemy.y,
            PALETTE.coralBright,
            PALETTE.brass,
            'large'
          );
          this.host.playSlowMoExplosionSound();
          this.host.setShakeIntensity(9.5);
          this.cutsceneFlash = Math.max(this.cutsceneFlash, 0.36);
        }
      }
    }

    this.host.updateParticlesAndWaves(effDt);

    if (t >= this.cutsceneDuration) {
      this.host.onCutsceneEnded(false);
    }
  }

  private getAct1ShipMotion(t: number, w: number, h: number) {
    const minDim = Math.min(w, h);
    const frontPair = this.host.playerFrontSprite;
    const imgAspect = frontPair ? frontPair.normal.width / frontPair.normal.height : 819 / 559;
    const isNarrow = w < h * 1.15;
    const shipH0 = isNarrow
      ? Math.min(h * 0.46, (w * 0.84) / imgAspect)
      : Math.min(h * 0.66, (w * 0.55) / imgAspect);
    const shipW0 = shipH0 * imgAspect;
    const rightBleed = Math.max(24, shipW0 * 0.08);
    const topPad0 = Math.max(18, h * 0.045);
    const cx0 = w - shipW0 * 0.5 + rightBleed;
    const cy0 = topPad0 + shipH0 * 0.5;
    const baseFuselageAngle = -0.46;
    const axisCos0 = Math.cos(baseFuselageAngle);
    const axisSin0 = Math.sin(baseFuselageAngle);
    const nose0X = cx0 - 0.494 * shipW0;
    const nose0Y = cy0 + 0.368 * shipH0;
    const vpDist0 = Math.hypot(w, h) * 0.92;
    const vp0X = nose0X - axisCos0 * vpDist0;
    const vp0Y = nose0Y - axisSin0 * vpDist0;

    const orbitRaw = Math.min(1, Math.max(0, t / 1.75));
    const orbit =
      orbitRaw < 0.5
        ? 4 * orbitRaw * orbitRaw * orbitRaw
        : 1 - Math.pow(-2 * orbitRaw + 2, 3) / 2;

    const launchRaw = Math.min(1, Math.max(0, (t - 1.75) / 1.32));

    const targetVpX = w * 0.5;
    const targetVpY = h * 0.47;
    const vpX = vp0X + (targetVpX - vp0X) * orbit;
    const vpY = vp0Y + (targetVpY - vp0Y) * orbit;

    const p0x = cx0;
    const p0y = cy0;
    const p1x = w * 0.62;
    const p1y = h * 0.8;
    const p2x = w * 0.5;
    const p2y = h * 0.54;
    const inv = 1 - orbit;
    const orbitShipX = inv * inv * p0x + 2 * inv * orbit * p1x + orbit * orbit * p2x;
    const orbitShipY = inv * inv * p0y + 2 * inv * orbit * p1y + orbit * orbit * p2y;

    const depthZ = t < 1.75 ? 1 : 1 + Math.pow(launchRaw, 2.35) * 45;
    const projU = t < 1.75 ? 0 : 1 - 1 / depthZ;
    const shipDrawX = orbitShipX + (vpX - orbitShipX) * projU;
    const shipDrawY = orbitShipY + (vpY - orbitShipY) * projU;
    const targetScale = isNarrow ? minDim * 0.15 : Math.min(w * 0.14, h * 0.19);
    const startScale = Math.min(shipW0 * 0.34, targetScale * 1.65);
    const baseScale = startScale * (1 - orbit) + targetScale * orbit;
    const shipScale = baseScale / depthZ;

    return {
      frontPair,
      shipH0,
      shipW0,
      cx0,
      cy0,
      baseFuselageAngle,
      axisCos0,
      axisSin0,
      nose0X,
      nose0Y,
      vpDist0,
      vp0X,
      vp0Y,
      orbit,
      launchRaw,
      targetVpX,
      targetVpY,
      vpX,
      vpY,
      orbitShipX,
      orbitShipY,
      depthZ,
      projU,
      shipDrawX,
      shipDrawY,
      startScale,
      shipScale,
    };
  }

  private getAct2ShipPose(
    t: number,
    w: number,
    h: number,
    out: { x: number; y: number; angle: number } = this.act2PoseScratch
  ): { x: number; y: number; angle: number } {
    const p0x = w * 0.16;
    const p0y = h * 0.79;
    const p1x = w * 0.27;
    const p1y = h * 0.745;
    const p2x = w * 0.5;
    const p2y = h * 0.52;
    const endAngleA = Math.atan2(p2y - p1y, p2x - p1x);

    if (t < 5.05) {
      const u = Math.min(1, Math.max(0, (t - 3.35) / 1.7));
      const s = 0.72 * u + 0.28 * (1 - Math.pow(1 - u, 2));
      const inv = 1 - s;
      const x = inv * inv * p0x + 2 * inv * s * p1x + s * s * p2x;
      const y = inv * inv * p0y + 2 * inv * s * p1y + s * s * p2y;
      const dx = 2 * inv * (p1x - p0x) + 2 * s * (p2x - p1x);
      const dy = 2 * inv * (p1y - p0y) + 2 * s * (p2y - p1y);
      out.x = x;
      out.y = y;
      out.angle = Math.atan2(dy, dx);
      return out;
    }

    const u = Math.min(1, Math.max(0, (t - 5.05) / 1.3));
    const ease = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
    const inv = 1 - ease;
    const c2x = w * 0.53;
    const c2y = h * 0.506;
    const f2x = w * 0.5;
    const f2y = h * 0.5;
    const x = inv * inv * p2x + 2 * inv * ease * c2x + ease * ease * f2x;
    const y = inv * inv * p2y + 2 * inv * ease * c2y + ease * ease * f2y;
    const angBlend = u * u * (3 - 2 * u);
    const angle = endAngleA + (-Math.PI / 2 - endAngleA) * angBlend;
    out.x = x;
    out.y = y;
    out.angle = angle;
    return out;
  }

  private renderCutsceneTrail(
    ctx: CanvasRenderingContext2D,
    headX: number,
    headY: number,
    scaleFactor: number,
    alphaFade: number
  ): void {
    if (this.cutsceneTrailCount <= 0 || alphaFade <= 0.02) return;
    const totalPts = this.cutsceneTrailCount + 1;
    if (totalPts < 2) return;
    ctx.save();
    if (this.host.effectiveQuality !== 'low') {
      ctx.globalCompositeOperation = 'lighter';
    }
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 1; i < totalPts; i++) {
      const prev =
        this.cutsceneTrail[(this.cutsceneTrailHead + i - 1) % CUTSCENE_TRAIL_MAX];
      let currX = headX;
      let currY = headY;
      if (i < this.cutsceneTrailCount) {
        const curr = this.cutsceneTrail[(this.cutsceneTrailHead + i) % CUTSCENE_TRAIL_MAX];
        currX = curr.x;
        currY = curr.y;
      }
      const segRatio = i / (totalPts - 1);
      if (this.host.effectiveQuality !== 'low') {
        const magAlpha = segRatio * segRatio * 0.42 * alphaFade;
        if (magAlpha > 0.01) {
          ctx.strokeStyle = getAlphaRgba('232, 136, 255', magAlpha);
          ctx.lineWidth = Math.max(1.1, (1.4 + segRatio * 10) * scaleFactor);
          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(currX, currY);
          ctx.stroke();
        }
      }
      const brassAlpha = segRatio * segRatio * segRatio * 0.78 * alphaFade;
      if (brassAlpha > 0.01) {
        ctx.strokeStyle = getAlphaRgba('232, 184, 75', brassAlpha);
        ctx.lineWidth = Math.max(0.8, (0.7 + segRatio * 4.6) * scaleFactor);
        ctx.beginPath();
        ctx.moveTo(prev.x, prev.y);
        ctx.lineTo(currX, currY);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  private drawCutsceneAct1Nozzles(
    ctx: CanvasRenderingContext2D,
    key: Act1ShipViewKey,
    ox: number,
    oy: number,
    drawW: number,
    drawH: number,
    viewAlpha: number,
    engineHeat: number
  ): void {
    const spec = CUTSCENE_ACT1_NOZZLES[key];
    const heatNorm = Math.min(1.5, Math.max(0.25, engineHeat * 0.65));
    const points = spec.points;
    if (this.host.effectiveQuality !== 'low') {
      ctx.globalCompositeOperation = 'lighter';
    }
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      const pulse = 0.85 + 0.15 * Math.sin(this.host.ambientTime * 42 + i * 1.15);
      const baseR = Math.max(2.0, p.r * drawW * (0.72 + 0.42 * heatNorm) * pulse);
      const nx = ox + p.x * drawW;
      const ny = oy + p.y * drawH;
      const glowAmt = Math.min(1, viewAlpha * (0.45 + 0.35 * heatNorm) * pulse);

      const coralGlow = this.host.getGlowSprite(PALETTE.coralBright, baseR * 1.45);
      ctx.globalAlpha = glowAmt * 0.56;
      ctx.drawImage(coralGlow, nx - baseR * 1.45, ny - baseR * 1.45, baseR * 2.9, baseR * 2.9);

      const brassGlow = this.host.getGlowSprite(PALETTE.brass, baseR);
      ctx.globalAlpha = glowAmt * 0.82;
      ctx.drawImage(brassGlow, nx - baseR, ny - baseR, baseR * 2, baseR * 2);

      if (heatNorm > 0.65) {
        const coreGlow = this.host.getGlowSprite('#FFFDF7', baseR * 0.42);
        ctx.globalAlpha = glowAmt * 0.68;
        ctx.drawImage(coreGlow, nx - baseR * 0.42, ny - baseR * 0.42, baseR * 0.84, baseR * 0.84);
      }
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  private drawCutsceneAct1View(
    ctx: CanvasRenderingContext2D,
    key: Act1ShipViewKey,
    shipLen: number,
    viewAlpha: number,
    engineHeat: number
  ): void {
    if (viewAlpha <= 0.005) return;
    const view = this.cutsceneAct1Views[key];
    if (!view) return;
    const factor = CUTSCENE_ACT1_SCALE_FACTORS[key];
    const scale = shipLen / 767 / factor;
    const drawW = view.w * scale;
    const drawH = view.h * scale;
    const ox = -drawW * 0.5;
    const oy = -drawH * 0.5;
    const showGlow = this.host.effectiveQuality !== 'low' && engineHeat > 0.05;
    const behindHull = CUTSCENE_ACT1_NOZZLES[key].behindHull;

    if (showGlow && behindHull) {
      this.drawCutsceneAct1Nozzles(ctx, key, ox, oy, drawW, drawH, viewAlpha, engineHeat);
    }

    ctx.globalAlpha = viewAlpha;
    ctx.drawImage(view.source, ox, oy, drawW, drawH);

    if (showGlow && !behindHull) {
      this.drawCutsceneAct1Nozzles(ctx, key, ox, oy, drawW, drawH, viewAlpha, engineHeat);
    }
  }

  private drawCutsceneShipByYaw(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    yaw: number,
    shipLen: number,
    alpha: number,
    engineHeat: number,
    bank: number
  ): void {
    if (!this.cutsceneAct1Ready || alpha <= 0.005 || shipLen <= 0.5) return;

    let prevKey: Act1ShipViewKey = 'front34';
    let nextKey: Act1ShipViewKey = 'front34';
    let k = 0;

    if (yaw >= -1.05) {
      prevKey = 'front34';
      nextKey = 'front34';
      k = 0;
    } else if (yaw >= -1.57) {
      prevKey = 'front34';
      nextKey = 'side';
      k = (-1.05 - yaw) / 0.52;
    } else if (yaw >= -2.35) {
      prevKey = 'side';
      nextKey = 'rear34';
      k = (-1.57 - yaw) / 0.78;
    } else if (yaw >= -3.14) {
      prevKey = 'rear34';
      nextKey = 'rear';
      k = (-2.35 - yaw) / 0.79;
    } else {
      prevKey = 'rear';
      nextKey = 'rear';
      k = 1;
    }

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(bank);

    if (this.host.effectiveQuality === 'low') {
      const nearestKey = k < 0.5 ? prevKey : nextKey;
      this.drawCutsceneAct1View(ctx, nearestKey, shipLen, alpha, engineHeat);
    } else if (k <= 0.001 || prevKey === nextKey) {
      this.drawCutsceneAct1View(ctx, prevKey, shipLen, alpha, engineHeat);
    } else if (k >= 0.999) {
      this.drawCutsceneAct1View(ctx, nextKey, shipLen, alpha, engineHeat);
    } else {
      this.drawCutsceneAct1View(ctx, prevKey, shipLen, alpha * (1 - k), engineHeat);
      this.drawCutsceneAct1View(ctx, nextKey, shipLen, alpha * k, engineHeat);
    }

    ctx.restore();
  }

  public render(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    const t = this.cutsceneTime;
    const minDim = Math.min(w, h);
    const maxRadius = Math.hypot(w, h) * 1.15;

    if (t < 3.35) {
      // ACT 1: Hyperspace warp tunnel & departure
      const m = this.getAct1ShipMotion(t, w, h);
      const {
        shipW0,
        baseFuselageAngle,
        axisCos0,
        axisSin0,
        nose0X,
        nose0Y,
        vpDist0,
        orbit,
        launchRaw,
        targetVpX,
        targetVpY,
        vpX,
        vpY,
        orbitShipX,
        orbitShipY,
        depthZ,
        projU,
        shipDrawX,
        shipDrawY,
        startScale,
        shipScale,
      } = m;

      const camZoom =
        t < 1.75
          ? 1 + orbit * 0.12
          : 1.12 - Math.min(1, (t - 1.75) / 0.75) * 0.12;

      const vpDist = vpDist0 * (1 - orbit) + minDim * 0.06 * orbit;
      const fullTunnelLen = vpDist + maxRadius * 1.15;

      const hueCycle = this.host.ambientTime * 0.34;
      const magentaPhase = 0.5 + 0.5 * Math.sin(hueCycle);
      const crimsonPhase = 0.5 + 0.5 * Math.sin(hueCycle + 2.1);
      const goldPhase = 0.5 + 0.5 * Math.sin(hueCycle + 4.2);

      ctx.save();
      ctx.translate(w * 0.5, h * 0.5);
      ctx.scale(camZoom, camZoom);
      ctx.translate(-w * 0.5, -h * 0.5);

      // 1. Cosmic warp base wash
      const glowOriginX =
        (nose0X - axisCos0 * (minDim * 0.35)) * (1 - orbit) + targetVpX * orbit;
      const glowOriginY =
        (nose0Y - axisSin0 * (minDim * 0.35)) * (1 - orbit) + targetVpY * orbit;
      ctx.fillStyle = '#090D1A';
      ctx.fillRect(-w * 0.25, -h * 0.25, w * 1.5, h * 1.5);

      ctx.save();
      if (this.host.effectiveQuality !== 'low') {
        ctx.globalCompositeOperation = 'lighter';
      }
      const washOuterR = maxRadius * 0.85;
      const magWash = this.host.getGlowSprite('#8A2691', washOuterR);
      ctx.globalAlpha = 0.55 + 0.25 * magentaPhase;
      ctx.drawImage(magWash, glowOriginX - washOuterR, glowOriginY - washOuterR, washOuterR * 2, washOuterR * 2);

      const crimR = maxRadius * 0.56;
      const crimWash = this.host.getGlowSprite('#C83C5C', crimR);
      ctx.globalAlpha = 0.35 + 0.25 * crimsonPhase;
      ctx.drawImage(crimWash, glowOriginX - crimR, glowOriginY - crimR, crimR * 2, crimR * 2);

      const goldR = maxRadius * 0.34;
      const goldWash = this.host.getGlowSprite('#E8B84B', goldR);
      ctx.globalAlpha = 0.42 + 0.28 * goldPhase;
      ctx.drawImage(goldWash, glowOriginX - goldR, glowOriginY - goldR, goldR * 2, goldR * 2);
      ctx.restore();

      // 2. Volumetric nebula light curtains
      ctx.save();
      if (this.host.effectiveQuality !== 'low') {
        ctx.globalCompositeOperation = 'lighter';
      }
      ctx.translate(vpX, vpY);
      const beamSprites = this.host.ensureCutsceneBeamSprites();
      const beamCount =
        this.host.effectiveQuality === 'low' ? 10 : this.host.effectiveQuality === 'medium' ? 18 : 28;
      const coneSpan = 0.32 + (Math.PI - 0.32) * orbit;
      const timePaletteShift = Math.floor(this.host.ambientTime * 0.25);
      for (let i = 0; i < beamCount; i++) {
        const normalized = coneSpan >= Math.PI * 0.95 ? (i / beamCount) * 2 - 1 : (i / (beamCount - 1)) * 2 - 1;
        const sway = Math.sin(this.host.ambientTime * (0.65 + (i % 5) * 0.1) + i * 1.7) * 0.022;
        const angle = baseFuselageAngle * (1 - orbit) + normalized * coneSpan + sway;
        const halfSpread = 0.024 + (i % 4) * 0.012;
        const beamLen = fullTunnelLen * (0.9 + 0.14 * Math.sin(this.host.ambientTime + i * 2.1));
        const beamHalfH = beamLen * Math.tan(halfSpread);
        const paletteIdx = (i + timePaletteShift) % 5;
        const peakAlpha = (0.11 + (i % 3) * 0.04) * (1 + launchRaw * 0.35);

        ctx.save();
        ctx.rotate(angle);
        ctx.globalAlpha = Math.min(1, peakAlpha * 3.1);
        ctx.drawImage(beamSprites[paletteIdx], 0, -beamHalfH, beamLen, beamHalfH * 2);
        ctx.restore();
      }

      // 3. Expanding volumetric nebula rings
      const ringSprites = this.host.ensureCutsceneRingSprites();
      const cloudWaves =
        this.host.effectiveQuality === 'low' ? 2 : this.host.effectiveQuality === 'medium' ? 4 : 6;
      for (let i = 0; i < cloudWaves; i++) {
        const speed = t < 1.75 ? 0.48 : 1.05;
        const progress = (t * speed + i / cloudWaves) % 1;
        const rOuter = vpDist * 0.4 + Math.pow(progress, 1.3) * fullTunnelLen * 0.92;
        const alpha = Math.min(1, progress * 3.5) * Math.min(1, (1 - progress) * 2.2) * 0.24;
        if (alpha <= 0.006) continue;
        ctx.globalAlpha = Math.min(1, alpha / 0.24);
        ctx.drawImage(ringSprites[i % 3], -rOuter, -rOuter, rOuter * 2, rOuter * 2);
      }
      ctx.restore();

      // 4. Warp core glow at tunnel mouth
      if (this.host.effectiveQuality !== 'low') {
        ctx.save();
        const coreR = minDim * (0.48 - orbit * 0.14 + launchRaw * 0.18);
        if (this.host.effectiveQuality === 'high') {
          ctx.globalCompositeOperation = 'lighter';
          const pinkCore = this.host.getGlowSprite('#F6B2FF', coreR);
          ctx.globalAlpha = 0.65;
          ctx.drawImage(pinkCore, glowOriginX - coreR, glowOriginY - coreR, coreR * 2, coreR * 2);
          const whiteCore = this.host.getGlowSprite('#FFFFFF', coreR * 0.55);
          ctx.globalAlpha = 0.9;
          ctx.drawImage(whiteCore, glowOriginX - coreR * 0.55, glowOriginY - coreR * 0.55, coreR * 1.1, coreR * 1.1);
        } else {
          ctx.fillStyle = 'rgba(255, 242, 224, 0.28)';
          ctx.beginPath();
          ctx.arc(glowOriginX, glowOriginY, coreR, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 5. Radial hyperspace streaks
      const cutsceneStreakRatio =
        this.host.effectiveQuality === 'low' ? 0.4 : this.host.effectiveQuality === 'medium' ? 0.7 : 1;
      const cutsceneStreakLimit = Math.max(1, Math.round(this.host.warpStreaks.length * cutsceneStreakRatio));
      const drawTunnelStreaks = (foregroundPass: boolean) => {
        ctx.save();
        if (this.host.effectiveQuality === 'high') {
          ctx.globalCompositeOperation = 'lighter';
        }
        ctx.lineCap = 'round';
        for (let i = 0; i < cutsceneStreakLimit; i++) {
          const ws = this.host.warpStreaks[i];
          if (ws.foreground !== foregroundPass) continue;
          const progress = 1 - ws.z;
          const sideAngle = baseFuselageAngle + Math.sin(ws.angle * 3.7) * 0.34;
          const rayAngle = sideAngle * (1 - orbit) + ws.angle * orbit;
          const cosA = Math.cos(rayAngle);
          const sinA = Math.sin(rayAngle);

          const rHead = vpDist * 0.34 + Math.pow(progress, 1.35) * fullTunnelLen * 0.94;
          const streakLen =
            (36 + ws.speed * (95 + launchRaw * 165)) * (0.25 + Math.pow(progress, 1.05) * 1.3);
          const rTail = Math.max(0, rHead - streakLen);
          const alpha =
            Math.min(1, progress * 4.2) *
            Math.min(1, (1 - progress) * 2.6) *
            (foregroundPass ? 0.85 : 0.76);
          if (alpha <= 0.012) continue;

          ctx.globalAlpha = alpha;
          ctx.strokeStyle = ws.color;
          ctx.lineWidth = ws.thickness * (0.45 + progress * (1.15 + launchRaw * 0.9));
          ctx.beginPath();
          ctx.moveTo(vpX + cosA * rTail, vpY + sinA * rTail);
          ctx.lineTo(vpX + cosA * rHead, vpY + sinA * rHead);
          ctx.stroke();
        }
        ctx.restore();
      };

      drawTunnelStreaks(false);
      if (t < 0.28) {
        ctx.save();
        ctx.globalAlpha = 0.55;
        drawTunnelStreaks(true);
        ctx.restore();
      }

      // 6. Ship rendering along Act 1 trajectory
      const shipTargetX = w * 0.5;
      const shipTargetY = h * 0.54;

      if (launchRaw < 0.98) {
        const yaw = -1.05 + (-Math.PI + 1.05) * Math.min(1, orbit * 1.03);
        const bankRoll = Math.sin(orbit * Math.PI) * 0.22 * (1 - launchRaw);
        const pitchRad = 0.42 * (1 - orbit) + 0.18 * orbit * (1 - launchRaw * 0.72);
        const engineHeat = t < 1.75 ? 0.65 + orbit * 0.85 : 2.6 - launchRaw * 0.8;
        const disappearAlpha = launchRaw > 0.72 ? Math.max(0, 1 - (launchRaw - 0.72) / 0.24) : 1;

        this.renderCutsceneTrail(
          ctx,
          shipDrawX,
          shipDrawY,
          1 / Math.sqrt(depthZ),
          disappearAlpha
        );

        if (t >= 1.75 && disappearAlpha > 0.02) {
          ctx.save();
          if (this.host.effectiveQuality !== 'low') {
            ctx.globalCompositeOperation = 'lighter';
          }
          const trailStart = Math.max(0, projU - 0.42);
          const tx0 = orbitShipX + (vpX - orbitShipX) * trailStart;
          const ty0 = orbitShipY + (vpY - orbitShipY) * trailStart;
          const wingHalf = shipScale * 1.15;
          const trailAlpha = (1 - launchRaw * 0.65) * 0.72;
          ctx.strokeStyle = getAlphaRgba('246, 211, 121', trailAlpha * 0.75);
          ctx.lineWidth = Math.max(1.2, 4.0 * (1 - launchRaw * 0.8));
          for (const side of [-1, 1]) {
            const x1 = tx0 + side * minDim * 0.14 * (1 - trailStart);
            const y1 = ty0 + minDim * 0.015;
            const x2 = shipDrawX + side * wingHalf;
            const y2 = shipDrawY + shipScale * 0.08;
            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();
          }

          if (launchRaw > 0.55) {
            const glintAlpha = Math.sin(((launchRaw - 0.55) / 0.45) * Math.PI) * 0.95;
            const glintR = minDim * (0.06 + (1 - launchRaw) * 0.06);
            const glintSprite = this.host.getGlowSprite('#F6D379', glintR);
            ctx.globalAlpha = glintAlpha;
            ctx.drawImage(glintSprite, shipDrawX - glintR, shipDrawY - glintR, glintR * 2, glintR * 2);
          }
          ctx.restore();
        }

        if (disappearAlpha > 0.01 && shipScale > 1.2) {
          if (this.cutsceneAct1Ready) {
            const shipLen0 = 0.97 * shipW0;
            const shipLen = shipLen0 * (shipScale / startScale);
            this.drawCutsceneShipByYaw(
              ctx,
              shipDrawX,
              shipDrawY,
              yaw,
              shipLen,
              disappearAlpha,
              engineHeat,
              bankRoll
            );
          } else {
            ctx.save();
            ctx.globalAlpha = disappearAlpha;
            this.renderCutsceneSolaris3D(
              ctx,
              shipDrawX,
              shipDrawY,
              shipScale,
              yaw,
              pitchRad,
              bankRoll,
              engineHeat
            );
            ctx.restore();
          }
        }
      }

      // Expanding warp ignition shockwave ring toward camera at t = 1.75s
      if (t >= 1.75 && t < 2.65) {
        const u = (t - 1.75) / 0.9;
        const ringR = minDim * (0.06 + Math.pow(u, 0.72) * 0.95);
        const alpha = (1 - u) * 0.72;
        ctx.save();
        if (this.host.effectiveQuality !== 'low') {
          ctx.globalCompositeOperation = 'lighter';
        }
        ctx.strokeStyle = getAlphaRgba('246, 211, 121', alpha);
        ctx.lineWidth = 4.5 * (1 - u * 0.65);
        ctx.beginPath();
        ctx.arc(shipTargetX, shipTargetY, ringR, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = getAlphaRgba('232, 136, 255', alpha * 0.85);
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(shipTargetX, shipTargetY, ringR * 0.84, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      if (t >= 0.28) {
        drawTunnelStreaks(true);
      }
      ctx.restore(); // end camZoom

      const introPulse = t < 0.3 ? Math.sin((t / 0.3) * Math.PI) * 0.28 : 0;
      const endFlash = t > 3.12 ? Math.pow((t - 3.12) / 0.23, 2) * 0.96 : 0;
      const totalFlash = Math.min(1, Math.max(this.cutsceneFlash, endFlash, introPulse));
      if (totalFlash > 0.01) {
        ctx.fillStyle = getAlphaRgba('255, 248, 232', totalFlash);
        ctx.fillRect(0, 0, w, h);
      }
      this.renderLetterbox(ctx, w, h, t);
      return;
    }

    // ACT 2: Combat zone arrival, enemy squadron approach & slow-motion explosions
    let camZoom = 1;
    if (t < 4.35) {
      const u = (t - 3.35) / 1.0;
      const ease = 1 - Math.pow(1 - u, 2);
      camZoom = 1.2 - ease * 0.12;
    } else if (t < 5.65) {
      const u = Math.min(1, (t - 4.35) / 0.75);
      const ease = u * u * (3 - 2 * u);
      camZoom = 1.08 + ease * 0.16;
    } else {
      const u = Math.min(1, (t - 5.65) / 0.7);
      const ease = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
      camZoom = 1.24 - ease * 0.24;
    }

    const camFocusX = w * 0.5 + (this.host.player.x - w * 0.5) * 0.3;
    const camFocusY = h * 0.5 + (this.host.player.y - h * 0.5) * 0.3;

    const invCamZoom = 1 / camZoom;
    const camHalfW = w * 0.5 * invCamZoom;
    const camHalfH = h * 0.5 * invCamZoom;
    const renderWs = camZoom * this.host.dpr;
    const renderWtX = (w * 0.5 - camFocusX * camZoom) * this.host.dpr;
    const renderWtY = (h * 0.5 - camFocusY * camZoom) * this.host.dpr;
    this.host.setViewTransform(
      renderWs,
      renderWtX,
      renderWtY,
      camFocusX - camHalfW,
      camFocusX + camHalfW,
      camFocusY - camHalfH,
      camFocusY + camHalfH
    );

    ctx.save();
    ctx.setTransform(renderWs, 0, 0, renderWs, renderWtX, renderWtY);

    this.host.renderBackdrop(ctx, w, h);

    // Thin brass astrolabe dashed guide ahead of ship
    if (t < 6.28) {
      const guideAlpha = t < 5.9 ? 0.28 : Math.max(0, (6.28 - t) / 0.38) * 0.28;
      if (guideAlpha > 0.01) {
        ctx.save();
        ctx.strokeStyle = getAlphaRgba('232, 184, 75', guideAlpha);
        ctx.lineWidth = 1.25;
        ctx.setLineDash([6, 7]);
        ctx.beginPath();
        ctx.moveTo(this.host.player.x, this.host.player.y);
        const steps = 20;
        for (let s = 1; s <= steps; s++) {
          const st = t + ((6.35 - t) * s) / steps;
          const pt = this.getAct2ShipPose(st, w, h);
          ctx.lineTo(pt.x, pt.y);
        }
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.strokeStyle = getAlphaRgba('232, 184, 75', guideAlpha * 0.9);
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(w * 0.5, h * 0.5, 7, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Dimensional warp-exit rift behind incoming player ship (3.35s -> 4.45s)
    if (t < 4.45) {
      const riftLife = Math.max(0, 1 - (t - 3.35) / 1.1);
      const rx = w * 0.18;
      const ry = h * 0.76;
      const riftR = minDim * (0.14 + Math.sin((1 - riftLife) * Math.PI) * 0.08) * riftLife;
      if (riftR > 2) {
        ctx.save();
        if (this.host.effectiveQuality === 'high') {
          ctx.globalCompositeOperation = 'lighter';
          const magGlow = this.host.getGlowSprite('#E888FF', riftR * 2.1);
          ctx.globalAlpha = riftLife * 0.65;
          ctx.drawImage(magGlow, rx - riftR * 2.1, ry - riftR * 2.1, riftR * 4.2, riftR * 4.2);
          const whiteGlow = this.host.getGlowSprite('#FFFDF7', riftR * 1.1);
          ctx.globalAlpha = riftLife * 0.85;
          ctx.drawImage(whiteGlow, rx - riftR * 1.1, ry - riftR * 1.1, riftR * 2.2, riftR * 2.2);
        } else if (this.host.effectiveQuality === 'medium') {
          ctx.fillStyle = getAlphaRgba('232, 136, 255', riftLife * 0.25);
          ctx.beginPath();
          ctx.arc(rx, ry, riftR * 1.5, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.globalAlpha = 1;
        ctx.strokeStyle = getAlphaRgba('246, 211, 121', riftLife * 0.8);
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(rx, ry, riftR * 0.65, riftR * 1.15, -0.55, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Render incoming Sentinel Squadron
    for (const m of this.cutsceneSquadron) {
      if (!m.alive || m.alpha <= 0.01) continue;
      const e = m.enemy;
      const spriteNormal = this.host.getEnemySpriteNormal(e.type);
      const drawSize =
        e.type === 'BASTION' ? 68 : e.type === 'STRIKER' ? 54 : 46;

      ctx.save();
      ctx.globalAlpha = m.alpha;
      ctx.translate(e.x, e.y);
      this.host.renderEnemyThrusters(ctx, e, drawSize);
      if (spriteNormal) {
        ctx.rotate(e.angle + Math.PI / 2);
        ctx.drawImage(spriteNormal, -drawSize / 2, -drawSize / 2, drawSize, drawSize);
      }
      ctx.restore();
    }

    // Render slow-motion golden plasma bolts
    let boltsBatchOpen = false;
    for (let i = 0; i < this.cutsceneBolts.length; i++) {
      const b = this.cutsceneBolts[i];
      if (!b.active) continue;
      if (!boltsBatchOpen) {
        ctx.save();
        if (this.host.effectiveQuality !== 'low') {
          ctx.globalCompositeOperation = 'lighter';
        }
        boltsBatchOpen = true;
      }
      const boltSprite = this.ensureCutsceneBoltSprite();
      ctx.save();
      const ang = Math.atan2(b.vy, b.vx);
      ctx.translate(b.x, b.y);
      ctx.rotate(ang);
      ctx.drawImage(boltSprite, -22, -4.5, 34, 9);
      ctx.restore();
    }
    if (boltsBatchOpen) {
      ctx.restore();
    }

    // Render Player Solaris ship
    const arrivalBoost = t < 5.15 ? 1.85 : 1.05;
    const recoilX = this.host.player.x - Math.cos(this.host.player.angle) * this.host.player.recoil * 4;
    const recoilY = this.host.player.y - Math.sin(this.host.player.angle) * this.host.player.recoil * 4;
    ctx.save();
    ctx.translate(recoilX, recoilY);
    ctx.rotate(this.host.player.angle);
    this.host.drawShipHull(ctx, t < 5.15, arrivalBoost, false);
    ctx.restore();

    this.host.renderParticlesAndWaves(ctx);
    ctx.restore();

    // Slow-motion edge vignette via cached vignette canvas
    if (this.cutsceneTimeScale < 0.95) {
      const slowIntensity = (1 - this.cutsceneTimeScale) / 0.76;
      const vigCanvas = this.ensureCutsceneVignetteCache(w, h);
      ctx.save();
      ctx.globalAlpha = Math.min(1, Math.max(0, slowIntensity));
      ctx.drawImage(vigCanvas, 0, 0, w, h);
      ctx.restore();
    }

    if (this.cutsceneFlash > 0.01) {
      ctx.fillStyle = getAlphaRgba('255, 248, 232', Math.min(0.95, this.cutsceneFlash));
      ctx.fillRect(0, 0, w, h);
    }

    this.renderLetterbox(ctx, w, h, t);
  }

  private renderCutsceneSolaris3D(
    ctx: CanvasRenderingContext2D,
    cx: number,
    cy: number,
    scale: number,
    yaw: number,
    pitch: number,
    bank: number,
    engineHeat: number
  ): void {
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);
    const cosB = Math.cos(bank);
    const sinB = Math.sin(bank);
    const focal = 6.4;

    const proj = (lx: number, ly: number, lz: number): { x: number; y: number; z: number } => {
      const bx = lx * cosB - ly * sinB;
      const by = lx * sinB + ly * cosB;
      const bz = lz;
      const yx = -bx * cosY + bz * sinY;
      const yz = bx * sinY + bz * cosY;
      const yy = by;
      const py = yy * cosP - yz * sinP;
      const pz = yy * sinP + yz * cosP;
      const denom = Math.max(1.25, focal - pz);
      const f = focal / denom;
      return {
        x: cx + yx * scale * f,
        y: cy - py * scale * f,
        z: pz,
      };
    };

    const drawPoly = (
      pts: Array<{ x: number; y: number }>,
      fill: string | CanvasGradient,
      stroke?: string,
      lineWidth = 1.15
    ) => {
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = lineWidth;
        ctx.lineJoin = 'round';
        ctx.stroke();
      }
    };

    const drawThrusterFlame = (
      nozzle: { x: number; y: number },
      radius: number,
      heat: number
    ) => {
      const flicker = 0.88 + 0.12 * Math.sin(this.host.ambientTime * 52 + nozzle.x);
      const glowR = radius * (1.85 + heat * 1.4) * flicker;
      ctx.save();
      if (this.host.effectiveQuality === 'high') {
        ctx.globalCompositeOperation = 'lighter';
        const glowSprite = this.host.getGlowSprite(PALETTE.brass, glowR);
        ctx.drawImage(glowSprite, nozzle.x - glowR, nozzle.y - glowR, glowR * 2, glowR * 2);
      } else if (this.host.effectiveQuality === 'medium') {
        ctx.fillStyle = 'rgba(232, 184, 75, 0.45)';
        ctx.beginPath();
        ctx.arc(nozzle.x, nozzle.y, glowR * 0.65, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = '#FFFDF7';
      ctx.beginPath();
      ctx.arc(nozzle.x, nozzle.y, Math.max(1.4, radius * 0.65), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const drawPodRearNozzle = (side: -1 | 1) => {
      const podNozzle = proj(side * 0.52, -0.02, -0.95);
      const podR = Math.max(2, scale * 0.115);
      ctx.save();
      ctx.fillStyle = '#1E2534';
      ctx.strokeStyle = '#DFB047';
      ctx.lineWidth = Math.max(1, scale * 0.024);
      ctx.beginPath();
      ctx.ellipse(podNozzle.x, podNozzle.y, podR * 1.1, podR * 0.95, bank, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      drawThrusterFlame(podNozzle, podR * 0.88, engineHeat * 0.82);
    };

    const drawMainRearNozzle = () => {
      const rearTopL = proj(-0.24, 0.17, -0.98);
      const rearTopR = proj(0.24, 0.17, -0.98);
      const rearMidL = proj(-0.3, -0.02, -0.99);
      const rearMidR = proj(0.3, -0.02, -0.99);
      const rearBotL = proj(-0.22, -0.17, -0.98);
      const rearBotR = proj(0.22, -0.17, -0.98);
      drawPoly(
        [rearTopL, rearTopR, rearMidR, rearBotR, rearBotL, rearMidL],
        '#202736',
        '#DFB047',
        Math.max(1.2, scale * 0.025)
      );

      const archL = proj(-0.2, -0.14, -1.01);
      const archTL = proj(-0.14, 0.15, -1.01);
      const archTR = proj(0.14, 0.15, -1.01);
      const archR = proj(0.2, -0.14, -1.01);
      ctx.strokeStyle = '#F3D372';
      ctx.lineWidth = Math.max(1.4, scale * 0.032);
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(archL.x, archL.y);
      ctx.lineTo(archTL.x, archTL.y);
      ctx.lineTo(archTR.x, archTR.y);
      ctx.lineTo(archR.x, archR.y);
      ctx.stroke();

      const mainNozzle = proj(0, -0.02, -1.04);
      const mainR = Math.max(3, scale * 0.185);
      ctx.fillStyle = '#4A5264';
      ctx.strokeStyle = '#DFB047';
      ctx.lineWidth = Math.max(1.2, scale * 0.028);
      ctx.beginPath();
      ctx.ellipse(mainNozzle.x, mainNozzle.y, mainR * 1.12, mainR * 0.96, bank, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#141A24';
      ctx.beginPath();
      ctx.ellipse(mainNozzle.x, mainNozzle.y, mainR * 0.78, mainR * 0.66, bank, 0, Math.PI * 2);
      ctx.fill();

      drawThrusterFlame(mainNozzle, mainR * 1.12, engineHeat);
    };

    const drawWingAndPod = (side: -1 | 1) => {
      const hullLight = side > 0 ? '#EAE3D6' : '#DDD5C7';
      const hullMid = '#C8C0B2';
      const hullDark = '#8A909D';
      const goldMain = '#D6A53E';
      const goldBright = '#F4D478';

      const drawOuterWing = () => {
        const wRootF = proj(side * 0.64, 0.01, -0.2);
        const wRootR = proj(side * 0.64, -0.01, -0.84);
        const wTipR = proj(side * 1.38, -0.04, -0.82);
        const wTipF = proj(side * 1.33, -0.02, -0.54);

        const wBotRootF = proj(side * 0.64, -0.07, -0.22);
        const wBotRootR = proj(side * 0.64, -0.08, -0.84);
        const wBotTipR = proj(side * 1.38, -0.09, -0.82);
        const wBotTipF = proj(side * 1.33, -0.08, -0.54);

        drawPoly([wRootF, wTipF, wBotTipF, wBotRootF], hullDark, goldMain, 1.0);
        drawPoly([wTipF, wTipR, wBotTipR, wBotTipF], goldMain, goldBright, 1.0);
        drawPoly([wRootR, wTipR, wBotTipR, wBotRootR], hullDark, goldMain, 1.0);
        drawPoly([wRootF, wTipF, wTipR, wRootR], hullLight, '#B58B34', 1.15);

        const trimInF = proj(side * 0.66, 0.015, -0.24);
        const trimTipF = proj(side * 1.24, -0.015, -0.53);
        const trimTipR = proj(side * 1.28, -0.035, -0.80);
        const trimOutR = proj(side * 1.38, -0.04, -0.82);
        const trimOutF = proj(side * 1.33, -0.02, -0.54);
        drawPoly([wRootF, trimOutF, trimOutR, trimTipR, trimTipF, trimInF], goldMain, goldBright, 0.9);
      };

      const drawNacellePod = () => {
        const brInF = proj(side * 0.31, 0.06, -0.24);
        const brOutF = proj(side * 0.41, 0.06, -0.24);
        const brOutR = proj(side * 0.41, 0.04, -0.68);
        const brInR = proj(side * 0.31, 0.04, -0.68);
        drawPoly([brInF, brOutF, brOutR, brInR], hullMid, '#B58B34', 1.0);

        const pInTopF = proj(side * 0.39, 0.14, 0.20);
        const pOutTopF = proj(side * 0.65, 0.10, 0.14);
        const pOutBotF = proj(side * 0.65, -0.10, 0.14);
        const pInBotF = proj(side * 0.39, -0.13, 0.20);

        const pInTopR = proj(side * 0.39, 0.13, -0.91);
        const pOutTopR = proj(side * 0.65, 0.09, -0.89);
        const pOutBotR = proj(side * 0.65, -0.09, -0.89);
        const pInBotR = proj(side * 0.39, -0.12, -0.91);

        drawPoly([pOutTopF, pOutTopR, pOutBotR, pOutBotF], hullMid, '#B58B34', 1.1);
        drawPoly([pInTopF, pInTopR, pInBotR, pInBotF], hullDark, '#9A762B', 0.95);
        drawPoly([pInTopF, pOutTopF, pOutTopR, pInTopR], hullLight, '#C4963A', 1.15);

        const trimF1 = proj(side * 0.40, 0.145, 0.20);
        const trimF2 = proj(side * 0.65, 0.105, 0.14);
        const trimF3 = proj(side * 0.65, 0.10, 0.05);
        const trimF4 = proj(side * 0.40, 0.14, 0.10);
        drawPoly([trimF1, trimF2, trimF3, trimF4], goldMain, goldBright, 0.9);

        if (cosY > -0.22) {
          drawPoly([pInTopF, pOutTopF, pOutBotF, pInBotF], '#242B38', goldMain, 1.3);
          const inCenter = proj(side * 0.52, 0.0, 0.17);
          const inR = Math.max(2, scale * 0.095);
          ctx.fillStyle = '#121720';
          ctx.strokeStyle = '#6B7484';
          ctx.lineWidth = Math.max(1, scale * 0.02);
          ctx.beginPath();
          ctx.ellipse(inCenter.x, inCenter.y, inR * 0.95, inR * 0.85, bank, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#D6A53E';
          ctx.beginPath();
          ctx.arc(inCenter.x, inCenter.y, Math.max(1.2, inR * 0.25), 0, Math.PI * 2);
          ctx.fill();
        }
      };

      const wingDepth = proj(side * 1.0, 0, -0.55).z;
      const podDepth = proj(side * 0.52, 0, -0.35).z;
      if (wingDepth < podDepth) {
        drawOuterWing();
        drawNacellePod();
      } else {
        drawNacellePod();
        drawOuterWing();
      }

      if (cosY < 0.28) {
        drawPodRearNozzle(side);
      }
    };

    const drawFuselage = () => {
      const hullSun = '#F0EAE0';
      const hullMid = '#DFD7C8';
      const hullFlank = '#C5BDB0';
      const hullBelly = '#7B8290';
      const goldMain = '#D6A53E';
      const goldBright = '#F5D67B';
      const crimsonMain = '#BC4A3C';

      const noseTip = proj(0, -0.02, 1.54);

      const nCapL = proj(-0.13, 0.04, 1.32);
      const nCapR = proj(0.13, 0.04, 1.32);
      const nCapBL = proj(-0.12, -0.10, 1.30);
      const nCapBR = proj(0.12, -0.10, 1.30);

      const midL = proj(-0.24, 0.12, 0.90);
      const midR = proj(0.24, 0.12, 0.90);
      const midBL = proj(-0.23, -0.16, 0.88);
      const midBR = proj(0.23, -0.16, 0.88);

      const fwdL = proj(-0.31, 0.18, 0.46);
      const fwdR = proj(0.31, 0.18, 0.46);
      const fwdBL = proj(-0.30, -0.20, 0.45);
      const fwdBR = proj(0.30, -0.20, 0.45);

      const cMidL = proj(-0.35, 0.21, 0.02);
      const cMidR = proj(0.35, 0.21, 0.02);
      const cMidBL = proj(-0.34, -0.21, 0.02);
      const cMidBR = proj(0.34, -0.21, 0.02);

      const cRearL = proj(-0.35, 0.23, -0.34);
      const cRearR = proj(0.35, 0.23, -0.34);
      const cRearBL = proj(-0.33, -0.20, -0.34);
      const cRearBR = proj(0.33, -0.20, -0.34);

      const tailL = proj(-0.30, 0.19, -0.98);
      const tailR = proj(0.30, 0.19, -0.98);
      const tailBL = proj(-0.26, -0.17, -0.98);
      const tailBR = proj(0.26, -0.17, -0.98);

      drawPoly(
        [noseTip, nCapBL, midBL, fwdBL, cMidBL, cRearBL, tailBL, tailBR, cRearBR, cMidBR, fwdBR, midBR, nCapBR],
        hullBelly,
        '#9A762B',
        0.95
      );

      if (sinY <= 0) {
        drawPoly(
          [noseTip, nCapL, midL, fwdL, cMidL, cRearL, tailL, tailBL, cRearBL, cMidBL, fwdBL, midBL, nCapBL],
          hullFlank,
          '#B48B34',
          1.05
        );
        const rail1 = proj(-0.28, 0.10, 0.50);
        const rail2 = proj(-0.35, 0.11, -0.36);
        const rail3 = proj(-0.34, 0.03, -0.36);
        const rail4 = proj(-0.28, 0.03, 0.50);
        drawPoly([rail1, rail2, rail3, rail4], goldMain, goldBright, 0.85);
      } else {
        drawPoly(
          [noseTip, nCapR, midR, fwdR, cMidR, cRearR, tailR, tailBR, cRearBR, cMidBR, fwdBR, midBR, nCapBR],
          hullFlank,
          '#B48B34',
          1.05
        );
        const rail1 = proj(0.28, 0.10, 0.50);
        const rail2 = proj(0.35, 0.11, -0.36);
        const rail3 = proj(0.34, 0.03, -0.36);
        const rail4 = proj(0.28, 0.03, 0.50);
        drawPoly([rail1, rail2, rail3, rail4], goldMain, goldBright, 0.85);
      }

      drawPoly(
        [noseTip, nCapL, midL, fwdL, cMidL, cRearL, tailL, tailR, cRearR, cMidR, fwdR, midR, nCapR],
        hullSun,
        '#D1A23D',
        1.25
      );

      drawPoly([noseTip, nCapL, proj(0, 0.07, 1.34), nCapR], goldMain, goldBright, 1.0);
      const collarL = proj(-0.16, 0.07, 1.24);
      const collarC = proj(0, 0.11, 1.28);
      const collarR = proj(0.16, 0.07, 1.24);
      ctx.strokeStyle = goldMain;
      ctx.lineWidth = Math.max(1.5, scale * 0.034);
      ctx.beginPath();
      ctx.moveTo(collarL.x, collarL.y);
      ctx.quadraticCurveTo(collarC.x, collarC.y, collarR.x, collarR.y);
      ctx.stroke();

      const fSt1A = proj(-0.115, 0.105, 1.22);
      const fSt1B = proj(-0.024, 0.115, 1.24);
      const fSt1C = proj(-0.024, 0.19, 0.52);
      const fSt1D = proj(-0.135, 0.185, 0.52);
      drawPoly([fSt1A, fSt1B, fSt1C, fSt1D], crimsonMain);

      const fSt2A = proj(0.024, 0.115, 1.24);
      const fSt2B = proj(0.115, 0.105, 1.22);
      const fSt2C = proj(0.135, 0.185, 0.52);
      const fSt2D = proj(0.024, 0.19, 0.52);
      drawPoly([fSt2A, fSt2B, fSt2C, fSt2D], crimsonMain);

      const preCanL = proj(-0.30, 0.18, 0.48);
      const preCanC = proj(0, 0.215, 0.54);
      const preCanR = proj(0.30, 0.18, 0.48);
      ctx.strokeStyle = goldMain;
      ctx.lineWidth = Math.max(1.6, scale * 0.038);
      ctx.beginPath();
      ctx.moveTo(preCanL.x, preCanL.y);
      ctx.quadraticCurveTo(preCanC.x, preCanC.y, preCanR.x, preCanR.y);
      ctx.stroke();

      const drawAmberCanopy = () => {
        const baseF = proj(0, 0.21, 0.43);
        const baseFL = proj(-0.18, 0.21, 0.28);
        const baseL = proj(-0.22, 0.22, -0.02);
        const baseRL = proj(-0.18, 0.23, -0.26);
        const baseR0 = proj(0, 0.24, -0.30);
        const baseRR = proj(0.18, 0.23, -0.26);
        const baseR = proj(0.22, 0.22, -0.02);
        const baseFR = proj(0.18, 0.21, 0.28);

        const domeF = proj(0, 0.31, 0.25);
        const domeApex = proj(0, 0.44, 0.02);
        const domeB = proj(0, 0.37, -0.22);
        const domeL = proj(-0.14, 0.36, -0.02);
        const domeR = proj(0.14, 0.36, -0.02);

        const glassGrad = ctx.createLinearGradient(domeL.x, domeApex.y, domeR.x, baseF.y);
        glassGrad.addColorStop(0, '#D48638');
        glassGrad.addColorStop(0.45, '#8E4E1E');
        glassGrad.addColorStop(1, '#3B1E0D');
        drawPoly([baseF, baseFL, domeL, domeB, baseR0, domeR, baseFR], glassGrad);
        drawPoly([baseF, baseFL, baseL, baseRL, baseR0, baseRR, baseR, baseFR], glassGrad);
        drawPoly([baseFL, baseL, domeB, domeApex, domeF], '#A65E26');
        drawPoly([baseF, domeF, domeApex, domeR, baseFR], '#733D18');
        drawPoly([domeApex, domeB, baseRL, baseL], '#5B2E11');
        drawPoly([domeApex, domeB, baseRR, baseR], '#4D260E');

        const seatTopL = proj(-0.07, 0.33, -0.10);
        const seatTopR = proj(0.07, 0.33, -0.10);
        const seatBotR = proj(0.09, 0.24, -0.12);
        const seatBotL = proj(-0.09, 0.24, -0.12);
        drawPoly([seatTopL, seatTopR, seatBotR, seatBotL], 'rgba(182, 102, 42, 0.65)', 'rgba(62, 30, 12, 0.5)', 0.9);

        ctx.save();
        if (this.host.effectiveQuality !== 'low') {
          ctx.globalCompositeOperation = 'lighter';
        }
        const sheenGrad = ctx.createRadialGradient(
          domeF.x,
          domeApex.y,
          1,
          domeApex.x,
          domeApex.y,
          Math.max(4, scale * 0.24)
        );
        sheenGrad.addColorStop(0, 'rgba(255, 245, 224, 0.72)');
        sheenGrad.addColorStop(0.45, 'rgba(240, 172, 255, 0.34)');
        sheenGrad.addColorStop(1, 'rgba(232, 184, 75, 0)');
        ctx.fillStyle = sheenGrad;
        ctx.beginPath();
        ctx.ellipse(
          (domeF.x + domeApex.x) * 0.5,
          (domeF.y + domeApex.y) * 0.5,
          Math.max(3, scale * 0.14),
          Math.max(2, scale * 0.075),
          -0.45,
          0,
          Math.PI * 2
        );
        ctx.fill();
        ctx.restore();

        ctx.strokeStyle = goldMain;
        ctx.lineWidth = Math.max(1.6, scale * 0.042);
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(baseF.x, baseF.y);
        ctx.lineTo(baseFL.x, baseFL.y);
        ctx.lineTo(baseL.x, baseL.y);
        ctx.lineTo(baseRL.x, baseRL.y);
        ctx.lineTo(baseR0.x, baseR0.y);
        ctx.lineTo(baseRR.x, baseRR.y);
        ctx.lineTo(baseR.x, baseR.y);
        ctx.lineTo(baseFR.x, baseFR.y);
        ctx.closePath();
        ctx.stroke();

        ctx.strokeStyle = goldBright;
        ctx.lineWidth = Math.max(1.2, scale * 0.028);
        ctx.beginPath();
        ctx.moveTo(baseL.x, baseL.y);
        ctx.quadraticCurveTo(domeB.x, domeB.y - scale * 0.04, baseR.x, baseR.y);
        ctx.stroke();
      };

      const drawRearTurtleback = () => {
        const tbFL = proj(-0.24, 0.27, -0.34);
        const tbFR = proj(0.24, 0.27, -0.34);
        const tbRL = proj(-0.22, 0.21, -0.96);
        const tbRR = proj(0.22, 0.21, -0.96);
        const tbCollarC = proj(0, 0.30, -0.32);

        drawPoly([cRearL, tbFL, tbRL, tailL], hullMid, '#B58B34', 1.0);
        drawPoly([cRearR, tbFR, tbRR, tailR], hullMid, '#B58B34', 1.0);
        drawPoly([tbFL, tbCollarC, tbFR, tbRR, tbRL], hullSun, goldMain, 1.2);

        const rSt1A = proj(-0.11, 0.275, -0.38);
        const rSt1B = proj(-0.024, 0.275, -0.38);
        const rSt1C = proj(-0.024, 0.215, -0.95);
        const rSt1D = proj(-0.105, 0.215, -0.95);
        drawPoly([rSt1A, rSt1B, rSt1C, rSt1D], crimsonMain);

        const rSt2A = proj(0.024, 0.275, -0.38);
        const rSt2B = proj(0.11, 0.275, -0.38);
        const rSt2C = proj(0.105, 0.215, -0.95);
        const rSt2D = proj(0.024, 0.215, -0.95);
        drawPoly([rSt2A, rSt2B, rSt2C, rSt2D], crimsonMain);

        ctx.strokeStyle = goldMain;
        ctx.lineWidth = Math.max(1.6, scale * 0.038);
        ctx.beginPath();
        ctx.moveTo(tbFL.x, tbFL.y);
        ctx.quadraticCurveTo(tbCollarC.x, tbCollarC.y, tbFR.x, tbFR.y);
        ctx.stroke();
      };

      if (cosY < -0.35) {
        drawAmberCanopy();
        drawRearTurtleback();
      } else {
        drawRearTurtleback();
        drawAmberCanopy();
      }

      if (cosY < 0.22) {
        drawMainRearNozzle();
      }
    };

    if (sinY <= 0) {
      drawWingAndPod(1);
      drawFuselage();
      drawWingAndPod(-1);
    } else {
      drawWingAndPod(-1);
      drawFuselage();
      drawWingAndPod(1);
    }
  }

  private renderLetterbox(ctx: CanvasRenderingContext2D, w: number, h: number, t: number): void {
    const inEase = 1 - Math.pow(1 - Math.min(1, t / 0.42), 3);
    const outRaw = Math.min(1, Math.max(0, (t - (this.cutsceneDuration - 0.42)) / 0.42));
    const outEase =
      1 - (outRaw < 0.5 ? 4 * outRaw * outRaw * outRaw : 1 - Math.pow(-2 * outRaw + 2, 3) / 2);
    const barH = Math.min(h * 0.11, 64) * inEase * outEase;
    if (barH <= 0.5) return;

    ctx.fillStyle = '#04070E';
    ctx.fillRect(0, 0, w, barH);
    ctx.fillRect(0, h - barH, w, barH);

    ctx.strokeStyle = 'rgba(232, 184, 75, 0.28)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, barH);
    ctx.lineTo(w, barH);
    ctx.moveTo(0, h - barH);
    ctx.lineTo(w, h - barH);
    ctx.stroke();
  }
}
