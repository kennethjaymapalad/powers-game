import { useEffect, useState } from 'react';
import { Sparkles, Clock, Flame, Cpu } from 'lucide-react';
import { GameState, Superpower } from '../types/game';
import {
  canClaimDailyDrop,
  formatDuration,
  formatNumber,
  getMillisecondsUntilMidnight,
  getPowerDps,
  getSynthesisCost,
} from '../engine/gameEngine';
import { DOMAIN_META, RARITY_TEXT_COLOR } from '../engine/domainTheme';

interface DailyDropPanelProps {
  state: GameState;
  latestUnlocked: Superpower | null;
  onClaimDaily: () => void;
  onSynthesize: () => void;
  onToggleEquip: (powerId: string) => void;
}

export function DailyDropPanel({
  state,
  latestUnlocked,
  onClaimDaily,
  onSynthesize,
  onToggleEquip,
}: DailyDropPanelProps) {
  const [msUntilReset, setMsUntilReset] = useState(getMillisecondsUntilMidnight());
  const dailyReady = canClaimDailyDrop(state);
  const synthCost = getSynthesisCost(state.synthesisCount);
  const canSynth = state.neuralEnergy >= synthCost;

  useEffect(() => {
    const timer = window.setInterval(() => {
      setMsUntilReset(getMillisecondsUntilMidnight());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const recentDrops = state.powers.slice(0, 6);

  return (
    <div className="space-y-8">
      {/* Primary Daily Awakening & Synthesis Split */}
      <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        {/* Daily Core Card */}
        <section className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#121620] p-6 lg:col-span-7">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
            <div className="h-44 w-44 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-[#090B10]">
              <img
                src="/src/assets/images/daily_neural_core_1797066721376.jpg"
                alt="Daily Superpower Neural Core"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>

            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                <span className="font-semibold text-amber-400">Daily Awakening</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num">{state.totalDailyClaims} Claimed</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num">Tier {1 + Math.floor(state.highestSector / 6) + Math.floor((state.totalDailyClaims + 1) / 4) + state.ascensionCount} Output</span>
              </div>

              <h1 className="mt-2 font-display text-3xl font-bold text-slate-100">
                Unlock a New Superpower Every Day
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                Each calendar day generates a unique procedural superpower scaled to your highest cleared sector and daily streak. Keep your streak alive to boost rarity odds and total DPS.
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-6 text-sm">
                <div className="flex items-center gap-2">
                  <Flame className="h-4 w-4 text-amber-400" />
                  <span className="text-slate-300">
                    Streak: <strong className="font-mono-num text-slate-100">{state.dailyStreak} days</strong>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-cyan-400" />
                  <span className="text-slate-300">
                    Next Reset: <strong className="font-mono-num text-slate-100">{formatDuration(msUntilReset / 1000)}</strong>
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
            <p className="text-xs text-slate-400">
              {dailyReady
                ? 'Today’s superpower core is calibrated and ready for extraction.'
                : 'Today’s daily drop has been claimed. Return tomorrow or synthesize with Neural Energy.'}
            </p>
            <button
              type="button"
              disabled={!dailyReady}
              onClick={onClaimDaily}
              className={`rounded-lg px-5 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                dailyReady
                  ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                  : 'bg-[#171C28] text-slate-500 border border-white/10 cursor-not-allowed'
              }`}
            >
              {dailyReady ? 'Claim Daily Power' : 'Claimed Today'}
            </button>
          </div>
        </section>

        {/* Infinite Neural Synthesis Card */}
        <section className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#121620] p-6 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="font-semibold text-cyan-400">Infinite Synthesis</span>
              <span className="font-mono-num">Synthesized: {state.synthesisCount}</span>
            </div>
            <h2 className="mt-2 font-display text-2xl font-bold text-slate-100">
              Forge Unlimited Powers
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Spend Neural Energy harvested from online combat and offline AFK operations to synthesize additional superpowers anytime without waiting for midnight.
            </p>

            <div className="mt-6 space-y-3 border-y border-white/10 py-4 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Available Neural Energy</span>
                <span className="font-mono-num font-bold text-cyan-400">{formatNumber(state.neuralEnergy)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Synthesis Cost</span>
                <span className="font-mono-num font-semibold text-slate-100">{formatNumber(synthCost)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Passive Vault Resonance</span>
                <span className="font-mono-num text-emerald-400">Every unlock boosts DPS</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={!canSynth}
            onClick={onSynthesize}
            className={`mt-6 flex w-full items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
              canSynth
                ? 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
                : 'border border-white/10 bg-[#171C28] text-slate-500 cursor-not-allowed'
            }`}
          >
            <Cpu className="h-4 w-4" />
            Synthesize Power ({formatNumber(synthCost)} Energy)
          </button>
        </section>
      </div>

      {/* Newly Unlocked Spotlight */}
      {latestUnlocked && (
        <section className="rounded-xl border border-amber-500/40 bg-[#171C28] p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs">
                <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                <span className="font-semibold text-amber-400">Newly Unlocked</span>
                <span className="text-slate-500" aria-hidden="true">·</span>
                <span className={RARITY_TEXT_COLOR[latestUnlocked.rarity]}>{latestUnlocked.rarity}</span>
                <span className="text-slate-500" aria-hidden="true">·</span>
                <span className={DOMAIN_META[latestUnlocked.domain].accentText}>{latestUnlocked.domain}</span>
                <span className="text-slate-500" aria-hidden="true">·</span>
                <span className="font-mono-num text-slate-300">Tier {latestUnlocked.tier}</span>
              </div>
              <h3 className="mt-1.5 font-display text-2xl font-bold text-slate-100">{latestUnlocked.name}</h3>
              <p className="mt-1 text-sm text-slate-300">{latestUnlocked.description}</p>
            </div>

            <button
              type="button"
              onClick={() => onToggleEquip(latestUnlocked.id)}
              className="rounded-lg border border-white/15 bg-[#121620] px-4 py-2 text-sm font-semibold text-slate-100 transition-colors hover:bg-[#1E2534]"
            >
              {state.equippedIds.includes(latestUnlocked.id) ? 'Equipped in Rig' : 'Equip Power'}
            </button>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-4 border-t border-white/10 pt-4 sm:grid-cols-4 text-sm">
            <div>
              <p className="text-xs text-slate-400">Base Output</p>
              <p className="font-mono-num font-bold text-slate-100">{formatNumber(getPowerDps(latestUnlocked))} DPS</p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Active Burst</p>
              <p className="font-mono-num font-semibold text-cyan-300">{latestUnlocked.activeSkillName}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400">AFK Bonus</p>
              <p className="font-mono-num font-semibold text-emerald-400">+{latestUnlocked.afkBonusPct}%</p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Credit Yield</p>
              <p className="font-mono-num font-semibold text-amber-400">+{latestUnlocked.creditBonusPct}%</p>
            </div>
          </div>
        </section>
      )}

      {/* Recent Unlocks History */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-xl font-bold text-slate-100">Recent Unlocks</h2>
          <span className="font-mono-num text-xs text-slate-400">{state.powers.length} Total in Vault</span>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {recentDrops.map((pwr) => {
            const isEquipped = state.equippedIds.includes(pwr.id);
            return (
              <div key={pwr.id} className="rounded-xl border border-white/10 bg-[#121620] p-4">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className={DOMAIN_META[pwr.domain].accentText}>{pwr.domain}</span>
                  <span className="font-mono-num text-slate-400">{pwr.unlockedDateKey}</span>
                </div>
                <h3 className="mt-1 truncate font-display text-lg font-bold text-slate-100">{pwr.name}</h3>
                <p className="mt-0.5 text-xs text-slate-400">
                  <span className={RARITY_TEXT_COLOR[pwr.rarity]}>{pwr.rarity}</span>
                  <span aria-hidden="true"> · </span>
                  <span className="font-mono-num">Tier {pwr.tier}</span>
                  <span aria-hidden="true"> · </span>
                  <span>{pwr.source}</span>
                </p>
                <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3 text-xs">
                  <span className="font-mono-num font-semibold text-slate-200">{formatNumber(getPowerDps(pwr))} DPS</span>
                  <button
                    type="button"
                    onClick={() => onToggleEquip(pwr.id)}
                    className={`font-semibold ${isEquipped ? 'text-amber-400' : 'text-slate-300 hover:text-slate-100'}`}
                  >
                    {isEquipped ? 'Equipped' : 'Equip'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
