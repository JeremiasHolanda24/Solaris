import type { UpgradeId } from './types';

export type SynergyId =
  | 'piercingStorm'
  | 'continuousDrive'
  | 'solarMagnet'
  | 'livingBastion';

export interface SynergyDef {
  id: SynergyId;
  requires: readonly UpgradeId[];
  /** At least one of these upgrades must be owned in addition to `requires`. */
  requiresAny?: readonly UpgradeId[];
}

export const SYNERGY_DEFS: readonly SynergyDef[] = [
  { id: 'piercingStorm', requires: ['multiShot', 'piercing'] },
  { id: 'continuousDrive', requires: ['dashTrail', 'dashCooldown'] },
  { id: 'solarMagnet', requires: ['sparkMagnet', 'overdriveCharge'] },
  { id: 'livingBastion', requires: ['emergencyRepair'], requiresAny: ['hull1', 'hull2'] },
] as const;

export function hasUpgradeSynergy(
  upgrades: Readonly<Record<string, number>>,
  id: SynergyId
): boolean {
  const def = SYNERGY_DEFS.find((d) => d.id === id);
  if (!def) return false;
  for (let i = 0; i < def.requires.length; i++) {
    if ((upgrades[def.requires[i]] ?? 0) <= 0) return false;
  }
  if (def.requiresAny && def.requiresAny.length > 0) {
    let anyMet = false;
    for (let i = 0; i < def.requiresAny.length; i++) {
      if ((upgrades[def.requiresAny[i]] ?? 0) > 0) {
        anyMet = true;
        break;
      }
    }
    if (!anyMet) return false;
  }
  return true;
}

export function getActiveSynergies(
  upgrades: Readonly<Record<string, number>>
): SynergyId[] {
  const active: SynergyId[] = [];
  for (let i = 0; i < SYNERGY_DEFS.length; i++) {
    if (hasUpgradeSynergy(upgrades, SYNERGY_DEFS[i].id)) {
      active.push(SYNERGY_DEFS[i].id);
    }
  }
  return active;
}
