import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActiveTab, CyberneticUpgrades, GameState, OfflineReport, Superpower } from './types/game';
import {
  canClaimDailyDrop,
  claimDailySuperpower,
  computeRigStats,
  createEnemy,
  createInitialGameState,
  getPowerDps,
  getPowerUpgradeCost,
  getUpgradeCost,
  loadSavedState,
  MAX_EQUIPPED_SLOTS,
  saveGameState,
  simulateOfflineProgress,
  synthesizeInfiniteSuperpower,
} from './engine/gameEngine';
import { soundEngine } from './engine/sound';
import { TopBar } from './components/TopBar';
import { CombatArena } from './components/CombatArena';
import { DailyDropPanel } from './components/DailyDropPanel';
import { PowerVault } from './components/PowerVault';
import { CyberneticsPanel } from './components/CyberneticsPanel';
import { OfflineReportModal } from './components/OfflineReportModal';

export default function App() {
  const [gameState, setGameState] = useState<GameState>(() => loadSavedState());
  const [activeTab, setActiveTab] = useState<ActiveTab>('combat');
  const [offlineReport, setOfflineReport] = useState<OfflineReport | null>(null);
  const [latestUnlocked, setLatestUnlocked] = useState<Superpower | null>(null);
  const checkedBootOfflineRef = useRef(false);

  // Sync audio mute preference
  useEffect(() => {
    soundEngine.enabled = gameState.soundEnabled;
  }, [gameState.soundEnabled]);

  // Resolve real-world offline progression on mount and on tab visibility restore
  const applyOfflineCatchup = useCallback(() => {
    setGameState((prev) => {
      const now = Date.now();
      const elapsedSec = (now - prev.lastActiveTimestamp) / 1000;
      if (elapsedSec < 10) {
        return { ...prev, lastActiveTimestamp: now };
      }
      const { nextState, report } = simulateOfflineProgress(prev, elapsedSec, false);
      if (report && (report.creditsEarned > 0 || report.energyEarned > 0)) {
        setOfflineReport(report);
      }
      return nextState;
    });
  }, []);

  useEffect(() => {
    if (!checkedBootOfflineRef.current) {
      checkedBootOfflineRef.current = true;
      applyOfflineCatchup();
    }

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        applyOfflineCatchup();
      } else {
        setGameState((prev) => {
          const stamped = { ...prev, lastActiveTimestamp: Date.now() };
          saveGameState(stamped);
          return stamped;
        });
      }
    };

    const onBeforeUnload = () => {
      setGameState((prev) => {
        const stamped = { ...prev, lastActiveTimestamp: Date.now() };
        saveGameState(stamped);
        return stamped;
      });
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('beforeunload', onBeforeUnload);
    };
  }, [applyOfflineCatchup]);

  // Real-time combat & idle tick (10 ticks per second for smooth HP drain & cooldowns)
  useEffect(() => {
    const dt = 0.1;
    const interval = window.setInterval(() => {
      setGameState((prev) => {
        const stats = computeRigStats(prev);
        const dpsTick = stats.totalDps * dt;
        const energyTick = stats.energyPerSecond * dt;

        let nextEnemy = { ...prev.enemy };
        let creditsGain = 0;
        let energyGain = energyTick;
        let killsGain = 0;
        let highestSector = prev.highestSector;

        nextEnemy.currentHp -= dpsTick;
        if (nextEnemy.currentHp <= 0) {
          creditsGain += Math.round(nextEnemy.rewardCredits * stats.creditMultiplier);
          energyGain += nextEnemy.rewardEnergy;
          killsGain += 1;

          const nextWave = nextEnemy.wave >= 5 ? 1 : nextEnemy.wave + 1;
          const nextSector = nextEnemy.wave >= 5 ? nextEnemy.sector + 1 : nextEnemy.sector;
          highestSector = Math.max(highestSector, nextSector);
          nextEnemy = createEnemy(nextSector, nextWave);
        }

        // Tick down active skill cooldowns
        const nextCooldowns: Record<string, number> = {};
        for (const [id, cd] of Object.entries(prev.skillCooldowns)) {
          if (cd > dt) {
            nextCooldowns[id] = Number((cd - dt).toFixed(2));
          }
        }

        return {
          ...prev,
          credits: prev.credits + creditsGain,
          neuralEnergy: prev.neuralEnergy + energyGain,
          totalCreditsEarned: prev.totalCreditsEarned + creditsGain,
          totalKills: prev.totalKills + killsGain,
          highestSector,
          enemy: nextEnemy,
          skillCooldowns: nextCooldowns,
          lastActiveTimestamp: Date.now(),
        };
      });
    }, 100);

    return () => window.clearInterval(interval);
  }, []);

  // Periodic localStorage persistence every 2 seconds
  useEffect(() => {
    const saveInterval = window.setInterval(() => {
      saveGameState(gameState);
    }, 2000);
    return () => window.clearInterval(saveInterval);
  }, [gameState]);

  const stats = useMemo(() => computeRigStats(gameState), [gameState]);
  const dailyAvailable = canClaimDailyDrop(gameState);

  const handleManualStrike = useCallback(() => {
    const isCrit = Math.random() * 100 < stats.critChancePct;
    const damage = Math.round(stats.clickDamage * (isCrit ? 2.15 : 1));
    soundEngine.playStrike(isCrit);

    setGameState((prev) => {
      const currentStats = computeRigStats(prev);
      let nextEnemy = { ...prev.enemy, currentHp: prev.enemy.currentHp - damage };
      let creditsGain = 0;
      let energyGain = 0;
      let killsGain = 0;
      let highestSector = prev.highestSector;

      if (nextEnemy.currentHp <= 0) {
        creditsGain = Math.round(nextEnemy.rewardCredits * currentStats.creditMultiplier);
        energyGain = nextEnemy.rewardEnergy;
        killsGain = 1;
        const nextWave = nextEnemy.wave >= 5 ? 1 : nextEnemy.wave + 1;
        const nextSector = nextEnemy.wave >= 5 ? nextEnemy.sector + 1 : nextEnemy.sector;
        highestSector = Math.max(highestSector, nextSector);
        nextEnemy = createEnemy(nextSector, nextWave);
      }

      return {
        ...prev,
        credits: prev.credits + creditsGain,
        neuralEnergy: prev.neuralEnergy + energyGain,
        totalCreditsEarned: prev.totalCreditsEarned + creditsGain,
        totalKills: prev.totalKills + killsGain,
        highestSector,
        enemy: nextEnemy,
      };
    });

    return { damage, isCrit };
  }, [stats.clickDamage, stats.critChancePct]);

  const handleTriggerSkill = useCallback(
    (powerId: string) => {
      const power = gameState.powers.find((p) => p.id === powerId);
      if (!power) return null;
      if ((gameState.skillCooldowns[powerId] ?? 0) > 0) return null;

      const burstDamage = Math.round(
        (getPowerDps(power) + stats.totalDps * 0.35) *
          power.activeSkillMultiplier *
          (1 + gameState.upgrades.overloadAmplifierLevel * 0.25)
      );
      soundEngine.playSkillBurst();

      setGameState((prev) => {
        const currentStats = computeRigStats(prev);
        let nextEnemy = { ...prev.enemy, currentHp: prev.enemy.currentHp - burstDamage };
        let creditsGain = 0;
        let energyGain = 0;
        let killsGain = 0;
        let highestSector = prev.highestSector;

        if (nextEnemy.currentHp <= 0) {
          creditsGain = Math.round(nextEnemy.rewardCredits * currentStats.creditMultiplier);
          energyGain = nextEnemy.rewardEnergy;
          killsGain = 1;
          const nextWave = nextEnemy.wave >= 5 ? 1 : nextEnemy.wave + 1;
          const nextSector = nextEnemy.wave >= 5 ? nextEnemy.sector + 1 : nextEnemy.sector;
          highestSector = Math.max(highestSector, nextSector);
          nextEnemy = createEnemy(nextSector, nextWave);
        }

        return {
          ...prev,
          credits: prev.credits + creditsGain,
          neuralEnergy: prev.neuralEnergy + energyGain,
          totalCreditsEarned: prev.totalCreditsEarned + creditsGain,
          totalKills: prev.totalKills + killsGain,
          highestSector,
          enemy: nextEnemy,
          skillCooldowns: {
            ...prev.skillCooldowns,
            [powerId]: power.cooldownSec,
          },
        };
      });

      return { damage: burstDamage, power };
    },
    [gameState.powers, gameState.skillCooldowns, gameState.upgrades.overloadAmplifierLevel, stats.totalDps]
  );

  const handleClaimDaily = () => {
    const { nextState, unlocked } = claimDailySuperpower(gameState);
    if (!unlocked) return;
    soundEngine.playUnlockChime();
    setGameState(nextState);
    setLatestUnlocked(unlocked);
    saveGameState(nextState);
  };

  const handleSynthesize = () => {
    const { nextState, unlocked } = synthesizeInfiniteSuperpower(gameState);
    if (!unlocked) return;
    soundEngine.playUnlockChime();
    setGameState(nextState);
    setLatestUnlocked(unlocked);
    saveGameState(nextState);
  };

  const handleToggleEquip = (powerId: string) => {
    soundEngine.playUpgrade();
    setGameState((prev) => {
      const exists = prev.equippedIds.includes(powerId);
      if (exists) {
        return {
          ...prev,
          equippedIds: prev.equippedIds.filter((id) => id !== powerId),
        };
      }
      if (prev.equippedIds.length >= MAX_EQUIPPED_SLOTS) return prev;
      return {
        ...prev,
        equippedIds: [...prev.equippedIds, powerId],
      };
    });
  };

  const handleUpgradePower = (powerId: string, levels: number) => {
    setGameState((prev) => {
      const target = prev.powers.find((p) => p.id === powerId);
      if (!target) return prev;
      const cost = getPowerUpgradeCost(target);
      if (prev.credits < cost) return prev;
      soundEngine.playUpgrade();

      return {
        ...prev,
        credits: prev.credits - cost,
        powers: prev.powers.map((p) => (p.id === powerId ? { ...p, level: p.level + levels } : p)),
      };
    });
  };

  const handleAscendTier = (powerId: string) => {
    setGameState((prev) => {
      const target = prev.powers.find((p) => p.id === powerId);
      if (!target) return prev;
      const tierCost = Math.round(120 * Math.pow(1.65, target.tier - 1));
      if (prev.neuralEnergy < tierCost) return prev;
      soundEngine.playUnlockChime();

      return {
        ...prev,
        neuralEnergy: prev.neuralEnergy - tierCost,
        powers: prev.powers.map((p) =>
          p.id === powerId
            ? {
                ...p,
                tier: p.tier + 1,
                baseDps: Math.round(p.baseDps * 1.45),
                baseClickBonus: Math.round(p.baseClickBonus * 1.35),
                afkBonusPct: p.afkBonusPct + 4,
              }
            : p
        ),
      };
    });
  };

  const handleBuyUpgrade = (key: keyof CyberneticUpgrades) => {
    setGameState((prev) => {
      const level = prev.upgrades[key];
      const cost = getUpgradeCost(key, level);
      if (prev.credits < cost) return prev;
      soundEngine.playUpgrade();

      return {
        ...prev,
        credits: prev.credits - cost,
        upgrades: {
          ...prev.upgrades,
          [key]: level + 1,
        },
      };
    });
  };

  const handleSimulateOffline = (hours: number) => {
    const { nextState, report } = simulateOfflineProgress(gameState, hours * 3600, true);
    soundEngine.playUnlockChime();
    setGameState(nextState);
    if (report) setOfflineReport(report);
    saveGameState(nextState);
  };

  const handleAscendRig = () => {
    if (gameState.highestSector < 10) return;
    soundEngine.playUnlockChime();
    setGameState((prev) => {
      const nextMult = Number(
        (prev.ascensionMultiplier + 0.75 + Math.floor(prev.highestSector / 10) * 0.25).toFixed(2)
      );
      const nextState: GameState = {
        ...prev,
        credits: 250,
        neuralEnergy: prev.neuralEnergy + 120,
        highestSector: 1,
        ascensionCount: prev.ascensionCount + 1,
        ascensionMultiplier: nextMult,
        enemy: createEnemy(1, 1),
        upgrades: {
          afkRetentionLevel: 0,
          offlineClockLevel: 0,
          reactorOutputLevel: 0,
          overloadAmplifierLevel: 0,
          creditSiphonLevel: 0,
          rigResonanceLevel: 0,
        },
      };
      saveGameState(nextState);
      return nextState;
    });
    setActiveTab('combat');
  };

  const handleResetSave = () => {
    const fresh = createInitialGameState();
    setGameState(fresh);
    setLatestUnlocked(null);
    setOfflineReport(null);
    saveGameState(fresh);
    setActiveTab('combat');
  };

  return (
    <div className="min-h-screen bg-[#090B10] text-slate-100">
      <TopBar activeTab={activeTab} onSelectTab={setActiveTab} dailyAvailable={dailyAvailable} />

      <main className="mx-auto max-w-[1280px] px-6 py-8">
        {activeTab === 'combat' && (
          <CombatArena
            state={gameState}
            stats={stats}
            onManualStrike={handleManualStrike}
            onTriggerSkill={handleTriggerSkill}
            onToggleSound={() => setGameState((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }))}
            onNavigateVault={() => setActiveTab('vault')}
            onNavigateDaily={() => setActiveTab('daily')}
            dailyAvailable={dailyAvailable}
          />
        )}

        {activeTab === 'daily' && (
          <DailyDropPanel
            state={gameState}
            latestUnlocked={latestUnlocked}
            onClaimDaily={handleClaimDaily}
            onSynthesize={handleSynthesize}
            onToggleEquip={handleToggleEquip}
          />
        )}

        {activeTab === 'vault' && (
          <PowerVault
            state={gameState}
            onToggleEquip={handleToggleEquip}
            onUpgradePower={handleUpgradePower}
            onAscendTier={handleAscendTier}
          />
        )}

        {activeTab === 'cybernetics' && (
          <CyberneticsPanel
            state={gameState}
            stats={stats}
            onBuyUpgrade={handleBuyUpgrade}
            onSimulateOffline={handleSimulateOffline}
            onAscendRig={handleAscendRig}
            onResetSave={handleResetSave}
          />
        )}
      </main>

      {offlineReport && (
        <OfflineReportModal report={offlineReport} onCollect={() => setOfflineReport(null)} />
      )}
    </div>
  );
}
