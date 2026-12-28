/**
 * Cenário de combate: tipos e construção dos caches offscreen (nebulosa e corpos celestes).
 * Funções sem estado do engine: recebem qualidade/escala e devolvem o cache pronto.
 */
import type { EffectiveQuality } from './types';

export interface CombatNebula {
  normX: number;
  normY: number;
  scale: number;
  rotation: number;
  coreRgb: string;
  midRgb: string;
  accentRgb: string;
  lobes: Array<{
    dx: number;
    dy: number;
    rx: number;
    ry: number;
    rot: number;
    colorIdx: 0 | 1 | 2;
    alpha: number;
  }>;
}

export interface NebulaCache {
  canvas: HTMLCanvasElement;
  offsetX: number;
  offsetY: number;
  width: number;
  height: number;
  maxDim: number;
  quality: EffectiveQuality;
}

export type SceneryBody =
  | {
      kind: 'planet';
      normX: number;
      normY: number;
      scale: number;
      clearance: number;
      lightAngle: number;
      litHex: string;
      midHex: string;
      darkHex: string;
      rimRgb: string;
      bandRgb: string;
      hasRings: boolean;
      ringTilt: number;
    }
  | {
      kind: 'moon';
      normX: number;
      normY: number;
      scale: number;
      clearance: number;
      lightAngle: number;
      litHex: string;
      midHex: string;
      darkHex: string;
      rimRgb: string;
      craters: Array<{ dx: number; dy: number; r: number }>;
    }
  | {
      kind: 'star_body';
      normX: number;
      normY: number;
      scale: number;
      clearance: number;
      coreHex: string;
      coronaRgb: string;
      rayAngle: number;
      pulseOffset: number;
    }
  | {
      kind: 'black_hole';
      normX: number;
      normY: number;
      scale: number;
      clearance: number;
      diskTilt: number;
      accretionRgb: string;
      secondaryRgb: string;
      hotRgb: string;
      spinDir: 1 | -1;
      flareSide: 1 | -1;
      debris: Array<{
        angleOffset: number;
        orbitMul: number;
        speed: number;
        sizeMul: number;
        rotOffset: number;
        rotSpeed: number;
        pts: Array<{ a: number; r: number }>;
      }>;
    };

export type SceneryBodyCache =
  | {
      kind: 'simple';
      br: number;
      quality: EffectiveQuality;
      dpr: number;
      canvas: HTMLCanvasElement;
      halfSize: number;
    }
  | {
      kind: 'black_hole';
      br: number;
      quality: EffectiveQuality;
      dpr: number;
      halfSize: number;
      backCanvas: HTMLCanvasElement;
      frontCanvas: HTMLCanvasElement;
      streakCanvas: HTMLCanvasElement | null;
      streakHalfW: number;
      streakHalfH: number;
    };

