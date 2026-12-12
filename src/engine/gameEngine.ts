import {
  CyberneticUpgrades,
  EnemyEntity,
  GameState,
  OfflineReport,
  PowerDomain,
  PowerRarity,
  Superpower,
} from '../types/game';
import { createStarterSuperpower, generateProceduralSuperpower } from './superpowerGenerator';

export const STORAGE_KEY = 'neuralis_cyberpunk_save_v1';
export const MAX_EQUIPPED_SLOTS = 6;

const ENEMY_PREFIXES = [
  'Kurogane',
  'Aegis-Corp',
  'Valkyrie',
  'Nyx-Protocol',
  'Ouroboros',
  'Zenith',
  'Blackwall',
  'Helios',
  'Specter',
  'Cerberus',
];

const ENEMY_CHASSIS = [
  'Enforcer Mech',
  'Sentinel Drone',
  'Siege Strider',
  'Cyber-Golem',
  'Rail Turret',
  'Heavy Riot Unit',
  'Orbital Proxy',
  'Apex Warden',
];

export function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getPreviousDateKey(date = new Date()): string {
  const prev = new Date(date);
  prev.setDate(prev.getDate() - 1);
  return getLocalDateKey(prev);
}

export function getMillisecondsUntilMidnight(): number {
  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  return Math.max(0, midnight.getTime() - now.getTime());
}

export function formatNumber(n: number): string {
  if (!Number.isFinite(n)) return '0';
  if (n < 1000) return Math.floor(n).toString();
  const suffixes = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
  const tier = Math.floor(Math.log10(Math.abs(n)) / 3);
  if (tier <= 0) return Math.floor(n).toString();
  if (tier >= suffixes.length) {
    return n.toExponential(2);
  }
  const scaled = n / Math.pow(10, tier * 3);
  return `${scaled >= 100 ? scaled.toFixed(0) : scaled >= 10 ? scaled.toFixed(1) : scaled.toFixed(2)}${suffixes[tier]}`;
}

export function formatDuration(totalSeconds: number): string {
  const secs = Math.max(0, Math.floor(totalSeconds));
  const days = Math.floor(secs / 86400);
  const hours = Math.floor((secs % 86400) / 3600);
  const mins = Math.floor((secs % 3600) / 60);
  const rem = secs % 60;

  if (days > 0) return `${days}d ${hours}h ${mins}m`;
  if (hours > 0) return `${hours}h ${mins}m ${rem}s`;
  if (mins > 0) return `${mins}m ${rem}s`;
  return `${rem}s`;
}

export function getPowerDps(power: Superpower): number {
  const levelMult = Math.pow(1.18, power.level - 1);
  return Math.round(power.baseDps * levelMult);
}

export function getPowerClickDamage(power: Superpower): number {
  const levelMult = Math.pow(1.16, power.level - 1);
  return Math.round(power.baseClickBonus * levelMult);
}

export function getPowerUpgradeCost(power: Superpower): number {
  const rarityFactor =
    power.rarity === PowerRarity.Standard
      ? 1
      : power.rarity === PowerRarity.Augmented
        ? 1.4
        : power.rarity === PowerRarity.Cybernetic
          ? 2
          : power.rarity === PowerRarity.Mythic
            ? 3
            : power.rarity === PowerRarity.Singularity
              ? 4.5
              : 7;
  return Math.round(35 * rarityFactor * Math.pow(1.32, power.level - 1) * Math.pow(1.25, power.tier - 1));
}

export function getUpgradeCost(key: keyof CyberneticUpgrades, level: number): number {
  const baseMap: Record<keyof CyberneticUpgrades, number> = {
    afkRetentionLevel: 120,
    offlineClockLevel: 180,
    reactorOutputLevel: 150,
    overloadAmplifierLevel: 100,
    creditSiphonLevel: 140,
    rigResonanceLevel: 220,
  };
  return Math.round(baseMap[key] * Math.pow(1.52, level));
}

export function getSynthesisCost(synthesisCount: number): number {
  return Math.round(60 * Math.pow(1.28, Math.min(synthesisCount, 40)) + synthesisCount * 35);
}

