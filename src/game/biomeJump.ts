/**
 * Salto de bioma (hiperespaço): constantes, trajetória da nave e desenho dos portais/clarão.
 * Funções puras: o estado (tempo, pontos de entrada) continua no engine e é passado aqui.
 */

// Salto de bioma (hiperespaço) ao mudar de cenário: carga, clarão (troca escondida) e chegada.
export const BIOME_JUMP_PEAK_SEC = 1.0; // nave entra no portal de entrada e clarão atinge o pico
export const BIOME_JUMP_ARRIVE_SEC = 1.15; // nave emerge do portal de saída (sob o clarão)
export const BIOME_JUMP_CURVE_SEC = 1.7; // tempo da curva de saída
export const BIOME_JUMP_SETTLE_DUR_SEC = 1.3; // tempo para assentar no centro
export const BIOME_JUMP_SETTLE_SEC = BIOME_JUMP_ARRIVE_SEC + BIOME_JUMP_CURVE_SEC; // 2.85s
export const BIOME_JUMP_TOTAL_SEC = BIOME_JUMP_SETTLE_SEC + BIOME_JUMP_SETTLE_DUR_SEC; // 4.15s
export const BIOME_JUMP_PORTAL_CLOSE_START_SEC = BIOME_JUMP_ARRIVE_SEC + 0.15; // 1.30s
export const BIOME_JUMP_PORTAL_CLOSE_SEC = 1.1; // portal de saída se desfaz em 1,1 s
export const BIOME_JUMP_THRUSTER_SEC = 1.8; // chama forte (1,85) por 1,8 s, depois normal
export const BIOME_JUMP_ZOOM_PEAK = 1.2; // aproximação da câmera na troca de bioma

export interface BiomeJumpState {
  t: number;
  fromX: number;
  fromY: number;
  fromAngle: number;
  entryX: number;
  entryY: number;
  entryAngle: number;
}

export interface BiomeJumpPose {
  x: number;
  y: number;
  angle: number;
  scaleX: number;
  scaleY: number;
}

export interface BiomeJumpTransform {
  ws: number;
  tx: number;
  ty: number;
}

const smooth = (x: number) => x * x * (3 - 2 * x);

