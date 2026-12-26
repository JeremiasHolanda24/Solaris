import { memo, type RefObject, useLayoutEffect, useRef } from 'react';

interface CockpitDamageOverlayProps {
  hp: number;
  maxHp: number;
  warningActive: boolean;
  repairAnimRatio?: number;
  repairPulseId: number;
  reducedFlashes?: boolean;
}

interface StaticCockpitLayersProps {
  stop1Ref: RefObject<SVGStopElement | null>;
  stop2Ref: RefObject<SVGStopElement | null>;
  stop3Ref: RefObject<SVGStopElement | null>;
}

// Mounted once and never re-rendered by React; all visibility/animations are controlled via CSS data-* attributes
const StaticCockpitLayers = memo(
  function StaticCockpitLayers({ stop1Ref, stop2Ref, stop3Ref }: StaticCockpitLayersProps) {
    return (
      <>
        {/* Continuous pulsing red cockpit warning light while HP <= 2 */}
        <div
          className="cockpit-warning-layer absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at center, rgba(220, 38, 38, 0) 46%, rgba(220, 38, 38, 0.24) 78%, rgba(232, 65, 52, 0.58) 100%)',
          }}
        />

        {/* Bluish cabin pressurization glow & progressive holographic scan sweep */}
        <div className="absolute inset-0">
          <div
            className="cockpit-pressurize-layer absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at center, rgba(56, 189, 248, 0) 42%, rgba(56, 189, 248, 0.18) 76%, rgba(122, 228, 255, 0.42) 100%)',
            }}
          />
          <div
            className="cockpit-scan-layer absolute inset-x-0 h-32"
            style={{
              background:
                'linear-gradient(to top, rgba(56, 189, 248, 0) 0%, rgba(92, 225, 255, 0.24) 48%, rgba(224, 249, 255, 0.42) 52%, rgba(56, 189, 248, 0) 100%)',
            }}
          />
        </div>

        {/* STAGE 1 (HP <= maxHp - 1): Upper-left corner canopy fracture */}
        <svg
          viewBox="0 0 1440 900"
          preserveAspectRatio="none"
          className="cockpit-crack-layer cockpit-crack-stage-1 absolute inset-0 h-full w-full"
        >
          <defs>
            <linearGradient id="glassCrackTint1" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop ref={stop1Ref} offset="0%" stopColor="#F4EFE6" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#E8B84B" stopOpacity="0.45" />
            </linearGradient>
          </defs>
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            <g stroke="#050911" strokeOpacity="0.65" transform="translate(2, 2)">
              <path d="M 0,118 L 62,138 L 128,104 L 184,126 L 236,92" strokeWidth="2.4" />
              <path d="M 62,138 L 96,196 L 78,256" strokeWidth="1.8" />
              <path d="M 128,104 L 154,54 L 198,18" strokeWidth="1.6" />
              <path d="M 96,196 L 148,214" strokeWidth="1.3" />
              <path d="M 0,58 L 54,78 L 62,138" strokeWidth="1.5" />
            </g>
            <g stroke="url(#glassCrackTint1)" strokeOpacity="0.72">
              <path d="M 0,118 L 62,138 L 128,104 L 184,126 L 236,92" strokeWidth="1.8" />
              <path d="M 62,138 L 96,196 L 78,256" strokeWidth="1.3" />
              <path d="M 128,104 L 154,54 L 198,18" strokeWidth="1.2" />
              <path d="M 96,196 L 148,214" strokeWidth="1" />
              <path d="M 0,58 L 54,78 L 62,138" strokeWidth="1.1" />
            </g>
          </g>
        </svg>

        {/* STAGE 2 (HP <= maxHp - 2): Lower-right & Upper-right spider fractures */}
        <svg
          viewBox="0 0 1440 900"
          preserveAspectRatio="none"
          className="cockpit-crack-layer cockpit-crack-stage-2 absolute inset-0 h-full w-full"
        >
          <defs>
            <linearGradient id="glassCrackTint2" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop ref={stop2Ref} offset="0%" stopColor="#F4EFE6" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#E8B84B" stopOpacity="0.45" />
            </linearGradient>
          </defs>
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            <g stroke="#050911" strokeOpacity="0.7" transform="translate(2, 2)">
              <path d="M 1440,742 L 1352,718 L 1276,766 L 1204,744 L 1142,786" strokeWidth="2.6" />
              <path d="M 1352,718 L 1312,642 L 1344,578" strokeWidth="1.9" />
              <path d="M 1276,766 L 1252,838 L 1218,900" strokeWidth="1.8" />
              <path d="M 1312,642 L 1244,626" strokeWidth="1.3" />
              <path d="M 1440,818 L 1368,802 L 1352,718" strokeWidth="1.6" />
              <path d="M 1440,146 L 1364,168 L 1316,124 L 1262,138" strokeWidth="2.1" />
              <path d="M 1364,168 L 1348,238" strokeWidth="1.4" />
            </g>
            <g stroke="url(#glassCrackTint2)" strokeOpacity="0.82">
              <path d="M 1440,742 L 1352,718 L 1276,766 L 1204,744 L 1142,786" strokeWidth="2" />
              <path d="M 1352,718 L 1312,642 L 1344,578" strokeWidth="1.4" />
              <path d="M 1276,766 L 1252,838 L 1218,900" strokeWidth="1.4" />
              <path d="M 1312,642 L 1244,626" strokeWidth="1" />
              <path d="M 1440,818 L 1368,802 L 1352,718" strokeWidth="1.2" />
              <path d="M 1440,146 L 1364,168 L 1316,124 L 1262,138" strokeWidth="1.6" />
              <path d="M 1364,168 L 1348,238" strokeWidth="1.1" />
            </g>
          </g>
        </svg>

        {/* STAGE 3 (HP <= maxHp - 3): Heavy shattered lower-left & creeping perimeter web */}
        <svg
          viewBox="0 0 1440 900"
          preserveAspectRatio="none"
          className="cockpit-crack-layer cockpit-crack-stage-3 absolute inset-0 h-full w-full"
        >
          <defs>
            <linearGradient id="glassCrackTint3" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop ref={stop3Ref} offset="0%" stopColor="#F4EFE6" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#E8B84B" stopOpacity="0.45" />
            </linearGradient>
          </defs>
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            <g stroke="#050911" strokeOpacity="0.78" transform="translate(2, 2)">
              <path d="M 0,762 L 88,732 L 154,784 L 246,756 L 318,804" strokeWidth="2.8" />
              <path d="M 88,732 L 124,652 L 86,574 L 124,508" strokeWidth="2.1" />
              <path d="M 154,784 L 176,854 L 222,900" strokeWidth="1.9" />
              <path d="M 124,652 L 194,638 L 248,668" strokeWidth="1.5" />
              <path d="M 0,836 L 78,818 L 88,732" strokeWidth="1.7" />
              <path d="M 236,92 L 314,68 L 372,114 L 442,96" strokeWidth="2.1" />
              <path d="M 314,68 L 338,0" strokeWidth="1.6" />
              <path d="M 1262,138 L 1184,116 L 1126,158" strokeWidth="2" />
              <path d="M 1348,238 L 1388,318 L 1440,352" strokeWidth="1.7" />
              <path d="M 54,78 L 128,104 M 1368,802 L 1276,766 M 78,818 L 154,784" strokeWidth="1.2" />
            </g>
            <g stroke="url(#glassCrackTint3)" strokeOpacity="0.92">
              <path d="M 0,762 L 88,732 L 154,784 L 246,756 L 318,804" strokeWidth="2.2" />
              <path d="M 88,732 L 124,652 L 86,574 L 124,508" strokeWidth="1.6" />
              <path d="M 154,784 L 176,854 L 222,900" strokeWidth="1.4" />
              <path d="M 124,652 L 194,638 L 248,668" strokeWidth="1.1" />
              <path d="M 0,836 L 78,818 L 88,732" strokeWidth="1.3" />
              <path d="M 236,92 L 314,68 L 372,114 L 442,96" strokeWidth="1.6" />
              <path d="M 314,68 L 338,0" strokeWidth="1.2" />
              <path d="M 1262,138 L 1184,116 L 1126,158" strokeWidth="1.5" />
              <path d="M 1348,238 L 1388,318 L 1440,352" strokeWidth="1.3" />
              <path d="M 54,78 L 128,104 M 1368,802 L 1276,766 M 78,818 L 154,784" strokeWidth="0.95" />
            </g>
          </g>
        </svg>

        {/* Pre-mounted cyan weld sealing layers */}
        <svg
          viewBox="0 0 1440 900"
          preserveAspectRatio="none"
          className="cockpit-seal-layer cockpit-seal-stage-1 absolute inset-0 h-full w-full"
        >
          <defs>
            <linearGradient id="glassSealTint1" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#9CF2FF" stopOpacity="0.98" />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.82" />
            </linearGradient>
          </defs>
          <g fill="none" strokeLinecap="round" strokeLinejoin="round" stroke="url(#glassSealTint1)" strokeOpacity="0.95">
            <path d="M 0,118 L 62,138 L 128,104 L 184,126 L 236,92" strokeWidth="2.6" />
            <path d="M 62,138 L 96,196 L 78,256" strokeWidth="2" />
            <path d="M 128,104 L 154,54 L 198,18" strokeWidth="1.8" />
            <path d="M 96,196 L 148,214" strokeWidth="1.5" />
            <path d="M 0,58 L 54,78 L 62,138" strokeWidth="1.7" />
          </g>
        </svg>

        <svg
          viewBox="0 0 1440 900"
          preserveAspectRatio="none"
          className="cockpit-seal-layer cockpit-seal-stage-2 absolute inset-0 h-full w-full"
        >
          <defs>
            <linearGradient id="glassSealTint2" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#9CF2FF" stopOpacity="0.98" />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.82" />
            </linearGradient>
          </defs>
          <g fill="none" strokeLinecap="round" strokeLinejoin="round" stroke="url(#glassSealTint2)" strokeOpacity="0.95">
            <path d="M 1440,742 L 1352,718 L 1276,766 L 1204,744 L 1142,786" strokeWidth="2.8" />
            <path d="M 1352,718 L 1312,642 L 1344,578" strokeWidth="2" />
            <path d="M 1276,766 L 1252,838 L 1218,900" strokeWidth="2" />
            <path d="M 1312,642 L 1244,626" strokeWidth="1.6" />
            <path d="M 1440,818 L 1368,802 L 1352,718" strokeWidth="1.8" />
            <path d="M 1440,146 L 1364,168 L 1316,124 L 1262,138" strokeWidth="2.2" />
            <path d="M 1364,168 L 1348,238" strokeWidth="1.7" />
          </g>
        </svg>

        <svg
          viewBox="0 0 1440 900"
          preserveAspectRatio="none"
          className="cockpit-seal-layer cockpit-seal-stage-3 absolute inset-0 h-full w-full"
        >
          <defs>
            <linearGradient id="glassSealTint3" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#9CF2FF" stopOpacity="0.98" />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.82" />
            </linearGradient>
          </defs>
          <g fill="none" strokeLinecap="round" strokeLinejoin="round" stroke="url(#glassSealTint3)" strokeOpacity="0.96">
            <path d="M 0,762 L 88,732 L 154,784 L 246,756 L 318,804" strokeWidth="3" />
            <path d="M 88,732 L 124,652 L 86,574 L 124,508" strokeWidth="2.2" />
            <path d="M 154,784 L 176,854 L 222,900" strokeWidth="2" />
            <path d="M 124,652 L 194,638 L 248,668" strokeWidth="1.7" />
            <path d="M 0,836 L 78,818 L 88,732" strokeWidth="1.9" />
            <path d="M 236,92 L 314,68 L 372,114 L 442,96" strokeWidth="2.2" />
            <path d="M 314,68 L 338,0" strokeWidth="1.8" />
            <path d="M 1262,138 L 1184,116 L 1126,158" strokeWidth="2.1" />
            <path d="M 1348,238 L 1388,318 L 1440,352" strokeWidth="1.9" />
            <path d="M 54,78 L 128,104 M 1368,802 L 1276,766 M 78,818 L 154,784" strokeWidth="1.4" />
          </g>
        </svg>
      </>
    );
  },
  () => true
);

