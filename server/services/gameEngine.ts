import crypto from 'crypto';
import {
  ACHIEVEMENTS,
  evaluateNewAchievements,
} from '../data/achievements.js';
import { normalizeAnswer } from '../data/ciphers.js';
import {
  getDailyMission,
  getUtcDateString,
  getUtcWeekKey,
  toPublicMission,
} from '../data/missions.js';
import type { StorageAdapter } from '../storage/StorageAdapter.js';
import type {
  AchievementDefinition,
  CipherMethod,
  HintResponse,
  LeaderboardEntry,
  LeaderboardPeriod,
  LeaderboardResponse,
  MissionSessionState,
  PlayerProfile,
  PublicMission,
  StageValidationResponse,
} from '../../src/shared/types.js';
import {
  calculateMissionScore,
  computeRankInfo,
  computeUpdatedStreak,
} from './scoring.js';

const MAX_INTEGRITY = 5;

export class GameEngine {
  private readonly playerLocks = new Map<string, Promise<unknown>>();

  constructor(private readonly storage: StorageAdapter) {}

  private withPlayerLock<T>(playerId: string, fn: () => Promise<T>): Promise<T> {
    const prev = this.playerLocks.get(playerId) ?? Promise.resolve();
    const next = prev.then(fn, fn);
    const cleanup = next.then(
      () => undefined,
      () => undefined
    );
    this.playerLocks.set(playerId, cleanup);
    void cleanup.then(() => {
      if (this.playerLocks.get(playerId) === cleanup) {
        this.playerLocks.delete(playerId);
      }
    });
    return next;
  }

  async getOrCreatePlayer(
    playerId: string,
    redditHandle: string | null = null,
    identitySource: 'guest-session' | 'reddit-devvit' = 'guest-session'
  ): Promise<PlayerProfile> {
    const existing = await this.storage.getPlayer(playerId);
    if (existing) {
      if (redditHandle && existing.redditHandle !== redditHandle) {
        const updated: PlayerProfile = {
          ...existing,
          redditHandle,
          callsign: redditHandle,
          identitySource,
        };
        await this.storage.savePlayer(updated);
        await this.storage.updateCallsignInLeaderboards(
  playerId,
  redditHandle,
  redditHandle
);
        return updated;
      }
      return existing;
    }

    const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
    const callsign = redditHandle ?? `Agent-${suffix}`;
    const rankInfo = computeRankInfo(0);

    const profile: PlayerProfile = {
      playerId,
      callsign,
      redditHandle,
      identitySource,
      xp: 0,
      rank: rankInfo.rank,
      nextRank: rankInfo.nextRank,
      xpForCurrentRank: rankInfo.xpForCurrentRank,
      xpForNextRank: rankInfo.xpForNextRank,
      currentStreak: 0,
      bestStreak: 0,
      missionsCompleted: 0,
      missionsAttempted: 0,
      totalScore: 0,
      bestScore: 0,
      averageAccuracy: 0,
      fastestDecodeSeconds: null,
      lastCompletedUtcDate: null,
      achievements: [],
      history: [],
      createdAt: new Date().toISOString(),
    };

    await this.storage.savePlayer(profile);
    return profile;
  }

  async updateCallsign(
    playerId: string,
    rawCallsign: string
  ): Promise<{ ok: boolean; message: string; profile?: PlayerProfile }> {
    const cleaned = rawCallsign.trim();
    if (!/^[a-zA-Z0-9_-]{3,20}$/.test(cleaned)) {
      return {
        ok: false,
        message:
          'Callsign must be 3 to 20 characters using letters, numbers, underscores, or hyphens.',
      };
    }

    const existingOwner = await this.storage.findPlayerByCallsign(cleaned);
    if (existingOwner && existingOwner.playerId !== playerId) {
      return {
        ok: false,
        message: 'That callsign is already assigned to another operative.',
      };
    }

    const profile = await this.getOrCreatePlayer(playerId);
    const updated: PlayerProfile = {
      ...profile,
      callsign: cleaned,
    };
    await this.storage.savePlayer(updated);
    await this.storage.updateCallsignInLeaderboards(playerId, cleaned);

    return { ok: true, message: 'Callsign updated.', profile: updated };
  }

