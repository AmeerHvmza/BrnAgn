import React, { useState } from 'react';
import { StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { Text } from './Text';
import { Category, CATEGORY_ICONS } from '../constants/categories';
import { TASK_ICON_IMAGES } from '../constants/taskIcons';

interface TaskIconProps {
  category: Category;
  /** Frame side length in px. Checklist uses 56, Progress rows use ~20. */
  size: number;
  /** 'cover' crops into the art to fill the frame (checklist); 'contain' fits the whole source image (Progress rows, unchanged). */
  fit?: 'contain' | 'cover';
}

/**
 * Painterly PNG art for a category, falling back to the original emoji
 * glyph if the image is missing or fails to load. Only used on the daily
 * checklist and Progress screen -- every other screen keeps its original
 * emoji icon untouched.
 */
export function TaskIcon({ category, size, fit = 'contain' }: TaskIconProps) {
  const [failed, setFailed] = useState(false);
  const source = TASK_ICON_IMAGES[category];

  if (failed || !source) {
    return (
      <Text variant="heading" style={{ fontSize: size * 0.55 }}>
        {CATEGORY_ICONS[category]}
      </Text>
    );
  }

  return (
    <Image
      source={source}
      style={[styles.image, { width: size, height: size }]}
      contentFit={fit}
      onError={() => setFailed(true)}
    />
  );
}

const styles = StyleSheet.create({
  image: {
    backgroundColor: 'transparent',
  },
});
