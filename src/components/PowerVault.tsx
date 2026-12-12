import { useMemo, useState } from 'react';
import { ArrowUpCircle, Layers } from 'lucide-react';
import { GameState, PowerDomain, PowerRarity, Superpower } from '../types/game';
import {
  formatNumber,
  getPowerDps,
  getPowerUpgradeCost,
  MAX_EQUIPPED_SLOTS,
} from '../engine/gameEngine';
import { DOMAIN_META, RARITY_TEXT_COLOR } from '../engine/domainTheme';

interface PowerVaultProps {
  state: GameState;
  onToggleEquip: (powerId: string) => void;
  onUpgradePower: (powerId: string, levels: number) => void;
  onAscendTier: (powerId: string) => void;
}

const DOMAIN_FILTERS: ('All' | PowerDomain)[] = ['All', ...Object.values(PowerDomain)];

const RARITY_RANK: Record<PowerRarity, number> = {
  [PowerRarity.Standard]: 1,
  [PowerRarity.Augmented]: 2,
  [PowerRarity.Cybernetic]: 3,
  [PowerRarity.Mythic]: 4,
  [PowerRarity.Singularity]: 5,
  [PowerRarity.Ascended]: 6,
};

export function PowerVault({ state, onToggleEquip, onUpgradePower, onAscendTier }: PowerVaultProps) {
  const [domainFilter, setDomainFilter] = useState<'All' | PowerDomain>('All');
  const [sortBy, setSortBy] = useState<'dps' | 'rarity' | 'newest'>('dps');

  const filteredPowers = useMemo(() => {
    const list =
      domainFilter === 'All'
        ? [...state.powers]
        : state.powers.filter((p) => p.domain === domainFilter);

    list.sort((a, b) => {
      if (sortBy === 'dps') return getPowerDps(b) - getPowerDps(a);
      if (sortBy === 'rarity') {
        const diff = RARITY_RANK[b.rarity] - RARITY_RANK[a.rarity];
        return diff !== 0 ? diff : b.tier - a.tier;
      }
      return b.unlockedAt - a.unlockedAt;
    });
    return list;
  }, [state.powers, domainFilter, sortBy]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-100">Superpower Vault</h1>
          <p className="mt-1 text-sm text-slate-400">
            Equip up to {MAX_EQUIPPED_SLOTS} active powers. Every unequipped power still adds passive Resonance DPS.
          </p>
        </div>

        <div className="flex items-center gap-4 text-sm">
          <div>
            <span className="text-slate-400">Credits: </span>
            <span className="font-mono-num font-bold text-amber-400">{formatNumber(state.credits)}</span>
          </div>
          <div>
            <span className="text-slate-400">Energy: </span>
            <span className="font-mono-num font-bold text-cyan-400">{formatNumber(state.neuralEnergy)}</span>
          </div>
        </div>
      </div>

      {/* Filter & Sort Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-y border-white/10 py-3">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#121620] p-1 border border-white/10">
          {DOMAIN_FILTERS.map((dom) => {
            const active = domainFilter === dom;
            return (
              <button
                key={dom}
                type="button"
                onClick={() => setDomainFilter(dom)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  active ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {dom}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 text-xs">
          <label htmlFor="vault-sort" className="text-slate-400">
            Sort by
          </label>
          <select
            id="vault-sort"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'dps' | 'rarity' | 'newest')}
            className="rounded-lg border border-white/10 bg-[#121620] px-3 py-1.5 text-xs font-medium text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            <option value="dps">Highest DPS</option>
            <option value="rarity">Rarity &amp; Tier</option>
            <option value="newest">Most Recent</option>
          </select>
        </div>
      </div>

      {/* Power Grid */}
      {filteredPowers.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-[#121620] p-10 text-center">
          <p className="text-sm text-slate-400">No unlocked superpowers match the selected domain filter.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredPowers.map((power: Superpower) => {
            const isEquipped = state.equippedIds.includes(power.id);
            const upgradeCost = getPowerUpgradeCost(power);
            const canUpgrade = state.credits >= upgradeCost;
            const tierCost = Math.round(120 * Math.pow(1.65, power.tier - 1));
            const canAscendTier = state.neuralEnergy >= tierCost;
            const meta = DOMAIN_META[power.domain];
            const equipDisabled = !isEquipped && state.equippedIds.length >= MAX_EQUIPPED_SLOTS;

            return (
              <article
                key={power.id}
                className={`flex flex-col justify-between rounded-xl border p-5 transition-colors ${
                  isEquipped ? 'border-amber-500/50 bg-[#171C28]' : 'border-white/10 bg-[#121620]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-400">
                      <span className={`font-semibold ${meta.accentText}`}>{power.domain}</span>
                      <span aria-hidden="true"> · </span>
                      <span className={RARITY_TEXT_COLOR[power.rarity]}>{power.rarity}</span>
                      <span aria-hidden="true"> · </span>
                      <span className="font-mono-num text-slate-300">Tier {power.tier}</span>
                    </span>
                    <span className="font-mono-num text-slate-400">Lv.{power.level}</span>
                  </div>

                  <h2 className="mt-1.5 font-display text-xl font-bold text-slate-100">{power.name}</h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">{power.description}</p>

                  <div className="mt-4 grid grid-cols-2 gap-y-2 border-y border-white/10 py-3 text-xs">
                    <div>
                      <span className="text-slate-400">Output: </span>
                      <span className="font-mono-num font-bold text-slate-100">
                        {formatNumber(getPowerDps(power))} DPS
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400">AFK: </span>
                      <span className="font-mono-num font-semibold text-emerald-400">+{power.afkBonusPct}%</span>
                    </div>
                    <div className="col-span-2">
                      <span className="text-slate-400">Burst Skill: </span>
                      <span className="font-semibold text-cyan-300">{power.activeSkillName}</span>
                      <span className="font-mono-num text-slate-400"> ({power.activeSkillMultiplier}x)</span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={equipDisabled}
                    onClick={() => onToggleEquip(power.id)}
                    className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                      isEquipped
                        ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                        : equipDisabled
                          ? 'border border-white/10 bg-[#090B10] text-slate-500 cursor-not-allowed'
                          : 'border border-white/15 bg-[#090B10] text-slate-100 hover:bg-[#1E2534]'
                    }`}
                  >
                    {isEquipped ? 'Unequip' : equipDisabled ? 'Rig Full (6/6)' : 'Equip'}
                  </button>

                  <button
                    type="button"
                    disabled={!canUpgrade}
                    onClick={() => onUpgradePower(power.id, 1)}
                    className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                      canUpgrade
                        ? 'border border-white/15 bg-[#171C28] text-slate-100 hover:bg-[#1E2534]'
                        : 'border border-white/10 bg-[#090B10] text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <ArrowUpCircle className="h-3.5 w-3.5 text-amber-400" />
                    Upgrade ({formatNumber(upgradeCost)})
                  </button>

                  <button
                    type="button"
                    disabled={!canAscendTier}
                    onClick={() => onAscendTier(power.id)}
                    title="Promote this superpower to the next Tier using Neural Energy"
                    className={`flex items-center justify-center gap-1 rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                      canAscendTier
                        ? 'border border-cyan-500/40 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/20'
                        : 'border border-white/10 bg-[#090B10] text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    <Layers className="h-3.5 w-3.5" />
                    Tier +1 ({formatNumber(tierCost)})
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
