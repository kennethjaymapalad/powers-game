import { PowerDomain, PowerRarity } from '../types/game';

export const DOMAIN_META: Record<
  PowerDomain,
  {
    accentText: string;
    subtleBg: string;
    border: string;
    beamColor: string;
  }
> = {
  [PowerDomain.Kinetic]: {
    accentText: 'text-amber-400',
    subtleBg: 'bg-amber-500/10',
    border: 'border-amber-500/30',
    beamColor: 'from-amber-400 via-amber-300 to-transparent',
  },
  [PowerDomain.Volt]: {
    accentText: 'text-cyan-400',
    subtleBg: 'bg-cyan-500/10',
    border: 'border-cyan-500/30',
    beamColor: 'from-cyan-400 via-sky-300 to-transparent',
  },
  [PowerDomain.Thermal]: {
    accentText: 'text-orange-400',
    subtleBg: 'bg-orange-500/10',
    border: 'border-orange-500/30',
    beamColor: 'from-orange-400 via-amber-300 to-transparent',
  },
  [PowerDomain.Chrono]: {
    accentText: 'text-teal-300',
    subtleBg: 'bg-teal-500/10',
    border: 'border-teal-500/30',
    beamColor: 'from-teal-300 via-cyan-200 to-transparent',
  },
  [PowerDomain.Gravity]: {
    accentText: 'text-indigo-300',
    subtleBg: 'bg-indigo-500/10',
    border: 'border-indigo-500/30',
    beamColor: 'from-indigo-400 via-slate-200 to-transparent',
  },
  [PowerDomain.Psionic]: {
    accentText: 'text-rose-400',
    subtleBg: 'bg-rose-500/10',
    border: 'border-rose-500/30',
    beamColor: 'from-rose-400 via-pink-300 to-transparent',
  },
  [PowerDomain.Nano]: {
    accentText: 'text-emerald-400',
    subtleBg: 'bg-emerald-500/10',
    border: 'border-emerald-500/30',
    beamColor: 'from-emerald-400 via-teal-200 to-transparent',
  },
  [PowerDomain.Phase]: {
    accentText: 'text-sky-300',
    subtleBg: 'bg-sky-500/10',
    border: 'border-sky-500/30',
    beamColor: 'from-sky-300 via-white to-transparent',
  },
};

export const RARITY_TEXT_COLOR: Record<PowerRarity, string> = {
  [PowerRarity.Standard]: 'text-slate-400',
  [PowerRarity.Augmented]: 'text-emerald-400',
  [PowerRarity.Cybernetic]: 'text-cyan-400',
  [PowerRarity.Mythic]: 'text-amber-400',
  [PowerRarity.Singularity]: 'text-rose-400',
  [PowerRarity.Ascended]: 'text-amber-200',
};