export function createEnemy(sector: number, wave: number): EnemyEntity {
  const isBoss = wave >= 5;
  const idx = (sector * 7 + wave) % ENEMY_PREFIXES.length;
  const chassisIdx = (sector * 3 + wave) % ENEMY_CHASSIS.length;
  const hpBase = 110 * Math.pow(1.48, sector - 1) * (1 + (wave - 1) * 0.22);
  const maxHp = Math.round(isBoss ? hpBase * 2.4 : hpBase);
  const rewardCredits = Math.round((22 * Math.pow(1.36, sector - 1)) * (isBoss ? 3.2 : 1));
  const rewardEnergy = Math.round((4 + sector * 1.4) * (isBoss ? 2.8 : 1));

  return {
    sector,
    wave,
    isBoss,
    name: isBoss ? `${ENEMY_PREFIXES[idx]} Prime Warden` : `${ENEMY_PREFIXES[idx]} ${ENEMY_CHASSIS[chassisIdx]}`,
    archetype: isBoss ? 'Sector Boss' : 'Security Drone',
    maxHp,
    currentHp: maxHp,
    rewardCredits,
    rewardEnergy,
  };
}

export interface ComputedStats {
  totalDps: number;
  clickDamage: number;
  critChancePct: number;
  offlineEfficiencyPct: number;
  offlineSpeedMultiplier: number;
  creditMultiplier: number;
  energyPerSecond: number;
  vaultResonanceBonusPct: number;
  domainSynergies: { domain: PowerDomain; count: number }[];
}

export function computeRigStats(state: GameState): ComputedStats {
  const equippedSet = new Set(state.equippedIds);
  const equippedPowers = state.powers.filter((p) => equippedSet.has(p.id));
  const unequippedPowers = state.powers.filter((p) => !equippedSet.has(p.id));

  let rawDps = 0;
  let rawClick = 12;
  let afkBonusSum = 0;
  let creditBonusSum = 0;
  const domainCounts: Partial<Record<PowerDomain, number>> = {};

  for (const p of equippedPowers) {
    rawDps += getPowerDps(p);
    rawClick += getPowerClickDamage(p);
    afkBonusSum += p.afkBonusPct;
    creditBonusSum += p.creditBonusPct;
    domainCounts[p.domain] = (domainCounts[p.domain] ?? 0) + 1;
  }

  // Domain synergy: 2+ matching domain powers grant +18% DPS per pair
  let synergyMultiplier = 1;
  const domainSynergies: { domain: PowerDomain; count: number }[] = [];
  for (const [dom, count] of Object.entries(domainCounts) as [PowerDomain, number][]) {
    if (count >= 2) {
      synergyMultiplier += (count - 1) * 0.18;
      domainSynergies.push({ domain: dom, count });
    }
  }

  // Vault passive resonance: unequipped powers still contribute passive power
  const resonancePerPower = 0.04 + state.upgrades.rigResonanceLevel * 0.025;
  const vaultResonanceBonusPct = Math.round(unequippedPowers.length * resonancePerPower * 100);
  const vaultMult = 1 + unequippedPowers.length * resonancePerPower;

  const ascensionMult = state.ascensionMultiplier;
  const streakMult = 1 + Math.min(state.dailyStreak, 30) * 0.05;

  const totalDps = Math.max(5, Math.round(rawDps * synergyMultiplier * vaultMult * ascensionMult * streakMult));
  const clickAmp = 1 + state.upgrades.overloadAmplifierLevel * 0.25;
  const clickDamage = Math.max(10, Math.round((rawClick + totalDps * 0.18) * clickAmp * ascensionMult));

  const critChancePct = Math.min(65, 8 + state.upgrades.overloadAmplifierLevel * 2.5 + (domainCounts[PowerDomain.Phase] ?? 0) * 6);
  const offlineEfficiencyPct = Math.min(200, 65 + state.upgrades.afkRetentionLevel * 8 + Math.round(afkBonusSum * 0.35));
  const offlineSpeedMultiplier = Number((1 + state.upgrades.offlineClockLevel * 0.12).toFixed(2));
  const creditMultiplier = Number(
    ((1 + state.upgrades.creditSiphonLevel * 0.15 + creditBonusSum / 100) * ascensionMult).toFixed(2)
  );
  const energyPerSecond = Number(
    ((0.45 + equippedPowers.length * 0.28 + state.highestSector * 0.08) * (1 + state.upgrades.reactorOutputLevel * 0.18) * ascensionMult).toFixed(2)
  );

  return {
    totalDps,
    clickDamage,
    critChancePct,
    offlineEfficiencyPct,
    offlineSpeedMultiplier,
    creditMultiplier,
    energyPerSecond,
    vaultResonanceBonusPct,
    domainSynergies,
  };
}

