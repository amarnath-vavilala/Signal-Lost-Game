export type MissionDifficulty = 'Standard' | 'Classified' | 'Black Ops';

export type CipherMethod =
  | 'Caesar'
  | 'Atbash'
  | 'Binary'
  | 'Morse'
  | 'Substitution';

export type AgentRank =
  | 'Recruit'
  | 'Analyst'
  | 'Cryptographer'
  | 'Intelligence Officer'
  | 'Master Operative'
  | 'Ghost Protocol';

export type AppScreen =
  | 'dashboard'
  | 'briefing'
  | 'stage1'
  | 'stage2'
  | 'stage3'
  | 'success'
  | 'failure'
  | 'leaderboard-daily'
  | 'leaderboard-weekly'
  | 'leaderboard-alltime'
  | 'profile'
  | 'achievements'
  | 'how-to-play';

export interface SignalTelemetry {
  frequencyMhz: number;
  modulation: string;
  originSector: string;
  rawSignalDisplay: string;
  waveformBars: number[];
  noiseFloorDb: number;
  transmissionTimestamp: string;
}

export interface Stage1Public {
  prompt: string;
  telemetry: SignalTelemetry;
  options: { id: string; label: string; description: string }[];
}

export interface Stage2Public {
  prompt: string;
  interceptedCiphertext: string;
  availableMethods: CipherMethod[];
  totalHints: number;
  contextNote: string;
}

export interface Stage3Public {
  prompt: string;
  transmissionFragment: string;
  extractionClue: string;
  inputHint: string;
}

export interface PublicMission {
  id: string;
  utcDate: string;
  missionNumber: number;
  title: string;
  codename: string;
  difficulty: MissionDifficulty;
  sector: string;
  briefing: string;
  interceptSource: string;
  estimatedMinutes: number;
  baseScore: number;
  xpReward: number;
  stage1: Stage1Public;
  stage2: Stage2Public;
  stage3: Stage3Public;
}

export interface ScoreBreakdown {
  baseScore: number;
  accuracyScore: number;
  timeBonus: number;
  hintPenalty: number;
  attemptPenalty: number;
  totalScore: number;
  xpEarned: number;
  elapsedSeconds: number;
  hintsUsed: number;
  wrongAttempts: number;
  accuracyPercent: number;
  duplicateRewardBlocked?: boolean;
}

export interface MissionSessionState {
  missionId: string;
  utcDate: string;
  status: 'not_started' | 'in_progress' | 'completed' | 'failed';
  currentStage: 1 | 2 | 3;
  startedAt: number | null;
  completedAt: number | null;
  integrityRemaining: number;
  maxIntegrity: number;
  wrongAttempts: number;
  stage1Solved: boolean;
  stage1WrongAttempts: number;
  stage2MethodSolved: boolean;
  stage2Solved: boolean;
  stage2WrongAttempts: number;
  stage2DecodedPreview: string | null;
  hintsUnlocked: string[];
  stage3Solved: boolean;
  stage3WrongAttempts: number;
  finalBreakdown: ScoreBreakdown | null;
  failureReason: string | null;
}

export interface CompletedMissionRecord {
  missionId: string;
  missionTitle: string;
  utcDate: string;
  difficulty: MissionDifficulty;
  score: number;
  xpEarned: number;
  elapsedSeconds: number;
  accuracyPercent: number;
  hintsUsed: number;
  completedAt: string;
}

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  category: 'Operations' | 'Cryptography' | 'Consistency' | 'Mastery';
  xpBonus: number;
}

export interface UnlockedAchievement {
  id: string;
  unlockedAt: string;
}

export interface PlayerProfile {
  playerId: string;
  callsign: string;
  redditHandle: string | null;
  identitySource: 'guest-session' | 'reddit-devvit';
  xp: number;
  rank: AgentRank;
  nextRank: AgentRank | null;
  xpForCurrentRank: number;
  xpForNextRank: number | null;
  currentStreak: number;
  bestStreak: number;
  missionsCompleted: number;
  missionsAttempted: number;
  totalScore: number;
  bestScore: number;
  averageAccuracy: number;
  fastestDecodeSeconds: number | null;
  lastCompletedUtcDate: string | null;
  achievements: UnlockedAchievement[];
  history: CompletedMissionRecord[];
  createdAt: string;
}

export interface LeaderboardEntry {
  rankPosition: number;
  playerId: string;
  redditHandle?: string | null;
  callsign: string;
  agentRank: AgentRank;
  score: number;
  xp: number;
  elapsedSeconds: number | null;
  accuracyPercent: number;
  missionsCount: number;
  streak: number;
  recordedAt: string;
  isCurrentPlayer?: boolean;
}

export type LeaderboardPeriod = 'daily' | 'weekly' | 'alltime';

export interface LeaderboardResponse {
  period: LeaderboardPeriod;
  utcDate: string;
  weekKey: string;
  totalEntries: number;
  entries: LeaderboardEntry[];
  currentPlayerEntry: LeaderboardEntry | null;
}

export interface StageValidationResponse {
  correct: boolean;
  message: string;
  session: MissionSessionState;
  profile?: PlayerProfile;
  newlyUnlockedAchievements?: AchievementDefinition[];
  breakdown?: ScoreBreakdown;
}

export interface HintResponse {
  hint: string;
  hintIndex: number;
  totalHints: number;
  session: MissionSessionState;
}
