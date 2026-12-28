/**
 * Cartas de risco: contratos opcionais oferecidos junto das cartas normais.
 * Escolher um contrato substitui a carta normal da tela: o ganho é grande, mas tem custo
 * pelo resto da partida. Só dados e constantes: os efeitos são aplicados pelo engine.
 */
export type RiskId = 'GLASS_CANNON' | 'OVERCLOCK' | 'BLOOD_CONTRACT';

export const RISK_IDS: readonly RiskId[] = ['GLASS_CANNON', 'OVERCLOCK', 'BLOOD_CONTRACT'];

/** Primeira onda que pode oferecer contratos de risco. */
export const RISK_MIN_WAVE = 5;
/** Máximo de contratos ativos na mesma partida. */
export const RISK_MAX_ACTIVE = 2;

export const GLASS_CANNON_DAMAGE_MULT = 1.5; // +50% de dano; custa 1 de casco máximo
export const OVERCLOCK_FIRE_RATE_MULT = 1.3; // +30% de cadência; impulso 40% mais lento
export const OVERCLOCK_DASH_COOLDOWN_MULT = 1.4;
export const BLOOD_CONTRACT_SCORE_MULT = 1.6; // +60% de pontos; núcleos de reparo deixam de cair

export function isRiskId(value: unknown): value is RiskId {
  return typeof value === 'string' && (RISK_IDS as readonly string[]).includes(value);
}
