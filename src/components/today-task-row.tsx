import { isLoaded } from 'expo-font';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { CheckBurst } from '@/components/preview-motion';
import { Fonts, Spacing, TodayColors } from '@/constants/theme';
import { taskCategories, type TodayTask } from '@/data/today-preview';
import { Icon } from '@/icons/Icon';
import { Layout } from '@/layout/metrics';

export function TodayTaskRow({
  task,
  divider,
  priority,
  onToggle,
  onFocus,
}: {
  task: TodayTask;
  divider?: boolean;
  priority?: boolean;
  onToggle: (taskId: string) => void;
  onFocus?: (taskId: string) => void;
}) {
  const category = taskCategories[task.category];
  const isPriority = priority ?? Boolean(task.priority);
  const labelFont = isLoaded(Fonts.sansBold) && styles.labelFont;
  const monoFont = isLoaded(Fonts.monoBold) && styles.monoFont;

  return (
    <View
      style={[
        styles.row,
        isPriority && [styles.priority, { backgroundColor: category.tint }],
        divider && styles.divider,
      ]}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={task.title}
        accessibilityState={{ checked: task.done }}
        aria-checked={task.done}
        onPress={() => onToggle(task.id)}
        style={({ pressed }) => [styles.touchTarget, pressed && styles.pressed]}>
        <View style={[styles.check, task.done && styles.checked]}>
          {task.done && (
            <Icon name="check" size={18} color={TodayColors.ink} />
          )}
        </View>
        <CheckBurst active={task.done} />
      </Pressable>

      <View style={styles.details}>
        <Text
          maxFontSizeMultiplier={Layout.fontScale.title}
          style={[styles.title, labelFont, task.done && styles.completed]}>
          {task.title}
        </Text>
        <View style={styles.chips}>
          <View style={[styles.chip, { backgroundColor: isPriority ? TodayColors.surface : category.tint }]}>
            <View style={[styles.dot, { backgroundColor: category.dot }]} />
            <Text
              maxFontSizeMultiplier={Layout.fontScale.body}
              style={[styles.chipLabel, labelFont, { color: category.ink }]}>
              {task.category}
            </Text>
          </View>
          {task.minutes !== undefined && (
            <View style={[styles.chip, isPriority && styles.priorityMinutes]}>
              <Text
                maxFontSizeMultiplier={Layout.fontScale.body}
                style={[styles.chipLabel, styles.minutes, monoFont]}>
                {task.minutes} min
              </Text>
            </View>
          )}
        </View>
      </View>

      {onFocus && isPriority && !task.done && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Start focus on ${task.title}`}
          onPress={() => onFocus(task.id)}
          style={({ pressed }) => [styles.touchTarget, pressed && styles.pressed]}>
          <View style={styles.focus}>
            <Icon name="play-arrow" filled size={22} color={TodayColors.surface} />
          </View>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingLeft: Spacing.two,
    paddingRight: Spacing.three,
    paddingVertical: Spacing.three,
    backgroundColor: TodayColors.surface,
  },
  priority: { borderRadius: 24 },
  divider: { borderTopWidth: 1, borderTopColor: TodayColors.hairline },
  touchTarget: { width: Layout.touchTarget, height: Layout.touchTarget, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.72 },
  check: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: TodayColors.outline,
    backgroundColor: TodayColors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checked: { backgroundColor: TodayColors.sun, borderColor: TodayColors.sun },
  details: { flex: 1, minWidth: 0, gap: 6 },
  title: { color: TodayColors.ink, fontSize: 16, lineHeight: 21, fontWeight: '700' },
  completed: { color: TodayColors.mutedInk, textDecorationLine: 'line-through' },
  labelFont: { fontFamily: Fonts.sansBold, fontWeight: 'normal' },
  monoFont: { fontFamily: Fonts.monoBold, fontWeight: 'normal' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  chip: {
    minHeight: 28,
    paddingHorizontal: 12,
    paddingVertical: Spacing.one,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    borderRadius: 999,
    backgroundColor: TodayColors.mutedSurface,
  },
  priorityMinutes: { backgroundColor: TodayColors.surface },
  chipLabel: { fontSize: 13, lineHeight: 18, fontWeight: '700' },
  dot: { width: 8, height: 8, borderRadius: 4 },
  minutes: { color: TodayColors.mutedInk },
  focus: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: TodayColors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
