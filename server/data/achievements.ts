import type {
  AchievementDefinition,
  MissionSessionState,
  PlayerProfile,
  ScoreBreakdown,
} from '../../src/shared/types.js';

export const ACHIEVEMENTS: AchievementDefinition[] = [
  {
    id: 'first-intercept',
    title: 'First Intercept',
    description: 'Successfully complete your first daily Signal Lost mission.',
    category: 'Operations',
    xpBonus: 75,
  },
  {
    id: 'clean-signal',
    title: 'Clean Signal',
    description: 'Complete a mission with zero wrong attempts across all three stages.',
    category: 'Mastery',
    xpBonus: 120,
  },
  {
    id: 'no-hints',
    title: 'Unaided Cryptographer',
    description: 'Crack Stage 2 without unlocking any intelligence hints.',
    category: 'Cryptography',
    xpBonus: 100,
  },
  {
    id: 'speed-decoder',
    title: 'Rapid Extraction',
    description: 'Complete a full mission in under 120 seconds.',
    category: 'Mastery',
    xpBonus: 125,
  },
  {
    id: 'streak-3',
    title: 'Three-Day Watch',
    description: 'Maintain an active daily decode streak of 3 consecutive UTC days.',
    category: 'Consistency',
    xpBonus: 150,
  },
  {
    id: 'streak-7',
    title: 'Seven-Day Vigil',
    description: 'Maintain an active daily decode streak of 7 consecutive UTC days.',
    category: 'Consistency',
    xpBonus: 300,
  },
  {
    id: 'five-missions',
    title: 'Field Veteran',
    description: 'Complete 5 total daily missions.',
    category: 'Operations',
    xpBonus: 175,
  },
  {
    id: 'black-ops-clear',
    title: 'Black Ops Clearance',
    description: 'Successfully complete a Black Ops difficulty mission.',
    category: 'Cryptography',
    xpBonus: 200,
  },
];

export function evaluateNewAchievements(
  profile: PlayerProfile,
  session: MissionSessionState,
  breakdown: ScoreBreakdown,
  difficulty: string
): AchievementDefinition[] {
  const owned = new Set(profile.achievements.map((a) => a.id));
  const unlocked: AchievementDefinition[] = [];

  const maybeAdd = (id: string, condition: boolean) => {
    if (!condition || owned.has(id)) return;
    const def = ACHIEVEMENTS.find((a) => a.id === id);
    if (def) {
      unlocked.push(def);
      owned.add(id);
    }
  };

  maybeAdd('first-intercept', profile.missionsCompleted >= 1);
  maybeAdd('clean-signal', session.wrongAttempts === 0);
  maybeAdd('no-hints', session.hintsUnlocked.length === 0);
  maybeAdd('speed-decoder', breakdown.elapsedSeconds <= 120);
  maybeAdd('streak-3', profile.currentStreak >= 3);
  maybeAdd('streak-7', profile.currentStreak >= 7);
  maybeAdd('five-missions', profile.missionsCompleted >= 5);
  maybeAdd('black-ops-clear', difficulty === 'Black Ops');

  return unlocked;
}
