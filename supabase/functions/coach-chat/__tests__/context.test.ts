import { buildContextBlock, deriveWeakCategories, ProfileAnswersRow } from '../context';

function buildProfile(overrides: Partial<ProfileAnswersRow> = {}): ProfileAnswersRow {
  return {
    sleep_level: 'medium',
    water_level: 'medium',
    exercise_level: 'medium',
    screen_time_level: 'medium',
    mind_level: 'medium',
    shower_level: 'medium',
    goal_text: 'Feel less exhausted by 3pm every day.',
    ...overrides,
  };
}

describe('deriveWeakCategories', () => {
  it('returns an empty array when profile answers are missing', () => {
    expect(deriveWeakCategories(null)).toEqual([]);
  });

  it('returns only categories rated low', () => {
    const profile = buildProfile({ sleep_level: 'low', screen_time_level: 'low' });
    expect(deriveWeakCategories(profile)).toEqual(['sleep', 'screen_time']);
  });

  it('returns an empty array when nothing is rated low', () => {
    expect(deriveWeakCategories(buildProfile())).toEqual([]);
  });
});

describe('buildContextBlock', () => {
  it('produces a labeled, parseable block reflecting real user data', () => {
    const block = buildContextBlock({
      dayNumber: 7,
      currentStreak: 4,
      difficultyMode: 'hard',
      goalText: 'Feel less exhausted by 3pm every day.',
      profileAnswers: buildProfile({ sleep_level: 'low' }),
    });

    expect(block).toContain('Current day: 7 of 21');
    expect(block).toContain('Current streak: 4 days');
    expect(block).toContain('Difficulty mode: hard');
    expect(block).toContain('Stated goal: Feel less exhausted by 3pm every day.');
    expect(block).toContain('Weakest categories: sleep');
  });

  it('singularizes a streak of exactly 1 day', () => {
    const block = buildContextBlock({
      dayNumber: 1,
      currentStreak: 1,
      difficultyMode: 'easy',
      goalText: null,
      profileAnswers: null,
    });
    expect(block).toContain('Current streak: 1 day');
    expect(block).not.toContain('1 days');
  });

  it('handles missing active day, missing goal, and no weak categories gracefully', () => {
    const block = buildContextBlock({
      dayNumber: null,
      currentStreak: 0,
      difficultyMode: 'easy',
      goalText: '   ',
      profileAnswers: buildProfile(),
    });
    expect(block).toContain('Current day: unknown');
    expect(block).toContain('Stated goal: not provided');
    expect(block).toContain('Weakest categories: none flagged');
  });
});
