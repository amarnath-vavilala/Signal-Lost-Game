import type {
  LeaderboardEntry,
  LeaderboardPeriod,
  MissionSessionState,
  PlayerProfile,
} from '../../src/shared/types.js';
import type { StorageAdapter } from '../storage/StorageAdapter.js';

/**
 * Official Reddit Devvit Redis structural client interface matching
 * `@devvit/web/server`'s `redis` object (get, set, zAdd, zRange).
 */
export interface DevvitRedisClient {
  get(key: string): Promise<string | undefined>;
  set(key: string, value: string): Promise<string>;
  zAdd(key: string, ...members: { member: string; score: number }[]): Promise<number>;
  zRange(
    key: string,
    start: number | string,
    stop: number | string,
    options?: { by: 'rank' | 'score' | 'lex'; reverse?: boolean }
  ): Promise<{ member: string; score: number }[]>;
}

/**
 * Drop-in Redis persistence adapter for Reddit Devvit Web server endpoints.
 * Keeps all storage keys namespaced cleanly for Devvit post/app Redis isolation.
 */
export class DevvitRedisStorageAdapter implements StorageAdapter {
  constructor(private readonly redis: DevvitRedisClient) {}

  private playerKey(playerId: string): string {
    return `sl:player:${playerId}`;
  }

  private callsignKey(callsign: string): string {
    return `sl:callsign:${callsign.toLowerCase()}`;
  }

  private sessionKey(playerId: string, utcDate: string): string {
    return `sl:session:${playerId}:${utcDate}`;
  }

  private completionKey(
    playerId: string,
    missionId: string,
    utcDate: string
  ): string {
    return `sl:completed:${playerId}:${missionId}:${utcDate}`;
  }

  private leaderboardZSetKey(
    period: LeaderboardPeriod,
    utcDate: string,
    weekKey: string
  ): string {
    if (period === 'daily') return `sl:lb:daily:${utcDate}`;
    if (period === 'weekly') return `sl:lb:weekly:${weekKey}`;
    return 'sl:lb:alltime';
  }

  private leaderboardMetaKey(
    period: LeaderboardPeriod,
    utcDate: string,
    weekKey: string,
    playerId: string
  ): string {
    if (period === 'daily') return `sl:lbmeta:daily:${utcDate}:${playerId}`;
    if (period === 'weekly') return `sl:lbmeta:weekly:${weekKey}:${playerId}`;
    return `sl:lbmeta:alltime:${playerId}`;
  }

  async getPlayer(playerId: string): Promise<PlayerProfile | null> {
    const raw = await this.redis.get(this.playerKey(playerId));
    return raw ? (JSON.parse(raw) as PlayerProfile) : null;
  }

  async savePlayer(profile: PlayerProfile): Promise<void> {
    await this.redis.set(this.playerKey(profile.playerId), JSON.stringify(profile));
    await this.redis.set(this.callsignKey(profile.callsign), profile.playerId);
  }

  async findPlayerByCallsign(callsign: string): Promise<PlayerProfile | null> {
    const playerId = await this.redis.get(this.callsignKey(callsign));
    if (!playerId) return null;
    return this.getPlayer(playerId);
  }

  async getMissionSession(
    playerId: string,
    utcDate: string
  ): Promise<MissionSessionState | null> {
    const raw = await this.redis.get(this.sessionKey(playerId, utcDate));
    return raw ? (JSON.parse(raw) as MissionSessionState) : null;
  }

  async saveMissionSession(
    playerId: string,
    session: MissionSessionState
  ): Promise<void> {
    await this.redis.set(
      this.sessionKey(playerId, session.utcDate),
      JSON.stringify(session)
    );
  }

  async hasCompletedMission(
    playerId: string,
    missionId: string,
    utcDate: string
  ): Promise<boolean> {
    const flag = await this.redis.get(
      this.completionKey(playerId, missionId, utcDate)
    );
    return flag === '1';
  }

  async markMissionCompleted(
    playerId: string,
    missionId: string,
    utcDate: string
  ): Promise<void> {
    await this.redis.set(this.completionKey(playerId, missionId, utcDate), '1');
  }

