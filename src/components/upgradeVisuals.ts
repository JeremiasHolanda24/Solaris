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
import type { UpgradeId } from '../game/types';
import type { TranslationKey } from '../i18n';

export interface UpgradeVisualMeta {
  icon: ComponentType<{ className?: string }>;
  nameKey: TranslationKey;
  descKey: TranslationKey;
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