export function createInitialGameState(): GameState {
  const today = getLocalDateKey();
  const starter = createStarterSuperpower(today);

  return {
    version: 1,
    credits: 80,
    neuralEnergy: 40,
    totalCreditsEarned: 80,
    totalKills: 0,
    highestSector: 1,
    ascensionCount: 0,
    ascensionMultiplier: 1,
    powers: [starter],
    equippedIds: [starter.id],
    upgrades: {
      afkRetentionLevel: 0,
      offlineClockLevel: 0,
      reactorOutputLevel: 0,
      overloadAmplifierLevel: 0,
      creditSiphonLevel: 0,
      rigResonanceLevel: 0,
    },
    enemy: createEnemy(1, 1),
    lastActiveTimestamp: Date.now(),
    lastDailyClaimDate: null,
    dailyStreak: 0,
    totalDailyClaims: 0,
    synthesisCount: 0,
    soundEnabled: true,
    skillCooldowns: {},
  };
}

export function simulateOfflineProgress(
  state: GameState,
  elapsedSeconds: number,
  isSimulation = false
): { nextState: GameState; report: OfflineReport | null } {
  if (elapsedSeconds < 5) {
    return { nextState: { ...state, lastActiveTimestamp: Date.now() }, report: null };
  }

  // Cap single offline jump at 14 days (1,209,600s) for numerical safety
  const clampedElapsed = Math.min(elapsedSeconds, 14 * 86400);
  const stats = computeRigStats(state);
  const efficiencyFactor = stats.offlineEfficiencyPct / 100;
  const effectiveSeconds = clampedElapsed * stats.offlineSpeedMultiplier * efficiencyFactor;

  let simSector = state.enemy.sector;
  let simWave = state.enemy.wave;
  let currentEnemy = { ...state.enemy };
  let totalDamagePool = stats.totalDps * effectiveSeconds;

  let creditsEarned = 0;
  let energyEarned = Math.round(stats.energyPerSecond * effectiveSeconds);
  let wavesCleared = 0;
  let sectorsCleared = 0;

  // Fast analytical simulation across sectors (capped loop iterations for instant performance)
  let iterations = 0;
  while (totalDamagePool > 0 && iterations < 400) {
    iterations++;
    if (totalDamagePool >= currentEnemy.currentHp) {
      totalDamagePool -= currentEnemy.currentHp;
      creditsEarned += Math.round(currentEnemy.rewardCredits * stats.creditMultiplier);
      energyEarned += currentEnemy.rewardEnergy;
      wavesCleared++;

      if (simWave >= 5) {
        simSector++;
        simWave = 1;
        sectorsCleared++;
      } else {
        simWave++;
      }
      currentEnemy = createEnemy(simSector, simWave);
    } else {
      currentEnemy.currentHp = Math.max(1, Math.round(currentEnemy.currentHp - totalDamagePool));
      totalDamagePool = 0;
    }
  }

  // If extreme time passed (>400 kills), approximate remaining steady-state kills at current sector rate
  if (totalDamagePool > 0) {
    const avgEnemyHp = currentEnemy.maxHp * 1.25;
    const extraKills = Math.floor(totalDamagePool / avgEnemyHp);
    if (extraKills > 0) {
      wavesCleared += extraKills;
      sectorsCleared += Math.floor(extraKills / 5);
      creditsEarned += Math.round(extraKills * currentEnemy.rewardCredits * stats.creditMultiplier);
      energyEarned += extraKills * currentEnemy.rewardEnergy;
    }
  }

  const nextState: GameState = {
    ...state,
    credits: state.credits + creditsEarned,
    neuralEnergy: state.neuralEnergy + energyEarned,
    totalCreditsEarned: state.totalCreditsEarned + creditsEarned,
    totalKills: state.totalKills + wavesCleared,
    highestSector: Math.max(state.highestSector, simSector),
    enemy: currentEnemy,
    lastActiveTimestamp: Date.now(),
  };

  const report: OfflineReport = {
    elapsedSeconds: clampedElapsed,
    effectiveSeconds: Math.round(effectiveSeconds),
    efficiencyPct: stats.offlineEfficiencyPct,
    creditsEarned,
    energyEarned,
    sectorsCleared,
    wavesCleared,
    isSimulation,
  };

  return { nextState, report };
}

