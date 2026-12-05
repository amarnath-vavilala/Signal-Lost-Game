import { ArrowRight, BookOpen } from 'lucide-react';
import type { AppScreen } from '../shared/types';

interface HowToPlayScreenProps {
  onNavigate: (screen: AppScreen) => void;
  onLaunchMission: () => void;
}

export function HowToPlayScreen({
  onNavigate,
  onLaunchMission,
}: HowToPlayScreenProps) {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-50 sm:text-3xl">
            Field Manual: How to Play
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Operational procedures, scoring mathematics, and cryptographic reference.
          </p>
        </div>

        <button
          type="button"
          onClick={onLaunchMission}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-cyan-400 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-300 whitespace-nowrap"
        >
          <span>Play Daily Mission</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      {/* 3 Stages */}
      <section className="rounded-xl border border-slate-800/90 bg-[#0B111A] p-6">
        <div className="flex items-center gap-2.5">
          <BookOpen className="h-5 w-5 text-cyan-400" />
          <h2 className="font-display text-lg font-semibold text-slate-100">
            Three-Stage Mission Sequence
          </h2>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            {
              title: 'Stage 1: Signal Detection',
              body: 'Inspect the intercepted waveform bars, frequency metadata, and raw frame readout. Choose the matching transmission pattern from four intelligence hypotheses.',
            },
            {
              title: 'Stage 2: Cipher Analysis',
              body: 'Identify which encryption method was used on the payload, optionally use the built-in Field Workbench or Hints, and submit the exact decoded plaintext.',
            },
            {
              title: 'Stage 3: Final Extraction',
              body: 'Combine your verified Stage 2 plaintext with the final extraction rule to synthesize and submit the mission confirmation code.',
            },
          ].map((stage) => (
            <div
              key={stage.title}
              className="rounded-lg border border-slate-800 bg-[#080D14] p-4"
            >
              <h3 className="font-display text-sm font-semibold text-cyan-300">
                {stage.title}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-slate-300">
                {stage.body}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Supported Ciphers */}
      <section className="rounded-xl border border-slate-800/90 bg-[#0B111A] p-6">
        <h2 className="font-display text-lg font-semibold text-slate-100">
          Supported Encryption Methods
        </h2>
        <div className="mt-4 divide-y divide-slate-800/80 border-t border-slate-800/80 text-xs">
          {[
            {
              name: 'Caesar Cipher',
              desc: 'Shifts every letter forward or backward by a fixed offset (e.g., +3 or ROT-13). Reverse the shift to recover plaintext.',
            },
            {
              name: 'Atbash Cipher',
              desc: 'Reflects the alphabet symmetrically: A ↔ Z, B ↔ Y, C ↔ X, ..., M ↔ N.',
            },
            {
              name: 'Binary (8-Bit ASCII)',
              desc: 'Each 8-bit group encodes a standard uppercase ASCII character (e.g., 01000001 = 65 = A, 00100000 = space).',
            },
            {
              name: 'Morse Code',
              desc: 'Dots (.) and dashes (-) represent letters separated by spaces; slashes (/) mark word boundaries.',
            },
            {
              name: 'Keyed Substitution',
              desc: 'Starts the cipher alphabet with a secret keyword (duplicates removed), followed by the remaining unused letters A–Z.',
            },
          ].map((cipher) => (
            <div key={cipher.name} className="py-3.5">
              <div className="font-semibold text-slate-100">{cipher.name}</div>
              <p className="mt-1 text-slate-400">{cipher.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Scoring & UTC Rotation */}
      <section className="rounded-xl border border-slate-800/90 bg-[#0B111A] p-6">
        <h2 className="font-display text-lg font-semibold text-slate-100">
          Scoring, Integrity & UTC Rotation
        </h2>
        <div className="mt-3 space-y-2 text-xs leading-relaxed text-slate-300">
          <p>
            • <strong className="text-slate-100">Synchronized Daily Missions:</strong> Every operative worldwide receives the exact same mission per UTC calendar day, rotating at 00:00:00 UTC.
          </p>
          <p>
            • <strong className="text-slate-100">Score Formula:</strong> Base Mission Score (400–700) + Accuracy Bonus (up to 300) + Time Bonus (up to 250) − Hint Penalties (50 per hint) − Attempt Penalties (35 per wrong submission).
          </p>
          <p>
            • <strong className="text-slate-100">Signal Integrity:</strong> You begin each run with 5 Signal Integrity shields. Five wrong attempts trigger Mission Failure, allowing you to retry cleanly.
          </p>
        </div>

        <div className="mt-5 flex flex-wrap gap-3 border-t border-slate-800/80 pt-4">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="min-h-[40px] rounded-lg border border-slate-800 bg-[#101824] px-4 py-2 text-xs font-medium text-slate-200 hover:border-slate-700"
          >
            Back to Command
          </button>
          <button
            type="button"
            onClick={() => onNavigate('leaderboard-daily')}
            className="min-h-[40px] rounded-lg border border-slate-800 bg-[#101824] px-4 py-2 text-xs font-medium text-slate-200 hover:border-slate-700"
          >
            View Daily Standings
          </button>
        </div>
      </section>
    </div>
  );
}
