import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  HelpCircle,
  Wrench,
} from 'lucide-react';
import { useState } from 'react';
import type {
  AppScreen,
  CipherMethod,
  MissionSessionState,
  PublicMission,
  StageValidationResponse,
} from '../shared/types';
import { soundFx } from '../utils/soundFx';
import { MissionStageHeader } from './MissionStageHeader';

interface Stage2CipherAnalysisProps {
  mission: PublicMission;
  session: MissionSessionState;
  onRequestHint: () => Promise<void>;
  onSubmitStage2: (
    method: CipherMethod,
    decodedText: string
  ) => Promise<StageValidationResponse>;
  onNavigate: (screen: AppScreen) => void;
}

const MORSE_REF = [
  ['A', '.-'], ['B', '-...'], ['C', '-.-.'], ['D', '-..'], ['E', '.'],
  ['F', '..-.'], ['G', '--.'], ['H', '....'], ['I', '..'], ['J', '.---'],
  ['K', '-.-'], ['L', '.-..'], ['M', '--'], ['N', '-.'], ['O', '---'],
  ['P', '.--.'], ['Q', '--.-'], ['R', '.-.'], ['S', '...'], ['T', '-'],
  ['U', '..-'], ['V', '...-'], ['W', '.--'], ['X', '-..-'], ['Y', '-.--'],
  ['Z', '--..'],
];

function applyCaesarPreview(text: string, shiftBack: number): string {
  return text
    .toUpperCase()
    .split('')
    .map((ch) => {
      const code = ch.charCodeAt(0);
      if (code >= 65 && code <= 90) {
        return String.fromCharCode(((code - 65 - shiftBack + 26) % 26) + 65);
      }
      return ch;
    })
    .join('');
}

function applyAtbashPreview(text: string): string {
  return text
    .toUpperCase()
    .split('')
    .map((ch) => {
      const code = ch.charCodeAt(0);
      if (code >= 65 && code <= 90) {
        return String.fromCharCode(90 - (code - 65));
      }
      return ch;
    })
    .join('');
}

function applyBinaryPreview(text: string): string {
  return text
    .trim()
    .split(/\s+/)
    .map((bits) => {
      if (!/^[01]{8}$/.test(bits)) return '?';
      return String.fromCharCode(parseInt(bits, 2));
    })
    .join('');
}

