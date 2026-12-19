import type { ComponentType } from 'react';
import {
  Crosshair,
  Flame,
  Gauge,
  GitFork,
  HeartPulse,
  Magnet,
  Shield,
  ShieldPlus,
  Sparkles,
  Sun,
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
};