/** Reconstrói a nebulosa em meia resolução. Devolve null em qualidade baixa ou sem lóbulos. */
export function buildNebulaCache(
  neb: CombatNebula,
  w: number,
  h: number,
  quality: EffectiveQuality,
  reuseCanvas: HTMLCanvasElement | null
): NebulaCache | null {
        if (w <= 0 || h <= 0 || quality === 'low' || neb.lobes.length === 0) {
      return null;
    }
    const maxDim = Math.max(w, h);
    const nebBaseR = maxDim * neb.scale;
    const lobeStep = quality === 'medium' ? 2 : 1;

    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    for (let i = 0; i < neb.lobes.length; i += lobeStep) {
      const lobe = neb.lobes[i];
      const lx = lobe.dx * nebBaseR;
      const ly = lobe.dy * nebBaseR;
      const lrX = lobe.rx * nebBaseR;
      const lrY = lobe.ry * nebBaseR;
      const cosR = Math.cos(lobe.rot);
      const sinR = Math.sin(lobe.rot);
      const halfW = Math.hypot(lrX * cosR, lrY * sinR);
      const halfH = Math.hypot(lrX * sinR, lrY * cosR);
      if (lx - halfW < minX) minX = lx - halfW;
      if (lx + halfW > maxX) maxX = lx + halfW;
      if (ly - halfH < minY) minY = ly - halfH;
      if (ly + halfH > maxY) maxY = ly + halfH;
    }

    if (!Number.isFinite(minX) || !Number.isFinite(maxX)) {
      return null;
    }

    const pad = 2;
    minX = Math.floor(minX - pad);
    minY = Math.floor(minY - pad);
    maxX = Math.ceil(maxX + pad);
    maxY = Math.ceil(maxY + pad);

    const boxW = Math.max(4, maxX - minX);
    const boxH = Math.max(4, maxY - minY);
    const cacheW = Math.max(2, Math.ceil(boxW * 0.5));
    const cacheH = Math.max(2, Math.ceil(boxH * 0.5));

    const canvas = reuseCanvas ?? document.createElement('canvas');
    canvas.width = cacheW;
    canvas.height = cacheH;
    const nctx = canvas.getContext('2d');
    if (nctx) {
      nctx.clearRect(0, 0, cacheW, cacheH);
      nctx.save();
      nctx.scale(cacheW / boxW, cacheH / boxH);
      nctx.translate(-minX, -minY);
      nctx.globalCompositeOperation = 'screen';

      for (let i = 0; i < neb.lobes.length; i += lobeStep) {
        const lobe = neb.lobes[i];
        const rgb =
          lobe.colorIdx === 0 ? neb.coreRgb : lobe.colorIdx === 1 ? neb.midRgb : neb.accentRgb;
        const lx = lobe.dx * nebBaseR;
        const ly = lobe.dy * nebBaseR;
        const lrX = lobe.rx * nebBaseR;
        const lrY = lobe.ry * nebBaseR;

        nctx.save();
        nctx.translate(lx, ly);
        nctx.rotate(lobe.rot);
        nctx.scale(1, lrY / lrX);
        const nGrad = nctx.createRadialGradient(0, 0, lrX * 0.04, 0, 0, lrX);
        nGrad.addColorStop(0, `rgba(${rgb}, ${Math.min(1, lobe.alpha * 1.28).toFixed(3)})`);
        nGrad.addColorStop(0.42, `rgba(${rgb}, ${Math.min(1, lobe.alpha * 0.68).toFixed(3)})`);
        nGrad.addColorStop(1, `rgba(${rgb}, 0)`);
        nctx.fillStyle = nGrad;
        nctx.beginPath();
        nctx.arc(0, 0, lrX, 0, Math.PI * 2);
        nctx.fill();
        nctx.restore();
      }
      nctx.restore();
    }

    return {
      canvas,
      offsetX: minX,
      offsetY: minY,
      width: boxW,
      height: boxH,
      maxDim,
      quality: quality,
    };
}

