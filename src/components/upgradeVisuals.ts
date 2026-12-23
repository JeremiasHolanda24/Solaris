import type { ComponentType } from 'react';
import {
  Crosshair,
  Flame,
  Gauge,
  GitFork,
  HeartPulse,
  Magnet,
  Orbit,
  Radio,
  Shield,
  ShieldPlus,
  Sparkles,
  Sun,
  Swords,
  Wind,
  Zap,
} from 'lucide-react';
import {
  UPGRADE_CATALOG,
  type BossKind,
  type UpgradeDef,
  type UpgradeId,
  type UpgradeRarity,
} from '../game/types';
import type { TranslationKey } from '../i18n';

export interface UpgradeVisualMeta {
  icon: ComponentType<{ className?: string }>;
  nameKey: TranslationKey;
  descKey: TranslationKey;
}

export interface ActiveUpgradeItem {
  id: UpgradeId;
  level: number;
  maxLevel: number;
  rarity: UpgradeRarity;
  exclusiveBoss?: BossKind;
  order: number;
}

export function bossNameKey(boss: BossKind): TranslationKey {
  return `boss.${boss}.name` as TranslationKey;
}

export function getUpgradeCardRarity(def: UpgradeDef): UpgradeRarity {
  if (def.exclusiveBoss && def.tier === 'superior') return 'legendary';
  if (def.tier === 'superior' || def.exclusiveBoss) return 'rare';
  return 'common';
}

export const UPGRADE_RARITY_ORDER: Readonly<Record<UpgradeRarity, number>> = {
  legendary: 3,
  rare: 2,
  common: 1,
};

export const UPGRADE_CARD_STYLES: Readonly<
  Record<
    UpgradeRarity,
    {
      borderClass: string;
      iconClass: string;
      levelClass: string;
    }
  >
> = {
  common: {
    borderClass: 'border-[#E6D4A6]/38 bg-[#132035]/90',
    iconClass: 'text-[#E6D4A6]',
    levelClass: 'text-[#E6D4A6]',
  },
  rare: {
    borderClass: 'border-[#7AE4FF]/48 bg-[#0E2438]/90',
    iconClass: 'text-[#7AE4FF]',
    levelClass: 'text-[#7AE4FF]',
  },
  legendary: {
    borderClass: 'border-[#FFC978]/65 bg-[#2A1D28]/90',
    iconClass: 'text-[#FFC978]',
    levelClass: 'text-[#FFC978]',
  },
};

export function getActiveUpgrades(upgrades: Readonly<Record<string, number>>): {
  items: ActiveUpgradeItem[];
  totalLevels: number;
} {
  const items: ActiveUpgradeItem[] = [];
  let totalLevels = 0;
  for (let i = 0; i < UPGRADE_CATALOG.length; i++) {
    const def = UPGRADE_CATALOG[i];
    const lvl = upgrades[def.id] ?? 0;
    if (lvl > 0) {
      totalLevels += lvl;
      items.push({
        id: def.id,
        level: lvl,
        maxLevel: def.maxLevel,
        rarity: getUpgradeCardRarity(def),
        exclusiveBoss: def.exclusiveBoss,
        order: i,
      });
    }
  }
  items.sort((a, b) => {
    const rarityDiff = UPGRADE_RARITY_ORDER[b.rarity] - UPGRADE_RARITY_ORDER[a.rarity];
    if (rarityDiff !== 0) return rarityDiff;
    if (b.level !== a.level) return b.level - a.level;
    return a.order - b.order;
  });
  return { items, totalLevels };
}

export const UPGRADE_VISUALS: Record<UpgradeId, UpgradeVisualMeta> = {
  fireRate: {
    icon: Flame,
    nameKey: 'upgrade.fireRate.name',
    descKey: 'upgrade.fireRate.desc',
  },
  damage: {
    icon: Crosshair,
    nameKey: 'upgrade.damage.name',
    descKey: 'upgrade.damage.desc',
  },
  hull1: {
    icon: Shield,
    nameKey: 'upgrade.hull1.name',
    descKey: 'upgrade.hull1.desc',
  },
  dashCooldown: {
    icon: Zap,
    nameKey: 'upgrade.dashCooldown.name',
    descKey: 'upgrade.dashCooldown.desc',
  },
  moveSpeed: {
    icon: Gauge,
    nameKey: 'upgrade.moveSpeed.name',
    descKey: 'upgrade.moveSpeed.desc',
  },
  overdriveCharge: {
    icon: Sparkles,
    nameKey: 'upgrade.overdriveCharge.name',
    descKey: 'upgrade.overdriveCharge.desc',
  },
  sentinelBastion: {
    icon: ShieldPlus,
    nameKey: 'upgrade.sentinelBastion.name',
    descKey: 'upgrade.sentinelBastion.desc',
  },
  reaperCore: {
    icon: Swords,
    nameKey: 'upgrade.reaperCore.name',
    descKey: 'upgrade.reaperCore.desc',
  },
  prismLens: {
    icon: Radio,
    nameKey: 'upgrade.prismLens.name',
    descKey: 'upgrade.prismLens.desc',
  },
  multiShot: {
    icon: GitFork,
    nameKey: 'upgrade.multiShot.name',
    descKey: 'upgrade.multiShot.desc',
  },
  piercing: {
    icon: Crosshair,
    nameKey: 'upgrade.piercing.name',
    descKey: 'upgrade.piercing.desc',
  },
  hull2: {
    icon: ShieldPlus,
    nameKey: 'upgrade.hull2.name',
    descKey: 'upgrade.hull2.desc',
  },
  overdrivePlus: {
    icon: Sun,
    nameKey: 'upgrade.overdrivePlus.name',
    descKey: 'upgrade.overdrivePlus.desc',
  },
  dashTrail: {
    icon: Wind,
    nameKey: 'upgrade.dashTrail.name',
    descKey: 'upgrade.dashTrail.desc',
  },
  emergencyRepair: {
    icon: HeartPulse,
    nameKey: 'upgrade.emergencyRepair.name',
    descKey: 'upgrade.emergencyRepair.desc',
  },
  sparkMagnet: {
    icon: Magnet,
    nameKey: 'upgrade.sparkMagnet.name',
    descKey: 'upgrade.sparkMagnet.desc',
  },
  dreadnoughtSalvo: {
    icon: Flame,
    nameKey: 'upgrade.dreadnoughtSalvo.name',
    descKey: 'upgrade.dreadnoughtSalvo.desc',
  },
  hydraFangs: {
    icon: GitFork,
    nameKey: 'upgrade.hydraFangs.name',
    descKey: 'upgrade.hydraFangs.desc',
  },
  eclipseSingularity: {
    icon: Orbit,
    nameKey: 'upgrade.eclipseSingularity.name',
    descKey: 'upgrade.eclipseSingularity.desc',
  },
};
