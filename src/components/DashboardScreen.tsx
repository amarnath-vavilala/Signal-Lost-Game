import {
  ArrowRight,
  Award,
  BookOpen,
  Clock,
  Radio,
  Shield,
  Trophy,
  UserCheck,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type {
  AppScreen,
  LeaderboardEntry,
  MissionSessionState,
  PlayerProfile,
  PublicMission,
} from '../shared/types';

interface DashboardScreenProps {
  mission: PublicMission;
  session: MissionSessionState;
  profile: PlayerProfile;
  dailyTop: LeaderboardEntry[];
  onNavigate: (screen: AppScreen) => void;
  onLaunchMission: () => void;
}

function getUtcCountdown(): string {
  const now = new Date();
  const nextUtc = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate() + 1,
    0,
    0,
    0
  );
  const diffSec = Math.max(0, Math.floor((nextUtc - now.getTime()) / 1000));
  const h = String(Math.floor(diffSec / 3600)).padStart(2, '0');
  const m = String(Math.floor((diffSec % 3600) / 60)).padStart(2, '0');
  const s = String(diffSec % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

export function DashboardScreen({
  mission,
  session,
  profile,
  dailyTop,
  onNavigate,
  onLaunchMission,
}: DashboardScreenProps) {
  const [countdown, setCountdown] = useState(getUtcCountdown);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setCountdown(getUtcCountdown()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const primaryCtaLabel =
    session.status === 'completed'
      ? 'View Mission Debrief'
      : session.status === 'failed'
        ? 'Review Link Failure'
        : session.status === 'in_progress'
          ? `Resume Stage ${session.currentStage}`
          : 'Open Mission Briefing';

  const missionStatusText =
    session.status === 'completed'
      ? `Cleared · ${session.finalBreakdown?.totalScore ?? 0} pts`
      : session.status === 'failed'
        ? 'Link Interrupted · Retry Available'
        : session.status === 'in_progress'
          ? `Active · Stage ${session.currentStage} of 3`
          : 'Awaiting Intercept';

  return (
    <div className="space-y-8">
      {/* Hero Split */}
      <section className="grid grid-cols-1 items-stretch overflow-hidden rounded-xl border border-slate-800/90 bg-[#0B111A] lg:grid-cols-12">
        <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-7">
          <div>
            <p className="text-xs font-medium tracking-wide text-cyan-300">
              One Signal. One Mystery. Decode the Unknown.
            </p>
            <h1 className="mt-2.5 font-display text-3xl font-bold tracking-tight text-slate-50 text-balance sm:text-4xl">
              {mission.title}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span className="font-mono text-slate-200">{mission.codename}</span>
              <span aria-hidden="true">·</span>
              <span>{mission.difficulty}</span>
              <span aria-hidden="true">·</span>
              <span>{mission.sector}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{mission.utcDate} UTC</span>
            </div>

            <p className="mt-5 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
              {mission.briefing}
            </p>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-4 border-t border-slate-800/80 pt-5">
            <button
              type="button"
              onClick={onLaunchMission}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-cyan-400 px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-300 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300"
            >
              <span>{primaryCtaLabel}</span>
              <ArrowRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('briefing')}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-700 bg-[#101824] px-4 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:border-slate-600 hover:text-white whitespace-nowrap shrink-0"
            >
              Mission Dossier
            </button>

            <span className="text-xs font-medium text-emerald-300 tabular-nums">
              {missionStatusText}
            </span>
          </div>
        </div>

        {/* Tactical Visual Frame */}
        <div className="relative min-h-[240px] border-t border-slate-800/80 bg-[#080D14] lg:col-span-5 lg:border-t-0 lg:border-l">
          {!imgFailed ? (
            <img
              src="/src/assets/images/signal_intercept_banner_1796386844068.jpg"
              alt="Orbital tactical intercept topology map"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover opacity-85"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-900 via-[#08131E] to-slate-950 p-6">
              <Radio className="h-14 w-14 text-cyan-400/50" />
            </div>
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#060A10] via-[#060A10]/35 to-transparent" />

          <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5">
            <div>
              <div className="text-[11px] font-medium text-slate-400">
                Intercept Source
              </div>
              <div className="mt-0.5 font-mono text-xs text-cyan-200 tabular-nums">
                {mission.interceptSource}
              </div>
            </div>
            <div className="text-right">
              <div className="flex items-center justify-end gap-1.5 text-[11px] text-slate-400">
                <Clock className="h-3.5 w-3.5 text-cyan-400" />
                <span>Next UTC Rotation</span>
              </div>
              <div className="mt-0.5 font-mono text-sm font-semibold text-slate-100 tabular-nums">
                {countdown}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4-Column Agent Telemetry Strip */}
      <section
        aria-label="Agent Telemetry Summary"
        className="grid grid-cols-2 divide-y divide-slate-800/80 rounded-xl border border-slate-800/90 bg-[#0B111A] sm:grid-cols-4 sm:divide-y-0 sm:divide-x"
      >
        <div className="p-5">
          <div className="text-xs text-slate-400">Operative Rank</div>
          <div className="mt-1 font-display text-lg font-semibold text-slate-100">
            {profile.rank}
          </div>
          <div className="mt-1 text-xs text-cyan-300">{profile.callsign}</div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-400">Experience</div>
          <div className="mt-1 font-mono text-lg font-semibold text-slate-100 tabular-nums">
            {profile.xp.toLocaleString()} XP
          </div>
          <div className="mt-1 text-xs text-slate-400 tabular-nums">
            {profile.xpForNextRank !== null
              ? `${Math.max(0, profile.xpForNextRank - profile.xp)} XP to ${profile.nextRank}`
              : 'Maximum Clearance'}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-400">Daily Streak</div>
          <div className="mt-1 font-mono text-lg font-semibold text-emerald-300 tabular-nums">
            {profile.currentStreak} {profile.currentStreak === 1 ? 'Day' : 'Days'}
          </div>
          <div className="mt-1 text-xs text-slate-400 tabular-nums">
            Best: {profile.bestStreak} {profile.bestStreak === 1 ? 'Day' : 'Days'}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-400">Missions Cleared</div>
          <div className="mt-1 font-mono text-lg font-semibold text-slate-100 tabular-nums">
            {profile.missionsCompleted}
          </div>
          <div className="mt-1 text-xs text-slate-400 tabular-nums">
            {profile.averageAccuracy > 0
              ? `Avg Accuracy: ${profile.averageAccuracy}%`
              : 'No records yet'}
          </div>
        </div>
      </section>

      {/* Secondary Operations Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: 3-Stage Mission Pipeline & Quick Tools */}
        <section className="rounded-xl border border-slate-800/90 bg-[#0B111A] p-6 lg:col-span-7">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-100">
                Daily Decode Sequence
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Complete all three intelligence stages before signal integrity drops to zero.
              </p>
            </div>
            <span className="font-mono text-xs text-cyan-300 tabular-nums">
              Base {mission.baseScore} pts · +{mission.xpReward} XP
            </span>
          </div>

          <div className="mt-5 divide-y divide-slate-800/80 border-t border-slate-800/80">
            {[
              {
                num: '01',
                title: 'Signal Detection',
                detail: 'Classify the intercepted modulation signature and pulse cadence.',
                solved: session.stage1Solved,
                active:
                  session.status === 'in_progress' && session.currentStage === 1,
                target: 'stage1' as AppScreen,
                enabled: session.status !== 'not_started',
              },
              {
                num: '02',
                title: 'Cipher Analysis',
                detail: 'Identify the cryptographic method and recover the plaintext payload.',
                solved: session.stage2Solved,
                active:
                  session.status === 'in_progress' && session.currentStage === 2,
                target: 'stage2' as AppScreen,
                enabled: session.stage1Solved,
              },
              {
                num: '03',
                title: 'Final Extraction',
                detail: 'Synthesize the final verification key from decoded intelligence.',
                solved: session.stage3Solved,
                active:
                  session.status === 'in_progress' && session.currentStage === 3,
                target: 'stage3' as AppScreen,
                enabled: session.stage2Solved,
              },
            ].map((stage) => (
              <div
                key={stage.num}
                className="flex items-center justify-between gap-4 py-4"
              >
                <div>
                  <div className="flex items-center gap-2.5 text-sm font-medium text-slate-100">
                    <span className="font-mono text-xs text-cyan-400">
                      {stage.num}.
                    </span>
                    <span>{stage.title}</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">{stage.detail}</p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    stage.enabled
                      ? onNavigate(stage.target)
                      : onLaunchMission()
                  }
                  className={`min-h-[38px] rounded-lg border px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    stage.solved
                      ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/15'
                      : stage.active
                        ? 'border-cyan-400/60 bg-cyan-400/10 text-cyan-200 hover:bg-cyan-400/20'
                        : 'border-slate-800 bg-[#101824] text-slate-300 hover:border-slate-700'
                  }`}
                >
                  {stage.solved
                    ? 'Verified'
                    : stage.active
                      ? 'Continue'
                      : stage.enabled
                        ? 'Enter'
                        : 'Start'}
                </button>
              </div>
            ))}
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 border-t border-slate-800/80 pt-5 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => onNavigate('profile')}
              className="flex min-h-[44px] items-center gap-2.5 rounded-lg border border-slate-800 bg-[#101824] px-3.5 py-2.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-700 hover:text-white"
            >
              <UserCheck className="h-4 w-4 text-cyan-400 shrink-0" />
              <span className="truncate">Agent Profile</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('achievements')}
              className="flex min-h-[44px] items-center gap-2.5 rounded-lg border border-slate-800 bg-[#101824] px-3.5 py-2.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-700 hover:text-white"
            >
              <Award className="h-4 w-4 text-emerald-400 shrink-0" />
              <span className="truncate">
                Achievements ({profile.achievements.length}/8)
              </span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('how-to-play')}
              className="flex min-h-[44px] items-center gap-2.5 rounded-lg border border-slate-800 bg-[#101824] px-3.5 py-2.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-700 hover:text-white"
            >
              <BookOpen className="h-4 w-4 text-cyan-400 shrink-0" />
              <span className="truncate">Field Manual</span>
            </button>
          </div>
        </section>

        {/* Right: Real Daily Standings Preview */}
        <section className="flex flex-col justify-between rounded-xl border border-slate-800/90 bg-[#0B111A] p-6 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-100">
                  Daily Leaderboard
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Verified completions for {mission.utcDate} UTC
                </p>
              </div>
              <Trophy className="h-5 w-5 text-cyan-400 shrink-0" />
            </div>

            {dailyTop.length === 0 ? (
              <div className="mt-6 rounded-lg border border-slate-800/80 bg-[#080D14] p-5 text-center">
                <Shield className="mx-auto h-7 w-7 text-slate-500" />
                <p className="mt-2.5 text-sm font-medium text-slate-200">
                  No Verified Completions Yet Today
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Complete today’s three-stage decode to claim the #1 daily rank.
                </p>
              </div>
            ) : (
              <div className="mt-4 divide-y divide-slate-800/80 border-t border-slate-800/80">
                {dailyTop.slice(0, 5).map((entry) => (
                  <div
                    key={entry.playerId}
                    className={`flex items-center justify-between gap-3 py-3 text-xs ${
                      entry.isCurrentPlayer ? 'text-cyan-200' : 'text-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-6 font-mono text-slate-400 tabular-nums">
                        #{entry.rankPosition}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate font-medium">
                          {entry.redditHandle ? entry.callsign : 'Guest player'}
                          {entry.redditHandle && (
  <span className="ml-1 text-[10px] text-slate-500">
    u/{entry.redditHandle}
  </span>
)}
                          {entry.isCurrentPlayer ? ' (You)' : ''}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {entry.agentRank}
                        </div>
                      </div>
                    </div>
                    <div className="text-right font-mono tabular-nums shrink-0">
                      <div className="font-semibold text-emerald-300">
                        {entry.score} pts
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {entry.elapsedSeconds ?? '--'}s · {entry.accuracyPercent}%
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-6 flex flex-wrap gap-2 border-t border-slate-800/80 pt-4">
            <button
              type="button"
              onClick={() => onNavigate('leaderboard-daily')}
              className="min-h-[38px] rounded-lg border border-slate-800 bg-[#101824] px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-700 hover:text-white whitespace-nowrap"
            >
              Daily Board
            </button>
            <button
              type="button"
              onClick={() => onNavigate('leaderboard-weekly')}
              className="min-h-[38px] rounded-lg border border-slate-800 bg-[#101824] px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-700 hover:text-white whitespace-nowrap"
            >
              Weekly Board
            </button>
            <button
              type="button"
              onClick={() => onNavigate('leaderboard-alltime')}
              className="min-h-[38px] rounded-lg border border-slate-800 bg-[#101824] px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:border-slate-700 hover:text-white whitespace-nowrap"
            >
              All-Time Board
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
