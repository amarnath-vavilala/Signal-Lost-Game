import fs from 'fs';
import path from 'path';
import type {
  LeaderboardEntry,
  LeaderboardPeriod,
  MissionSessionState,
  PlayerProfile,
} from '../../src/shared/types.js';
import type { StorageAdapter } from './StorageAdapter.js';

interface PersistedStore {
  players: Record<string, PlayerProfile>;
  sessions: Record<string, MissionSessionState>;
  completedKeys: Record<string, boolean>;
  dailyLeaderboards: Record<string, Record<string, LeaderboardEntry>>;
  weeklyLeaderboards: Record<string, Record<string, LeaderboardEntry>>;
  allTimeLeaderboard: Record<string, LeaderboardEntry>;
}

const EMPTY_STORE: PersistedStore = {
  players: {},
  sessions: {},
  completedKeys: {},
  dailyLeaderboards: {},
  weeklyLeaderboards: {},
  allTimeLeaderboard: {},
};

export class FileStorageAdapter implements StorageAdapter {
  private filePath: string;
  private store: PersistedStore;

  constructor(dataDir = path.resolve(process.cwd(), 'data')) {
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    this.filePath = path.join(dataDir, 'signal_lost_store.json');
    this.store = this.load();
  }

  private load(): PersistedStore {
    try {
      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, 'utf-8');
        const parsed = JSON.parse(raw) as Partial<PersistedStore>;
        return {
          players: parsed.players ?? {},
          sessions: parsed.sessions ?? {},
          completedKeys: parsed.completedKeys ?? {},
          dailyLeaderboards: parsed.dailyLeaderboards ?? {},
          weeklyLeaderboards: parsed.weeklyLeaderboards ?? {},
          allTimeLeaderboard: parsed.allTimeLeaderboard ?? {},
        };
      }
    } catch {
      // Start fresh if store file is missing or unreadable
    }
    return structuredClone(EMPTY_STORE);
  }

  private persist(): void {
    const tmpPath = `${this.filePath}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(this.store, null, 2), 'utf-8');
    fs.renameSync(tmpPath, this.filePath);
  }

  private sessionKey(playerId: string, utcDate: string): string {
    return `${playerId}::${utcDate}`;
  }

  private completionKey(
    playerId: string,
    missionId: string,
    utcDate: string
  ): string {
    return `${playerId}::${missionId}::${utcDate}`;
  }

  async getPlayer(playerId: string): Promise<PlayerProfile | null> {
    return this.store.players[playerId] ?? null;
  }

  async savePlayer(profile: PlayerProfile): Promise<void> {
    this.store.players[profile.playerId] = profile;
    this.persist();
  }

  async findPlayerByCallsign(callsign: string): Promise<PlayerProfile | null> {
    const target = callsign.trim().toLowerCase();
    for (const player of Object.values(this.store.players)) {
      if (player.callsign.toLowerCase() === target) {
        return player;
      }
    }
    return null;
  }

  async getMissionSession(
    playerId: string,
    utcDate: string
  ): Promise<MissionSessionState | null> {
    return this.store.sessions[this.sessionKey(playerId, utcDate)] ?? null;
  }

  async saveMissionSession(
    playerId: string,
    session: MissionSessionState
  ): Promise<void> {
    this.store.sessions[this.sessionKey(playerId, session.utcDate)] = session;
    this.persist();
  }

  async hasCompletedMission(
    playerId: string,
    missionId: string,
    utcDate: string
  ): Promise<boolean> {
    return Boolean(
      this.store.completedKeys[this.completionKey(playerId, missionId, utcDate)]
    );
  }

  async markMissionCompleted(
    playerId: string,
    missionId: string,
    utcDate: string
  ): Promise<void> {
    this.store.completedKeys[this.completionKey(playerId, missionId, utcDate)] =
      true;
    this.persist();
  }

  async recordLeaderboardCompletion(
    entry: LeaderboardEntry,
    utcDate: string,
    weekKey: string
  ): Promise<void> {
    if (!this.store.dailyLeaderboards[utcDate]) {
      this.store.dailyLeaderboards[utcDate] = {};
    }
    const existingDaily = this.store.dailyLeaderboards[utcDate][entry.playerId];
    if (!existingDaily || entry.score > existingDaily.score) {
      this.store.dailyLeaderboards[utcDate][entry.playerId] = entry;
    }

    if (!this.store.weeklyLeaderboards[weekKey]) {
      this.store.weeklyLeaderboards[weekKey] = {};
    }
    const prevWeekly = this.store.weeklyLeaderboards[weekKey][entry.playerId];
    if (!prevWeekly) {
      this.store.weeklyLeaderboards[weekKey][entry.playerId] = {
        ...entry,
        missionsCount: 1,
      };
    } else {
      const nextCount = prevWeekly.missionsCount + 1;
      const nextScore = prevWeekly.score + entry.score;
      const nextAccuracy = Math.round(
        (prevWeekly.accuracyPercent * prevWeekly.missionsCount +
          entry.accuracyPercent) /
          nextCount
      );
      this.store.weeklyLeaderboards[weekKey][entry.playerId] = {
        ...entry,
        score: nextScore,
        missionsCount: nextCount,
        accuracyPercent: nextAccuracy,
      };
    }

    const player = this.store.players[entry.playerId];
    const prevAllTime = this.store.allTimeLeaderboard[entry.playerId];
    this.store.allTimeLeaderboard[entry.playerId] = {
      ...entry,
      score: player ? player.totalScore : (prevAllTime?.score ?? 0) + entry.score,
      xp: player ? player.xp : entry.xp,
      missionsCount: player
        ? player.missionsCompleted
        : (prevAllTime?.missionsCount ?? 0) + 1,
      accuracyPercent: player ? player.averageAccuracy : entry.accuracyPercent,
      streak: player ? player.currentStreak : entry.streak,
    };

    this.persist();
  }

async updateCallsignInLeaderboards(
  playerId: string,
  newCallsign: string,
  redditHandle?: string | null
): Promise<void> {
    const updateEntry = (entry: LeaderboardEntry): LeaderboardEntry => ({
      ...entry,
      callsign: newCallsign,
      ...(redditHandle !== undefined ? { redditHandle } : {}),
    });

    for (const dayBoard of Object.values(this.store.dailyLeaderboards)) {
      if (dayBoard[playerId]) {
        dayBoard[playerId] = updateEntry(dayBoard[playerId]);
      }
    }

    for (const weekBoard of Object.values(this.store.weeklyLeaderboards)) {
      if (weekBoard[playerId]) {
        weekBoard[playerId] = updateEntry(weekBoard[playerId]);
      }
    }

    if (this.store.allTimeLeaderboard[playerId]) {
      this.store.allTimeLeaderboard[playerId] = updateEntry(
        this.store.allTimeLeaderboard[playerId]
      );
    }

    this.persist();
  }

  async getLeaderboard(
    period: LeaderboardPeriod,
    utcDate: string,
    weekKey: string,
    limit = 50
  ): Promise<LeaderboardEntry[]> {
    let sourceMap: Record<string, LeaderboardEntry> = {};
    if (period === 'daily') {
      sourceMap = this.store.dailyLeaderboards[utcDate] ?? {};
    } else if (period === 'weekly') {
      sourceMap = this.store.weeklyLeaderboards[weekKey] ?? {};
    } else {
      sourceMap = this.store.allTimeLeaderboard ?? {};
    }

    const sorted = Object.values(sourceMap).sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      const aTime = a.elapsedSeconds ?? Number.MAX_SAFE_INTEGER;
      const bTime = b.elapsedSeconds ?? Number.MAX_SAFE_INTEGER;
      if (aTime !== bTime) return aTime - bTime;
      return b.xp - a.xp;
    });

    return sorted.slice(0, limit).map((entry, idx) => ({
      ...entry,
      rankPosition: idx + 1,
    }));
  }
}
