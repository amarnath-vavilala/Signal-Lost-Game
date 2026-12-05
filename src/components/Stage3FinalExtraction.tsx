import { AlertTriangle, ArrowRight, CheckCircle2, KeyRound } from 'lucide-react';
import { useState } from 'react';
import type {
  AppScreen,
  MissionSessionState,
  PublicMission,
  StageValidationResponse,
} from '../shared/types';
import { soundFx } from '../utils/soundFx';
import { MissionStageHeader } from './MissionStageHeader';

interface Stage3FinalExtractionProps {
  mission: PublicMission;
  session: MissionSessionState;
  onSubmitStage3: (answer: string) => Promise<StageValidationResponse>;
  onNavigate: (screen: AppScreen) => void;
}

export function Stage3FinalExtraction({
  mission,
  session,
  onSubmitStage3,
  onNavigate,
}: Stage3FinalExtractionProps) {
  const [answer, setAnswer] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  const { prompt, transmissionFragment, extractionClue, inputHint } =
    mission.stage3;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!answer.trim() || submitting) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await onSubmitStage3(answer);
      setFeedback({ ok: res.correct, text: res.message });
      if (res.correct) {
        soundFx.playSuccess();
      } else {
        soundFx.playError();
      }
    } catch (err) {
      setFeedback({
        ok: false,
        text: err instanceof Error ? err.message : 'Extraction submission failed.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl">
      <MissionStageHeader
        mission={mission}
        session={session}
        activeStage={3}
        onNavigate={onNavigate}
      />

      <div className="rounded-xl border border-slate-800/90 bg-[#0B111A] p-6 sm:p-8">
        <div className="flex items-center gap-2.5">
          <KeyRound className="h-5 w-5 text-cyan-400" />
          <h2 className="font-display text-xl font-semibold text-slate-100">
            Stage 3: Final Extraction
          </h2>
        </div>

        <p className="mt-2 text-sm text-slate-300">{prompt}</p>

        {/* Recovered Stage 2 Intel */}
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-lg border border-emerald-500/30 bg-[#07110D] p-4">
            <div className="text-xs font-medium text-emerald-400">
              Verified Stage 2 Plaintext
            </div>
            <div className="mt-2 font-mono text-base font-semibold text-emerald-200">
              {session.stage2DecodedPreview ?? 'Recovered'}
            </div>
          </div>

          <div className="rounded-lg border border-slate-800 bg-[#070B12] p-4">
            <div className="text-xs font-medium text-cyan-300">
              Final Transmission Directive
            </div>
            <div className="mt-2 font-mono text-xs leading-relaxed text-slate-200">
              {transmissionFragment}
            </div>
          </div>
        </div>

        <div className="mt-4 rounded-lg border border-slate-800/80 bg-[#080D14] p-4 text-xs text-slate-300">
          <span className="font-medium text-slate-400">Extraction Rule: </span>
          {extractionClue}
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="final-extraction-input"
              className="block text-xs font-medium text-slate-300"
            >
              Final Extraction Code ({inputHint})
            </label>
            <input
              id="final-extraction-input"
              type="text"
              disabled={
                session.stage3Solved ||
                session.status === 'failed' ||
                submitting
              }
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder={inputHint}
              className="mt-2 w-full rounded-lg border border-slate-700 bg-[#060A10] px-4 py-3 font-mono text-base text-slate-100 uppercase placeholder:normal-case placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none disabled:opacity-60"
            />
          </div>

          {feedback && (
            <div
              role="status"
              className={`flex items-start gap-2.5 rounded-lg border p-3.5 text-xs ${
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

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 pt-5">
            <button
              type="button"
              onClick={() => onNavigate('stage2')}
              className="min-h-[42px] rounded-lg border border-slate-800 bg-[#101824] px-4 py-2 text-xs font-medium text-slate-300 hover:border-slate-700 hover:text-white whitespace-nowrap"
            >
              Review Stage 2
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
            ) : session.stage3Solved ? (
              <button
                type="button"
                onClick={() => onNavigate('success')}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-emerald-400 px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-emerald-300 whitespace-nowrap"
              >
                <span>View Mission Debrief</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={!answer.trim() || submitting}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-cyan-400 px-6 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
              >
                <span>
                  {submitting ? 'Verifying...' : 'Submit Final Extraction'}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
