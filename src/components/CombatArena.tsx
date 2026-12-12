import { useState, useEffect, useCallback } from 'react';
import { Volume2, VolumeX, Zap, ShieldAlert, Crosshair } from 'lucide-react';
import { GameState, Superpower } from '../types/game';
import { ComputedStats, formatNumber } from '../engine/gameEngine';
import { DOMAIN_META, RARITY_TEXT_COLOR } from '../engine/domainTheme';

interface FloatingHit {
  id: number;
  amount: number;
  isCrit: boolean;
  isSkill: boolean;
  x: number;
  y: number;
}

interface BeamEffect {
  id: number;
  colorClass: string;
}

interface CombatArenaProps {
  state: GameState;
  stats: ComputedStats;
  onManualStrike: () => { damage: number; isCrit: boolean };
  onTriggerSkill: (powerId: string) => { damage: number; power: Superpower } | null;
  onToggleSound: () => void;
  onNavigateVault: () => void;
  onNavigateDaily: () => void;
  dailyAvailable: boolean;
}

export function CombatArena({
  state,
  stats,
  onManualStrike,
  onTriggerSkill,
  onToggleSound,
  onNavigateVault,
  onNavigateDaily,
  dailyAvailable,
}: CombatArenaProps) {
  const [hits, setHits] = useState<FloatingHit[]>([]);
  const [beams, setBeams] = useState<BeamEffect[]>([]);
  const [targetRecoil, setTargetRecoil] = useState(false);

  const equippedPowers = state.equippedIds
    .map((id) => state.powers.find((p) => p.id === id))
    .filter((p): p is Superpower => Boolean(p));

  const spawnHit = useCallback((amount: number, isCrit: boolean, isSkill: boolean, colorClass?: string) => {
    const id = Date.now() + Math.random();
    const x = 42 + Math.random() * 16;
    const y = 26 + Math.random() * 24;
    setHits((prev) => [...prev.slice(-10), { id, amount, isCrit, isSkill, x, y }]);
    if (colorClass) {
      setBeams((prev) => [...prev.slice(-4), { id, colorClass }]);
    }
    setTargetRecoil(true);
    window.setTimeout(() => setTargetRecoil(false), 110);
  }, []);

  const handleStrikeClick = () => {
    const res = onManualStrike();
    spawnHit(res.damage, res.isCrit, false, 'from-amber-400 via-amber-200 to-transparent');
  };

  const handleSkillClick = useCallback(
    (power: Superpower) => {
      const res = onTriggerSkill(power.id);
      if (!res) return;
      const meta = DOMAIN_META[power.domain];
      spawnHit(res.damage, true, true, meta.beamColor);
    },
    [onTriggerSkill, spawnHit]
  );

  // Keyboard shortcuts 1-6 for equipped skills + Space for overload strike
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const idx = Number(e.key) - 1;
      if (idx >= 0 && idx < equippedPowers.length) {
        handleSkillClick(equippedPowers[idx]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [equippedPowers, handleSkillClick]);

  const hpPct = Math.max(0, Math.min(100, (state.enemy.currentHp / state.enemy.maxHp) * 100));

  return (
    <div className="space-y-6">
      {/* Resource & Telemetry Strip */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-white/10 bg-[#121620] p-4">
          <p className="text-xs text-slate-400">Credits</p>
          <p className="mt-1 font-mono-num text-2xl font-bold text-amber-400">{formatNumber(state.credits)}</p>
          <p className="mt-0.5 text-xs text-slate-500">
            <span className="font-mono-num text-slate-300">{stats.creditMultiplier}x</span> yield
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#121620] p-4">
          <p className="text-xs text-slate-400">Neural Energy</p>
          <p className="mt-1 font-mono-num text-2xl font-bold text-cyan-400">{formatNumber(state.neuralEnergy)}</p>
          <p className="mt-0.5 text-xs text-slate-500">
            +<span className="font-mono-num text-slate-300">{stats.energyPerSecond}</span>/sec
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#121620] p-4">
          <p className="text-xs text-slate-400">Total Output</p>
          <p className="mt-1 font-mono-num text-2xl font-bold text-slate-100">{formatNumber(stats.totalDps)} DPS</p>
          <p className="mt-0.5 text-xs text-slate-500">
            Strike <span className="font-mono-num text-slate-300">{formatNumber(stats.clickDamage)}</span>
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-[#121620] p-4">
          <p className="text-xs text-slate-400">Offline AFK Rate</p>
          <p className="mt-1 font-mono-num text-2xl font-bold text-emerald-400">{stats.offlineEfficiencyPct}%</p>
          <p className="mt-0.5 text-xs text-slate-500">
            <span className="font-mono-num text-slate-300">{stats.offlineSpeedMultiplier}x</span> clock speed
          </p>
        </div>
      </div>

      {/* Main 2-Column Combat Viewport & Operative Sidebar */}
      <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
        {/* Combat Sector Viewport */}
        <section className="relative flex flex-col justify-between overflow-hidden rounded-xl border border-white/10 bg-[#121620] lg:col-span-8">
          {/* Atmospheric Skyline Backdrop */}
          <div className="absolute inset-0">
            <img
              src="/src/assets/images/sector_skyline_backdrop_1797066723450.jpg"
              alt="Cyberpunk megacity combat sector"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover opacity-35"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-[#090B10]/85 via-[#090B10]/55 to-[#090B10]/95" />
          </div>

          {/* Sector Header Bar */}
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 px-6 py-4">
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span className="font-mono-num text-slate-200">Sector {state.enemy.sector}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num">Wave {state.enemy.wave} of 5</span>
                <span aria-hidden="true">·</span>
                <span className={state.enemy.isBoss ? 'font-semibold text-rose-400' : 'text-slate-400'}>
                  {state.enemy.archetype}
                </span>
              </div>
              <h1 className="mt-0.5 font-display text-2xl font-bold text-slate-100">{state.enemy.name}</h1>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onToggleSound}
                aria-label={state.soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 bg-[#171C28]/90 text-slate-300 transition-colors hover:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                {state.soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
              </button>
              {dailyAvailable && (
                <button
                  type="button"
                  onClick={onNavigateDaily}
                  className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 whitespace-nowrap"
                >
                  Daily Power Ready
                </button>
              )}
            </div>
          </div>

          {/* Interactive Target Stage */}
          <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-6 py-8">
            {/* Beam overlays */}
            {beams.map((beam) => (
              <div
                key={beam.id}
                className={`pointer-events-none absolute left-1/2 top-1/2 h-1.5 w-56 -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-r ${beam.colorClass} animate-beam-slash`}
                aria-hidden="true"
              />
            ))}

            {/* Floating Damage Numbers */}
            {hits.map((hit) => (
              <div
                key={hit.id}
                style={{ left: `${hit.x}%`, top: `${hit.y}%` }}
                className={`pointer-events-none absolute z-20 font-mono-num font-bold animate-float-damage ${
                  hit.isSkill
                    ? 'text-2xl text-cyan-300'
                    : hit.isCrit
                      ? 'text-xl text-amber-400'
                      : 'text-base text-slate-100'
                }`}
              >
                {hit.isSkill ? `BURST -${formatNumber(hit.amount)}` : `-${formatNumber(hit.amount)}`}
              </div>
            ))}

            {/* Clickable Target Frame */}
            <button
              type="button"
              onClick={handleStrikeClick}
              aria-label={`Attack ${state.enemy.name}`}
              className={`group relative flex h-56 w-56 items-center justify-center overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-b from-slate-200 to-slate-300 p-3 shadow-2xl transition-transform duration-100 hover:border-amber-400/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                targetRecoil ? 'scale-95' : 'hover:scale-[1.02]'
              }`}
            >
              <img
                src="/src/assets/images/rogue_mech_boss_1797066722778.jpg"
                alt={state.enemy.name}
                referrerPolicy="no-referrer"
                className="h-full w-full object-contain mix-blend-multiply"
              />
              <span className="absolute bottom-2.5 right-2.5 flex items-center gap-1 rounded bg-[#090B10]/85 px-2 py-1 text-[11px] font-medium text-amber-400">
                <Crosshair className="h-3 w-3" />
                Click to Strike
              </span>
            </button>

            {/* Enemy Health Meter */}
            <div className="mt-6 w-full max-w-md">
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 font-medium text-slate-300">
                  <ShieldAlert className="h-3.5 w-3.5 text-rose-400" />
                  Armor Integrity
                </span>
                <span className="font-mono-num font-semibold text-slate-200">
                  {formatNumber(state.enemy.currentHp)} / {formatNumber(state.enemy.maxHp)}
                </span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-[#090B10] border border-white/10">
                <div
                  className={`h-full transition-all duration-150 ${
                    state.enemy.isBoss ? 'bg-rose-500' : 'bg-amber-500'
                  }`}
                  style={{ width: `${hpPct}%` }}
                />
              </div>
              <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
                <span>Bounty: +{formatNumber(Math.round(state.enemy.rewardCredits * stats.creditMultiplier))} Credits</span>
                <span>+{state.enemy.rewardEnergy} Energy</span>
              </div>
            </div>
          </div>

          {/* Active Superpower Trigger Bar */}
          <div className="relative z-10 border-t border-white/10 bg-[#090B10]/85 px-6 py-4">
            <div className="mb-2.5 flex items-center justify-between">
              <h2 className="text-xs font-semibold text-slate-300">
                Equipped Superpowers ({equippedPowers.length}/6) · Keys 1–6
              </h2>
              <button
                type="button"
                onClick={onNavigateVault}
                className="text-xs font-medium text-amber-400 hover:text-amber-300"
              >
                Manage Loadout
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-6">
              {Array.from({ length: 6 }).map((_, slotIndex) => {
                const power = equippedPowers[slotIndex];
                if (!power) {
                  return (
                    <button
                      key={`empty-${slotIndex}`}
                      type="button"
                      onClick={onNavigateVault}
                      className="flex h-20 flex-col items-center justify-center rounded-lg border border-dashed border-white/10 bg-[#121620]/60 px-2 text-center text-xs text-slate-500 transition-colors hover:border-white/25 hover:text-slate-300"
                    >
                      <span>Slot {slotIndex + 1}</span>
                      <span className="mt-0.5 text-[11px]">Equip Power</span>
                    </button>
                  );
                }

                const cdRemaining = state.skillCooldowns[power.id] ?? 0;
                const isReady = cdRemaining <= 0;
                const meta = DOMAIN_META[power.domain];

                return (
                  <button
                    key={power.id}
                    type="button"
                    disabled={!isReady}
                    onClick={() => handleSkillClick(power)}
                    className={`relative flex h-20 flex-col justify-between overflow-hidden rounded-lg border p-2.5 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                      isReady
                        ? `${meta.border} bg-[#171C28] hover:bg-[#1D2434]`
                        : 'border-white/10 bg-[#121620] opacity-70 cursor-not-allowed'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className={`text-[11px] font-semibold ${meta.accentText}`}>{power.domain}</span>
                      <span className="font-mono-num text-[11px] text-slate-400">[{slotIndex + 1}]</span>
                    </div>
                    <p className="truncate text-xs font-semibold text-slate-100" title={power.activeSkillName}>
                      {power.activeSkillName}
                    </p>
                    <p className="font-mono-num text-[11px] text-slate-300">
                      {isReady ? 'Ready' : `${cdRemaining.toFixed(1)}s`}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Operative Profile & Synergy Panel */}
        <aside className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#121620] p-6 lg:col-span-4">
          <div>
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-white/15 bg-[#090B10]">
                <img
                  src="/src/assets/images/cyber_operative_avatar_1797066720106.jpg"
                  alt="Cyber operative portrait"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
              <div>
                <p className="text-xs text-slate-400">
                  Ascension {state.ascensionCount} · {state.powers.length} Powers Unlocked
                </p>
                <h2 className="mt-0.5 font-display text-xl font-bold text-slate-100">Vanguard Rig</h2>
                <p className="mt-0.5 font-mono-num text-xs text-amber-400">
                  Streak: {state.dailyStreak} {state.dailyStreak === 1 ? 'Day' : 'Days'} (+
                  {Math.min(state.dailyStreak, 30) * 5}% DPS)
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-3 border-t border-white/10 pt-5">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-400">Highest Sector</span>
                <span className="font-mono-num font-semibold text-slate-100">{state.highestSector}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-400">Critical Chance</span>
                <span className="font-mono-num font-semibold text-slate-100">{stats.critChancePct.toFixed(1)}%</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-400">Vault Resonance Bonus</span>
                <span className="font-mono-num font-semibold text-emerald-400">+{stats.vaultResonanceBonusPct}%</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-400">Ascension Multiplier</span>
                <span className="font-mono-num font-semibold text-amber-400">{state.ascensionMultiplier.toFixed(2)}x</span>
              </div>
            </div>

            <div className="mt-6 border-t border-white/10 pt-5">
              <h3 className="text-sm font-semibold text-slate-200">Domain Synergies</h3>
              {stats.domainSynergies.length === 0 ? (
                <p className="mt-2 text-xs leading-relaxed text-slate-400">
                  Equip 2 or more superpowers from the same domain to activate +18% DPS per stacked link.
                </p>
              ) : (
                <ul className="mt-2.5 space-y-2">
                  {stats.domainSynergies.map((syn) => (
                    <li
                      key={syn.domain}
                      className="flex items-center justify-between rounded-lg border border-white/10 bg-[#171C28] px-3 py-2 text-xs"
                    >
                      <span className={`font-semibold ${DOMAIN_META[syn.domain].accentText}`}>
                        {syn.domain} ({syn.count} Equipped)
                      </span>
                      <span className="font-mono-num text-emerald-400">+{(syn.count - 1) * 18}% DPS</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="mt-6 border-t border-white/10 pt-5">
            <h3 className="text-xs font-semibold text-slate-300">Active Rig Summary</h3>
            <div className="mt-2.5 space-y-2">
              {equippedPowers.slice(0, 3).map((pwr) => (
                <div key={pwr.id} className="flex items-center justify-between text-xs">
                  <span className="truncate pr-2 text-slate-200">{pwr.name}</span>
                  <span className={`shrink-0 font-mono-num ${RARITY_TEXT_COLOR[pwr.rarity]}`}>
                    Lv.{pwr.level} · T{pwr.tier}
                  </span>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={handleStrikeClick}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg border border-white/10 bg-[#171C28] px-4 py-2.5 text-sm font-semibold text-slate-100 transition-colors hover:bg-[#1E2534]"
            >
              <Zap className="h-4 w-4 text-amber-400" />
              Overload Strike ({formatNumber(stats.clickDamage)})
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
