import type {
  AgentRank,
  MissionSessionState,
  ScoreBreakdown,
} from '../../src/shared/types.js';
import type { ServerMission } from '../data/missions.js';

interface RankThreshold {
  rank: AgentRank;
  minXp: number;
}

export const RANK_LADDER: RankThreshold[] = [
  { rank: 'Recruit', minXp: 0 },
  { rank: 'Analyst', minXp: 300 },
  { rank: 'Cryptographer', minXp: 800 },
  { rank: 'Intelligence Officer', minXp: 1600 },
  { rank: 'Master Operative', minXp: 3000 },
  { rank: 'Ghost Protocol', minXp: 5000 },
];

export function computeRankInfo(xp: number): {
  rank: AgentRank;
  nextRank: AgentRank | null;
  xpForCurrentRank: number;
  xpForNextRank: number | null;
} {
  let currentIndex = 0;
  for (let i = 0; i < RANK_LADDER.length; i++) {
    if (xp >= RANK_LADDER[i].minXp) {
      currentIndex = i;
    }
  }
  const current = RANK_LADDER[currentIndex];
  const next =
    currentIndex + 1 < RANK_LADDER.length ? RANK_LADDER[currentIndex + 1] : null;
  return {
    rank: current.rank,
    nextRank: next ? next.rank : null,
    xpForCurrentRank: current.minXp,
    xpForNextRank: next ? next.minXp : null,
  };
}

export function calculateMissionScore(
  mission: ServerMission,
  session: MissionSessionState,
  nowMs: number,
  streakAfterCompletion: number
): ScoreBreakdown {
  const startedAt = session.startedAt ?? nowMs;
  const elapsedSeconds = Math.max(1, Math.round((nowMs - startedAt) / 1000));
  const hintsUsed = session.hintsUnlocked.length;
  const wrongAttempts = session.wrongAttempts;

  const baseScore = mission.baseScore;
  const accuracyRatio = Math.max(0, 1 - wrongAttempts * 0.18);
  const accuracyScore = Math.round(300 * accuracyRatio);
  const accuracyPercent = Math.max(
    10,
    Math.min(100, Math.round((3 / (3 + wrongAttempts)) * 100))
  );

  // Time bonus scales up to 250 pts for completing under 10 minutes
  const timeFactor = Math.max(0, 1 - elapsedSeconds / 600);
  const timeBonus = Math.round(250 * timeFactor);

  const hintPenalty = hintsUsed * 50;
  const attemptPenalty = wrongAttempts * 35;

  const totalScore = Math.max(
    100,
    baseScore + accuracyScore + timeBonus - hintPenalty - attemptPenalty
  );

  const streakBonus = Math.min(100, Math.max(0, (streakAfterCompletion - 1) * 15));
  const xpEarned = mission.xpReward + Math.round(totalScore * 0.25) + streakBonus;

  return {
    baseScore,
    accuracyScore,
    timeBonus,
    hintPenalty,
    attemptPenalty,
    totalScore,
    xpEarned,
    elapsedSeconds,
    hintsUsed,
    wrongAttempts,
    accuracyPercent,
  };
}

export function computeUpdatedStreak(
  lastCompletedUtcDate: string | null,
  currentStreak: number,
  todayUtcDate: string
): number {
  if (!lastCompletedUtcDate) return 1;
  if (lastCompletedUtcDate === todayUtcDate) return Math.max(1, currentStreak);

  const [y1, m1, d1] = lastCompletedUtcDate.split('-').map(Number);
  const [y2, m2, d2] = todayUtcDate.split('-').map(Number);
  const prevMs = Date.UTC(y1, m1 - 1, d1);
  const currMs = Date.UTC(y2, m2 - 1, d2);
  const diffDays = Math.round((currMs - prevMs) / 86400000);

  if (diffDays === 1) {
    return currentStreak + 1;
  }
  return 1;
}
