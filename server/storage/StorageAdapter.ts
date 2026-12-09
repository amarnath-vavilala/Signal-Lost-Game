import type {
  LeaderboardEntry,
  LeaderboardPeriod,
  MissionSessionState,
  PlayerProfile,
} from '../../src/shared/types.js';

export interface StorageAdapter {
  getPlayer(playerId: string): Promise<PlayerProfile | null>;
  savePlayer(profile: PlayerProfile): Promise<void>;
  findPlayerByCallsign(callsign: string): Promise<PlayerProfile | null>;
  getMissionSession(
    playerId: string,
    utcDate: string
  ): Promise<MissionSessionState | null>;
  saveMissionSession(
    playerId: string,
    session: MissionSessionState
  ): Promise<void>;
  hasCompletedMission(
    playerId: string,
    missionId: string,
    utcDate: string
  ): Promise<boolean>;
  markMissionCompleted(
    playerId: string,
    missionId: string,
    utcDate: string
  ): Promise<void>;
  recordLeaderboardCompletion(
    entry: LeaderboardEntry,
    utcDate: string,
    weekKey: string
  ): Promise<void>;
updateCallsignInLeaderboards(
  playerId: string,
  newCallsign: string,
  redditHandle?: string | null
): Promise<void>;
  getLeaderboard(
    period: LeaderboardPeriod,
    utcDate: string,
    weekKey: string,
    limit?: number
  ): Promise<LeaderboardEntry[]>;
}
