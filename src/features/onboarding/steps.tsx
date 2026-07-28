import React from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Text } from '../../components/Text';
import { Button } from '../../components/Button';
import { Category, CATEGORY_LABELS, DifficultyMode, Level, LEVELS } from '../../constants/categories';
import { colors, radii, spacing } from '../../theme';

const LEVEL_LABELS: Record<Level, string> = { low: 'Low', medium: 'Medium', high: 'High' };
const LEVEL_HINTS: Record<Level, string> = {
  low: "This isn't really working for me",
  medium: "It's okay, room to improve",
  high: "I've got this handled",
};

interface CategoryStepProps {
  category: Category;
  value?: Level;
  onSelect: (level: Level) => void;
}

export function CategoryStep({ category, value, onSelect }: CategoryStepProps) {
  return (
    <View style={styles.stepBody}>
      <Text variant="heading" style={styles.question}>
        How's your {CATEGORY_LABELS[category].toLowerCase()} right now?
      </Text>
      <View style={styles.optionList}>
        {LEVELS.map((level) => (
          <Pressable
            key={level}
            onPress={() => onSelect(level)}
            style={[styles.optionButton, value === level && styles.optionButtonSelected]}
          >
            <Text variant="body" style={styles.optionLabel}>
              {LEVEL_LABELS[level]}
            </Text>
            <Text variant="caption" color={colors.textSecondary}>
              {LEVEL_HINTS[level]}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

interface GoalStepProps {
  value: string;
  onChange: (text: string) => void;
  onContinue: () => void;
}

export function GoalStep({ value, onChange, onContinue }: GoalStepProps) {
  return (
    <View style={styles.stepBody}>
      <Text variant="heading" style={styles.question}>
        What's your why?
      </Text>
      <Text variant="body" color={colors.textSecondary} style={{ marginBottom: spacing.md }}>
        One or two sentences. This is just for you.
      </Text>
      <TextInput
        style={styles.textArea}
        multiline
        maxLength={200}
        placeholder="e.g. I want to feel proud of how I spend my days again"
        placeholderTextColor={colors.textSecondary}
        value={value}
        onChangeText={onChange}
      />
      <Text variant="caption" color={colors.textSecondary} style={styles.counter}>
        {value.length}/200
      </Text>
      <Button label="Continue" onPress={onContinue} disabled={value.trim().length === 0} />
    </View>
  );
}

interface DifficultyStepProps {
  value: DifficultyMode | null;
  onSelect: (mode: DifficultyMode) => void;
}

export function DifficultyStep({ value, onSelect }: DifficultyStepProps) {
  return (
    <View style={styles.stepBody}>
      <Text variant="heading" style={styles.question}>
        How intense do you want this?
      </Text>
      <Text variant="body" color={colors.textSecondary} style={{ marginBottom: spacing.md }}>
        This is locked once your 21 days start.
      </Text>
      <View style={styles.optionList}>
        <Pressable
          onPress={() => onSelect('easy')}
          style={[styles.optionButton, value === 'easy' && styles.optionButtonSelected]}
        >
          <Text variant="body" style={styles.optionLabel}>Easy Mode</Text>
          <Text variant="caption" color={colors.textSecondary}>
            Miss a day, your streak resets. No XP penalty.
          </Text>
        </Pressable>
        <Pressable
          onPress={() => onSelect('hard')}
          style={[styles.optionButton, value === 'hard' && styles.optionButtonSelected]}
        >
          <Text variant="body" style={styles.optionLabel}>Hard Mode</Text>
          <Text variant="caption" color={colors.textSecondary}>
            Miss a day, your streak resets AND you lose the XP you missed.
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stepBody: { flex: 1, justifyContent: 'center' },
  question: { marginBottom: spacing.lg },
  optionList: { gap: spacing.md },
  optionButton: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    padding: spacing.md,
    backgroundColor: colors.surface,
  },
  optionButtonSelected: {
    borderColor: colors.accent,
    backgroundColor: colors.accentMuted,
  },
  optionLabel: { fontWeight: '600', marginBottom: 2 },
  textArea: {
    minHeight: 120,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    padding: spacing.md,
    color: colors.textPrimary,
    backgroundColor: colors.surface,
    textAlignVertical: 'top',
  },
  counter: { alignSelf: 'flex-end', marginTop: spacing.xs, marginBottom: spacing.lg },
});
