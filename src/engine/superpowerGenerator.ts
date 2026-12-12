import { PowerDomain, PowerRarity, Superpower } from '../types/game';

const DOMAIN_PREFIXES: Record<PowerDomain, string[]> = {
  [PowerDomain.Kinetic]: ['Monofilament', 'Rail-Pulse', 'Hyper-Impact', 'Tungsten', 'Vector', 'Shockwave', 'Apex', 'Ballistic'],
  [PowerDomain.Volt]: ['Arc-Lattice', 'Tesla', 'Ion-Storm', 'Megavolt', 'Synapse', 'Surge', 'Overload', 'Plasma-Arc'],
  [PowerDomain.Thermal]: ['Cryo-Flux', 'Solaris', 'Thermite', 'Inferno', 'Absolute', 'Caldera', 'Fusion', 'Sub-Zero'],
  [PowerDomain.Chrono]: ['Tachyon', 'Chrono-Lock', 'Temporal', 'Epoch', 'Stasis', 'Parallax', 'Rewind', 'Continuum'],
  [PowerDomain.Gravity]: ['Singularity', 'Event-Horizon', 'Graviton', 'Null-Mass', 'Orbital', 'Tidal', 'Dark-Core', 'Baric'],
  [PowerDomain.Psionic]: ['Neuro-Shatter', 'Mind-Spike', 'Phantom', 'Cortex', 'Astral', 'Ego-Break', 'Psi-Wave', 'Telepath'],
  [PowerDomain.Nano]: ['Swarm-Cell', 'Grey-Goo', 'Micro-Forge', 'Bio-Mesh', 'Carapace', 'Replicator', 'Venom-Bot', 'Apex-Hive'],
  [PowerDomain.Phase]: ['Void-Step', 'Spectral', 'Quantum', 'Blink-Shift', 'Rift-Blade', 'Ether', 'Mirage', 'Zero-Phase'],
};

const CORE_NOUNS = [
  'Overdrive',
  'Cascade',
  'Matrix',
  'Shatter',
  'Vortex',
  'Nova',
  'Protocol',
  'Anchor',
  'Breaker',
  'Catalyst',
  'Disruptor',
  'Dominion',
  'Barrage',
  'Tempest',
  'Bastion',
  'Eclipse',
];

const SUFFIX_MARKERS = [
  'Prime',
  'Omega',
  'Zero',
  'Unbound',
  'X',
  'Infinite',
  'Vanguard',
  'Axiom',
  'Nexus',
  'Helix',
];

const ACTIVE_SKILL_VERBS: Record<PowerDomain, string[]> = {
  [PowerDomain.Kinetic]: ['Hyper-Rail Barrage', 'Kinetic Shockwave', 'Seismic Impact', 'Titanium Cleave'],
  [PowerDomain.Volt]: ['Chain Lightning Surge', 'EMP Overload', 'Orbital Arc Strike', 'Ion Discharge'],
  [PowerDomain.Thermal]: ['Solar Flare Burst', 'Cryo Shatter', 'Thermite Lance', 'Plasma Meltdown'],
  [PowerDomain.Chrono]: ['Temporal Collapse', 'Tachyon Flurry', 'Time Dilation Strike', 'Epoch Fracture'],
  [PowerDomain.Gravity]: ['Singularity Implosion', 'Gravity Crush', 'Event Horizon Pull', 'Orbital Slam'],
  [PowerDomain.Psionic]: ['Cortex Detonation', 'Psionic Laceration', 'Neural Override', 'Astral Rupture'],
  [PowerDomain.Nano]: ['Swarm Devour', 'Nano-Spike Volley', 'Replicator Storm', 'Micro-Core Detonation'],
  [PowerDomain.Phase]: ['Void Execution', 'Quantum Rend', 'Dimensional Slash', 'Phase Collapse'],
};

const DOMAIN_FLAVOR: Record<PowerDomain, string> = {
  [PowerDomain.Kinetic]: 'Converts recoil telemetry into amplified kinetic force.',
  [PowerDomain.Volt]: 'Chains high-voltage arcs through armored corporate chassis.',
  [PowerDomain.Thermal]: 'Cycles extreme heat and sub-zero shock across target plating.',
  [PowerDomain.Chrono]: 'Compresses reaction frames to multiply combat and offline ticks.',
  [PowerDomain.Gravity]: 'Warps local mass fields to crush fortified sector bosses.',
  [PowerDomain.Psionic]: 'Bypasses physical shielding by striking hostile neural networks.',
  [PowerDomain.Nano]: 'Deploys autonomous micro-drones that continue harvesting offline.',
  [PowerDomain.Phase]: 'Slices across dimensional seams for devastating critical bursts.',
};

const ALL_DOMAINS = Object.values(PowerDomain);

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function hashString(str: string): number {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash) + 1;
}