/** Gera o sprite offscreen de um corpo celeste (estrela, planeta, lua ou buraco negro), reaproveitando os canvases do cache anterior. */
export function buildSceneryBodyCache(
  body: SceneryBody,
  br: number,
  resScale: number,
  quality: EffectiveQuality,
  existing: SceneryBodyCache | null
): SceneryBodyCache {
    if (body.kind === 'star_body') {
      const coronaR = br * 2.35;
      const halfSize = Math.ceil(coronaR) + 2;
      const size = halfSize * 2;
      const canvas =
        existing && existing.kind === 'simple' ? existing.canvas : document.createElement('canvas');
      canvas.width = Math.ceil(size * resScale);
      canvas.height = Math.ceil(size * resScale);
      const sctx = canvas.getContext('2d');
      if (sctx) {
        sctx.clearRect(0, 0, canvas.width, canvas.height);
        sctx.save();
        sctx.scale(resScale, resScale);
        sctx.translate(halfSize, halfSize);

        const halo = sctx.createRadialGradient(0, 0, br * 0.12, 0, 0, coronaR);
        halo.addColorStop(0, body.coreHex);
        halo.addColorStop(0.24, `rgba(${body.coronaRgb}, 0.72)`);
        halo.addColorStop(0.55, `rgba(${body.coronaRgb}, 0.22)`);
        halo.addColorStop(1, `rgba(${body.coronaRgb}, 0)`);
        sctx.fillStyle = halo;
        sctx.beginPath();
        sctx.arc(0, 0, coronaR, 0, Math.PI * 2);
        sctx.fill();

        sctx.rotate(body.rayAngle);
        sctx.fillStyle = `rgba(${body.coronaRgb}, 0.48)`;
        for (let r = 0; r < 2; r++) {
          sctx.rotate(Math.PI * 0.5);
          sctx.beginPath();
          sctx.ellipse(0, 0, coronaR * 0.92, Math.max(1.2, br * 0.09), 0, 0, Math.PI * 2);
          sctx.fill();
        }

        sctx.fillStyle = body.coreHex;
        sctx.beginPath();
        sctx.arc(0, 0, br * 0.42, 0, Math.PI * 2);
        sctx.fill();
        sctx.restore();
      }
      const entry = { kind: 'simple' as const, br, quality, dpr: resScale, canvas, halfSize };
      return entry;
    }

    if (body.kind === 'moon') {
      const halfSize = Math.ceil(br) + 2;
      const size = halfSize * 2;
      const lx = Math.cos(body.lightAngle);
      const ly = Math.sin(body.lightAngle);
      const canvas =
        existing && existing.kind === 'simple' ? existing.canvas : document.createElement('canvas');
      canvas.width = Math.ceil(size * resScale);
      canvas.height = Math.ceil(size * resScale);
      const mctx = canvas.getContext('2d');
      if (mctx) {
        mctx.clearRect(0, 0, canvas.width, canvas.height);
        mctx.save();
        mctx.scale(resScale, resScale);
        mctx.translate(halfSize, halfSize);
        mctx.beginPath();
        mctx.arc(0, 0, br, 0, Math.PI * 2);
        mctx.clip();

        const moonGrad = mctx.createRadialGradient(
          lx * br * 0.42,
          ly * br * 0.42,
          br * 0.06,
          -lx * br * 0.25,
          -ly * br * 0.25,
          br * 1.32
        );
        moonGrad.addColorStop(0, body.litHex);
        moonGrad.addColorStop(0.5, body.midHex);
        moonGrad.addColorStop(0.88, body.darkHex);
        moonGrad.addColorStop(1, '#060A13');
        mctx.fillStyle = moonGrad;
        mctx.fillRect(-br - 1, -br - 1, br * 2 + 2, br * 2 + 2);

        for (let c = 0; c < body.craters.length; c++) {
          const cr = body.craters[c];
          const cx0 = cr.dx * br;
          const cy0 = cr.dy * br;
          const cRad = cr.r * br;
          mctx.fillStyle = 'rgba(7, 11, 20, 0.26)';
          mctx.beginPath();
          mctx.arc(cx0, cy0, cRad, 0, Math.PI * 2);
          mctx.fill();
          mctx.strokeStyle = `rgba(${body.rimRgb}, 0.22)`;
          mctx.lineWidth = 0.8;
          mctx.beginPath();
          mctx.arc(cx0, cy0, cRad, body.lightAngle - 1.1, body.lightAngle + 1.1);
          mctx.stroke();
        }

        const mNight = mctx.createRadialGradient(
          lx * br * 0.55,
          ly * br * 0.55,
          br * 0.3,
          0,
          0,
          br * 1.04
        );
        mNight.addColorStop(0, 'rgba(7, 11, 20, 0)');
        mNight.addColorStop(0.76, 'rgba(7, 11, 20, 0.42)');
        mNight.addColorStop(1, 'rgba(7, 11, 20, 0.84)');
        mctx.fillStyle = mNight;
        mctx.fillRect(-br - 1, -br - 1, br * 2 + 2, br * 2 + 2);
        mctx.restore();
      }
      const entry = { kind: 'simple' as const, br, quality, dpr: resScale, canvas, halfSize };
      return entry;
    }

    if (body.kind === 'planet') {
      const plR = br;
      const halfSize = Math.ceil(body.hasRings ? plR * 2.15 : plR * 1.52) + 2;
      const size = halfSize * 2;
      const lx = Math.cos(body.lightAngle);
      const ly = Math.sin(body.lightAngle);
      const canvas =
        existing && existing.kind === 'simple' ? existing.canvas : document.createElement('canvas');
      canvas.width = Math.ceil(size * resScale);
      canvas.height = Math.ceil(size * resScale);
      const pctx = canvas.getContext('2d');
      if (pctx) {
        pctx.clearRect(0, 0, canvas.width, canvas.height);
        pctx.save();
        pctx.scale(resScale, resScale);
        pctx.translate(halfSize, halfSize);

        const atmoHalo = pctx.createRadialGradient(
          lx * plR * 0.28,
          ly * plR * 0.28,
          plR * 0.85,
          0,
          0,
          plR * 1.48
        );
        atmoHalo.addColorStop(0, `rgba(${body.rimRgb}, 0.22)`);
        atmoHalo.addColorStop(0.55, `rgba(${body.rimRgb}, 0.07)`);
        atmoHalo.addColorStop(1, `rgba(${body.rimRgb}, 0)`);
        pctx.fillStyle = atmoHalo;
        pctx.beginPath();
        pctx.arc(0, 0, plR * 1.48, 0, Math.PI * 2);
        pctx.fill();

        if (body.hasRings) {
          pctx.save();
          pctx.rotate(body.ringTilt);
          pctx.strokeStyle = `rgba(${body.rimRgb}, 0.28)`;
          pctx.lineWidth = Math.max(2.2, plR * 0.14);
          pctx.beginPath();
          pctx.ellipse(0, 0, plR * 2.05, plR * 0.46, 0, Math.PI, Math.PI * 2);
          pctx.stroke();
          pctx.strokeStyle = `rgba(${body.bandRgb}, 0.14)`;
          pctx.lineWidth = Math.max(1.2, plR * 0.06);
          pctx.beginPath();
          pctx.ellipse(0, 0, plR * 1.72, plR * 0.38, 0, Math.PI, Math.PI * 2);
          pctx.stroke();
          pctx.restore();
        }

        pctx.save();
        pctx.beginPath();
        pctx.arc(0, 0, plR, 0, Math.PI * 2);
        pctx.clip();

        const sphereGrad = pctx.createRadialGradient(
          lx * plR * 0.45,
          ly * plR * 0.45,
          plR * 0.08,
          -lx * plR * 0.25,
          -ly * plR * 0.25,
          plR * 1.38
        );
        sphereGrad.addColorStop(0, body.litHex);
        sphereGrad.addColorStop(0.46, body.midHex);
        sphereGrad.addColorStop(0.86, body.darkHex);
        sphereGrad.addColorStop(1, '#070B14');
        pctx.fillStyle = sphereGrad;
        pctx.fillRect(-plR - 2, -plR - 2, plR * 2 + 4, plR * 2 + 4);

        pctx.save();
        pctx.rotate(body.ringTilt * 0.65);
        pctx.fillStyle = `rgba(${body.bandRgb}, 0.11)`;
        pctx.fillRect(-plR * 1.1, -plR * 0.38, plR * 2.2, plR * 0.14);
        pctx.fillStyle = `rgba(${body.bandRgb}, 0.07)`;
        pctx.fillRect(-plR * 1.1, plR * 0.1, plR * 2.2, plR * 0.18);
        pctx.restore();

        const nightGrad = pctx.createRadialGradient(
          lx * plR * 0.55,
          ly * plR * 0.55,
          plR * 0.35,
          0,
          0,
          plR * 1.05
        );
        nightGrad.addColorStop(0, 'rgba(7, 11, 20, 0)');
        nightGrad.addColorStop(0.75, 'rgba(7, 11, 20, 0.38)');
        nightGrad.addColorStop(1, 'rgba(7, 11, 20, 0.82)');
        pctx.fillStyle = nightGrad;
        pctx.fillRect(-plR - 2, -plR - 2, plR * 2 + 4, plR * 2 + 4);

        pctx.strokeStyle = `rgba(${body.rimRgb}, 0.45)`;
        pctx.lineWidth = Math.max(1.2, plR * 0.04);
        pctx.beginPath();
        pctx.arc(0, 0, plR - 0.5, body.lightAngle - 1.15, body.lightAngle + 1.15);
        pctx.stroke();
        pctx.restore();

        if (body.hasRings) {
          pctx.save();
          pctx.rotate(body.ringTilt);
          pctx.strokeStyle = `rgba(${body.rimRgb}, 0.36)`;
          pctx.lineWidth = Math.max(2.2, plR * 0.14);
          pctx.beginPath();
          pctx.ellipse(0, 0, plR * 2.05, plR * 0.46, 0, 0, Math.PI);
          pctx.stroke();
          pctx.strokeStyle = `rgba(${body.bandRgb}, 0.18)`;
          pctx.lineWidth = Math.max(1.2, plR * 0.06);
          pctx.beginPath();
          pctx.ellipse(0, 0, plR * 1.72, plR * 0.38, 0, 0, Math.PI);
          pctx.stroke();
          pctx.restore();
        }
        pctx.restore();
      }
      const entry = { kind: 'simple' as const, br, quality, dpr: resScale, canvas, halfSize };
      return entry;
    }

    // Black hole static caches (back halo+lensing+back disk, front event horizon+photon ring+front disk, streak)
    const horizonR = br * 0.84;
    const diskRx = br * 2.75;
    const diskRy = br * 0.46;
    const lensR = br * 2.95;
    const halfSize = Math.ceil(Math.max(lensR, diskRx * 1.15)) + 2;
    const size = halfSize * 2;

    const backCanvas =
      existing && existing.kind === 'black_hole'
        ? existing.backCanvas
        : document.createElement('canvas');
    backCanvas.width = Math.ceil(size * resScale);
    backCanvas.height = Math.ceil(size * resScale);
    const bctx = backCanvas.getContext('2d');
    if (bctx) {
      bctx.clearRect(0, 0, backCanvas.width, backCanvas.height);
      bctx.save();
      bctx.scale(resScale, resScale);
      bctx.translate(halfSize, halfSize);

      if (quality !== 'low') {
        const lensGrad = bctx.createRadialGradient(0, 0, horizonR * 0.85, 0, 0, lensR);
        lensGrad.addColorStop(0, `rgba(${body.secondaryRgb}, 0.36)`);
        lensGrad.addColorStop(0.32, `rgba(${body.accretionRgb}, 0.24)`);
        lensGrad.addColorStop(0.66, `rgba(${body.secondaryRgb}, 0.07)`);
        lensGrad.addColorStop(1, 'rgba(11, 19, 32, 0)');
        bctx.fillStyle = lensGrad;
        bctx.beginPath();
        bctx.arc(0, 0, lensR, 0, Math.PI * 2);
        bctx.fill();
      }

      bctx.rotate(body.diskTilt);
      bctx.globalCompositeOperation = 'screen';

      if (quality !== 'low') {
        const lensingCount = quality === 'medium' ? 3 : 6;
        for (let lIdx = 0; lIdx < lensingCount; lIdx++) {
          const frac = lensingCount > 1 ? lIdx / (lensingCount - 1) : 0;
          const archR = horizonR * (1.03 + frac * 0.48);
          const stretchX = archR * (1.04 + frac * 0.16);
          const alpha = (0.48 - frac * 0.34).toFixed(3);
          bctx.strokeStyle =
            lIdx < (quality === 'medium' ? 1 : 2)
              ? `rgba(${body.hotRgb}, ${alpha})`
              : `rgba(${body.accretionRgb}, ${alpha})`;
          bctx.lineWidth = Math.max(0.85, br * (0.048 - frac * 0.025));

          bctx.beginPath();
          bctx.ellipse(0, -horizonR * 0.05, stretchX, archR * 1.06, 0, Math.PI * 1.02, Math.PI * 1.98);
          bctx.stroke();

          bctx.beginPath();
          bctx.ellipse(0, horizonR * 0.05, stretchX * 0.96, archR * 0.94, 0, Math.PI * 0.04, Math.PI * 0.96);
          bctx.stroke();
        }
      }

      const backGlow = bctx.createRadialGradient(0, 0, horizonR * 0.95, 0, 0, diskRx);
      backGlow.addColorStop(0, `rgba(${body.hotRgb}, 0.62)`);
      backGlow.addColorStop(0.32, `rgba(${body.accretionRgb}, 0.45)`);
      backGlow.addColorStop(0.7, `rgba(${body.secondaryRgb}, 0.18)`);
      backGlow.addColorStop(1, `rgba(${body.secondaryRgb}, 0)`);
      bctx.strokeStyle = backGlow;
      bctx.lineWidth = Math.max(4, br * 0.32);
      bctx.beginPath();
      bctx.ellipse(0, 0, diskRx * 0.88, diskRy, 0, Math.PI, Math.PI * 2);
      bctx.stroke();

      bctx.restore();
    }

    const frontCanvas =
      existing && existing.kind === 'black_hole'
        ? existing.frontCanvas
        : document.createElement('canvas');
    frontCanvas.width = Math.ceil(size * resScale);
    frontCanvas.height = Math.ceil(size * resScale);
    const fctx = frontCanvas.getContext('2d');
    if (fctx) {
      fctx.clearRect(0, 0, frontCanvas.width, frontCanvas.height);
      fctx.save();
      fctx.scale(resScale, resScale);
      fctx.translate(halfSize, halfSize);

      // Event Horizon Sphere
      fctx.save();
      fctx.beginPath();
      fctx.arc(0, 0, horizonR, 0, Math.PI * 2);
      fctx.clip();

      const voidGrad = fctx.createRadialGradient(
        -body.flareSide * horizonR * 0.28,
        horizonR * 0.2,
        horizonR * 0.1,
        0,
        0,
        horizonR * 1.05
      );
      voidGrad.addColorStop(0, '#0C1322');
      voidGrad.addColorStop(0.55, '#03060E');
      voidGrad.addColorStop(1, '#010205');
      fctx.fillStyle = voidGrad;
      fctx.fillRect(-horizonR - 2, -horizonR - 2, horizonR * 2 + 4, horizonR * 2 + 4);

      fctx.strokeStyle = `rgba(${body.accretionRgb}, 0.09)`;
      fctx.lineWidth = Math.max(1, br * 0.05);
      fctx.beginPath();
      fctx.arc(body.flareSide * horizonR * 0.16, -horizonR * 0.1, horizonR * 0.62, 0.4, 3.6);
      fctx.stroke();
      fctx.restore();

      // Luminous photon ring
      fctx.save();
      fctx.globalCompositeOperation = 'screen';
      const rimGrad = fctx.createLinearGradient(
        -horizonR * body.flareSide,
        horizonR * 0.5,
        horizonR * body.flareSide,
        -horizonR * 0.5
      );
      rimGrad.addColorStop(0, `rgba(${body.secondaryRgb}, 0.42)`);
      rimGrad.addColorStop(0.52, `rgba(${body.accretionRgb}, 0.78)`);
      rimGrad.addColorStop(1, `rgba(${body.hotRgb}, 0.96)`);
      fctx.strokeStyle = rimGrad;
      fctx.lineWidth = Math.max(1.5, br * 0.07);
      fctx.beginPath();
      fctx.arc(0, 0, horizonR + 0.6, 0, Math.PI * 2);
      fctx.stroke();

      fctx.strokeStyle = `rgba(${body.hotRgb}, 0.85)`;
      fctx.lineWidth = Math.max(1, br * 0.04);
      const crescentBase = body.flareSide > 0 ? -0.45 : Math.PI - 0.45;
      fctx.beginPath();
      fctx.arc(0, 0, horizonR + 1.2, crescentBase - 0.85, crescentBase + 0.85);
      fctx.stroke();
      fctx.restore();

      // Front Accretion Disk static bands
      fctx.save();
      fctx.rotate(body.diskTilt);
      fctx.globalCompositeOperation = 'screen';

      const frontGrad = fctx.createRadialGradient(0, 0, horizonR * 0.8, 0, 0, diskRx);
      frontGrad.addColorStop(0, `rgba(${body.hotRgb}, 0.86)`);
      frontGrad.addColorStop(0.36, `rgba(${body.accretionRgb}, 0.68)`);
      frontGrad.addColorStop(0.75, `rgba(${body.secondaryRgb}, 0.24)`);
      frontGrad.addColorStop(1, `rgba(${body.secondaryRgb}, 0)`);
      fctx.strokeStyle = frontGrad;
      fctx.lineWidth = Math.max(3.6, br * 0.26);
      fctx.beginPath();
      fctx.ellipse(0, 0, diskRx * 0.9, diskRy, 0, 0.02, Math.PI - 0.02);
      fctx.stroke();

      fctx.strokeStyle = `rgba(${body.hotRgb}, 0.88)`;
      fctx.lineWidth = Math.max(1.4, br * 0.085);
      fctx.beginPath();
      fctx.ellipse(0, 0, br * 1.85, diskRy * 0.62, 0, 0.08, Math.PI - 0.08);
      fctx.stroke();

      const wingGrad = fctx.createLinearGradient(-diskRx * 1.12, 0, diskRx * 1.12, 0);
      wingGrad.addColorStop(0, 'rgba(0,0,0,0)');
      wingGrad.addColorStop(0.24, `rgba(${body.accretionRgb}, 0.48)`);
      wingGrad.addColorStop(0.5, `rgba(${body.hotRgb}, 0.72)`);
      wingGrad.addColorStop(0.76, `rgba(${body.accretionRgb}, 0.48)`);
      wingGrad.addColorStop(1, 'rgba(0,0,0,0)');
      fctx.fillStyle = wingGrad;
      fctx.beginPath();
      fctx.ellipse(0, diskRy * 0.16, diskRx * 1.12, Math.max(1.2, br * 0.06), 0, 0, Math.PI * 2);
      fctx.fill();
      fctx.restore();

      fctx.restore();
    }

    let streakCanvas: HTMLCanvasElement | null = null;
    const streakHalfW = Math.ceil(br * 2.55) + 2;
    const streakHalfH = Math.ceil(Math.max(1.2, br * 0.045)) + 2;
    if (quality !== 'low') {
      streakCanvas =
        existing && existing.kind === 'black_hole' && existing.streakCanvas
          ? existing.streakCanvas
          : document.createElement('canvas');
      streakCanvas.width = Math.ceil(streakHalfW * 2 * resScale);
      streakCanvas.height = Math.ceil(streakHalfH * 2 * resScale);
      const stctx = streakCanvas.getContext('2d');
      if (stctx) {
        stctx.clearRect(0, 0, streakCanvas.width, streakCanvas.height);
        stctx.save();
        stctx.scale(resScale, resScale);
        stctx.translate(streakHalfW, streakHalfH);
        const streakLen = br * 2.55;
        const streakGrad = stctx.createLinearGradient(-streakLen, 0, streakLen, 0);
        streakGrad.addColorStop(0, `rgba(${body.accretionRgb}, 0)`);
        streakGrad.addColorStop(0.35, `rgba(${body.accretionRgb}, 0.45)`);
        streakGrad.addColorStop(0.5, `rgba(${body.hotRgb}, 0.92)`);
        streakGrad.addColorStop(0.65, `rgba(${body.accretionRgb}, 0.45)`);
        streakGrad.addColorStop(1, `rgba(${body.accretionRgb}, 0)`);
        stctx.fillStyle = streakGrad;
        stctx.beginPath();
        stctx.ellipse(0, 0, streakLen, Math.max(1.1, br * 0.042), 0, 0, Math.PI * 2);
        stctx.fill();
        stctx.restore();
      }
    }

    const entry = {
      kind: 'black_hole' as const,
      br,
      quality,
      dpr: resScale,
      halfSize,
      backCanvas,
      frontCanvas,
      streakCanvas,
      streakHalfW,
      streakHalfH,
    };
    return entry;
}
