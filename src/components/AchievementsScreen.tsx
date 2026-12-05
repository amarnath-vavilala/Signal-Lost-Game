import { Award, Lock, UserCheck } from 'lucide-react';
import { useState } from 'react';
import type {
  AchievementDefinition,
  AppScreen,
  UnlockedAchievement,
} from '../shared/types';

interface AchievementsScreenProps {
  catalog: AchievementDefinition[];
  unlocked: UnlockedAchievement[];
  onNavigate: (screen: AppScreen) => void;
}

export function AchievementsScreen({
  catalog,
  unlocked,
  onNavigate,
}: AchievementsScreenProps) {
  const [filter, setFilter] = useState<'All' | AchievementDefinition['category']>('All');
  const unlockedMap = new Map(unlocked.map((u) => [u.id, u.unlockedAt]));

  const categories: ('All' | AchievementDefinition['category'])[] = [
    'All',
    'Operations',
    'Cryptography',
    'Consistency',
    'Mastery',
  ];

  const filtered =
    filter === 'All'
      ? catalog
      : catalog.filter((item) => item.category === filter);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-50 sm:text-3xl">
            Service Achievements
          </h1>
          <p className="mt-1 text-xs text-slate-400 tabular-nums">
            Unlocked {unlocked.length} of {catalog.length} commendations
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-800 bg-[#0B111A] p-1">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilter(cat)}
                className={`min-h-[34px] rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  filter === cat
                    ? 'bg-cyan-400 text-slate-950 font-semibold'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-800 bg-[#0B111A] px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-slate-700 whitespace-nowrap"
          >
            <UserCheck className="h-4 w-4 text-cyan-400" />
            <span>Agent Profile</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {filtered.map((item) => {
          const unlockedAt = unlockedMap.get(item.id);
          const isUnlocked = Boolean(unlockedAt);
          return (
            <article
              key={item.id}
              className={`rounded-xl border p-5 ${
                isUnlocked
                  ? 'border-emerald-500/40 bg-[#0B1412]'
                  : 'border-slate-800/90 bg-[#0B111A]'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  {isUnlocked ? (
                    <Award className="mt-0.5 h-5 w-5 text-emerald-400 shrink-0" />
                  ) : (
                    <Lock className="mt-0.5 h-5 w-5 text-slate-600 shrink-0" />
                  )}
                  <div>
                    <div className="text-[11px] text-slate-400">
                      {item.category} · +{item.xpBonus} XP Bonus
                    </div>
                    <h2 className="mt-0.5 font-display text-base font-semibold text-slate-100">
                      {item.title}
                    </h2>
                  </div>
                </div>

                <span
                  className={`font-mono text-[11px] font-medium ${
                    isUnlocked ? 'text-emerald-300' : 'text-slate-500'
                  }`}
                >
                  {isUnlocked ? 'Unlocked' : 'Locked'}
                </span>
              </div>

              <p className="mt-3 text-xs leading-relaxed text-slate-300">
                {item.description}
              </p>

              {unlockedAt && (
                <div className="mt-3 font-mono text-[11px] text-emerald-400/90 tabular-nums">
                  Earned {new Date(unlockedAt).toISOString().slice(0, 10)} UTC
                </div>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