export function getRarityMultiplier(rarity: PowerRarity): number {
  switch (rarity) {
    case PowerRarity.Standard:
      return 1;
    case PowerRarity.Augmented:
      return 1.65;
    case PowerRarity.Cybernetic:
      return 2.8;
    case PowerRarity.Mythic:
      return 5.0;
    case PowerRarity.Singularity:
      return 9.2;
    case PowerRarity.Ascended:
      return 16.5;
  }
}

export function rollRarity(rng: () => number, bonusLuck = 0): PowerRarity {
  const roll = rng() + bonusLuck;
  if (roll > 0.985) return PowerRarity.Ascended;
  if (roll > 0.94) return PowerRarity.Singularity;
  if (roll > 0.84) return PowerRarity.Mythic;
  if (roll > 0.64) return PowerRarity.Cybernetic;
  if (roll > 0.34) return PowerRarity.Augmented;
  return PowerRarity.Standard;
}

export function generateProceduralSuperpower(options: {
  seedInput: string;
  tier: number;
  source: Superpower['source'];
  dateKey: string;
  luckBonus?: number;
  forcedRarity?: PowerRarity;
  forcedDomain?: PowerDomain;
}): Superpower {
  const seed = hashString(options.seedInput);
  const rng = seededRandom(seed);

  const domain = options.forcedDomain ?? ALL_DOMAINS[Math.floor(rng() * ALL_DOMAINS.length)];
  const rarity = options.forcedRarity ?? rollRarity(rng, options.luckBonus ?? 0);

  const prefixes = DOMAIN_PREFIXES[domain];
  const prefix = prefixes[Math.floor(rng() * prefixes.length)];
  const core = CORE_NOUNS[Math.floor(rng() * CORE_NOUNS.length)];
  const useSuffix = rng() > 0.45 || options.tier > 2;
  const suffix = SUFFIX_MARKERS[Math.floor(rng() * SUFFIX_MARKERS.length)];

  const name = useSuffix ? `${prefix} ${core} ${suffix}` : `${prefix} ${core}`;

  const tierScale = Math.pow(1.42, Math.max(0, options.tier - 1));
  const rarityMult = getRarityMultiplier(rarity);
  const variance = 0.9 + rng() * 0.25;

  const baseDps = Math.round(14 * rarityMult * tierScale * variance);
  const baseClickBonus = Math.round(9 * rarityMult * tierScale * (0.9 + rng() * 0.3));

  const domainAfkBias = domain === PowerDomain.Chrono || domain === PowerDomain.Nano ? 8 : 0;
  const domainCreditBias = domain === PowerDomain.Volt || domain === PowerDomain.Psionic ? 10 : 0;

  const afkBonusPct = Math.round((4 + rarityMult * 2.2 + options.tier * 2 + domainAfkBias) * (0.85 + rng() * 0.3));
  const creditBonusPct = Math.round((5 + rarityMult * 2.5 + options.tier * 2.5 + domainCreditBias) * (0.85 + rng() * 0.3));

  const skillVerbs = ACTIVE_SKILL_VERBS[domain];
  const activeSkillName = skillVerbs[Math.floor(rng() * skillVerbs.length)];
  const activeSkillMultiplier = Number((6 + rarityMult * 1.15 + rng() * 2.5).toFixed(1));
  const cooldownSec = Math.max(5, Math.round(12 - Math.min(5, rarityMult * 0.35)));

  return {
    id: `pwr_${seed}_${Date.now().toString(36)}_${Math.floor(rng() * 9999)}`,
    seed,
    name,
    domain,
    rarity,
    tier: options.tier,
    level: 1,
    baseDps,
    baseClickBonus,
    afkBonusPct,
    creditBonusPct,
    activeSkillName,
    activeSkillMultiplier,
    cooldownSec,
    unlockedAt: Date.now(),
    unlockedDateKey: options.dateKey,
    source: options.source,
    description: DOMAIN_FLAVOR[domain],
  };
}

export function createStarterSuperpower(dateKey: string): Superpower {
  return {
    id: 'pwr_starter_kinetic',
    seed: 1001,
    name: 'Monofilament Pulse',
    domain: PowerDomain.Kinetic,
    rarity: PowerRarity.Augmented,
    tier: 1,
    level: 1,
    baseDps: 22,
    baseClickBonus: 18,
    afkBonusPct: 10,
    creditBonusPct: 10,
    activeSkillName: 'Hyper-Rail Barrage',
    activeSkillMultiplier: 8.5,
    cooldownSec: 7,
    unlockedAt: Date.now(),
    unlockedDateKey: dateKey,
    source: 'Starter Rig',
    description: DOMAIN_FLAVOR[PowerDomain.Kinetic],
  };
}