/** Entrada no portal magenta/dourado à frente, troca de bioma no clarão e saída pelo portal traseiro (1,7s curva + 1,3s assentar). */
export function computeBiomeJumpPose(s: BiomeJumpState, w: number, h: number, out: BiomeJumpPose): BiomeJumpPose {
  const t = s.t;
  const cx = w * 0.5;
  const cy = h * 0.5;

  if (t < BIOME_JUMP_PEAK_SEC) {
    // Entrada: alinha na frente do portal magenta/dourado e mergulha dentro dele.
    const entryAngle = s.entryAngle;
    const turn = smooth(Math.min(1, t / 0.42));
    const dAng = Math.atan2(Math.sin(entryAngle - s.fromAngle), Math.cos(entryAngle - s.fromAngle));
    out.angle = s.fromAngle + dAng * turn;
    const baseX = s.fromX + (cx - s.fromX) * turn;
    const baseY = s.fromY + (cy - s.fromY) * turn;
    const runRaw = Math.max(0, (t - 0.42) / (BIOME_JUMP_PEAK_SEC - 0.42));
    const dive = Math.pow(runRaw, 2.0);
    out.x = baseX + (s.entryX - baseX) * dive;
    out.y = baseY + (s.entryY - baseY) * dive;
    const shrink = runRaw < 0.55 ? 1 : Math.max(0.001, 1 - (runRaw - 0.55) / 0.45);
    out.scaleX = (1 + 0.85 * runRaw) * shrink;
    out.scaleY = Math.max(0.001, (1 - 0.25 * runRaw) * shrink);
    return out;
  }

  const p0x = w * 0.16;
  const p0y = h * 0.79;
  const p1x = w * 0.27;
  const p1y = h * 0.745;
  const p2x = w * 0.5;
  const p2y = h * 0.52;

  if (t < BIOME_JUMP_ARRIVE_SEC) {
    // Escondida sob o clarão, pronta para emergir do portal de saída.
    out.x = p0x;
    out.y = p0y;
    out.angle = Math.atan2(p1y - p0y, p1x - p0x);
    out.scaleX = 0.001;
    out.scaleY = 0.001;
    return out;
  }

  const grow = Math.min(1, 0.35 + ((t - BIOME_JUMP_ARRIVE_SEC) / 0.35) * 0.65);
  const stretch = 1 + 0.45 * (1 - Math.min(1, (t - BIOME_JUMP_ARRIVE_SEC) / 0.65));
  out.scaleX = grow * stretch;
  out.scaleY = grow;

  if (t < BIOME_JUMP_SETTLE_SEC) {
    const u = Math.min(1, Math.max(0, (t - BIOME_JUMP_ARRIVE_SEC) / BIOME_JUMP_CURVE_SEC));
    const sPar = 0.72 * u + 0.28 * (1 - Math.pow(1 - u, 2));
    const inv = 1 - sPar;
    out.x = inv * inv * p0x + 2 * inv * sPar * p1x + sPar * sPar * p2x;
    out.y = inv * inv * p0y + 2 * inv * sPar * p1y + sPar * sPar * p2y;
    const dx = 2 * inv * (p1x - p0x) + 2 * sPar * (p2x - p1x);
    const dy = 2 * inv * (p1y - p0y) + 2 * sPar * (p2y - p1y);
    out.angle = Math.atan2(dy, dx);
    return out;
  }

  const u = Math.min(1, (t - BIOME_JUMP_SETTLE_SEC) / BIOME_JUMP_SETTLE_DUR_SEC);
  const ease = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
  const inv = 1 - ease;
  const c2x = w * 0.53;
  const c2y = h * 0.506;
  out.x = inv * inv * p2x + 2 * inv * ease * c2x + ease * ease * cx;
  out.y = inv * inv * p2y + 2 * inv * ease * c2y + ease * ease * cy;
  const endAngleA = Math.atan2(p2y - p1y, p2x - p1x);
  out.angle = endAngleA + (-Math.PI / 2 - endAngleA) * smooth(u);
  return out;
}

/** Portal espacial magenta e dourado com anéis giratórios e desfazimento suave. */
export function drawBiomePortal(
  ctx: CanvasRenderingContext2D,
  tr: BiomeJumpTransform,
  x: number,
  y: number,
  angle: number,
  openProgress: number,
  time: number,
  dissolveProgress: number,
  layer: 'back' | 'front',
  isEntry: boolean
): void {
  const smoothOpen = openProgress * openProgress * (3 - 2 * openProgress);
  const fade = Math.max(0, 1 - dissolveProgress);
  const alpha = smoothOpen * fade * fade;
  if (alpha <= 0.01) return;

  const expand = 1 + dissolveProgress * 0.42;
  const radius = 58 * smoothOpen * expand;

  ctx.save();
  ctx.setTransform(tr.ws, 0, 0, tr.ws, tr.tx, tr.ty);
  ctx.translate(x, y);
  ctx.rotate(angle);
  // Perspectiva elíptica perpendicular à direção de viagem da nave
  ctx.scale(0.46, 1);

  if (layer === 'back') {
    // Halo externo magenta difuso
    const halo = ctx.createRadialGradient(0, 0, radius * 0.35, 0, 0, radius * 1.48);
    halo.addColorStop(0, `rgba(232, 121, 249, ${(0.72 * alpha).toFixed(3)})`);
    halo.addColorStop(0.55, `rgba(192, 38, 211, ${(0.42 * alpha).toFixed(3)})`);
    halo.addColorStop(1, 'rgba(192, 38, 211, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.48, 0, Math.PI * 2);
    ctx.fill();

    // Núcleo profundo do portal (vórtice magenta -> centro dourado)
    const core = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 0.94);
    core.addColorStop(0, `rgba(255, 242, 200, ${(0.88 * alpha).toFixed(3)})`);
    core.addColorStop(0.32, `rgba(232, 121, 249, ${(0.78 * alpha).toFixed(3)})`);
    core.addColorStop(0.75, `rgba(76, 29, 149, ${(0.92 * alpha).toFixed(3)})`);
    core.addColorStop(1, `rgba(232, 184, 75, ${(0.95 * alpha).toFixed(3)})`);
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.94, 0, Math.PI * 2);
    ctx.fill();

    // Anel interno magenta girando anti-horário
    ctx.save();
    ctx.rotate(-time * 3.8);
    ctx.strokeStyle = `rgba(240, 171, 252, ${(0.9 * alpha).toFixed(3)})`;
    ctx.lineWidth = 4.2;
    ctx.setLineDash([radius * 0.48, radius * 0.24]);
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.78, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Anel externo dourado sólido
    ctx.strokeStyle = `rgba(232, 184, 75, ${(0.96 * alpha).toFixed(3)})`;
    ctx.lineWidth = 5.2;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.98, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    // Borda frontal fixa do lado da nave (efeito 3D real ao entrar/sair) com traços dourados animados
    const lipStart = isEntry ? Math.PI * 0.52 : -Math.PI * 0.48;
    const lipEnd = isEntry ? Math.PI * 1.48 : Math.PI * 0.48;

    ctx.strokeStyle = `rgba(246, 220, 147, ${(0.95 * alpha).toFixed(3)})`;
    ctx.lineWidth = 4.6;
    ctx.setLineDash([radius * 0.52, radius * 0.3]);
    ctx.lineDashOffset = -time * 52;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.02, lipStart, lipEnd);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = `rgba(217, 70, 239, ${(0.9 * alpha).toFixed(3)})`;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.9, lipStart + 0.08, lipEnd - 0.08);
    ctx.stroke();
  }

  ctx.restore();
}

