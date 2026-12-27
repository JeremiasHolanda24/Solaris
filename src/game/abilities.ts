/**
 * Habilidade ativa de cada nave (tecla E / botão no celular).
 * Só dados: o efeito de cada habilidade é aplicado pelo engine.
 */
import type { ShipId } from './types';

export type AbilityKind = 'SOLAR_PULSE' | 'FRENZY' | 'BARRIER' | 'PRISM_NOVA';

export interface AbilityDef {
  kind: AbilityKind;
  cooldown: number; // segundos (conta desde o uso)
  duration: number; // segundos de efeito (0 = instantânea)
  color: string;
}

export const ABILITY_KEY = 'KeyE';

export const ABILITY_BY_SHIP: Record<ShipId, AbilityDef> = {
  SOLARIS: { kind: 'SOLAR_PULSE', cooldown: 18, duration: 0, color: '#E8B84B' },
  VESPA: { kind: 'FRENZY', cooldown: 20, duration: 4, color: '#7AE4FF' },
  BASTILHA: { kind: 'BARRIER', cooldown: 22, duration: 2.5, color: '#F4EFE6' },
  PRISMA: { kind: 'PRISM_NOVA', cooldown: 16, duration: 0, color: '#E888FF' },
};

/** Multiplicador do intervalo de tiro durante o Frenesi (menor = mais rápido). */
export const FRENZY_FIRE_MULT = 0.55;
export const SOLAR_PULSE_RADIUS = 230;
export const SOLAR_PULSE_DAMAGE = 4;
export const BARRIER_CLEAR_RADIUS = 70;
export const BARRIER_CAST_CLEAR_RADIUS = 170;
export const PRISM_NOVA_BULLETS = 20;