  async getTodayMissionPayload(playerId: string): Promise<{
    mission: PublicMission;
    session: MissionSessionState;
  }> {
    const utcDate = getUtcDateString();
    const mission = getDailyMission(utcDate);
    let session = await this.storage.getMissionSession(playerId, utcDate);

    if (!session || session.missionId !== mission.id) {
      session = this.createFreshSession(mission.id, utcDate);
      await this.storage.saveMissionSession(playerId, session);
    }

    return {
      mission: toPublicMission(mission, utcDate),
      session,
    };
  }

  private createFreshSession(
    missionId: string,
    utcDate: string
  ): MissionSessionState {
    return {
      missionId,
      utcDate,
      status: 'not_started',
      currentStage: 1,
      startedAt: null,
      completedAt: null,
      integrityRemaining: MAX_INTEGRITY,
      maxIntegrity: MAX_INTEGRITY,
      wrongAttempts: 0,
      stage1Solved: false,
      stage1WrongAttempts: 0,
      stage2MethodSolved: false,
      stage2Solved: false,
      stage2WrongAttempts: 0,
      stage2DecodedPreview: null,
      hintsUnlocked: [],
      stage3Solved: false,
      stage3WrongAttempts: 0,
      finalBreakdown: null,
      failureReason: null,
    };
  }

  async startMission(playerId: string): Promise<MissionSessionState> {
    return this.withPlayerLock(playerId, () => this.startMissionUnsafe(playerId));
  }

  private async startMissionUnsafe(playerId: string): Promise<MissionSessionState> {
    const utcDate = getUtcDateString();
    const mission = getDailyMission(utcDate);
    let session = await this.storage.getMissionSession(playerId, utcDate);

    if (!session || session.missionId !== mission.id) {
      session = this.createFreshSession(mission.id, utcDate);
    }

    if (session.status === 'not_started') {
      session = {
        ...session,
        status: 'in_progress',
        startedAt: Date.now(),
      };
      await this.storage.saveMissionSession(playerId, session);
    }

    return session;
  }

  async retryMission(playerId: string): Promise<{
    allowed: boolean;
    message: string;
    session: MissionSessionState;
  }> {
    return this.withPlayerLock(playerId, async () => {
      const utcDate = getUtcDateString();
      const mission = getDailyMission(utcDate);
      const alreadyCompleted = await this.storage.hasCompletedMission(
        playerId,
        mission.id,
        utcDate
      );
      const existing = await this.storage.getMissionSession(playerId, utcDate);

      if (alreadyCompleted || existing?.status === 'completed') {
        return {
          allowed: false,
          message: 'Today’s mission has already been completed and scored.',
          session:
            existing ?? this.createFreshSession(mission.id, utcDate),
        };
      }

      const fresh: MissionSessionState = {
        ...this.createFreshSession(mission.id, utcDate),
        status: 'in_progress',
        startedAt: Date.now(),
      };
      await this.storage.saveMissionSession(playerId, fresh);
      return {
        allowed: true,
        message: 'Signal intercept re-initialized. Integrity restored.',
        session: fresh,
      };
    });
  }

  async submitStage1(
    playerId: string,
    optionId: string
  ): Promise<StageValidationResponse> {
    return this.withPlayerLock(playerId, async () => {
      const utcDate = getUtcDateString();
      const mission = getDailyMission(utcDate);
      let session = await this.startMissionUnsafe(playerId);

    if (session.status === 'completed') {
      return {
        correct: true,
        message: 'Mission already completed for today.',
        session,
      };
    }
    if (session.status === 'failed') {
      return {
        correct: false,
        message: session.failureReason ?? 'Mission link lost. Retry intercept.',
        session,
      };
    }
    if (session.stage1Solved) {
      return {
        correct: true,
        message: 'Stage 1 already verified.',
        session,
      };
    }

    if (optionId === mission.stage1.correctOptionId) {
      session = {
        ...session,
        stage1Solved: true,
        currentStage: 2,
      };
      await this.storage.saveMissionSession(playerId, session);
      return {
        correct: true,
        message: `Signal confirmed: ${mission.stage1.explanation}`,
        session,
      };
    }

    const nextIntegrity = Math.max(0, session.integrityRemaining - 1);
    const failed = nextIntegrity === 0;
    session = {
      ...session,
      wrongAttempts: session.wrongAttempts + 1,
      stage1WrongAttempts: session.stage1WrongAttempts + 1,
      integrityRemaining: nextIntegrity,
      status: failed ? 'failed' : 'in_progress',
      completedAt: failed ? Date.now() : null,
      failureReason: failed
        ? 'Signal integrity dropped to zero during Stage 1 pattern detection.'
        : null,
    };
    await this.storage.saveMissionSession(playerId, session);

    let profile: PlayerProfile | undefined;
    if (failed) {
      profile = await this.recordAttemptFailure(playerId);
    }

      return {
        correct: false,
        message: failed
          ? 'Integrity depleted. Transmission lost before Stage 1 lock.'
          : 'Pattern mismatch. Re-check the waveform intervals and carrier telemetry.',
        session,
        profile,
      };
    });
  }