  async recordLeaderboardCompletion(
    entry: LeaderboardEntry,
    utcDate: string,
    weekKey: string
  ): Promise<void> {
    // Daily leaderboard
    const dailyKey = this.leaderboardZSetKey('daily', utcDate, weekKey);
    await this.redis.zAdd(dailyKey, {
      member: entry.playerId,
      score: entry.score,
    });
    await this.redis.set(
      this.leaderboardMetaKey('daily', utcDate, weekKey, entry.playerId),
      JSON.stringify(entry)
    );

    // Weekly cumulative leaderboard
    const weeklyMetaKey = this.leaderboardMetaKey(
      'weekly',
      utcDate,
      weekKey,
      entry.playerId
    );
    const prevWeeklyRaw = await this.redis.get(weeklyMetaKey);
    const prevWeekly = prevWeeklyRaw
      ? (JSON.parse(prevWeeklyRaw) as LeaderboardEntry)
      : null;
    const nextWeekly: LeaderboardEntry = prevWeekly
      ? {
          ...entry,
          score: prevWeekly.score + entry.score,
          missionsCount: prevWeekly.missionsCount + 1,
          accuracyPercent: Math.round(
            (prevWeekly.accuracyPercent * prevWeekly.missionsCount +
              entry.accuracyPercent) /
              (prevWeekly.missionsCount + 1)
          ),
        }
      : { ...entry, missionsCount: 1 };

    await this.redis.zAdd(this.leaderboardZSetKey('weekly', utcDate, weekKey), {
      member: entry.playerId,
      score: nextWeekly.score,
    });
    await this.redis.set(weeklyMetaKey, JSON.stringify(nextWeekly));

    // All-time leaderboard
    const player = await this.getPlayer(entry.playerId);
    const allTimeEntry: LeaderboardEntry = {
      ...entry,
      score: player ? player.totalScore : entry.score,
      xp: player ? player.xp : entry.xp,
      missionsCount: player ? player.missionsCompleted : 1,
      accuracyPercent: player ? player.averageAccuracy : entry.accuracyPercent,
      streak: player ? player.currentStreak : entry.streak,
    };
    await this.redis.zAdd(this.leaderboardZSetKey('alltime', utcDate, weekKey), {
      member: entry.playerId,
      score: allTimeEntry.score,
    });
    await this.redis.set(
      this.leaderboardMetaKey('alltime', utcDate, weekKey, entry.playerId),
      JSON.stringify(allTimeEntry)
    );
  }

  async updateCallsignInLeaderboards(
    playerId: string,
    newCallsign: string
  ): Promise<void> {
    const now = new Date();
    const utcDate = now.toISOString().slice(0, 10);
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil((((d.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
    const weekKey = `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;

    for (const period of ['daily', 'weekly', 'alltime'] as const) {
      const metaKey = this.leaderboardMetaKey(period, utcDate, weekKey, playerId);
      const raw = await this.redis.get(metaKey);
      if (raw) {
        const parsed = JSON.parse(raw) as LeaderboardEntry;
        await this.redis.set(
          metaKey,
          JSON.stringify({ ...parsed, callsign: newCallsign })
        );
      }
    }
  }

  async getLeaderboard(
    period: LeaderboardPeriod,
    utcDate: string,
    weekKey: string,
    limit = 50
  ): Promise<LeaderboardEntry[]> {
    const zsetKey = this.leaderboardZSetKey(period, utcDate, weekKey);
    const rows = await this.redis.zRange(zsetKey, 0, Math.max(0, limit - 1), {
      by: 'rank',
      reverse: true,
    });

    const entries: LeaderboardEntry[] = [];
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const [metaRaw, player] = await Promise.all([
        this.redis.get(
          this.leaderboardMetaKey(period, utcDate, weekKey, row.member)
        ),
        this.getPlayer(row.member),
      ]);
      if (metaRaw) {
        const parsed = JSON.parse(metaRaw) as LeaderboardEntry;
        entries.push({
          ...parsed,
          callsign: player?.callsign ?? parsed.callsign,
          agentRank: player?.rank ?? parsed.agentRank,
          rankPosition: i + 1,
        });
      }
    }
    return entries;
  }
}
