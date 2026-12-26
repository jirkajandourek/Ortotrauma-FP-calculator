import React from 'react';
import { RotateCcw } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

export type AppView =
  | 'assessment'
  | 'decision_tree'
  | 'procedures'
  | 'evidence'
  | 'report';

interface TopBarProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  onResetCase: () => void;
}

const NAV_ITEMS: { id: AppView; label: string }[] = [
  { id: 'assessment', label: 'Klinické posouzení' },
  { id: 'decision_tree', label: 'Rozhodovací strom' },
  { id: 'procedures', label: 'Operační techniky' },
  { id: 'evidence', label: 'Evidence a pravidla' },
  { id: 'report', label: 'Ambulantní report' },
];

export const TopBar: React.FC<TopBarProps> = ({
  activeView,
  onSelectView,
  onResetCase,
}) => {
  return (
    <header className="no-print sticky top-0 z-30 bg-[var(--ot-surface-header)] backdrop-blur-md border-b border-[var(--ot-border-hairline)]">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-2 sm:gap-4 lg:gap-6">
        <button
          type="button"
          onClick={() => onSelectView('assessment')}
          className="flex items-center gap-2 sm:gap-2.5 min-w-0 shrink text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 cursor-pointer group"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className="shrink-0 text-[var(--ot-accent-teal)]"
          >
            <rect
              x="1.5"
              y="1.5"
              width="21"
              height="21"
              rx="5"
              stroke="currentColor"
              strokeOpacity="0.45"
              strokeWidth="1.25"
            />
            <path
              d="M6.5 9.5C8.5 11.5 10.2 12.2 12 12.2C13.8 12.2 15.5 11.5 17.5 9.5"
              stroke="var(--ot-accent-blue)"
              strokeWidth="1.75"
              strokeLinecap="round"
            />
            <circle cx="12" cy="8" r="2" fill="currentColor" />
            <path
              d="M9 17.5H15"
              stroke="currentColor"
              strokeOpacity="0.65"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </svg>
          <span className="font-display text-sm sm:text-base font-bold tracking-tight text-[var(--ot-text-primary)] group-hover:text-[var(--ot-accent-blue)] transition-colors sm:hidden whitespace-nowrap">
            PFTP
          </span>
          <span className="hidden sm:inline font-display text-sm sm:text-base font-bold tracking-tight text-[var(--ot-text-primary)] group-hover:text-[var(--ot-accent-blue)] transition-colors truncate">
            Patellofemoral Treatment Planner
          </span>
        </button>

        <nav
          aria-label="Hlavní navigace"
          className="hidden md:flex items-center gap-5 lg:gap-6 overflow-x-auto"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                className={`py-4 text-xs sm:text-[13px] font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-500 ${
                  isActive
                    ? 'border-[var(--ot-accent-teal)] text-[var(--ot-accent-blue)]'
                    : 'border-transparent text-[var(--ot-text-secondary)] hover:text-[var(--ot-text-primary)] hover:border-[var(--ot-border-strong)]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <PWAInstallButton />
          <button
            type="button"
            onClick={onResetCase}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 text-xs font-medium text-white bg-[var(--ot-accent-blue-btn)] rounded-[var(--ot-radius-control)] hover:bg-[var(--ot-accent-blue-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
            <span>Nový případ</span>
          </button>
        </div>
      </div>

      <nav
        aria-label="Mobilní navigace"
        className="md:hidden border-t border-[var(--ot-border-hairline)] px-4 flex items-center gap-4 overflow-x-auto bg-[var(--ot-surface-subtle)]"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectView(item.id)}
              className={`py-2 text-xs font-medium border-b-2 whitespace-nowrap shrink-0 cursor-pointer ${
                isActive
                  ? 'border-[var(--ot-accent-teal)] text-[var(--ot-accent-blue)]'
                  : 'border-transparent text-[var(--ot-text-secondary)]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
