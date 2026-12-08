import React from 'react';
import { User, Users, ArrowLeftRight } from 'lucide-react';

export type ResultViewMode = 'single' | 'bulk' | 'compare';

interface ResultModeTabsProps {
  activeMode: ResultViewMode;
  onModeChange: (mode: ResultViewMode) => void;
}

export const ResultModeTabs: React.FC<ResultModeTabsProps> = ({
  activeMode,
  onModeChange,
}) => {
  const tabs: Array<{
    id: ResultViewMode;
    shortLabel: string;
    fullLabel: string;
    icon: React.ComponentType<{ className?: string }>;
    panelId: string;
  }> = [
    {
      id: 'single',
      shortLabel: 'Individual',
      fullLabel: 'Individual Result',
      icon: User,
      panelId: 'single-mode-panel',
    },
    {
      id: 'bulk',
      shortLabel: 'Bulk',
      fullLabel: 'Bulk Class Result',
      icon: Users,
      panelId: 'bulk-mode-panel',
    },
    {
      id: 'compare',
      shortLabel: 'Compare',
      fullLabel: 'Compare Friends',
      icon: ArrowLeftRight,
      panelId: 'compare-mode-panel',
    },
  ];

  return (
    <div
      className="w-full no-print"
      data-purpose="result-mode-tabs"
      role="tablist"
      aria-label="Result Evaluation Mode"
    >
      <div className="p-1 sm:p-1.5 bg-slate-100/90 border border-slate-200/80 rounded-2xl grid grid-cols-3 gap-1 sm:gap-1.5 shadow-2xs">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeMode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              aria-controls={tab.panelId}
              onClick={() => onModeChange(tab.id)}
              className={`relative py-2.5 px-1.5 sm:px-4 rounded-xl transition-all duration-300 cursor-pointer flex items-center justify-center gap-1 sm:gap-2 min-h-[44px] sm:min-h-[46px] select-none font-semibold text-[11px] sm:text-sm whitespace-nowrap active:scale-[0.98] ${
                isActive
                  ? 'bg-[#00B074] text-white shadow-sm shadow-[#00B074]/25'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/80'
              }`}
            >
              <Icon
                className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 transition-transform duration-300 ${
                  isActive ? 'text-white scale-105' : 'text-slate-500'
                }`}
              />
              <span className="truncate">
                <span className="sm:hidden">{tab.shortLabel}</span>
                <span className="hidden sm:inline">{tab.fullLabel}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