function areCockpitPropsEqual(
  prev: CockpitDamageOverlayProps,
  next: CockpitDamageOverlayProps
): boolean {
  return (
    prev.hp === next.hp &&
    prev.maxHp === next.maxHp &&
    prev.warningActive === next.warningActive &&
    prev.repairPulseId === next.repairPulseId &&
    Boolean(prev.reducedFlashes) === Boolean(next.reducedFlashes)
  );
}

export const CockpitDamageOverlay = memo(function CockpitDamageOverlay({
  hp,
  maxHp,
  warningActive,
  repairPulseId,
  reducedFlashes = false,
}: CockpitDamageOverlayProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stop1Ref = useRef<SVGStopElement | null>(null);
  const stop2Ref = useRef<SVGStopElement | null>(null);
  const stop3Ref = useRef<SVGStopElement | null>(null);
  const prevHpRef = useRef(hp);
  const prevPulseIdRef = useRef(repairPulseId);

  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const damageStage = Math.max(0, maxHp - hp);
    el.dataset.stage1 = damageStage >= 1 ? '1' : '0';
    el.dataset.stage2 = damageStage >= 2 ? '1' : '0';
    el.dataset.stage3 = damageStage >= 3 ? '1' : '0';
    el.dataset.warning = !warningActive ? 'off' : hp === 1 ? 'fast' : 'slow';

    const tint = warningActive ? '#FF9A8B' : '#F4EFE6';
    stop1Ref.current?.setAttribute('stop-color', tint);
    stop2Ref.current?.setAttribute('stop-color', tint);
    stop3Ref.current?.setAttribute('stop-color', tint);

    const prevHp = prevHpRef.current;
    const prevPulse = prevPulseIdRef.current;

    if (repairPulseId <= 0) {
      el.dataset.repairParity = 'idle';
      el.dataset.sealedStage = '0';
      el.dataset.sealParity = 'idle';
    } else if (repairPulseId !== prevPulse) {
      const parity = (repairPulseId & 1) === 1 ? 'a' : 'b';
      el.dataset.repairParity = parity;
      if (hp > prevHp) {
        const healedStage = Math.min(3, Math.max(1, maxHp - hp + 1));
        el.dataset.sealedStage = String(healedStage);
        el.dataset.sealParity = parity;
      } else {
        el.dataset.sealedStage = '0';
        el.dataset.sealParity = 'idle';
      }
    } else if (hp < prevHp) {
      el.dataset.sealedStage = '0';
      el.dataset.sealParity = 'idle';
    }

    prevHpRef.current = hp;
    prevPulseIdRef.current = repairPulseId;
  }, [hp, maxHp, warningActive, repairPulseId]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      data-warning="off"
      data-reduced-flashes={reducedFlashes ? '1' : '0'}
      data-stage1="0"
      data-stage2="0"
      data-stage3="0"
      data-repair-parity="idle"
      data-sealed-stage="0"
      data-seal-parity="idle"
      className="pointer-events-none absolute inset-0 z-12 overflow-hidden"
    >
      <StaticCockpitLayers stop1Ref={stop1Ref} stop2Ref={stop2Ref} stop3Ref={stop3Ref} />
    </div>
  );
}, areCockpitPropsEqual);
