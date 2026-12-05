import {
  AlertOctagon,
  Award,
  CheckCircle2,
  RotateCcw,
  Trophy,
  UserCheck,
} from 'lucide-react';
import type {
  AchievementDefinition,
  AppScreen,
  MissionSessionState,
  PlayerProfile,
  PublicMission,
} from '../shared/types';

interface MissionSuccessScreenProps {
  mission: PublicMission;
  session: MissionSessionState;
  profile: PlayerProfile;
  newlyUnlocked: AchievementDefinition[];
  onNavigate: (screen: AppScreen) => void;
}

export function MissionSuccessScreen({
  mission,
  session,
  profile,
  newlyUnlocked,
  onNavigate,
}: MissionSuccessScreenProps) {
  const breakdown = session.finalBreakdown;
  const rankProgressPct =
    profile.xpForNextRank !== null
      ? Math.min(
          100,
          Math.max(
            0,
            Math.round(
              ((profile.xp - profile.xpForCurrentRank) /
                Math.max(1, profile.xpForNextRank - profile.xpForCurrentRank)) *
                100
            )
          )
        )
      : 100;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <section className="rounded-xl border border-emerald-500/40 bg-[#0B111A] p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-7 w-7 text-emerald-400 shrink-0" />
            <div>
              <div className="font-mono text-xs text-emerald-300">
                {mission.codename} · {mission.utcDate} UTC
              </div>
              <h1 className="font-display text-2xl font-bold text-slate-50 sm:text-3xl">
                Mission Cleared: {mission.title}
              </h1>
            </div>
          </div>

          {breakdown && (
            <div className="text-left sm:text-right">
              <div className="text-xs text-slate-400">Final Mission Score</div>
              <div className="font-mono text-3xl font-bold text-cyan-300 tabular-nums">
                {breakdown.totalScore}
              </div>
            </div>
          )}
        </div>

        {breakdown?.duplicateRewardBlocked && (
          <p className="mt-4 rounded-lg border border-slate-800 bg-[#080D14] px-4 py-2.5 text-xs text-slate-300">
            Daily mission already scored for your account today. Duplicate XP and leaderboard submissions are prevented.
          </p>
        )}

        {/* Score Breakdown Grid */}
        {breakdown && (
          <div className="mt-6 grid grid-cols-2 divide-y divide-slate-800/80 rounded-lg border border-slate-800 bg-[#080D14] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <div className="p-4">
              <div className="text-xs text-slate-400">Base Score</div>
              <div className="mt-1 font-mono text-base font-semibold text-slate-100 tabular-nums">
                +{breakdown.baseScore}
              </div>
            </div>
            <div className="p-4">
              <div className="text-xs text-slate-400">
                Accuracy ({breakdown.accuracyPercent}%)
              </div>
              <div className="mt-1 font-mono text-base font-semibold text-emerald-300 tabular-nums">
                +{breakdown.accuracyScore}
              </div>
            </div>
            <div className="p-4">
              <div className="text-xs text-slate-400">
                Time Bonus ({breakdown.elapsedSeconds}s)
              </div>
              <div className="mt-1 font-mono text-base font-semibold text-cyan-300 tabular-nums">
                +{breakdown.timeBonus}
              </div>
            </div>
            <div className="border-t border-slate-800/80 p-4">
              <div className="text-xs text-slate-400">
                Hint Penalty ({breakdown.hintsUsed} used)
              </div>
              <div className="mt-1 font-mono text-base font-semibold text-amber-300 tabular-nums">
                -{breakdown.hintPenalty}
              </div>
            </div>
            <div className="border-t border-slate-800/80 p-4">
              <div className="text-xs text-slate-400">
                Attempt Penalty ({breakdown.wrongAttempts} misses)
              </div>
              <div className="mt-1 font-mono text-base font-semibold text-rose-300 tabular-nums">
                -{breakdown.attemptPenalty}
              </div>
            </div>
            <div className="border-t border-slate-800/80 p-4">
              <div className="text-xs text-slate-400">XP Rewarded</div>
              <div className="mt-1 font-mono text-base font-semibold text-emerald-300 tabular-nums">
                +{breakdown.xpEarned} XP
              </div>
            </div>
          </div>
        )}

        {/* Rank Progression Bar */}
        <div className="mt-6 rounded-lg border border-slate-800 bg-[#080D14] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-medium text-slate-200">
              Current Rank: <strong className="text-cyan-300">{profile.rank}</strong>
            </span>
            <span className="font-mono text-slate-400 tabular-nums">
              {profile.xp.toLocaleString()} XP
              {profile.xpForNextRank !== null
                ? ` / ${profile.xpForNextRank.toLocaleString()} XP (${profile.nextRank})`
                : ' · Maximum Clearance'}
            </span>
          </div>
          <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full bg-cyan-400 transition-all duration-300"
              style={{ width: `${rankProgressPct}%` }}
            />
          </div>
        </div>

        {/* Newly Unlocked Achievements */}
        {newlyUnlocked.length > 0 && (
          <div className="mt-6 border-t border-slate-800/80 pt-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-300">
              <Award className="h-4 w-4" />
              <span>Achievements Unlocked</span>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {newlyUnlocked.map((ach) => (
                <div
                  key={ach.id}
                  className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold text-emerald-200">
                    <span>{ach.title}</span>
                    <span className="font-mono tabular-nums">+{ach.xpBonus} XP</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-300">{ach.description}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-7 flex flex-wrap items-center gap-3 border-t border-slate-800/80 pt-5">
          <button
            type="button"
            onClick={() => onNavigate('leaderboard-daily')}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-cyan-400 px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-300 whitespace-nowrap"
          >
            <Trophy className="h-4 w-4" />
            <span>View Daily Leaderboard</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-700 bg-[#101824] px-4 py-2.5 text-sm font-medium text-slate-200 hover:border-slate-600 hover:text-white whitespace-nowrap"
          >
            <UserCheck className="h-4 w-4" />
            <span>Agent Profile</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="min-h-[44px] rounded-lg border border-slate-800 bg-[#080D14] px-4 py-2.5 text-sm font-medium text-slate-300 hover:border-slate-700 hover:text-white whitespace-nowrap"
          >
            Return to Command
          </button>
        </div>
      </section>
    </div>
  );
}

interface MissionFailureScreenProps {
  mission: PublicMission;
  session: MissionSessionState;
  retrying: boolean;
  onRetry: () => void;
  onNavigate: (screen: AppScreen) => void;
}

export function MissionFailureScreen({
  mission,
  session,
  retrying,
  onRetry,
  onNavigate,
}: MissionFailureScreenProps) {
  return (
    <div className="mx-auto max-w-3xl">
      <section className="rounded-xl border border-rose-500/40 bg-[#0B111A] p-6 sm:p-8">
        <div className="flex items-start gap-3.5">
          <AlertOctagon className="mt-0.5 h-7 w-7 text-rose-400 shrink-0" />
          <div>
            <div className="font-mono text-xs text-rose-300">
              {mission.codename} · Transmission Lost
            </div>
            <h1 className="mt-1 font-display text-2xl font-bold text-slate-50 sm:text-3xl">
              Mission Failure: Integrity Depleted
            </h1>
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-slate-300">
          {session.failureReason ??
            'All five Signal Integrity shields were exhausted before completing the daily decode sequence.'}
        </p>

        <div className="mt-6 grid grid-cols-1 divide-y divide-slate-800/80 rounded-lg border border-slate-800 bg-[#080D14] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="p-4">
            <div className="text-xs text-slate-400">Stage Reached</div>
            <div className="mt-1 font-mono text-base font-semibold text-slate-100 tabular-nums">
              Stage {session.currentStage} of 3
            </div>
          </div>
          <div className="p-4">
            <div className="text-xs text-slate-400">Wrong Attempts</div>
            <div className="mt-1 font-mono text-base font-semibold text-rose-300 tabular-nums">
              {session.wrongAttempts}
            </div>
          </div>
          <div className="p-4">
            <div className="text-xs text-slate-400">Remaining Integrity</div>
            <div className="mt-1 font-mono text-base font-semibold text-rose-400 tabular-nums">
              {session.integrityRemaining}/{session.maxIntegrity}
            </div>
          </div>
        </div>

        <div className="mt-7 flex flex-wrap items-center gap-3 border-t border-slate-800/80 pt-5">
          <button
            type="button"
            disabled={retrying}
            onClick={onRetry}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-cyan-400 px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-300 disabled:opacity-60 whitespace-nowrap"
          >
            <RotateCcw className="h-4 w-4" />
            <span>{retrying ? 'Re-Initializing...' : 'Retry Intercept'}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('how-to-play')}
            className="min-h-[44px] rounded-lg border border-slate-700 bg-[#101824] px-4 py-2.5 text-sm font-medium text-slate-200 hover:border-slate-600 hover:text-white whitespace-nowrap"
          >
            Review How to Play
          </button>
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="min-h-[44px] rounded-lg border border-slate-800 bg-[#080D14] px-4 py-2.5 text-sm font-medium text-slate-300 hover:border-slate-700 hover:text-white whitespace-nowrap"
          >
            Return to Command
          </button>
        </div>
      </section>
    </div>
  );
}
