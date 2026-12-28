import { ABILITY_BY_SHIP } from '../game/abilities';
import { CSSProperties, memo, useCallback, useEffect, useRef, useState } from 'react';
import { Check, Lock, Rocket, X } from 'lucide-react';
import {
  HangarData,
  SHIELD_COLOR_DEFS,
  SHIELD_COLOR_IDS,
  SHIP_DEFS,
  SHIP_IDS,
  SKIN_DEFS,
  SKIN_IDS,
  THRUSTER_COLOR_DEFS,
  THRUSTER_COLOR_IDS,
} from '../game/hangar';
import { EffectiveQuality, ShieldColorId, ShipId, SkinId, ThrusterColorId } from '../game/types';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { TranslationKey, useI18n } from '../i18n';

interface HangarModalProps {
  hangarData: HangarData;
  effectiveQuality: EffectiveQuality;
  hudScale: number;
  hudOpacity?: number;
  hudMargin?: number;
  getPreviewCanvas: (shipId: ShipId, skinId: SkinId) => HTMLCanvasElement | null;
  onEquipShip: (shipId: ShipId) => void;
  onEquipSkin: (skinId: SkinId) => void;
  onEquipShieldColor: (colorId: ShieldColorId) => void;
  onEquipThrusterColor: (colorId: ThrusterColorId) => void;
  onClose: () => void;
  onHover: () => void;
  onSelectSound: () => void;
  onEquipSound: () => void;
  onFocusShip?: (shipId: ShipId) => void;
}

const STAT_KEYS = ['hull', 'speed', 'fireRate', 'dash'] as const;

function StatBar({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex min-w-0 items-center justify-between gap-2 text-[10px]">
      <span className="min-w-0 truncate uppercase tracking-[0.06em] text-[#C8D0DC]/80">{label}</span>
      <div className="flex w-[52px] shrink-0 items-center gap-0.5" aria-label={`${label}: ${value}/5`}>
        {[1, 2, 3, 4, 5].map((step) => (
          <span
            key={step}
            className={`h-1.5 flex-1 rounded-[1px] ${step <= value ? 'bg-[#E8B84B]' : 'bg-[#2A3A52]'}`}
          />
        ))}
      </div>
    </div>
  );
}

