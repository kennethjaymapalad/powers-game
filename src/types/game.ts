export enum PowerDomain {
  Kinetic = 'Kinetic',
  Volt = 'Volt',
  Thermal = 'Thermal',
  Chrono = 'Chrono',
  Gravity = 'Gravity',
  Psionic = 'Psionic',
  Nano = 'Nano',
  Phase = 'Phase',
}

export enum PowerRarity {
  Standard = 'Standard',
  Augmented = 'Augmented',
  Cybernetic = 'Cybernetic',
  Mythic = 'Mythic',
  Singularity = 'Singularity',
  Ascended = 'Ascended',
}

export interface Superpower {
  id: string;
  seed: number;
  name: string;
  domain: PowerDomain;
  rarity: PowerRarity;
  tier: number;
  level: number;
  baseDps: number;
  baseClickBonus: number;
  afkBonusPct: number;
  creditBonusPct: number;
  activeSkillName: string;
  activeSkillMultiplier: number;
  cooldownSec: number;
  unlockedAt: number;
  unlockedDateKey: string;
  source: 'Starter Rig' | 'Daily Awakening' | 'Neural Synthesis';
  description: string;
}

export interface CyberneticUpgrades {
  afkRetentionLevel: number; // Base 60% + 5% per level, scales past 100% into overdrive
  offlineClockLevel: number; // +12% offline speed per level
  reactorOutputLevel: number; // +15% neural energy generation per level
  overloadAmplifierLevel: number; // +20% click & active skill damage per level
  creditSiphonLevel: number; // +15% credits per kill & per second
  rigResonanceLevel: number; // +8% passive vault bonus from unequipped powers
}

export interface EnemyEntity {
  sector: number;
  wave: number;
  isBoss: boolean;
  name: string;
  archetype: string;
  maxHp: number;
  currentHp: number;
  rewardCredits: number;
  rewardEnergy: number;
}

export interface OfflineReport {
  elapsedSeconds: number;
  effectiveSeconds: number;
  efficiencyPct: number;
  creditsEarned: number;
  energyEarned: number;
  sectorsCleared: number;
  wavesCleared: number;
  isSimulation: boolean;
}

export interface GameState {
  version: number;
  credits: number;
  neuralEnergy: number;
  totalCreditsEarned: number;
  totalKills: number;
  highestSector: number;
  ascensionCount: number;
  ascensionMultiplier: number;
  powers: Superpower[];
  equippedIds: string[];
  upgrades: CyberneticUpgrades;
  enemy: EnemyEntity;
  lastActiveTimestamp: number;
  lastDailyClaimDate: string | null;
  dailyStreak: number;
  totalDailyClaims: number;
  synthesisCount: number;
  soundEnabled: boolean;
  skillCooldowns: Record<string, number>;
}

export type ActiveTab = 'combat' | 'daily' | 'vault' | 'cybernetics';