export function Stage2CipherAnalysis({
  mission,
  session,
  onRequestHint,
  onSubmitStage2,
  onNavigate,
}: Stage2CipherAnalysisProps) {
  const [selectedMethod, setSelectedMethod] = useState<CipherMethod>('Caesar');
  const [decodedInput, setDecodedInput] = useState(
    session.stage2DecodedPreview ?? ''
  );
  const [submitting, setSubmitting] = useState(false);
  const [requestingHint, setRequestingHint] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showWorkbench, setShowWorkbench] = useState(false);
  const [caesarShift, setCaesarShift] = useState(3);
  const [subKeyword, setSubKeyword] = useState('');
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  const {
    interceptedCiphertext,
    availableMethods,
    totalHints,
    contextNote,
    prompt,
  } = mission.stage2;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(interceptedCiphertext);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in some contexts
    }
  };

  const handleHint = async () => {
    if (requestingHint || session.hintsUnlocked.length >= totalHints) return;
    setRequestingHint(true);
    try {
      await onRequestHint();
      soundFx.playClick();
    } finally {
      setRequestingHint(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!decodedInput.trim() || submitting) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await onSubmitStage2(selectedMethod, decodedInput);
      setFeedback({ ok: res.correct, text: res.message });
      if (res.correct) {
        soundFx.playSuccess();
      } else {
        soundFx.playError();
      }
    } catch (err) {
      setFeedback({
        ok: false,
        text: err instanceof Error ? err.message : 'Decryption verification failed.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const computeSubstitutionPreview = (ciphertext: string, keyword: string) => {
    const clean = keyword.toUpperCase().replace(/[^A-Z]/g, '');
    if (!clean) return 'Enter a keyword above to preview keyed substitution.';
    const seen = new Set<string>();
    const keyArr = clean.split('').filter((c) => {
      if (seen.has(c)) return false;
      seen.add(c);
      return true;
    });
    for (let i = 65; i <= 90; i++) {
      const ch = String.fromCharCode(i);
      if (!seen.has(ch)) keyArr.push(ch);
    }
    const cipherAlpha = keyArr.join('');
    return ciphertext
      .toUpperCase()
      .split('')
      .map((ch) => {
        const idx = cipherAlpha.indexOf(ch);
        return idx >= 0 ? String.fromCharCode(65 + idx) : ch;
      })
      .join('');
  };

  return (
    <div className="mx-auto max-w-5xl">
      <MissionStageHeader
        mission={mission}
        session={session}
        activeStage={2}
        onNavigate={onNavigate}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Ciphertext & Progressive Hints */}
        <section className="space-y-5 rounded-xl border border-slate-800/90 bg-[#0B111A] p-6 lg:col-span-6">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-lg font-semibold text-slate-100">
              Intercepted Payload
            </h2>
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-800 bg-[#101824] px-3 py-1 text-xs text-slate-300 hover:border-slate-700 hover:text-white whitespace-nowrap"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy Payload</span>
                </>
              )}
            </button>
          </div>

          <pre className="overflow-x-auto whitespace-pre-wrap break-words rounded-lg border border-slate-800 bg-[#060A10] p-4 font-mono text-sm leading-relaxed text-cyan-200">
            {interceptedCiphertext}
          </pre>

          <div className="rounded-lg border border-slate-800/80 bg-[#080D14] p-3.5 text-xs text-slate-300">
            <span className="font-medium text-slate-400">Intercept Note: </span>
            {contextNote}
          </div>

          {/* Progressive Hints */}
          <div className="border-t border-slate-800/80 pt-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-sm font-semibold text-slate-100">
                  Intelligence Hints ({session.hintsUnlocked.length}/{totalHints})
                </h3>
                <p className="mt-0.5 text-xs text-slate-400">
                  Each unlocked hint applies a -50 pts scoring penalty.
                </p>
              </div>
              <button
                type="button"
                disabled={
                  session.stage2Solved ||
                  session.status === 'failed' ||
                  requestingHint ||
                  session.hintsUnlocked.length >= totalHints
                }
                onClick={() => void handleHint()}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3.5 py-1.5 text-xs font-medium text-amber-200 transition-colors hover:bg-amber-500/20 disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0"
              >
                <HelpCircle className="h-3.5 w-3.5" />
                <span>
                  {session.hintsUnlocked.length >= totalHints
                    ? 'All Hints Unlocked'
                    : requestingHint
                      ? 'Unlocking...'
                      : 'Request Hint'}
                </span>
              </button>
            </div>

            {session.hintsUnlocked.length > 0 && (
              <div className="mt-3 space-y-2">
                {session.hintsUnlocked.map((hint, i) => (
                  <div
                    key={i}
                    className="rounded-lg border border-amber-500/25 bg-[#12100A] px-3.5 py-2.5 text-xs text-amber-100"
                  >
                    <span className="font-mono text-amber-400">
                      Hint 0{i + 1}:{' '}
                    </span>
                    {hint}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Interactive Cryptographic Field Workbench */}
          <div className="border-t border-slate-800/80 pt-5">
            <button
              type="button"
              onClick={() => setShowWorkbench((v) => !v)}
              className="flex min-h-[40px] w-full items-center justify-between rounded-lg border border-slate-800 bg-[#101824] px-3.5 py-2 text-xs font-medium text-slate-200 hover:border-slate-700"
            >
              <span className="flex items-center gap-2">
                <Wrench className="h-3.5 w-3.5 text-cyan-400" />
                <span>Cryptographic Field Workbench</span>
              </span>
              <span className="text-slate-400">
                {showWorkbench ? 'Hide Tools' : 'Open Tools'}
              </span>
            </button>

            {showWorkbench && (
              <div className="mt-3 space-y-3 rounded-lg border border-slate-800 bg-[#070B12] p-4 text-xs">
                {selectedMethod === 'Caesar' && (
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-300">
                        Caesar Backward Shift Tester: -{caesarShift}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setCaesarShift((s) => (s - 1 + 26) % 26)
                          }
                          className="rounded border border-slate-700 px-2 py-0.5 text-slate-200 hover:bg-slate-800"
                        >
                          -1
                        </button>
                        <button
                          type="button"
                          onClick={() => setCaesarShift((s) => (s + 1) % 26)}
                          className="rounded border border-slate-700 px-2 py-0.5 text-slate-200 hover:bg-slate-800"
                        >
                          +1
                        </button>
                      </div>
                    </div>
                    <div className="mt-2 rounded border border-slate-800 bg-[#060A10] p-2.5 font-mono text-emerald-300">
                      {applyCaesarPreview(interceptedCiphertext, caesarShift)}
                    </div>
                  </div>
                )}

                {selectedMethod === 'Atbash' && (
                  <div>
                    <div className="text-slate-300">
                      Atbash Mirror Reflection (A↔Z, B↔Y)
                    </div>
                    <div className="mt-2 rounded border border-slate-800 bg-[#060A10] p-2.5 font-mono text-emerald-300">
                      {applyAtbashPreview(interceptedCiphertext)}
                    </div>
                  </div>
                )}

                {selectedMethod === 'Binary' && (
                  <div>
                    <div className="text-slate-300">
                      8-Bit ASCII Octet Decoder
                    </div>
                    <div className="mt-2 rounded border border-slate-800 bg-[#060A10] p-2.5 font-mono text-emerald-300">
                      {applyBinaryPreview(interceptedCiphertext)}
                    </div>
                  </div>
                )}

                {selectedMethod === 'Morse' && (
                  <div>
                    <div className="mb-2 text-slate-300">
                      International Morse Reference Chart
                    </div>
                    <div className="grid grid-cols-4 gap-1.5 font-mono text-[11px] sm:grid-cols-6">
                      {MORSE_REF.map(([letter, code]) => (
                        <div
                          key={letter}
                          className="flex items-center justify-between rounded border border-slate-800/80 bg-[#0B111A] px-2 py-1"
                        >
                          <span className="text-slate-200">{letter}</span>
                          <span className="text-cyan-300">{code}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {selectedMethod === 'Substitution' && (
                  <div>
                    <label
                      htmlFor="sub-keyword-input"
                      className="block text-slate-300"
                    >
                      Keyed Alphabet Tester (Enter Keyword)
                    </label>
                    <input
                      id="sub-keyword-input"
                      type="text"
                      value={subKeyword}
                      onChange={(e) => setSubKeyword(e.target.value)}
                      placeholder="e.g. GHOST"
                      className="mt-1.5 w-full rounded border border-slate-700 bg-[#060A10] px-3 py-1.5 font-mono text-xs text-slate-100 uppercase focus:border-cyan-400 focus:outline-none"
                    />
                    <div className="mt-2 rounded border border-slate-800 bg-[#060A10] p-2.5 font-mono text-emerald-300">
                      {computeSubstitutionPreview(
                        interceptedCiphertext,
                        subKeyword
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Right: Cipher Method Selection + Decoded Answer Form */}
        <section className="flex flex-col justify-between rounded-xl border border-slate-800/90 bg-[#0B111A] p-6 lg:col-span-6">
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-100">
                Stage 2: Cipher Analysis
              </h2>
              <p className="mt-1.5 text-sm text-slate-300">{prompt}</p>
            </div>

            <div>
              <div className="text-xs font-medium text-slate-300">
                1. Identify Encryption Method
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {availableMethods.map((method) => {
                  const active = selectedMethod === method;
                  return (
                    <button
                      key={method}
                      type="button"
                      disabled={
                        session.stage2Solved ||
                        session.status === 'failed' ||
                        submitting
                      }
                      onClick={() => {
                        soundFx.playClick();
                        setSelectedMethod(method);
                      }}
                      className={`min-h-[40px] rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'border-cyan-400 bg-cyan-400/15 text-cyan-200'
                          : 'border-slate-800 bg-[#101824] text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      {method}
                    </button>
                  );
                })}
              </div>
              {session.stage2MethodSolved && !session.stage2Solved && (
                <p className="mt-2 text-xs text-emerald-300">
                  Encryption method verified. Refine your decoded message below.
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="decoded-plaintext-input"
                className="block text-xs font-medium text-slate-300"
              >
                2. Submit Decoded Plaintext
              </label>
              <input
                id="decoded-plaintext-input"
                type="text"
                disabled={
                  session.stage2Solved ||
                  session.status === 'failed' ||
                  submitting
                }
                value={decodedInput}
                onChange={(e) => setDecodedInput(e.target.value)}
                placeholder="Type the decoded message..."
                className="mt-2 w-full rounded-lg border border-slate-700 bg-[#060A10] px-4 py-3 font-mono text-sm text-slate-100 uppercase placeholder:normal-case placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none disabled:opacity-60"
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
                onClick={() => onNavigate('stage1')}
                className="min-h-[42px] rounded-lg border border-slate-800 bg-[#101824] px-4 py-2 text-xs font-medium text-slate-300 hover:border-slate-700 hover:text-white whitespace-nowrap"
              >
                Review Stage 1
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
              ) : session.stage2Solved ? (
                <button
                  type="button"
                  onClick={() => onNavigate('stage3')}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-emerald-400 px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-emerald-300 whitespace-nowrap"
                >
                  <span>Proceed to Stage 3: Final Extraction</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!decodedInput.trim() || submitting}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-cyan-400 px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors hover:bg-cyan-300 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap"
                >
                  <span>{submitting ? 'Decrypting...' : 'Verify Decryption'}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