  async unlockStage2Hint(playerId: string): Promise<HintResponse> {
    return this.withPlayerLock(playerId, async () => {
      const utcDate = getUtcDateString();
      const mission = getDailyMission(utcDate);
      let session = await this.startMissionUnsafe(playerId);

    const nextIndex = session.hintsUnlocked.length;
    if (
      session.status === 'in_progress' &&
      nextIndex < mission.stage2.hints.length
    ) {
      const hintText = mission.stage2.hints[nextIndex];
      session = {
        ...session,
        hintsUnlocked: [...session.hintsUnlocked, hintText],
      };
      await this.storage.saveMissionSession(playerId, session);
      return {
        hint: hintText,
        hintIndex: nextIndex + 1,
        totalHints: mission.stage2.hints.length,
        session,
      };
    }

    const lastHint =
      session.hintsUnlocked[session.hintsUnlocked.length - 1] ??
      'All intelligence hints have been unlocked.';
      return {
        hint: lastHint,
        hintIndex: session.hintsUnlocked.length,
        totalHints: mission.stage2.hints.length,
        session,
      };
    });
  }

  async submitStage2(
    playerId: string,
    method: CipherMethod,
    decodedText: string
  ): Promise<StageValidationResponse> {
    return this.withPlayerLock(playerId, async () => {
      const utcDate = getUtcDateString();
      const mission = getDailyMission(utcDate);
      let session = await this.startMissionUnsafe(playerId);

    if (session.status === 'completed') {
      return {
        correct: true,
        message: 'Mission already completed for today.',
        session,
      };
    }
    if (session.status === 'failed') {
      return {
        correct: false,
        message: session.failureReason ?? 'Mission link lost. Retry intercept.',
        session,
      };
    }
    if (!session.stage1Solved) {
      return {
        correct: false,
        message: 'Complete Stage 1 Signal Detection before Cipher Analysis.',
        session,
      };
    }
    if (session.stage2Solved) {
      return {
        correct: true,
        message: 'Stage 2 already decrypted.',
        session,
      };
    }

    const methodCorrect = method === mission.stage2.method;
    const textCorrect =
      normalizeAnswer(decodedText) === normalizeAnswer(mission.stage2.plaintext);

    if (methodCorrect && textCorrect) {
      session = {
        ...session,
        stage2MethodSolved: true,
        stage2Solved: true,
        stage2DecodedPreview: mission.stage2.plaintext,
        currentStage: 3,
      };
      await this.storage.saveMissionSession(playerId, session);
      return {
        correct: true,
        message: `Cipher decrypted via ${mission.stage2.method}. Advancing to Final Extraction.`,
        session,
      };
    }

    const nextIntegrity = Math.max(0, session.integrityRemaining - 1);
    const failed = nextIntegrity === 0;

    session = {
      ...session,
      stage2MethodSolved: session.stage2MethodSolved || methodCorrect,
      wrongAttempts: session.wrongAttempts + 1,
      stage2WrongAttempts: session.stage2WrongAttempts + 1,
      integrityRemaining: nextIntegrity,
      status: failed ? 'failed' : 'in_progress',
      completedAt: failed ? Date.now() : null,
      failureReason: failed
        ? 'Signal integrity exhausted during Stage 2 cryptographic decryption.'
        : null,
    };
    await this.storage.saveMissionSession(playerId, session);

    let profile: PlayerProfile | undefined;
    if (failed) {
      profile = await this.recordAttemptFailure(playerId);
    }

    let message =
      'Encryption method and decoded message do not match the intercepted payload.';
    if (failed) {
      message = 'Integrity depleted. Decryption link collapsed.';
    } else if (methodCorrect && !textCorrect) {
      message = `Encryption method (${method}) confirmed, but the decoded plaintext is inaccurate.`;
    } else if (!methodCorrect && textCorrect) {
      message =
        'Decoded phrase looks close, but the selected encryption method does not match the payload.';
    }

      return {
        correct: false,
        message,
        session,
        profile,
      };
    });
  }

