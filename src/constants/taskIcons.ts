import { ImageSourcePropType } from 'react-native';
import { Category } from './categories';

/**
 * Painterly task-icon art, one per category (checklist + Progress screen
 * only -- see src/components/TaskIcon.tsx for the fallback-to-emoji
 * behavior and where this is/isn't used). Single high-resolution source
 * per image; sizing is handled entirely by the consuming component so
 * there's no multi-resolution asset set to maintain.
 */
export const TASK_ICON_IMAGES: Record<Category, ImageSourcePropType> = {
  sleep: require('../../assets/images/task-icons/sleep.png'),
  water: require('../../assets/images/task-icons/water.png'),
  exercise: require('../../assets/images/task-icons/exercise.png'),
  mind: require('../../assets/images/task-icons/mind.png'),
  screen_time: require('../../assets/images/task-icons/screentime.png'),
  shower: require('../../assets/images/task-icons/shower.png'),
};
