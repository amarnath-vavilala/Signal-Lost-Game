import { ShieldAlert, ShieldCheck, Volume2, VolumeX } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { AppScreen, MissionSessionState, PublicMission } from '../shared/types';
import { soundFx } from '../utils/soundFx';

interface MissionStageHeaderProps {
  mission: PublicMission;
  session: MissionSessionState;
  activeStage: 1 | 2 | 3;
  onNavigate: (screen: AppScreen) => void;
}

export function MissionStageHeader({
  mission,
  session,
  activeStage,
  onNavigate,
}: MissionStageHeaderProps) {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [muted, setMuted] = useState(soundFx.isMuted());

  useEffect(() => {
    const update = () => {
      if (!session.startedAt) {
        setElapsedSeconds(0);
        return;
      }
      const end = session.completedAt ?? Date.now();
      setElapsedSeconds(Math.max(0, Math.floor((end - session.startedAt) / 1000)));
    };
    update();
    if (session.status !== 'in_progress') return;
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, [session.startedAt, session.completedAt, session.status]);

  const mins = String(Math.floor(elapsedSeconds / 60)).padStart(2, '0');
  const secs = String(elapsedSeconds % 60).padStart(2, '0');

  const stages: { num: 1 | 2 | 3; label: string; screen: AppScreen; unlocked: boolean; solved: boolean }[] = [
    {
      num: 1,
      label: '01. Signal Detection',
      screen: 'stage1',
      unlocked: true,
      solved: session.stage1Solved,
    },
    {
      num: 2,
      label: '02. Cipher Analysis',
      screen: 'stage2',
      unlocked: session.stage1Solved,
      solved: session.stage2Solved,
    },
    {
      num: 3,
      label: '03. Final Extraction',
      screen: 'stage3',
      unlocked: session.stage2Solved,
      solved: session.stage3Solved,
    },
  ];

  const toggleMute = () => {
    const next = !muted;
    soundFx.setMuted(next);
    setMuted(next);
  };

  return (
    <div className="mb-6 rounded-xl border border-slate-800/90 bg-[#0B111A] p-4 sm:p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span className="font-mono text-cyan-300">{mission.codename}</span>
            <span aria-hidden="true">·</span>
            <span>{mission.difficulty}</span>
            <span aria-hidden="true">·</span>
            <span>{mission.sector}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{mission.utcDate} UTC</span>
          </div>
          <h1 className="mt-1 font-display text-xl font-semibold text-slate-100 sm:text-2xl">
            {mission.title}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          {/* Integrity Meter */}
          <div className="flex items-center gap-2 text-xs">
            {session.integrityRemaining <= 2 ? (
              <ShieldAlert className="h-4 w-4 text-rose-400" />
            ) : (
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
            )}
            <span className="text-slate-400">Signal Integrity</span>
            <span
              className={`font-mono font-semibold tabular-nums ${
                session.integrityRemaining <= 2
                  ? 'text-rose-400'
                  : 'text-emerald-400'
              }`}
            >
              {session.integrityRemaining}/{session.maxIntegrity}
            </span>
          </div>

          {/* Elapsed Timer */}
          <div className="flex items-center gap-2 border-l border-slate-800 pl-4 text-xs">
            <span className="text-slate-400">Elapsed</span>
            <span className="font-mono font-semibold text-slate-100 tabular-nums">
              {mins}:{secs}
            </span>
          </div>

          <button
            type="button"
            onClick={toggleMute}
            aria-label={muted ? 'Unmute audio feedback' : 'Mute audio feedback'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-800 bg-[#101824] text-slate-400 transition-colors hover:border-slate-700 hover:text-slate-100"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Stage Stepper */}
      <div className="mt-4 grid grid-cols-1 gap-2 border-t border-slate-800/80 pt-4 sm:grid-cols-3">
        {stages.map((st) => {
          const isCurrent = activeStage === st.num;
          return (
            <button
              key={st.num}
              type="button"
              disabled={!st.unlocked}
              onClick={() => st.unlocked && onNavigate(st.screen)}
              className={`flex min-h-[42px] items-center justify-between rounded-lg border px-3.5 py-2 text-left text-xs font-medium transition-colors whitespace-nowrap ${
                isCurrent
                  ? 'border-cyan-400/60 bg-cyan-400/10 text-cyan-200'
                  : st.solved
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/15'
                    : st.unlocked
                      ? 'border-slate-800 bg-[#101824] text-slate-300 hover:border-slate-700'
                      : 'cursor-not-allowed border-slate-800/50 bg-[#090E16] text-slate-600'
              }`}
            >
              <span>{st.label}</span>
              <span className="font-mono text-[11px]">
                {st.solved ? 'Verified' : isCurrent ? 'Active' : st.unlocked ? 'Ready' : 'Locked'}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
