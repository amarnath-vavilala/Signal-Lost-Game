import { useCallback, useEffect, useState } from 'react';
import { AchievementsScreen } from './components/AchievementsScreen';
import { AgentProfileScreen } from './components/AgentProfileScreen';
import { DashboardScreen } from './components/DashboardScreen';
import { HowToPlayScreen } from './components/HowToPlayScreen';
import { LeaderboardScreen } from './components/LeaderboardScreen';
import { MissionBriefingScreen } from './components/MissionBriefingScreen';
import {
  MissionFailureScreen,
  MissionSuccessScreen,
} from './components/MissionOutcomeScreens';
import { Stage1SignalDetection } from './components/Stage1SignalDetection';
import { Stage2CipherAnalysis } from './components/Stage2CipherAnalysis';
import { Stage3FinalExtraction } from './components/Stage3FinalExtraction';
import { TopNav } from './components/TopNav';
import * as api from './services/apiClient';
import type {
  AchievementDefinition,
  AppScreen,
  CipherMethod,
  LeaderboardPeriod,
  LeaderboardResponse,
  MissionSessionState,
  PlayerProfile,
  PublicMission,
  StageValidationResponse,
  UnlockedAchievement,
} from './shared/types';

export default function App() {
  const [screen, setScreen] = useState<AppScreen>('dashboard');
  const [loading, setLoading] = useState(true);
  const [bootError, setBootError] = useState<string | null>(null);

  const [profile, setProfile] = useState<PlayerProfile | null>(null);
  const [mission, setMission] = useState<PublicMission | null>(null);
  const [session, setSession] = useState<MissionSessionState | null>(null);
  const [achievementCatalog, setAchievementCatalog] = useState<
    AchievementDefinition[]
  >([]);
  const [unlockedAchievements, setUnlockedAchievements] = useState<
    UnlockedAchievement[]
  >([]);
  const [newlyUnlocked, setNewlyUnlocked] = useState<AchievementDefinition[]>(
    []
  );

  const [leaderboardData, setLeaderboardData] =
    useState<LeaderboardResponse | null>(null);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [leaderboardError, setLeaderboardError] = useState<string | null>(null);

  const [startingMission, setStartingMission] = useState(false);
  const [retryingMission, setRetryingMission] = useState(false);

  const loadLeaderboard = useCallback(async (period: LeaderboardPeriod) => {
    setLeaderboardLoading(true);
    setLeaderboardError(null);
    try {
      const res = await api.fetchLeaderboard(period);
      setLeaderboardData(res);
    } catch (err) {
      setLeaderboardError(
        err instanceof Error ? err.message : 'Unable to load standings.'
      );
    } finally {
      setLeaderboardLoading(false);
    }
  }, []);

  const bootstrap = useCallback(async () => {
    setLoading(true);
    setBootError(null);
    try {
      const sessionInit = await api.initSession();
      setProfile(sessionInit.profile);

      const [missionRes, achRes, dailyLb] = await Promise.all([
        api.fetchTodayMission(),
        api.fetchAchievements(),
        api.fetchLeaderboard('daily'),
      ]);

      setMission(missionRes.mission);
      setSession(missionRes.session);
      setAchievementCatalog(achRes.catalog);
      setUnlockedAchievements(achRes.unlocked);
      setLeaderboardData(dailyLb);
    } catch (err) {
      setBootError(
        err instanceof Error
          ? err.message
          : 'Failed to connect to command server.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  const handleNavigate = useCallback(
    (target: AppScreen) => {
      setScreen(target);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      if (target === 'leaderboard-daily') {
        void loadLeaderboard('daily');
      } else if (target === 'leaderboard-weekly') {
        void loadLeaderboard('weekly');
      } else if (target === 'leaderboard-alltime') {
        void loadLeaderboard('alltime');
      } else if (target === 'dashboard') {
        void loadLeaderboard('daily');
      }
    },
    [loadLeaderboard]
  );

  const handleStartOrResume = useCallback(async () => {
    if (!session) return;
    if (session.status === 'completed') {
      handleNavigate('success');
      return;
    }
    if (session.status === 'failed') {
      handleNavigate('failure');
      return;
    }
    if (session.status === 'in_progress') {
      handleNavigate(
        session.currentStage === 3
          ? 'stage3'
          : session.currentStage === 2
            ? 'stage2'
            : 'stage1'
      );
      return;
    }

    setStartingMission(true);
    try {
      const res = await api.startMission();
      setSession(res.session);
      handleNavigate('stage1');
    } finally {
      setStartingMission(false);
    }
  }, [session, handleNavigate]);

  const handleLaunchFromHub = useCallback(() => {
    if (!session) return;
    if (session.status === 'not_started') {
      handleNavigate('briefing');
    } else {
      void handleStartOrResume();
    }
  }, [session, handleNavigate, handleStartOrResume]);

  const handleRetryMission = useCallback(async () => {
    setRetryingMission(true);
    try {
      const res = await api.retryMission();
      setSession(res.session);
      setNewlyUnlocked([]);
      handleNavigate('stage1');
    } finally {
      setRetryingMission(false);
    }
  }, [handleNavigate]);

  const handleStage1Submit = useCallback(
    async (optionId: string): Promise<StageValidationResponse> => {
      const res = await api.submitStage1(optionId);
      setSession(res.session);
      if (res.profile) setProfile(res.profile);
      if (res.session.status === 'failed') {
        setTimeout(() => handleNavigate('failure'), 650);
      }
      return res;
    },
    [handleNavigate]
  );

  const handleRequestStage2Hint = useCallback(async () => {
    const res = await api.requestStage2Hint();
    setSession(res.session);
  }, []);

  const handleStage2Submit = useCallback(
    async (
      method: CipherMethod,
      decodedText: string
    ): Promise<StageValidationResponse> => {
      const res = await api.submitStage2(method, decodedText);
      setSession(res.session);
      if (res.profile) setProfile(res.profile);
      if (res.session.status === 'failed') {
        setTimeout(() => handleNavigate('failure'), 650);
      }
      return res;
    },
    [handleNavigate]
  );

  const handleStage3Submit = useCallback(
    async (answer: string): Promise<StageValidationResponse> => {
      const res = await api.submitStage3(answer);
      setSession(res.session);
      if (res.profile) {
        setProfile(res.profile);
        setUnlockedAchievements(res.profile.achievements);
      }
      if (res.newlyUnlockedAchievements) {
        setNewlyUnlocked(res.newlyUnlockedAchievements);
      }
      if (res.session.status === 'completed') {
        void loadLeaderboard('daily');
        setTimeout(() => handleNavigate('success'), 600);
      } else if (res.session.status === 'failed') {
        setTimeout(() => handleNavigate('failure'), 650);
      }
      return res;
    },
    [handleNavigate, loadLeaderboard]
  );

  const handleUpdateCallsign = useCallback(async (callsign: string) => {
    try {
      const res = await api.updateCallsign(callsign);
      setProfile(res.profile);
      return { ok: true, message: res.message };
    } catch (err) {
      return {
        ok: false,
        message: err instanceof Error ? err.message : 'Unable to update callsign.',
      };
    }
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#060A10] px-4 text-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-700 border-t-cyan-400" />
        <p className="mt-4 font-mono text-xs text-slate-400">
          Establishing encrypted command link...
        </p>
      </div>
    );
  }

  if (bootError || !mission || !session || !profile) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#060A10] px-4 text-center">
        <div className="max-w-md rounded-xl border border-rose-500/40 bg-[#0B111A] p-6">
          <h1 className="font-display text-lg font-semibold text-slate-100">
            Command Link Unavailable
          </h1>
          <p className="mt-2 text-xs text-slate-400">
            {bootError ?? 'Unable to initialize daily mission telemetry.'}
          </p>
          <button
            type="button"
            onClick={() => void bootstrap()}
            className="mt-5 min-h-[40px] rounded-lg bg-cyan-400 px-5 py-2 text-xs font-semibold text-slate-950 hover:bg-cyan-300"
          >
            Reconnect
          </button>
        </div>
      </div>
    );
  }

  const activeLeaderboardPeriod: LeaderboardPeriod =
    screen === 'leaderboard-weekly'
      ? 'weekly'
      : screen === 'leaderboard-alltime'
        ? 'alltime'
        : 'daily';

  return (
    <div className="min-h-screen bg-[#060A10] text-slate-100">
      <TopNav
        activeScreen={screen}
        session={session}
        onNavigate={handleNavigate}
        onPrimaryAction={handleLaunchFromHub}
      />

      <main className="mx-auto max-w-6xl px-4 py-7 sm:px-6 sm:py-9">
        {screen === 'dashboard' && (
          <DashboardScreen
            mission={mission}
            session={session}
            profile={profile}
            dailyTop={
              leaderboardData?.period === 'daily' ? leaderboardData.entries : []
            }
            onNavigate={handleNavigate}
            onLaunchMission={handleLaunchFromHub}
          />
        )}

        {screen === 'briefing' && (
          <MissionBriefingScreen
            mission={mission}
            session={session}
            starting={startingMission}
            onStartOrResume={() => void handleStartOrResume()}
            onNavigate={handleNavigate}
          />
        )}

        {screen === 'stage1' && (
          <Stage1SignalDetection
            mission={mission}
            session={session}
            onSubmitOption={handleStage1Submit}
            onNavigate={handleNavigate}
          />
        )}

        {screen === 'stage2' && (
          <Stage2CipherAnalysis
            mission={mission}
            session={session}
            onRequestHint={handleRequestStage2Hint}
            onSubmitStage2={handleStage2Submit}
            onNavigate={handleNavigate}
          />
        )}

        {screen === 'stage3' && (
          <Stage3FinalExtraction
            mission={mission}
            session={session}
            onSubmitStage3={handleStage3Submit}
            onNavigate={handleNavigate}
          />
        )}

        {screen === 'success' && (
          <MissionSuccessScreen
            mission={mission}
            session={session}
            profile={profile}
            newlyUnlocked={newlyUnlocked}
            onNavigate={handleNavigate}
          />
        )}

        {screen === 'failure' && (
          <MissionFailureScreen
            mission={mission}
            session={session}
            retrying={retryingMission}
            onRetry={() => void handleRetryMission()}
            onNavigate={handleNavigate}
          />
        )}

        {(screen === 'leaderboard-daily' ||
          screen === 'leaderboard-weekly' ||
          screen === 'leaderboard-alltime') && (
          <LeaderboardScreen
            period={activeLeaderboardPeriod}
            data={
              leaderboardData?.period === activeLeaderboardPeriod
                ? leaderboardData
                : null
            }
            loading={leaderboardLoading}
            error={leaderboardError}
            onRefresh={() => void loadLeaderboard(activeLeaderboardPeriod)}
            onNavigate={handleNavigate}
            onLaunchMission={handleLaunchFromHub}
          />
        )}

        {screen === 'profile' && (
          <AgentProfileScreen
            profile={profile}
            onUpdateCallsign={handleUpdateCallsign}
            onNavigate={handleNavigate}
          />
        )}

        {screen === 'achievements' && (
          <AchievementsScreen
            catalog={achievementCatalog}
            unlocked={unlockedAchievements}
            onNavigate={handleNavigate}
          />
        )}

        {screen === 'how-to-play' && (
          <HowToPlayScreen
            onNavigate={handleNavigate}
            onLaunchMission={handleLaunchFromHub}
          />
        )}
      </main>

      <footer className="border-t border-slate-800/70 bg-[#060A10] py-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 text-xs text-slate-500 sm:px-6">
          <span>Signal Lost – The Daily Decode</span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => handleNavigate('how-to-play')}
              className="hover:text-slate-300"
            >
              Field Manual
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('leaderboard-daily')}
              className="hover:text-slate-300"
            >
              Daily Standings
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('profile')}
              className="hover:text-slate-300"
            >
              Agent Dossier
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
