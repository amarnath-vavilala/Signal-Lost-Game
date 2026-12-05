import { Award, Check, Shield } from 'lucide-react';
import { useState } from 'react';
import type { AgentRank, AppScreen, PlayerProfile } from '../shared/types';

interface AgentProfileScreenProps {
  profile: PlayerProfile;
  onUpdateCallsign: (callsign: string) => Promise<{ ok: boolean; message: string }>;
  onNavigate: (screen: AppScreen) => void;
}

const RANKS: { name: AgentRank; xp: number }[] = [
  { name: 'Recruit', xp: 0 },
  { name: 'Analyst', xp: 300 },
  { name: 'Cryptographer', xp: 800 },
  { name: 'Intelligence Officer', xp: 1600 },
  { name: 'Master Operative', xp: 3000 },
  { name: 'Ghost Protocol', xp: 5000 },
];

export function AgentProfileScreen({
  profile,
  onUpdateCallsign,
  onNavigate,
}: AgentProfileScreenProps) {
  const [callsignInput, setCallsignInput] = useState(profile.callsign);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [emblemFailed, setEmblemFailed] = useState(false);

  const handleSaveCallsign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving || callsignInput.trim() === profile.callsign) return;
    setSaving(true);
    setStatusMsg(null);
    const res = await onUpdateCallsign(callsignInput);
    setStatusMsg({ ok: res.ok, text: res.message });
    setSaving(false);
  };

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
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-50 sm:text-3xl">
            Agent Profile
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Operative dossier, progression ladder, and verified mission log.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('achievements')}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-700 bg-[#101824] px-4 py-2 text-xs font-medium text-slate-200 hover:border-slate-600 hover:text-white whitespace-nowrap"
        >
          <Award className="h-4 w-4 text-emerald-400" />
          <span>View Achievements ({profile.achievements.length}/8)</span>
        </button>
      </div>

      {/* Top Identity & Callsign Card */}
      <section className="grid grid-cols-1 gap-6 rounded-xl border border-slate-800/90 bg-[#0B111A] p-6 md:grid-cols-12">
        <div className="flex items-center gap-5 md:col-span-7">
          <div className="h-20 w-20 overflow-hidden rounded-xl border border-slate-700 bg-[#070B12] shrink-0">
            {!emblemFailed ? (
              <img
                src="/src/assets/images/agent_insignia_emblem_1796386845271.jpg"
                alt="Operative Agency Emblem"
                referrerPolicy="no-referrer"
                onError={() => setEmblemFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <Shield className="h-8 w-8 text-cyan-400" />
              </div>
            )}
          </div>

          <div className="min-w-0">
            <div className="text-xs text-cyan-300">{profile.rank}</div>
            <h2 className="mt-0.5 truncate font-display text-xl font-bold text-slate-50">
              {profile.callsign}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span>
                {profile.identitySource === 'reddit-devvit'
                  ? `Reddit Account: u/${profile.redditHandle}`
                  : 'Server Operative Session'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {profile.xp.toLocaleString()} XP
              </span>
            </div>
          </div>
        </div>

        {/* Callsign Editor */}
        <form
          onSubmit={(e) => void handleSaveCallsign(e)}
          className="flex flex-col justify-center md:col-span-5"
        >
          <label
            htmlFor="agent-callsign-input"
            className="text-xs font-medium text-slate-300"
          >
            Update Operative Callsign
          </label>
          <div className="mt-2 flex gap-2">
            <input
              id="agent-callsign-input"
              type="text"
              maxLength={20}
              value={callsignInput}
              onChange={(e) => setCallsignInput(e.target.value)}
              className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-[#060A10] px-3 py-2 font-mono text-xs text-slate-100 focus:border-cyan-400 focus:outline-none"
            />
            <button
              type="submit"
              disabled={saving || callsignInput.trim() === profile.callsign}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-cyan-400 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-300 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Check className="h-3.5 w-3.5" />
              <span>{saving ? 'Saving' : 'Save'}</span>
            </button>
          </div>
          {statusMsg && (
            <p
              className={`mt-1.5 text-[11px] ${
                statusMsg.ok ? 'text-emerald-300' : 'text-rose-300'
              }`}
            >
              {statusMsg.text}
            </p>
          )}
        </form>
      </section>

      {/* Statistics Strip */}
      <section className="grid grid-cols-2 divide-y divide-slate-800/80 rounded-xl border border-slate-800/90 bg-[#0B111A] sm:grid-cols-3 lg:grid-cols-6 lg:divide-x lg:divide-y-0">
        {[
          { label: 'Total Score', value: profile.totalScore.toLocaleString() },
          { label: 'Best Score', value: profile.bestScore.toLocaleString() },
          { label: 'Missions Cleared', value: String(profile.missionsCompleted) },
          { label: 'Avg Accuracy', value: `${profile.averageAccuracy}%` },
          {
            label: 'Fastest Decode',
            value:
              profile.fastestDecodeSeconds !== null
                ? `${profile.fastestDecodeSeconds}s`
                : '--',
          },
          {
            label: 'Streak / Best',
            value: `${profile.currentStreak}d / ${profile.bestStreak}d`,
          },
        ].map((stat) => (
          <div key={stat.label} className="p-4">
            <div className="text-[11px] text-slate-400">{stat.label}</div>
            <div className="mt-1 font-mono text-base font-semibold text-slate-100 tabular-nums">
              {stat.value}
            </div>
          </div>
        ))}
      </section>

      {/* Rank Ladder */}
      <section className="rounded-xl border border-slate-800/90 bg-[#0B111A] p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-semibold text-slate-100">
            Clearance Rank Ladder
          </h2>
          <span className="font-mono text-xs text-cyan-300 tabular-nums">
            {rankProgressPct}% toward next rank
          </span>
        </div>

        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full bg-cyan-400 transition-all duration-300"
            style={{ width: `${rankProgressPct}%` }}
          />
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {RANKS.map((r) => {
            const reached = profile.xp >= r.xp;
            const current = profile.rank === r.name;
            return (
              <div
                key={r.name}
                className={`rounded-lg border p-3 ${
                  current
                    ? 'border-cyan-400/60 bg-cyan-400/10'
                    : reached
                      ? 'border-emerald-500/30 bg-emerald-500/5'
                      : 'border-slate-800 bg-[#080D14] opacity-70'
                }`}
              >
                <div className="text-xs font-semibold text-slate-100">
                  {r.name}
                </div>
                <div className="mt-1 font-mono text-[11px] text-slate-400 tabular-nums">
                  {r.xp.toLocaleString()} XP
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Mission History */}
      <section className="overflow-hidden rounded-xl border border-slate-800/90 bg-[#0B111A]">
        <div className="border-b border-slate-800 px-6 py-4">
          <h2 className="font-display text-lg font-semibold text-slate-100">
            Completed Mission History
          </h2>
        </div>

        {profile.history.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">
            No completed missions recorded yet. Clear today’s daily mission to build your dossier.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-[#080D14] text-slate-400">
                  <th className="px-4 py-3 font-medium">UTC Date</th>
                  <th className="px-4 py-3 font-medium">Mission</th>
                  <th className="px-4 py-3 font-medium">Difficulty</th>
                  <th className="px-4 py-3 text-right font-medium">Score</th>
                  <th className="px-4 py-3 text-right font-medium">XP</th>
                  <th className="px-4 py-3 text-right font-medium">Accuracy</th>
                  <th className="px-4 py-3 text-right font-medium">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {profile.history.map((item) => (
                  <tr key={`${item.missionId}-${item.utcDate}`}>
                    <td className="px-4 py-3 font-mono text-slate-400 tabular-nums">
                      {item.utcDate}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-100">
                      {item.missionTitle}
                    </td>
                    <td className="px-4 py-3 text-slate-400">
                      {item.difficulty}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold text-cyan-300 tabular-nums">
                      {item.score}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-emerald-300 tabular-nums">
                      +{item.xpEarned}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      {item.accuracyPercent}%
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      {item.elapsedSeconds}s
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
