import { ImageSourcePropType } from 'react-native';
import { tierForDayNumber } from './categories';

/**
 * Character art progression (4 stages) maps 1:1 onto the program's existing
 * 3 difficulty tiers/day-bands (days 1-7 / 8-14 / 15-21), plus a "beginning"
 * stage for before day 1 (onboarding/preview). This reuses the tier system
 * that already exists for task difficulty rather than the unbounded XP-based
 * level (computeLevel) -- the 4 provided art assets only support 4 discrete
 * stages, and the tier bands are the thing in this app that's already
 * naturally divided into exactly 3 parts.
 */
export const AVATAR_BEGINNING: ImageSourcePropType = require('../../assets/avatars/avatar-beginning.png');
export const AVATAR_LEVEL_1: ImageSourcePropType = require('../../assets/avatars/avatar-level1.png');
export const AVATAR_LEVEL_2: ImageSourcePropType = require('../../assets/avatars/avatar-level2.png');
export const AVATAR_LEVEL_3: ImageSourcePropType = require('../../assets/avatars/avatar-level3.png');

export type JourneyStage = 0 | 1 | 2 | 3;

export function journeyStageForDayNumber(dayNumber: number | null): JourneyStage {
  if (dayNumber == null || dayNumber < 1) return 0;
  const tier = tierForDayNumber(dayNumber);
  if (tier === 'easy') return 1;
  if (tier === 'medium') return 2;
  return 3;
}

export function avatarForStage(stage: JourneyStage): ImageSourcePropType {
  switch (stage) {
    case 0:
      return AVATAR_BEGINNING;
    case 1:
      return AVATAR_LEVEL_1;
    case 2:
      return AVATAR_LEVEL_2;
    case 3:
      return AVATAR_LEVEL_3;
  }
}

export function avatarForDayNumber(dayNumber: number | null): ImageSourcePropType {
  return avatarForStage(journeyStageForDayNumber(dayNumber));
}

export const JOURNEY_STAGES: { stage: JourneyStage; label: string; avatar: ImageSourcePropType }[] = [
  { stage: 0, label: 'START', avatar: AVATAR_BEGINNING },
  { stage: 1, label: 'LV 1', avatar: AVATAR_LEVEL_1 },
  { stage: 2, label: 'LV 2', avatar: AVATAR_LEVEL_2 },
  { stage: 3, label: 'LV 3', avatar: AVATAR_LEVEL_3 },
];
