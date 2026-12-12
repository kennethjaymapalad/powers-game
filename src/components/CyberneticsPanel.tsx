import { useState } from 'react';
import { Clock, RotateCcw, TrendingUp } from 'lucide-react';
import { CyberneticUpgrades, GameState } from '../types/game';
import { ComputedStats, formatNumber, getUpgradeCost } from '../engine/gameEngine';

interface CyberneticsPanelProps {
  state: GameState;
  stats: ComputedStats;
  onBuyUpgrade: (key: keyof CyberneticUpgrades) => void;
  onSimulateOffline: (hours: number) => void;
  onAscendRig: () => void;
  onResetSave: () => void;
}

const UPGRADE_DEFINITIONS: {
  key: keyof CyberneticUpgrades;
  title: string;
  effect: string;
  currency: 'credits' | 'energy';
}[] = [
  {
    key: 'afkRetentionLevel',
    title: 'Offline AFK Retention',
    effect: '+8% offline efficiency per level (scales past 100%)',
    currency: 'credits',
  },
  {
    key: 'offlineClockLevel',
    title: 'Sub-Thread Clock Multiplier',
    effect: '+12% faster simulated ticks while offline',
    currency: 'credits',
  },
  {
    key: 'reactorOutputLevel',
    title: 'Neural Reactor Core',
    effect: '+18% passive Neural Energy generation per second',
    currency: 'credits',
  },
  {
    key: 'overloadAmplifierLevel',
    title: 'Overload Capacitor',
    effect: '+25% manual strike & burst skill damage, +2.5% crit',
    currency: 'credits',
  },
  {
    key: 'creditSiphonLevel',
    title: 'Bounty Siphon',
    effect: '+15% Credits harvested from every defeated unit',
    currency: 'credits',
  },
  {
    key: 'rigResonanceLevel',
    title: 'Vault Resonance Conduit',
    effect: '+2.5% passive DPS per unequipped superpower in Vault',
    currency: 'credits',
  },
];

export function CyberneticsPanel({
  state,
  stats,
  onBuyUpgrade,
  onSimulateOffline,
  onAscendRig,
  onResetSave,
}: CyberneticsPanelProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  const canAscend = state.highestSector >= 10;
  const nextAscensionMult = Number((state.ascensionMultiplier + 0.75 + Math.floor(state.highestSector / 10) * 0.25).toFixed(2));

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-100">Cybernetics &amp; Offline Rig</h1>
          <p className="mt-1 text-sm text-slate-400">
            Scale your offline AFK farming efficiency infinitely and overclock your combat rig.
          </p>
        </div>
        <div className="text-sm">
          <span className="text-slate-400">Available Credits: </span>
          <span className="font-mono-num font-bold text-amber-400">{formatNumber(state.credits)}</span>
        </div>
      </div>

      {/* Permanent Cybernetic Upgrades Grid */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {UPGRADE_DEFINITIONS.map((item) => {
          const level = state.upgrades[item.key];
          const cost = getUpgradeCost(item.key, level);
          const affordable = state.credits >= cost;

          return (
            <div key={item.key} className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#121620] p-5">
              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-400">Hardware Module</span>
                  <span className="font-mono-num font-semibold text-amber-400">Level {level}</span>
                </div>
                <h2 className="mt-1 font-display text-lg font-bold text-slate-100">{item.title}</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{item.effect}</p>
              </div>

              <button
                type="button"
                disabled={!affordable}
                onClick={() => onBuyUpgrade(item.key)}
                className={`mt-5 w-full rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                  affordable
                    ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                    : 'border border-white/10 bg-[#090B10] text-slate-500 cursor-not-allowed'
                }`}
              >
                Upgrade ({formatNumber(cost)} Credits)
              </button>
            </div>
          );
        })}
      </section>

      {/* Offline AFK Yield & Simulator + Ascension */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-white/10 bg-[#121620] p-6">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
            <Clock className="h-4 w-4" />
            Offline Autonomous Farming
          </div>
          <h2 className="mt-2 font-display text-2xl font-bold text-slate-100">
            Progresses While You Are Away
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-400">
            Closing the browser or switching away automatically accumulates offline time. When you return, your rig resolves every wave and sector cleared at{' '}
            <span className="font-mono-num text-slate-200">{stats.offlineEfficiencyPct}%</span> efficiency and{' '}
            <span className="font-mono-num text-slate-200">{stats.offlineSpeedMultiplier}x</span> clock speed.
          </p>

          <div className="mt-5 border-t border-white/10 pt-5">
            <p className="text-xs font-semibold text-slate-300">Simulate Offline Time Jump</p>
            <div className="mt-3 flex flex-wrap gap-2.5">
              {[1, 8, 24].map((hrs) => (
                <button
                  key={hrs}
                  type="button"
                  onClick={() => onSimulateOffline(hrs)}
                  className="rounded-lg border border-white/15 bg-[#171C28] px-4 py-2 text-xs font-semibold text-slate-100 transition-colors hover:bg-[#1E2534]"
                >
                  Simulate +{hrs}h AFK
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Infinite Ascension */}
        <section className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#121620] p-6">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-400">
              <TrendingUp className="h-4 w-4" />
              Infinite Neural Ascension
            </div>
            <h2 className="mt-2 font-display text-2xl font-bold text-slate-100">
              Ascend Rig (Count: {state.ascensionCount})
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Reach Sector 10 to trigger an Ascension. You keep all unlocked Superpowers and Daily Streaks while resetting sectors and hardware for a permanent{' '}
              <span className="font-mono-num font-semibold text-amber-400">{nextAscensionMult}x</span> global multiplier.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
            <button
              type="button"
              disabled={!canAscend}
              onClick={onAscendRig}
              className={`rounded-lg px-5 py-2.5 text-sm font-semibold transition-colors ${
                canAscend
                  ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                  : 'border border-white/10 bg-[#090B10] text-slate-500 cursor-not-allowed'
              }`}
            >
              {canAscend ? `Ascend to ${nextAscensionMult}x` : `Reach Sector 10 (${state.highestSector}/10)`}
            </button>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-rose-400"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Progress
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onResetSave();
                    setConfirmReset(false);
                  }}
                  className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-white/5"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
