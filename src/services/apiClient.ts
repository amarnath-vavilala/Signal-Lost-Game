import type {
  AchievementDefinition,
  CipherMethod,
  HintResponse,
  LeaderboardPeriod,
  LeaderboardResponse,
  MissionSessionState,
  PlayerProfile,
  PublicMission,
  StageValidationResponse,
  UnlockedAchievement,
} from '../shared/types';

let inMemoryToken: string | null = null;

async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (inMemoryToken) {
    headers.set('Authorization', `Bearer ${inMemoryToken}`);
  }

  const res = await fetch(path, {
    ...options,
    headers,
    credentials: 'include',
  });

  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export async function initSession(): Promise<{
  token: string | null;
  profile: PlayerProfile;
}> {
  const data = await apiRequest<{
    token: string | null;
    profile: PlayerProfile;
  }>('/api/session');
  if (data.token) {
    inMemoryToken = data.token;
  }
  return data;
}

export async function fetchTodayMission(): Promise<{
  mission: PublicMission;
  session: MissionSessionState;
}> {
  return apiRequest('/api/mission/today');
}

export async function startMission(): Promise<{
  session: MissionSessionState;
}> {
  return apiRequest('/api/mission/start', { method: 'POST' });
}

export async function retryMission(): Promise<{
  allowed: boolean;
  message: string;
  session: MissionSessionState;
}> {
  return apiRequest('/api/mission/retry', { method: 'POST' });
}

export async function submitStage1(
  optionId: string
): Promise<StageValidationResponse> {
  return apiRequest('/api/mission/stage1', {
    method: 'POST',
    body: JSON.stringify({ optionId }),
  });
}

export async function requestStage2Hint(): Promise<HintResponse> {
  return apiRequest('/api/mission/stage2/hint', { method: 'POST' });
}

export async function submitStage2(
  method: CipherMethod,
  decodedText: string
): Promise<StageValidationResponse> {
  return apiRequest('/api/mission/stage2', {
    method: 'POST',
    body: JSON.stringify({ method, decodedText }),
  });
}

export async function submitStage3(
  answer: string
): Promise<StageValidationResponse> {
  return apiRequest('/api/mission/stage3', {
    method: 'POST',
    body: JSON.stringify({ answer }),
  });
}

export async function fetchProfile(): Promise<{ profile: PlayerProfile }> {
  return apiRequest('/api/profile');
}

export async function updateCallsign(callsign: string): Promise<{
  ok: boolean;
  message: string;
  profile: PlayerProfile;
}> {
  return apiRequest('/api/profile/callsign', {
    method: 'PATCH',
    body: JSON.stringify({ callsign }),
  });
}

export async function fetchAchievements(): Promise<{
  catalog: AchievementDefinition[];
  unlocked: UnlockedAchievement[];
}> {
  return apiRequest('/api/achievements');
}

export async function fetchLeaderboard(
  period: LeaderboardPeriod
): Promise<LeaderboardResponse> {
  return apiRequest(`/api/leaderboard?period=${encodeURIComponent(period)}`);
}
