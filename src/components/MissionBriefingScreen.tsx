import { ArrowLeft, ArrowRight, Clock, Radio, ShieldCheck } from 'lucide-react';
import type { AppScreen, MissionSessionState, PublicMission } from '../shared/types';

interface MissionBriefingScreenProps {
  mission: PublicMission;
  session: MissionSessionState;
  starting: boolean;
  onStartOrResume: () => void;
  onNavigate: (screen: AppScreen) => void;
}

export function MissionBriefingScreen({
  mission,
  session,
  starting,
  onStartOrResume,
  onNavigate,
}: MissionBriefingScreenProps) {
  const actionLabel =
    session.status === 'completed'
      ? 'View Mission Debrief'
      : session.status === 'failed'
        ? 'View Failure Report'
        : session.status === 'in_progress'
          ? `Resume Stage ${session.currentStage}`
          : starting
            ? 'Initializing Intercept...'
            : 'Begin Stage 1: Signal Detection';

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          className="inline-flex min-h-[40px] items-center gap-2 text-xs font-medium text-slate-400 transition-colors hover:text-slate-100"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Command</span>
        </button>

        <span className="font-mono text-xs text-slate-400 tabular-nums">
          Mission #{String(mission.missionNumber).padStart(2, '0')} · {mission.utcDate} UTC
        </span>
      </div>

      <article className="rounded-xl border border-slate-800/90 bg-[#0B111A] p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
          <span className="font-mono text-cyan-300">{mission.codename}</span>
          <span aria-hidden="true">·</span>
          <span>Clearance: {mission.difficulty}</span>
          <span aria-hidden="true">·</span>
          <span>{mission.sector}</span>
        </div>

        <h1 className="mt-2 font-display text-2xl font-bold text-slate-50 text-balance sm:text-3xl">
          {mission.title}
        </h1>

        <p className="mt-4 text-sm leading-relaxed text-slate-300 sm:text-base">
          {mission.briefing}
        </p>

        {/* Mission Parameters */}
        <div className="mt-7 grid grid-cols-1 divide-y divide-slate-800/80 rounded-lg border border-slate-800/80 bg-[#080D14] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="p-4">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Radio className="h-3.5 w-3.5 text-cyan-400" />
              <span>Intercept Source</span>
            </div>
            <div className="mt-1.5 font-mono text-xs font-medium text-slate-100">
              {mission.interceptSource}
            </div>
          </div>

          <div className="p-4">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <Clock className="h-3.5 w-3.5 text-cyan-400" />
              <span>Estimated Window</span>
            </div>
            <div className="mt-1.5 font-mono text-xs font-medium text-slate-100 tabular-nums">
              ~{mission.estimatedMinutes} Minutes · Base {mission.baseScore} pts
            </div>
          </div>

          <div className="p-4">
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
              <span>Signal Integrity</span>
            </div>
            <div className="mt-1.5 font-mono text-xs font-medium text-emerald-300 tabular-nums">
              {session.integrityRemaining}/{session.maxIntegrity} Shields Available
            </div>
          </div>
        </div>

        {/* Rules Summary */}
        <div className="mt-6 space-y-2 border-t border-slate-800/80 pt-6 text-xs text-slate-400">
          <h2 className="font-display text-sm font-semibold text-slate-200">
            Operational Rules
          </h2>
          <p>
            1. Each wrong submission across any stage deducts 1 Signal Integrity shield (-35 pts attempt penalty). Reaching 0 triggers Mission Failure.
          </p>
          <p>
            2. Stage 2 progressive hints remain optional; each unlocked hint reduces your final score by 50 pts.
          </p>
          <p>
            3. Completion time bonus rewards fast, accurate decoding. Only your first verified daily completion awards XP and leaderboard standing.
          </p>
        </div>

        <div className="mt-7 flex flex-wrap items-center gap-4">
          <button
            type="button"
            disabled={starting}
            onClick={onStartOrResume}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-cyan-400 px-6 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-300 disabled:opacity-60 whitespace-nowrap"
          >
            <span>{actionLabel}</span>
            <ArrowRight className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('how-to-play')}
            className="inline-flex min-h-[44px] items-center rounded-lg border border-slate-700 bg-[#101824] px-4 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:border-slate-600 hover:text-white whitespace-nowrap"
          >
            Review Cryptographic Manual
          </button>
        </div>
      </article>
    </div>
  );
}