export function canClaimDailyDrop(state: GameState): boolean {
  const today = getLocalDateKey();
  return state.lastDailyClaimDate !== today;
}

export function claimDailySuperpower(state: GameState): { nextState: GameState; unlocked: Superpower | null } {
  const today = getLocalDateKey();
  if (state.lastDailyClaimDate === today) {
    return { nextState: state, unlocked: null };
  }

  const yesterday = getPreviousDateKey();
  const continuesStreak = state.lastDailyClaimDate === yesterday || state.lastDailyClaimDate === null;
  const newStreak = continuesStreak ? state.dailyStreak + 1 : 1;
  const newTotalClaims = state.totalDailyClaims + 1;

  // Tier scales infinitely with highestSector, daily claims, and ascensions
  const tier = 1 + Math.floor(state.highestSector / 6) + Math.floor(newTotalClaims / 4) + state.ascensionCount;
  const luckBonus = Math.min(0.32, newStreak * 0.025 + state.ascensionCount * 0.05);

  const unlocked = generateProceduralSuperpower({
    seedInput: `daily-${today}-${newTotalClaims}-${state.ascensionCount}`,
    tier,
    source: 'Daily Awakening',
    dateKey: today,
    luckBonus,
  });

  const autoEquip = state.equippedIds.length < MAX_EQUIPPED_SLOTS ? [...state.equippedIds, unlocked.id] : state.equippedIds;

  return {
    nextState: {
      ...state,
      powers: [unlocked, ...state.powers],
      equippedIds: autoEquip,
      lastDailyClaimDate: today,
      dailyStreak: newStreak,
      totalDailyClaims: newTotalClaims,
    },
    unlocked,
  };
}

export function synthesizeInfiniteSuperpower(state: GameState): { nextState: GameState; unlocked: Superpower | null } {
  const cost = getSynthesisCost(state.synthesisCount);
  if (state.neuralEnergy < cost) {
    return { nextState: state, unlocked: null };
  }

  const today = getLocalDateKey();
  const nextCount = state.synthesisCount + 1;
  const tier = 1 + Math.floor(state.highestSector / 7) + Math.floor(nextCount / 6) + state.ascensionCount;
  const luckBonus = Math.min(0.28, state.upgrades.reactorOutputLevel * 0.02 + state.ascensionCount * 0.04);

  const unlocked = generateProceduralSuperpower({
    seedInput: `synth-${nextCount}-${Date.now()}-${state.highestSector}`,
    tier,
    source: 'Neural Synthesis',
    dateKey: today,
    luckBonus,
  });

  const autoEquip = state.equippedIds.length < MAX_EQUIPPED_SLOTS ? [...state.equippedIds, unlocked.id] : state.equippedIds;

  return {
    nextState: {
      ...state,
      neuralEnergy: state.neuralEnergy - cost,
      powers: [unlocked, ...state.powers],
      equippedIds: autoEquip,
      synthesisCount: nextCount,
    },
    unlocked,
  };
}

export function loadSavedState(): GameState {
  if (typeof window === 'undefined') return createInitialGameState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialGameState();
    const parsed = JSON.parse(raw) as GameState;
    if (!parsed || !Array.isArray(parsed.powers) || parsed.powers.length === 0) {
      return createInitialGameState();
    }
    return parsed;
  } catch {
    return createInitialGameState();
  }
}

export function saveGameState(state: GameState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}
