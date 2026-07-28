import { create } from 'zustand';
import { CATEGORIES, Category, DifficultyMode, Level } from '../constants/categories';
import { CategoryLevels } from '../types/domain';

export const ONBOARDING_STEP_COUNT = CATEGORIES.length + 2; // 6 category buckets + goal + difficulty mode

interface OnboardingState {
  step: number; // 0-indexed
  categoryLevels: Partial<CategoryLevels>;
  goalText: string;
  difficultyMode: DifficultyMode | null;
  setCategoryLevel: (category: Category, level: Level) => void;
  setGoalText: (text: string) => void;
  setDifficultyMode: (mode: DifficultyMode) => void;
  goNext: () => void;
  goBack: () => void;
  reset: () => void;
  isComplete: () => boolean;
}

const initialState = {
  step: 0,
  categoryLevels: {} as Partial<CategoryLevels>,
  goalText: '',
  difficultyMode: null as DifficultyMode | null,
};

export const useOnboardingStore = create<OnboardingState>((set, get) => ({
  ...initialState,
  setCategoryLevel: (category, level) =>
    set((s) => ({ categoryLevels: { ...s.categoryLevels, [category]: level } })),
  setGoalText: (text) => set({ goalText: text.slice(0, 200) }),
  setDifficultyMode: (mode) => set({ difficultyMode: mode }),
  goNext: () => set((s) => ({ step: Math.min(s.step + 1, ONBOARDING_STEP_COUNT - 1) })),
  goBack: () => set((s) => ({ step: Math.max(s.step - 1, 0) })),
  reset: () => set({ ...initialState, categoryLevels: {} }),
  isComplete: () => {
    const s = get();
    return CATEGORIES.every((c) => !!s.categoryLevels[c]) && s.goalText.trim().length > 0 && !!s.difficultyMode;
  },
}));
