import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import type { AppScreen, MissionSessionState } from '../shared/types';

interface TopNavProps {
  activeScreen: AppScreen;
  session: MissionSessionState | null;
  onNavigate: (screen: AppScreen) => void;
  onPrimaryAction: () => void;
}

export function TopNav({
  activeScreen,
  session,
  onNavigate,
  onPrimaryAction,
}: TopNavProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isMissionGroup =
    activeScreen === 'briefing' ||
    activeScreen === 'stage1' ||
    activeScreen === 'stage2' ||
    activeScreen === 'stage3' ||
    activeScreen === 'success' ||
    activeScreen === 'failure';

  const isLeaderboardGroup =
    activeScreen === 'leaderboard-daily' ||
    activeScreen === 'leaderboard-weekly' ||
    activeScreen === 'leaderboard-alltime';

  const isDossierGroup =
    activeScreen === 'profile' || activeScreen === 'achievements';

  const navItems: { label: string; screen: AppScreen; active: boolean }[] = [
    {
      label: 'Command',
      screen: 'dashboard',
      active: activeScreen === 'dashboard',
    },
    {
      label: 'Mission',
      screen: 'briefing',
      active: isMissionGroup,
    },
    {
      label: 'Leaderboards',
      screen: 'leaderboard-daily',
      active: isLeaderboardGroup,
    },
    {
      label: 'Agent Dossier',
      screen: 'profile',
      active: isDossierGroup,
    },
    {
      label: 'How to Play',
      screen: 'how-to-play',
      active: activeScreen === 'how-to-play',
    },
  ];

  const primaryLabel =
    session?.status === 'completed'
      ? 'View Debrief'
      : session?.status === 'failed'
        ? 'Retry Mission'
        : session?.status === 'in_progress'
          ? `Resume Stage ${session.currentStage}`
          : 'Start Mission';

  const handleSelect = (screen: AppScreen) => {
    setMobileMenuOpen(false);
    onNavigate(screen);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#060A10]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleSelect('dashboard')}
          className="flex items-center gap-2.5 text-left font-display text-lg font-bold tracking-tight text-slate-100 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-400"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-5 w-5 text-cyan-400 shrink-0"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
          >
            <circle cx="12" cy="12" r="9" className="opacity-40" />
            <circle cx="12" cy="12" r="4.5" />
            <path d="M12 3v3M12 18v3M3 12h3M18 12h3" />
          </svg>
          <span>Signal Lost</span>
        </button>

        {/* Zone 2: Single-line navigation links */}
        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-6 text-sm font-medium"
        >
          {navItems.map((item) => (
            <button
              key={item.screen}
              type="button"
              onClick={() => handleSelect(item.screen)}
              className={`relative py-1 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-400 ${
                item.active
                  ? 'text-cyan-300'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              {item.label}
              {item.active && (
                <span className="absolute inset-x-0 -bottom-[15px] h-0.5 bg-cyan-400" />
              )}
            </button>
          ))}
        </nav>

        {/* Zone 3: Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onPrimaryAction();
            }}
            className="hidden sm:inline-flex items-center justify-center rounded-lg bg-cyan-400 px-4 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-cyan-300 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
          >
            {primaryLabel}
          </button>

          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-800 bg-[#0E1520] text-slate-300 hover:border-slate-700 hover:text-white md:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-slate-800 bg-[#0B111A] px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1">
            {navItems.map((item) => (
              <button
                key={item.screen}
                type="button"
                onClick={() => handleSelect(item.screen)}
                className={`flex min-h-[44px] items-center justify-between rounded-lg px-3 text-sm font-medium transition-colors ${
                  item.active
                    ? 'bg-cyan-400/10 text-cyan-300'
                    : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                }`}
              >
                <span>{item.label}</span>
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onPrimaryAction();
              }}
              className="mt-2 flex min-h-[44px] items-center justify-center rounded-lg bg-cyan-400 px-4 text-sm font-semibold text-slate-950 hover:bg-cyan-300"
            >
              {primaryLabel}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