/** Desenha uma metade (halo/vórtice ou anel frontal) dos portais de entrada e saída em coordenadas de mundo. */
export function renderBiomeJumpPortals(
  ctx: CanvasRenderingContext2D,
  s: BiomeJumpState,
  w: number,
  h: number,
  tr: BiomeJumpTransform,
  layer: 'back' | 'front'
): void {
  const t = s.t;
  if (t < BIOME_JUMP_PEAK_SEC) {
    const open = Math.min(1, t / 0.28);
    drawBiomePortal(ctx, tr, s.entryX, s.entryY, s.entryAngle, open, t, 0, layer, true);
    return;
  }
  const closeEnd = BIOME_JUMP_PORTAL_CLOSE_START_SEC + BIOME_JUMP_PORTAL_CLOSE_SEC;
  // O anel frontal do portal de saída some logo após a nave emergir.
  const visible = layer === 'back' ? t < closeEnd : t < closeEnd && t < BIOME_JUMP_ARRIVE_SEC + 0.12;
  if (!visible) return;
  const p0x = w * 0.16;
  const p0y = h * 0.79;
  const exitAngle = Math.atan2(h * 0.745 - p0y, w * 0.27 - p0x);
  const dissolve =
    t <= BIOME_JUMP_PORTAL_CLOSE_START_SEC
      ? 0
      : Math.min(1, (t - BIOME_JUMP_PORTAL_CLOSE_START_SEC) / BIOME_JUMP_PORTAL_CLOSE_SEC);
  drawBiomePortal(ctx, tr, p0x, p0y, exitAngle, 1, t, dissolve, layer, false);
}

/** Impacto de troca de bioma: apenas o clarão puro no pico (sem faixas, fundo escuro, tremor ou ondas de choque). */
export function renderBiomeJumpFlash(ctx: CanvasRenderingContext2D, t: number, w: number, h: number): void {
  const peak = BIOME_JUMP_PEAK_SEC;
  let flash = 0;
  if (t >= peak - 0.18 && t < peak) flash = (t - (peak - 0.18)) / 0.18;
  else if (t >= peak && t < peak + 0.58) flash = 1 - (t - peak) / 0.58;
  flash = Math.max(0, Math.min(1, flash));

  if (flash <= 0.01) return;
  ctx.save();
  ctx.fillStyle = `rgba(255, 246, 232, ${(0.95 * flash).toFixed(3)})`;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}
