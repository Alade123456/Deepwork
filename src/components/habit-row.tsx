import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Line, Svg } from 'react-native-svg';

import { Fonts } from '@/constants/theme';
import type { Habit } from '@/data/deep-work-preview';
import { habitFilledDots, habitFrequencyLabel, habitStreakLabel } from '@/data/habits';
import { taskCategories } from '@/data/today-preview';
import { Layout, positiveOr } from '@/layout/metrics';

import { CheckBurst } from './preview-motion';
import { C, Copy, Icon, Tile, s } from './preview-ui';

const habitIcons = {
  self_improvement: 'accessibility-new',
  menu_book: 'menu-book',
  calendar_month: 'calendar-month',
  fact_check: 'fact-check',
  draw: 'brush',
} as const satisfies Record<Habit['icon'], string>;

/** Habit timeline row with a left check circle rail, SVG dotted connector, and streak dots. */
export function HabitRow({
  habit,
  checked,
  canCheck,
  streak,
  isFirst,
  isLast,
  onToggle,
}: {
  habit: Habit;
  checked: boolean;
  canCheck: boolean;
  streak: number;
  isFirst: boolean;
  isLast: boolean;
  onToggle: () => void;
}) {
  const [railHeight, setRailHeight] = useState(88);
  const tint = taskCategories[habit.area];
  const disabled = !canCheck;
  const showConnector = !isFirst || !isLast;
  const filledDots = habitFilledDots(streak);
  const frequency = habitFrequencyLabel(habit);

  return (
    <View style={styles.row}>
      <View
        style={styles.rail}
        onLayout={({ nativeEvent }) => setRailHeight(positiveOr(nativeEvent.layout.height, 88))}>
        {showConnector && (
          <View pointerEvents="none" style={styles.connector}>
            <Svg width={4} height={railHeight}>
              <Line
                x1={2}
                y1={isFirst ? railHeight / 2 : 0}
                x2={2}
                y2={isLast ? railHeight / 2 : railHeight}
                stroke={C.outline}
                strokeOpacity={0.5}
                strokeWidth={2}
                strokeDasharray="2 5"
                strokeLinecap="round"
              />
            </Svg>
          </View>
        )}
        <Pressable
          accessibilityRole="checkbox"
          accessibilityLabel={`Check in: ${habit.title}`}
          accessibilityHint={disabled ? 'Available on scheduled days up to today' : undefined}
          accessibilityState={{ checked, disabled }}
          disabled={disabled}
          onPress={onToggle}
          style={({ pressed }) => [styles.checkTarget, !disabled && pressed && s.pressed]}>
          <View
            style={[
              styles.circle,
              checked
                ? styles.circleChecked
                : disabled
                  ? styles.circleDisabled
                  : styles.circleUnchecked,
            ]}>
            {checked && <Icon size={18} name="check" color={C.ink} />}
          </View>
          <CheckBurst active={checked} />
        </Pressable>
      </View>

      <View style={styles.card}>
        <Tile
          icon={habitIcons[habit.icon] ?? 'calendar-month'}
          color={tint.ink}
          tint={tint.tint}
          size={44}
        />
        <View style={styles.content}>
          <Copy kind="label" style={styles.title}>{habit.title}</Copy>
          <Text maxFontSizeMultiplier={Layout.fontScale.body} style={styles.streakText}>
            {habitStreakLabel(streak, habit.frequency)}
          </Text>
          <View style={styles.bottomRow}>
            <View style={styles.dots} accessible={false} importantForAccessibility="no-hide-descendants">
              {Array.from({ length: 7 }, (_, index) => (
                <View
                  key={index}
                  style={[styles.dot, { backgroundColor: index < filledDots ? tint.dot : C.hairline }]}
                />
              ))}
            </View>
            <View style={styles.frequencyChip}>
              <Text maxFontSizeMultiplier={Layout.fontScale.body} style={styles.frequencyLabel}>
                {frequency}
              </Text>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4 },
  rail: {
    width: Layout.touchTarget,
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -10,
  },
  connector: { ...StyleSheet.absoluteFill, alignItems: 'center' },
  checkTarget: {
    width: Layout.touchTarget,
    height: Layout.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  circle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleChecked: { backgroundColor: C.sun },
  circleUnchecked: { backgroundColor: C.surface, borderWidth: 2, borderColor: C.outline },
  circleDisabled: { backgroundColor: C.surface, borderWidth: 2, borderColor: C.disabledOutline },
  card: {
    flex: 1,
    minWidth: 0,
    minHeight: 72,
    borderRadius: 24,
    backgroundColor: C.surface,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  content: { flex: 1, minWidth: 0, gap: 3 },
  title: { fontSize: 16, lineHeight: 21 },
  streakText: { fontFamily: Fonts.monoRegular, fontSize: 12, lineHeight: 16, color: C.mutedInk },
  bottomRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
    paddingTop: 4,
  },
  dots: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  frequencyChip: {
    minHeight: 28,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: C.mutedSurface,
    justifyContent: 'center',
    flexShrink: 1,
  },
  frequencyLabel: { fontFamily: Fonts.sansBold, fontSize: 12, lineHeight: 16, color: C.mutedInk },
});
