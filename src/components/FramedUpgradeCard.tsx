import { CSSProperties, ReactNode } from 'react';
import frameBlue from '../assets/images/solaris_card_frame_blue.webp';
import framePurple from '../assets/images/solaris_card_frame_purple.webp';
import frameGold from '../assets/images/solaris_card_frame_gold.webp';
import frameRed from '../assets/images/solaris_card_frame_red.webp';

export type CardFrameColor = 'blue' | 'purple' | 'gold' | 'red';

const FRAME_URLS: Record<CardFrameColor, string> = {
  blue: frameBlue,
  purple: framePurple,
  gold: frameGold,
  red: frameRed,
};

/** Cor de destaque do texto de cada moldura. */
export const FRAME_ACCENTS: Record<CardFrameColor, string> = {
  blue: '#7AE4FF',
  purple: '#D58CFF',
  gold: '#FFD25A',
  red: '#FF8F7E',
};

interface FramedUpgradeCardProps {
  frame: CardFrameColor;
  title: string;
  /** Texto só para leitores de tela (raridade). */
  srLabel?: string;
  icon: ReactNode;
  /** Bolinhas de nível ou outro indicador logo abaixo do emblema. */
  indicator?: ReactNode;
  effect: string;
  description: string;
  onClick: () => void;
  onHover?: () => void;
  className?: string;
  style?: CSSProperties;
  ariaLabel?: string;
}

/**
 * Carta no formato retrato com moldura ilustrada. As áreas de texto ficam em
 * porcentagens da moldura (título, janela com emblema e efeito, painel de descrição)
 * e as fontes acompanham a largura da carta.
 */
export function FramedUpgradeCard({
  frame,
  title,
  srLabel,
  icon,
  indicator,
  effect,
  description,
  onClick,
  onHover,
  className = '',
  style,
  ariaLabel,
}: FramedUpgradeCardProps) {
  const accent = FRAME_ACCENTS[frame];
  return (
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={onHover}
      aria-label={ariaLabel}
      style={{ containerType: 'inline-size', ...style }}
      className={`group relative mx-auto aspect-[610/862] w-full max-w-[min(17.5rem,calc((100dvh-6.5rem)*0.7077))] cursor-pointer select-none text-center transition-transform duration-150 hover:-translate-y-0.5 active:scale-[0.985] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4EFE6] ${className}`}
    >
      <img
        src={FRAME_URLS[frame]}
        alt=""
        aria-hidden="true"
        draggable={false}
        className="pointer-events-none absolute inset-0 h-full w-full object-fill"
      />
      {srLabel && <span className="sr-only">{srLabel}</span>}

      {/* Barra de título */}
      <div className="absolute left-[14%] right-[14%] top-[7.6%] flex h-[6.8%] items-center justify-center">
        <h3
          className="w-full truncate font-display font-semibold tracking-wide text-[#F4EFE6]"
          style={{ fontSize: 'clamp(9px, 5.1cqw, 14px)' }}
        >
          {title}
        </h3>
      </div>

      {/* Janela: emblema, nível e efeito */}
      <div
        className="absolute left-[13%] right-[13%] top-[18.5%] flex h-[39%] flex-col items-center justify-center overflow-hidden"
        style={{ color: accent, gap: '2.4cqw' }}
      >
        <div
          className="flex shrink-0 items-center justify-center rounded-full border border-current/40 bg-[#08101C]/80"
          style={{ width: '25cqw', height: '25cqw' }}
        >
          <span className="flex items-center justify-center [&>svg]:h-[13cqw] [&>svg]:w-[13cqw]">{icon}</span>
        </div>
        {indicator}
        <p
          className="text-balance font-mono font-semibold leading-tight"
          style={{ fontSize: 'clamp(9px, 5.3cqw, 12.5px)' }}
        >
          {effect}
        </p>
      </div>

      {/* Painel de descrição */}
      <div className="absolute left-[13%] right-[13%] top-[65%] flex h-[27%] items-center justify-center overflow-hidden">
        <p
          className="leading-snug text-[#F4EFE6]/80"
          style={{ fontSize: 'clamp(9px, 5.2cqw, 12px)' }}
        >
          {description}
        </p>
      </div>
    </button>
  );
}