function HangarModalInner({
  hangarData,
  effectiveQuality,
  hudScale,
  hudOpacity = 1,
  hudMargin = 0,
  getPreviewCanvas,
  onEquipShip,
  onEquipSkin,
  onEquipShieldColor,
  onEquipThrusterColor,
  onClose,
  onHover,
  onSelectSound,
  onEquipSound,
  onFocusShip,
}: HangarModalProps) {
  const { t } = useI18n();
  const [focusedShip, setFocusedShip] = useState<ShipId>(hangarData.selectedShip);
  const [focusedSkin, setFocusedSkin] = useState<SkinId>(hangarData.selectedSkin);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const equipBtnRef = useRef<HTMLButtonElement | null>(null);

  const shipUnlocked = hangarData.unlockedShips.includes(focusedShip);
  const skinUnlocked = hangarData.unlockedSkins.includes(focusedSkin);
  const isShipEquipped = hangarData.selectedShip === focusedShip;
  const isSkinEquipped = hangarData.selectedSkin === focusedSkin;
  const bothEquipped = isShipEquipped && isSkinEquipped;
  const canEquip = shipUnlocked && skinUnlocked && !bothEquipped;

  const focusedShipDef = SHIP_DEFS[focusedShip];
  const focusedSkinDef = SKIN_DEFS[focusedSkin];
  const activeShieldDef = SHIELD_COLOR_DEFS[hangarData.shieldColor];
  const activeThrusterDef = THRUSTER_COLOR_DEFS[hangarData.thrusterColor];
  const previewThrusterColor = activeThrusterDef.coreColor ?? focusedSkinDef.trailColor;
  const previewThrusterGlow = activeThrusterDef.glowColor ?? focusedSkinDef.comboGlowColor;
  const allowSpin = effectiveQuality !== 'low';

  useEffect(() => {
    onFocusShip?.(focusedShip);
  }, [focusedShip, onFocusShip]);

  // Redraw 160x160 preview canvas whenever selected ship/skin changes
  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Subtle targeting ring behind preview ship
    ctx.strokeStyle = 'rgba(232, 184, 75, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.5, w * 0.42, 0, Math.PI * 2);
    ctx.stroke();

    // Live thruster plume preview beneath the ship nozzle (ship points upward)
    ctx.save();
    ctx.fillStyle = previewThrusterColor;
    ctx.globalAlpha = !shipUnlocked || !skinUnlocked ? 0.4 : 0.85;
    ctx.beginPath();
    ctx.moveTo(w * 0.5 - 10, h * 0.5 + 31);
    ctx.lineTo(w * 0.5, h * 0.5 + 62);
    ctx.lineTo(w * 0.5 + 10, h * 0.5 + 31);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = previewThrusterGlow;
    ctx.beginPath();
    ctx.moveTo(w * 0.5 - 5, h * 0.5 + 31);
    ctx.lineTo(w * 0.5, h * 0.5 + 50);
    ctx.lineTo(w * 0.5 + 5, h * 0.5 + 31);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    const sprite = getPreviewCanvas(focusedShip, focusedSkin);
    if (sprite) {
      const size = Math.round(w * 0.72);
      const x = Math.round((w - size) * 0.5);
      const y = Math.round((h - size) * 0.5);
      if (!shipUnlocked || !skinUnlocked) {
        ctx.globalAlpha = 0.5;
      }
      ctx.drawImage(sprite, x, y, size, size);
      ctx.globalAlpha = 1;
    } else {
      // Minimal fallback hull if sprite hasn't finished loading yet
      ctx.save();
      ctx.translate(w * 0.5, h * 0.5);
      ctx.fillStyle = '#F4EFE6';
      ctx.strokeStyle = focusedSkinDef.swatchHex;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -40);
      ctx.lineTo(30, 30);
      ctx.lineTo(0, 16);
      ctx.lineTo(-30, 30);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }, [
    focusedShip,
    focusedSkin,
    focusedSkinDef.swatchHex,
    getPreviewCanvas,
    previewThrusterColor,
    previewThrusterGlow,
    shipUnlocked,
    skinUnlocked,
  ]);

  const handleEquip = useCallback(() => {
    if (!shipUnlocked || !skinUnlocked) return;
    let changed = false;
    if (!isShipEquipped) {
      onEquipShip(focusedShip);
      changed = true;
    }
    if (!isSkinEquipped) {
      onEquipSkin(focusedSkin);
      changed = true;
    }
    if (changed) {
      onEquipSound();
    }
  }, [
    focusedShip,
    focusedSkin,
    isShipEquipped,
    isSkinEquipped,
    onEquipShip,
    onEquipSkin,
    onEquipSound,
    shipUnlocked,
    skinUnlocked,
  ]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const dir = e.key === 'ArrowRight' ? 1 : -1;
        setFocusedShip((prev) => {
          const idx = SHIP_IDS.indexOf(prev);
          const nextIdx = (idx + dir + SHIP_IDS.length) % SHIP_IDS.length;
          return SHIP_IDS[nextIdx];
        });
        onSelectSound();
        return;
      }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const dir = e.key === 'ArrowDown' ? 1 : -1;
        setFocusedSkin((prev) => {
          const idx = SKIN_IDS.indexOf(prev);
          const nextIdx = (idx + dir + SKIN_IDS.length) % SKIN_IDS.length;
          return SKIN_IDS[nextIdx];
        });
        onSelectSound();
        return;
      }
      if (e.key === 'Enter') {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'BUTTON') return;
        e.preventDefault();
        handleEquip();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleEquip, onClose, onSelectSound]);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  useFocusTrap(dialogRef, true);

  const clampedScale = Math.max(0.85, Math.min(1.15, hudScale));
  const backdropStyle: CSSProperties | undefined =
    hudMargin > 0 ? ({ '--hud-margin': `${hudMargin}px` } as CSSProperties) : undefined;
  const panelStyle: CSSProperties = {
    transform: `scale(${clampedScale})`,
    ...(clampedScale > 1 ? { maxHeight: `${(94 / clampedScale).toFixed(1)}%` } : {}),
    ...(hudOpacity < 1 ? { opacity: hudOpacity } : {}),
  };

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={t('hangar.title')}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#060B14]/92 pl-[calc(max(0.75rem,env(safe-area-inset-left))+var(--hud-margin,0px))] pr-[calc(max(0.75rem,env(safe-area-inset-right))+var(--hud-margin,0px))] pt-[calc(max(0.75rem,env(safe-area-inset-top))+var(--hud-margin,0px))] pb-[calc(max(0.75rem,env(safe-area-inset-bottom))+var(--hud-margin,0px))] sm:pl-[calc(max(1.25rem,env(safe-area-inset-left))+var(--hud-margin,0px))] sm:pr-[calc(max(1.25rem,env(safe-area-inset-right))+var(--hud-margin,0px))] sm:pt-[calc(max(1.25rem,env(safe-area-inset-top))+var(--hud-margin,0px))] sm:pb-[calc(max(1.25rem,env(safe-area-inset-bottom))+var(--hud-margin,0px))]"
      style={backdropStyle}
    >
      <div
        style={panelStyle}
        className="flex max-h-[94dvh] w-full max-w-4xl flex-col overflow-hidden rounded-lg border border-[#E8B84B]/40 bg-[#0D1626] text-[#F4EFE6] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E8B84B]/20 px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2.5">
            <Rocket className="h-5 w-5 text-[#E8B84B]" aria-hidden="true" />
            <div>
              <h2 className="font-display text-lg font-bold tracking-[0.14em] text-[#F4EFE6]">
                {t('hangar.title')}
              </h2>
              <p className="text-[11px] text-[#C8D0DC]/75">{t('hangar.subtitle')}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            onMouseEnter={onHover}
            aria-label={t('hangar.close')}
            className="flex h-11 w-11 items-center justify-center rounded-md border border-[#F4EFE6]/15 bg-[#152238] text-[#F4EFE6] transition-colors hover:border-[#E8B84B]/60 hover:bg-[#1B2D48] focus:outline-none focus:ring-2 focus:ring-[#E8B84B]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-5">
          <div className="flex flex-col gap-4 md:flex-row md:items-start">
            {/* 160x160 Preview Panel */}
            <div className="flex shrink-0 flex-col items-center rounded-md border border-[#E8B84B]/25 bg-[#09111F] p-4 md:w-56">
              <div className="relative flex h-[160px] w-[160px] items-center justify-center">
                <canvas
                  ref={previewCanvasRef}
                  width={160}
                  height={160}
                  className={allowSpin ? 'animate-hangar-spin h-[160px] w-[160px]' : 'h-[160px] w-[160px]'}
                />
                {(!shipUnlocked || !skinUnlocked) && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E8B84B]/50 bg-[#0D1626]/90">
                      <Lock className="h-4 w-4 text-[#E8B84B]" aria-hidden="true" />
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-2 text-center">
                <div className="font-display text-base font-bold tracking-[0.12em] text-[#F4EFE6]">
                  {t(`ship.${focusedShip}.name` as TranslationKey)}
                </div>
                <div className="mt-0.5 flex items-center justify-center gap-1.5 text-[11px] text-[#C8D0DC]/85">
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-full border border-[#F4EFE6]/40"
                    style={{ backgroundColor: focusedSkinDef.swatchHex }}
                    aria-hidden="true"
                  />
                  <span>{t(`skin.${focusedSkin}.name` as TranslationKey)}</span>
                </div>
              </div>

              <div className="mt-3 w-full space-y-1.5">
                {STAT_KEYS.map((statKey) => (
                  <StatBar
                    key={statKey}
                    label={t(`hangar.stat.${statKey}` as TranslationKey)}
                    value={focusedShipDef.bars[statKey]}
                  />
                ))}
              </div>

              <div className="mt-3 w-full rounded border border-[#E8B84B]/15 bg-[#101C30] px-2.5 py-2 text-[11px] leading-snug text-[#C8D0DC]">
                <span className="font-semibold uppercase tracking-[0.06em] text-[#E8B84B]">
                  {t('hangar.passive')}:{' '}
                </span>
                {t(`ship.${focusedShip}.passive` as TranslationKey)}
              </div>

              <div className="mt-2 w-full rounded border border-[#E888FF]/20 bg-[#101C30] px-2.5 py-2 text-[11px] leading-snug text-[#C8D0DC]">
                <span className="font-semibold uppercase tracking-[0.06em] text-[#E888FF]">
                  {t('hangar.ability')}:{' '}
                </span>
                <span className="font-semibold text-[#F4EFE6]">
                  {t(`ability.${ABILITY_BY_SHIP[focusedShip as ShipId].kind}.name` as TranslationKey)}
                </span>
                {' — '}
                {t(`ability.${ABILITY_BY_SHIP[focusedShip as ShipId].kind}.desc` as TranslationKey)}
              </div>

              <button
                ref={equipBtnRef}
                type="button"
                disabled={!canEquip}
                onClick={handleEquip}
                onMouseEnter={canEquip ? onHover : undefined}
                className={`mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-md border px-4 py-2 text-xs font-bold uppercase tracking-[0.12em] transition-colors focus:outline-none focus:ring-2 focus:ring-[#E8B84B] ${
                  canEquip
                    ? 'border-[#E8B84B] bg-[#E8B84B] text-[#0B1320] hover:bg-[#F1C965]'
                    : bothEquipped
                      ? 'cursor-default border-[#3EC190]/50 bg-[#132928] text-[#7AEAC0]'
                      : 'cursor-not-allowed border-[#F4EFE6]/15 bg-[#152238] text-[#C8D0DC]/50'
                }`}
              >
                {bothEquipped ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    {t('hangar.equipped')}
                  </>
                ) : !shipUnlocked || !skinUnlocked ? (
                  <>
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    {t('hangar.locked')}
                  </>
                ) : (
                  t('hangar.equip')
                )}
              </button>
            </div>

            {/* Right column: Ship cards + Skin swatches */}
            <div className="min-w-0 flex-1 space-y-4">
              {/* Ships horizontal row */}
              <div>
                <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#E8B84B]">
                  {t('hangar.ships')}
                </h3>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {SHIP_IDS.map((shipId) => {
                    const def = SHIP_DEFS[shipId];
                    const unlocked = hangarData.unlockedShips.includes(shipId);
                    const selected = focusedShip === shipId;
                    const equipped = hangarData.selectedShip === shipId;
                    const bestWave = hangarData.bestWaveByShip[shipId];

                    return (
                      <button
                        key={shipId}
                        type="button"
                        onClick={() => {
                          if (focusedShip !== shipId) {
                            setFocusedShip(shipId);
                            onSelectSound();
                          }
                        }}
                        onMouseEnter={onHover}
                        className={`flex min-h-[44px] min-w-0 flex-col overflow-hidden rounded-md border p-3 text-left transition-colors focus:outline-none focus:ring-2 focus:ring-[#E8B84B] ${
                          selected
                            ? 'border-[#E8B84B] bg-[#16243B]'
                            : 'border-[#F4EFE6]/12 bg-[#101A2C] hover:border-[#E8B84B]/45'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-sm font-bold tracking-[0.1em] text-[#F4EFE6]">
                            {t(`ship.${shipId}.name` as TranslationKey)}
                          </span>
                          <div className="flex items-center gap-1.5">
                            {equipped && (
                              <span className="rounded bg-[#3EC190]/20 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.08em] text-[#7AEAC0]">
                                {t('hangar.equipped')}
                              </span>
                            )}
                            {!unlocked && (
                              <Lock className="h-3.5 w-3.5 text-[#E8B84B]/80" aria-hidden="true" />
                            )}
                          </div>
                        </div>

                        <p className="mt-1 text-[11px] leading-snug text-[#C8D0DC]/80">
                          {t(`ship.${shipId}.desc` as TranslationKey)}
                        </p>

                        <div className="mt-2 grid grid-cols-1 gap-x-4 gap-y-1 min-[360px]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                          <StatBar label={t('hangar.stat.hull')} value={def.bars.hull} />
                          <StatBar label={t('hangar.stat.speed')} value={def.bars.speed} />
                          <StatBar label={t('hangar.stat.fireRate')} value={def.bars.fireRate} />
                          <StatBar label={t('hangar.stat.dash')} value={def.bars.dash} />
                        </div>

                        {!unlocked ? (
                          <div className="mt-2 flex items-center gap-1 text-[10px] font-medium text-[#E8B84B]">
                            <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
                            <span>{t(`ship.${shipId}.unlock` as TranslationKey)}</span>
                          </div>
                        ) : bestWave ? (
                          <div className="mt-2 text-[10px] text-[#7AE4FF]/85">
                            {t('hud.wave', { wave: bestWave })}
                          </div>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Skins swatches */}
              <div>
                <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#E8B84B]">
                  {t('hangar.skins')}
                </h3>
                <div className="flex flex-wrap gap-2.5">
                  {SKIN_IDS.map((skinId) => {
                    const skin = SKIN_DEFS[skinId];
                    const unlocked = hangarData.unlockedSkins.includes(skinId);
                    const selected = focusedSkin === skinId;
                    const equipped = hangarData.selectedSkin === skinId;
                    return (
                      <button
                        key={skinId}
                        type="button"
                        onClick={() => {
                          if (focusedSkin !== skinId) {
                            setFocusedSkin(skinId);
                            onSelectSound();
                          }
                        }}
                        onMouseEnter={onHover}
                        aria-label={`${t(`skin.${skinId}.name` as TranslationKey)}${unlocked ? '' : ` (${t('hangar.locked')})`}`}
                        className={`flex min-h-[44px] min-w-[44px] items-center gap-2 rounded-md border px-3 py-2 text-left transition-colors focus:outline-none focus:ring-2 focus:ring-[#E8B84B] ${
                          selected
                            ? 'border-[#E8B84B] bg-[#16243B]'
                            : 'border-[#F4EFE6]/12 bg-[#101A2C] hover:border-[#E8B84B]/45'
                        }`}
                      >
                        <span
                          className="relative flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#F4EFE6]/45"
                          style={{ backgroundColor: skin.swatchHex }}
                        >
                          {!unlocked ? (
                            <Lock className="h-3 w-3 text-[#0B1320]" aria-hidden="true" />
                          ) : equipped ? (
                            <Check className="h-3 w-3 text-[#0B1320]" aria-hidden="true" />
                          ) : null}
                        </span>
                        <span className="text-xs font-medium text-[#F4EFE6]">
                          {t(`skin.${skinId}.name` as TranslationKey)}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {!skinUnlocked && (
                  <p className="mt-2 flex items-center gap-1.5 text-[11px] text-[#E8B84B]">
                    <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{t(`skin.${focusedSkin}.unlock` as TranslationKey)}</span>
                  </p>
                )}
              </div>

              {/* Shield Color (HUD) */}
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#E8B84B]">
                    {t('hangar.shieldColor')}
                  </h3>
                  <div className="flex items-center gap-1" aria-hidden="true">
                    {[0, 1, 2].map((i) => (
                      <svg key={i} viewBox="0 0 16 16" className="h-3.5 w-3.5">
                        <polygon
                          points="8,1 15,8 8,15 1,8"
                          fill={i < 2 ? activeShieldDef.fill : 'transparent'}
                          stroke={i < 2 ? activeShieldDef.stroke : 'rgba(244,239,230,0.28)'}
                          strokeWidth="1.6"
                        />
                      </svg>
                    ))}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {SHIELD_COLOR_IDS.map((colorId) => {
                    const def = SHIELD_COLOR_DEFS[colorId];
                    const active = hangarData.shieldColor === colorId;
                    return (
                      <button
                        key={colorId}
                        type="button"
                        onClick={() => {
                          if (!active) {
                            onEquipShieldColor(colorId);
                            onSelectSound();
                          }
                        }}
                        onMouseEnter={onHover}
                        aria-pressed={active}
                        aria-label={t(`shieldColor.${colorId}` as TranslationKey)}
                        className={`flex min-h-[40px] items-center gap-2 rounded-md border px-2.5 py-1.5 text-left transition-colors focus:outline-none focus:ring-2 focus:ring-[#E8B84B] ${
                          active
                            ? 'border-[#E8B84B] bg-[#16243B]'
                            : 'border-[#F4EFE6]/12 bg-[#101A2C] hover:border-[#E8B84B]/45'
                        }`}
                      >
                        <svg viewBox="0 0 16 16" className="h-4 w-4 shrink-0" aria-hidden="true">
                          <polygon
                            points="8,1 15,8 8,15 1,8"
                            fill={def.fill}
                            stroke={def.stroke}
                            strokeWidth="1.4"
                          />
                        </svg>
                        <span className="text-[11px] font-medium text-[#F4EFE6]">
                          {t(`shieldColor.${colorId}` as TranslationKey)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Thruster Color */}
              <div>
                <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#E8B84B]">
                  {t('hangar.thrusterColor')}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {THRUSTER_COLOR_IDS.map((colorId) => {
                    const def = THRUSTER_COLOR_DEFS[colorId];
                    const active = hangarData.thrusterColor === colorId;
                    return (
                      <button
                        key={colorId}
                        type="button"
                        onClick={() => {
                          if (!active) {
                            onEquipThrusterColor(colorId);
                            onSelectSound();
                          }
                        }}
                        onMouseEnter={onHover}
                        aria-pressed={active}
                        aria-label={t(`thrusterColor.${colorId}` as TranslationKey)}
                        className={`flex min-h-[40px] items-center gap-2 rounded-md border px-2.5 py-1.5 text-left transition-colors focus:outline-none focus:ring-2 focus:ring-[#E8B84B] ${
                          active
                            ? 'border-[#E8B84B] bg-[#16243B]'
                            : 'border-[#F4EFE6]/12 bg-[#101A2C] hover:border-[#E8B84B]/45'
                        }`}
                      >
                        <span
                          className="relative flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-[#F4EFE6]/45"
                          style={{ background: def.swatchHex }}
                          aria-hidden="true"
                        >
                          {active && <Check className="h-2.5 w-2.5 text-[#0B1320]" />}
                        </span>
                        <span className="text-[11px] font-medium text-[#F4EFE6]">
                          {t(`thrusterColor.${colorId}` as TranslationKey)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export const HangarModal = memo(HangarModalInner);
export default HangarModal;
