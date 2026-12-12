import { ActiveTab } from '../types/game';

interface TopBarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  dailyAvailable: boolean;
}

const NAV_ITEMS: { id: ActiveTab; label: string }[] = [
  { id: 'combat', label: 'Combat Rig' },
  { id: 'daily', label: 'Daily Drop' },
  { id: 'vault', label: 'Power Vault' },
  { id: 'cybernetics', label: 'Cybernetics' },
];

export function TopBar({ activeTab, onSelectTab, dailyAvailable }: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-[#090B10]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-8 px-6 py-4">
        <button
          type="button"
          onClick={() => onSelectTab('combat')}
          className="font-display text-xl font-bold tracking-tight text-slate-100 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded"
        >
          Neuralis
        </button>

        <nav className="flex items-center gap-6 overflow-x-auto" aria-label="Primary Navigation">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded ${
                  isActive ? 'text-amber-400' : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute inset-x-0 -bottom-[17px] h-0.5 bg-amber-400" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={() => onSelectTab('daily')}
            className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
              dailyAvailable
                ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                : 'bg-[#171C28] text-slate-200 border border-white/10 hover:bg-[#1E2534]'
            }`}
          >
            {dailyAvailable ? 'Claim Daily' : 'Daily Drop'}
          </button>
        </div>
      </div>
    </header>
  );
}
