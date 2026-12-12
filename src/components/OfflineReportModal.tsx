import { OfflineReport } from '../types/game';
import { formatDuration, formatNumber } from '../engine/gameEngine';

interface OfflineReportModalProps {
  report: OfflineReport;
  onCollect: () => void;
}

export function OfflineReportModal({ report, onCollect }: OfflineReportModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="offline-report-title"
    >
      <div className="w-full max-w-lg rounded-xl border border-white/10 bg-[#121620] p-6 shadow-2xl">
        <div className="mb-4">
          <p className="text-xs font-medium text-amber-400">
            {report.isSimulation ? 'Simulated Offline Cycle' : 'Offline Rig Report'}
          </p>
          <h2 id="offline-report-title" className="mt-1 font-display text-2xl font-bold text-slate-100">
            Autonomous Operations Summary
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            Your equipped powers farmed for {formatDuration(report.elapsedSeconds)} at{' '}
            <span className="font-mono-num text-slate-200">{report.efficiencyPct}%</span> offline efficiency.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 border-y border-white/10 py-5">
          <div>
            <p className="text-xs text-slate-400">Credits Farmed</p>
            <p className="mt-1 font-mono-num text-xl font-bold text-amber-400">
              +{formatNumber(report.creditsEarned)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Neural Energy</p>
            <p className="mt-1 font-mono-num text-xl font-bold text-cyan-400">
              +{formatNumber(report.energyEarned)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Hostiles Cleared</p>
            <p className="mt-1 font-mono-num text-lg font-semibold text-slate-100">
              {formatNumber(report.wavesCleared)}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Sectors Advanced</p>
            <p className="mt-1 font-mono-num text-lg font-semibold text-slate-100">
              +{formatNumber(report.sectorsCleared)}
            </p>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={onCollect}
            className="w-full rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            Collect Rewards
          </button>
        </div>
      </div>
    </div>
  );
}
