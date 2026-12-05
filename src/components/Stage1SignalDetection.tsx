import { Activity, AlertTriangle, ArrowRight, CheckCircle2 } from 'lucide-react';
import { useState } from 'react';
import type {
  AppScreen,
  MissionSessionState,
  PublicMission,
  StageValidationResponse,
} from '../shared/types';
import { soundFx } from '../utils/soundFx';
import { MissionStageHeader } from './MissionStageHeader';

interface Stage1SignalDetectionProps {
  mission: PublicMission;
  session: MissionSessionState;
  onSubmitOption: (optionId: string) => Promise<StageValidationResponse>;
  onNavigate: (screen: AppScreen) => void;
}

export function Stage1SignalDetection({
  mission,
  session,
  onSubmitOption,
  onNavigate,
}: Stage1SignalDetectionProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  const { telemetry, options, prompt } = mission.stage1;

  const handleSubmit = async () => {
    if (!selectedId || submitting) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await onSubmitOption(selectedId);
      setFeedback({ ok: res.correct, text: res.message });
      if (res.correct) {
        soundFx.playSuccess();
      } else {
        soundFx.playError();
      }
    } catch (err) {
      setFeedback({
        ok: false,
        text: err instanceof Error ? err.message : 'Validation failed.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl">
      <MissionStageHeader
        mission={mission}
        session={session}
        activeStage={1}
        onNavigate={onNavigate}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Intercepted Signal Oscilloscope & Telemetry */}
        <section className="rounded-xl border border-slate-800/90 bg-[#0B111A] p-6 lg:col-span-6">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-lg font-semibold text-slate-100">
              Intercepted Signal Spectrum
            </h2>
            <Activity className="h-4 w-4 text-cyan-400" />
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 rounded-lg border border-slate-800/80 bg-[#070B12] p-3.5 text-xs">
            <div>
              <span className="text-slate-500">Carrier Frequency</span>
              <div className="mt-0.5 font-mono font-semibold text-cyan-300 tabular-nums">
                {telemetry.frequencyMhz} MHz
              </div>
            </div>
            <div>
              <span className="text-slate-500">Modulation</span>
              <div className="mt-0.5 font-mono text-slate-200">
                {telemetry.modulation}
              </div>
            </div>
            <div>
              <span className="text-slate-500">Noise Floor</span>
              <div className="mt-0.5 font-mono text-slate-200 tabular-nums">
                {telemetry.noiseFloorDb} dBm
              </div>
            </div>
            <div>
              <span className="text-slate-500">Capture Window</span>
              <div className="mt-0.5 font-mono text-slate-200 tabular-nums">
                {telemetry.transmissionTimestamp}
              </div>
            </div>
          </div>

          {/* Oscilloscope Waveform Bars */}
          <div className="mt-5 rounded-lg border border-slate-800/80 bg-[#060A10] p-4">
            <div className="mb-2 flex items-center justify-between text-[11px] text-slate-500">
              <span>Amplitude Envelope (Normalized)</span>
              <span className="font-mono tabular-nums">
                {telemetry.originSector}
              </span>
            </div>
            <svg
              role="img"
              aria-label="Signal amplitude waveform visualization"
              viewBox="0 0 300 100"
              className="h-32 w-full"
            >
              {/* Grid lines */}
              <line
                x1="0"
                y1="25"
                x2="300"
                y2="25"
                stroke="#1E293B"
                strokeWidth="0.6"
                strokeDasharray="3 3"
              />
              <line
                x1="0"
                y1="50"
                x2="300"
                y2="50"
                stroke="#1E293B"
                strokeWidth="0.6"
                strokeDasharray="3 3"
              />
              <line
                x1="0"
                y1="75"
                x2="300"
                y2="75"
                stroke="#1E293B"
                strokeWidth="0.6"
                strokeDasharray="3 3"
              />

              {telemetry.waveformBars.map((val, idx) => {
                const barW = 14;
                const gap = 6;
                const x = idx * (barW + gap) + 3;
                const h = Math.max(6, (val / 100) * 86);
                const y = 94 - h;
                const isPeak = val >= 65;
                return (
                  <rect
                    key={idx}
                    x={x}
                    y={y}
                    width={barW}
                    height={h}
                    rx="2"
                    fill={isPeak ? '#22D3EE' : '#1E3A4C'}
                    opacity={isPeak ? 0.92 : 0.7}
                  />
                );
              })}
            </svg>
          </div>

          {/* Raw Frame Output */}
          <div className="mt-5">
            <div className="text-xs font-medium text-slate-400">
              Raw Frame Telemetry
            </div>
            <pre className="mt-2 overflow-x-auto rounded-lg border border-slate-800/80 bg-[#060A10] p-3.5 font-mono text-xs leading-relaxed text-emerald-300">
              {telemetry.rawSignalDisplay}
            </pre>
          </div>
        </section>

        {/* Right: Pattern Classification Choices */}
        <section className="flex flex-col justify-between rounded-xl border border-slate-800/90 bg-[#0B111A] p-6 lg:col-span-6">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-100">
              Stage 1: Signal Pattern Classification
            </h2>
            <p className="mt-2 text-sm text-slate-300">{prompt}</p>

            <div className="mt-5 space-y-3">
              {options.map((option, idx) => {
                const isSelected = selectedId === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    disabled={
                      session.stage1Solved ||
                      session.status === 'failed' ||
                      submitting
                    }
                    onClick={() => {
                      soundFx.playClick();
                      setSelectedId(option.id);
                    }}
                    className={`w-full rounded-lg border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400 ${
                      isSelected
                        ? 'border-cyan-400 bg-cyan-400/10'
                        : 'border-slate-800 bg-[#101824] hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <span
                        className={`mt-0.5 flex h-5 w-5 items-center justify-center rounded border font-mono text-[11px] shrink-0 ${
                          isSelected
                            ? 'border-cyan-400 bg-cyan-400 text-slate-950 font-semibold'
                            : 'border-slate-700 text-slate-400'
                        }`}
                      >
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <div>
                        <div className="text-sm font-medium text-slate-100">
                          {option.label}
                        </div>
                        <p className="mt-1 text-xs text-slate-400">
                          {option.description}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {feedback && (
              <div
                role="status"
                className={`mt-4 flex items-start gap-2.5 rounded-lg border p-3.5 text-xs ${
                  feedback.ok
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                    : 'border-rose-500/40 bg-rose-500/10 text-rose-200'
                }`}
              >
                {feedback.ok ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-400 shrink-0" />
                ) : (
                  <AlertTriangle className="mt-0.5 h-4 w-4 text-rose-400 shrink-0" />
                )}
                <span>{feedback.text}</span>
              </div>
            )}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-5">
            <button
              type="button"
              onClick={() => onNavigate('briefing')}
              className="min-h-[42px] rounded-lg border border-slate-800 bg-[#101824] px-4 py-2 text-xs font-medium text-slate-300 hover:border-slate-700 hover:text-white whitespace-nowrap"
            >
              Mission Briefing
            </button>

            {session.status === 'failed' ? (
              <button
                type="button"
                onClick={() => onNavigate('failure')}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-rose-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-rose-400 whitespace-nowrap"
              >
                <span>View Failure Debrief</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : session.stage1Solved ? (
              <button
                type="button"
                onClick={() => onNavigate('stage2')}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-emerald-400 px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-emerald-300 whitespace-nowrap"
              >
                <span>Proceed to Stage 2: Cipher Analysis</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={!selectedId || submitting}
                onClick={() => void handleSubmit()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-cyan-400 px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
              >
                <span>{submitting ? 'Validating...' : 'Lock Signal Pattern'}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
