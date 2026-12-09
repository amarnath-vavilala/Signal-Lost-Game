import { RefreshCw, Trophy } from 'lucide-react';
import type {
  AppScreen,
  LeaderboardPeriod,
  LeaderboardResponse,
} from '../shared/types';

interface LeaderboardScreenProps {
  period: LeaderboardPeriod;
  data: LeaderboardResponse | null;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
  onNavigate: (screen: AppScreen) => void;
  onLaunchMission: () => void;
}

export function LeaderboardScreen({
  period,
  data,
  loading,
  error,
  onRefresh,
  onNavigate,
  onLaunchMission,
}: LeaderboardScreenProps) {
  const tabs: { period: LeaderboardPeriod; label: string; screen: AppScreen }[] = [
    { period: 'daily', label: 'Daily Leaderboard', screen: 'leaderboard-daily' },
    { period: 'weekly', label: 'Weekly Leaderboard', screen: 'leaderboard-weekly' },
    { period: 'alltime', label: 'All-Time Leaderboard', screen: 'leaderboard-alltime' },
  ];

  const subtitle =
    period === 'daily'
      ? `Verified operatives for ${data?.utcDate ?? 'today'} UTC`
      : period === 'weekly'
        ? `Cumulative scores for ISO Week ${data?.weekKey ?? ''}`
        : 'Cumulative career standings across all daily operations';

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-50 sm:text-3xl">
            Operative Standings
          </h1>
          <p className="mt-1 text-xs text-slate-400">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-[#0B111A] p-1">
            {tabs.map((tab) => {
              const active = period === tab.period;
              return (
                <button
                  key={tab.period}
                  type="button"
                  onClick={() => onNavigate(tab.screen)}
                  className={`min-h-[36px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-cyan-400 text-slate-950 font-semibold'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onRefresh}
            aria-label="Refresh leaderboard"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-800 bg-[#0B111A] text-slate-300 hover:border-slate-700 hover:text-white"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Current Agent Standing Banner */}
      {data?.currentPlayerEntry && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-cyan-400/35 bg-cyan-400/5 px-5 py-4">
          <div className="text-xs">
            <span className="text-slate-400">Your Standing: </span>
            <strong className="font-mono text-cyan-300 tabular-nums">
              #{data.currentPlayerEntry.rankPosition}
            </strong>
            <span className="mx-2 text-slate-600">·</span>
            <span className="font-medium text-slate-100">
	    {data.currentPlayerEntry.redditHandle
              ? `${data.currentPlayerEntry.callsign} · u/${data.currentPlayerEntry.redditHandle}`
              : 'Guest player'}
            </span>
          </div>
          <div className="flex items-center gap-4 font-mono text-xs tabular-nums">
            <span className="text-emerald-300">
              {data.currentPlayerEntry.score.toLocaleString()} pts
            </span>
            <span className="text-slate-400">
              {data.currentPlayerEntry.accuracyPercent}% accuracy
            </span>
          </div>
        </div>
      )}

      {/* Table */}
      <section className="overflow-hidden rounded-xl border border-slate-800/90 bg-[#0B111A]">
        {error && (
          <div className="p-6 text-center text-xs text-rose-300">{error}</div>
        )}

        {!error && loading && !data && (
          <div className="space-y-3 p-6">
            {[1, 2, 3, 4].map((row) => (
              <div
                key={row}
                className="h-10 rounded-lg bg-slate-800/40"
              />
            ))}
          </div>
        )}

        {!error && data && data.entries.length === 0 && (
          <div className="px-6 py-12 text-center">
            <Trophy className="mx-auto h-9 w-9 text-slate-600" />
            <h2 className="mt-3 font-display text-lg font-semibold text-slate-100">
              No Recorded Completions Yet
            </h2>
            <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-slate-400">
              Only real verified mission completions appear on this board. Decode today’s transmission to record the first verified standing.
            </p>
            <button
              type="button"
              onClick={onLaunchMission}
              className="mt-5 inline-flex min-h-[42px] items-center rounded-lg bg-cyan-400 px-5 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-300"
            >
              Play Today’s Mission
            </button>
          </div>
        )}

        {!error && data && data.entries.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-[#080D14] text-slate-400">
                  <th className="px-4 py-3 font-medium">Rank</th>
                  <th className="px-4 py-3 font-medium">Agent</th>
                  <th className="px-4 py-3 font-medium">Clearance</th>
                  <th className="px-4 py-3 text-right font-medium">Score</th>
                  <th className="px-4 py-3 text-right font-medium">Accuracy</th>
                  <th className="px-4 py-3 text-right font-medium">
                    {period === 'daily' ? 'Time' : 'Missions'}
                  </th>
                  <th className="px-4 py-3 text-right font-medium">Streak</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {data.entries.map((entry) => (
                  <tr
                    key={entry.playerId}
                    className={
                      entry.isCurrentPlayer
                        ? 'bg-cyan-400/10 text-cyan-100'
                        : 'text-slate-300 hover:bg-slate-800/30'
                    }
                  >
                    <td className="px-4 py-3.5 font-mono font-semibold tabular-nums">
                      #{entry.rankPosition}
                    </td>
                    <td className="px-4 py-3.5 font-medium text-slate-100">
                      {entry.redditHandle ? entry.callsign : 'Guest player'}
                      {entry.redditHandle && (
                          <span className="ml-2 text-xs text-slate-400">
                             u/{entry.redditHandle}
                          </span>
                      )}
                      {entry.isCurrentPlayer ? ' (You)' : ''}
                    </td>
                    <td className="px-4 py-3.5 text-slate-400">
                      {entry.agentRank}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono font-semibold text-emerald-300 tabular-nums">
                      {entry.score.toLocaleString()}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums">
                      {entry.accuracyPercent}%
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums">
                      {period === 'daily'
                        ? entry.elapsedSeconds !== null
                          ? `${entry.elapsedSeconds}s`
                          : '--'
                        : entry.missionsCount}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono tabular-nums">
                      {entry.streak}d
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