  async submitStage3(
    playerId: string,
    rawAnswer: string
  ): Promise<StageValidationResponse> {
    return this.withPlayerLock(playerId, async () => {
      const utcDate = getUtcDateString();
      const weekKey = getUtcWeekKey();
      const mission = getDailyMission(utcDate);
      let session = await this.startMissionUnsafe(playerId);

    if (session.status === 'completed' && session.finalBreakdown) {
      const profile = await this.getOrCreatePlayer(playerId);
      return {
        correct: true,
        message: 'Mission already completed. Duplicate rewards are disabled.',
        session,
        profile,
        breakdown: {
          ...session.finalBreakdown,
          duplicateRewardBlocked: true,
        },
      };
    }

    if (session.status === 'failed') {
      return {
        correct: false,
        message: session.failureReason ?? 'Mission link lost. Retry intercept.',
        session,
      };
    }

    if (!session.stage2Solved) {
      return {
        correct: false,
        message: 'Complete Stage 2 Cipher Analysis before Final Extraction.',
        session,
      };
    }

    const normalizedInput = normalizeAnswer(rawAnswer);
    const isMatch = mission.stage3.acceptedAnswers.some(
      (ans) => normalizeAnswer(ans) === normalizedInput
    );

    if (!isMatch) {
      const nextIntegrity = Math.max(0, session.integrityRemaining - 1);
      const failed = nextIntegrity === 0;
      session = {
        ...session,
        wrongAttempts: session.wrongAttempts + 1,
        stage3WrongAttempts: session.stage3WrongAttempts + 1,
        integrityRemaining: nextIntegrity,
        status: failed ? 'failed' : 'in_progress',
        completedAt: failed ? Date.now() : null,
        failureReason: failed
          ? 'Signal integrity exhausted during Stage 3 final extraction.'
          : null,
      };
      await this.storage.saveMissionSession(playerId, session);

      let profile: PlayerProfile | undefined;
      if (failed) {
        profile = await this.recordAttemptFailure(playerId);
      }

      return {
        correct: false,
        message: failed
          ? 'Integrity depleted. Extraction window closed.'
          : 'Extraction code rejected. Review your Stage 2 plaintext and extraction directive.',
        session,
        profile,
      };
    }

    // Check duplicate reward prevention
    const alreadyRewarded = await this.storage.hasCompletedMission(
      playerId,
      mission.id,
      utcDate
    );

    const nowMs = Date.now();
    let profile = await this.getOrCreatePlayer(playerId);

    if (alreadyRewarded) {
      const fallbackBreakdown =
        session.finalBreakdown ??
        calculateMissionScore(mission, session, nowMs, profile.currentStreak);
      session = {
        ...session,
        stage3Solved: true,
        status: 'completed',
        completedAt: session.completedAt ?? nowMs,
        finalBreakdown: {
          ...fallbackBreakdown,
          duplicateRewardBlocked: true,
        },
      };
      await this.storage.saveMissionSession(playerId, session);
      return {
        correct: true,
        message: 'Mission verified (previously rewarded for today).',
        session,
        profile,
        breakdown: session.finalBreakdown ?? undefined,
      };
    }

    const nextStreak = computeUpdatedStreak(
      profile.lastCompletedUtcDate,
      profile.currentStreak,
      utcDate
    );
    const breakdown = calculateMissionScore(
      mission,
      session,
      nowMs,
      nextStreak
    );

    const prevCount = profile.missionsCompleted;
    const nextCount = prevCount + 1;
    const nextAvgAccuracy = Math.round(
      (profile.averageAccuracy * prevCount + breakdown.accuracyPercent) /
        nextCount
    );
    const nextFastest =
      profile.fastestDecodeSeconds === null
        ? breakdown.elapsedSeconds
        : Math.min(profile.fastestDecodeSeconds, breakdown.elapsedSeconds);

    const preAchievementXp = profile.xp + breakdown.xpEarned;
    const tempProfile: PlayerProfile = {
      ...profile,
      xp: preAchievementXp,
      currentStreak: nextStreak,
      bestStreak: Math.max(profile.bestStreak, nextStreak),
      missionsCompleted: nextCount,
      missionsAttempted: profile.missionsAttempted + 1,
      totalScore: profile.totalScore + breakdown.totalScore,
      bestScore: Math.max(profile.bestScore, breakdown.totalScore),
      averageAccuracy: nextAvgAccuracy,
      fastestDecodeSeconds: nextFastest,
      lastCompletedUtcDate: utcDate,
      history: [
        {
          missionId: mission.id,
          missionTitle: mission.title,
          utcDate,
          difficulty: mission.difficulty,
          score: breakdown.totalScore,
          xpEarned: breakdown.xpEarned,
          elapsedSeconds: breakdown.elapsedSeconds,
          accuracyPercent: breakdown.accuracyPercent,
          hintsUsed: breakdown.hintsUsed,
          completedAt: new Date(nowMs).toISOString(),
        },
        ...profile.history,
      ].slice(0, 50),
    };

    const newlyUnlocked: AchievementDefinition[] = evaluateNewAchievements(
      tempProfile,
      session,
      breakdown,
      mission.difficulty
    );

    const achievementXp = newlyUnlocked.reduce((sum, a) => sum + a.xpBonus, 0);
    const finalXp = preAchievementXp + achievementXp;
    const rankInfo = computeRankInfo(finalXp);
    const nowIso = new Date(nowMs).toISOString();

    profile = {
      ...tempProfile,
      xp: finalXp,
      rank: rankInfo.rank,
      nextRank: rankInfo.nextRank,
      xpForCurrentRank: rankInfo.xpForCurrentRank,
      xpForNextRank: rankInfo.xpForNextRank,
      achievements: [
        ...profile.achievements,
        ...newlyUnlocked.map((a) => ({ id: a.id, unlockedAt: nowIso })),
      ],
    };

    session = {
      ...session,
      stage3Solved: true,
      status: 'completed',
      completedAt: nowMs,
      finalBreakdown: breakdown,
    };

    await this.storage.markMissionCompleted(playerId, mission.id, utcDate);
    await this.storage.savePlayer(profile);
    await this.storage.saveMissionSession(playerId, session);

    const leaderboardEntry: LeaderboardEntry = {
      rankPosition: 0,
      playerId: profile.playerId,
      callsign: profile.callsign,
      redditHandle: profile.redditHandle,
      agentRank: profile.rank,
      score: breakdown.totalScore,
      xp: profile.xp,
      elapsedSeconds: breakdown.elapsedSeconds,
      accuracyPercent: breakdown.accuracyPercent,
      missionsCount: 1,
      streak: profile.currentStreak,
      recordedAt: nowIso,
    };

    await this.storage.recordLeaderboardCompletion(
      leaderboardEntry,
      utcDate,
      weekKey
    );

      return {
        correct: true,
        message: `Extraction verified: ${mission.stage3.explanation}`,
        session,
        profile,
        newlyUnlockedAchievements: newlyUnlocked,
        breakdown,
      };
    });
  }

  private async recordAttemptFailure(playerId: string): Promise<PlayerProfile> {
    const profile = await this.getOrCreatePlayer(playerId);
    const updated: PlayerProfile = {
      ...profile,
      missionsAttempted: profile.missionsAttempted + 1,
    };
    await this.storage.savePlayer(updated);
    return updated;
  }

  async getLeaderboard(
    period: LeaderboardPeriod,
    currentPlayerId: string
  ): Promise<LeaderboardResponse> {
    const utcDate = getUtcDateString();
    const weekKey = getUtcWeekKey();
    const rawEntries = await this.storage.getLeaderboard(
      period,
      utcDate,
      weekKey,
      50
    );

    const entries = rawEntries.map((entry) => ({
      ...entry,
      isCurrentPlayer: entry.playerId === currentPlayerId,
    }));

    const currentPlayerEntry =
      entries.find((e) => e.playerId === currentPlayerId) ?? null;

    return {
      period,
      utcDate,
      weekKey,
      totalEntries: entries.length,
      entries,
      currentPlayerEntry,
    };
  }

  getAllAchievements(): AchievementDefinition[] {
    return ACHIEVEMENTS;
  }
}
