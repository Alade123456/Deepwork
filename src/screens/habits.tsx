import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { CloudInputReview } from '@/components/cloud-input-review';
import { HabitRow } from '@/components/habit-row';
import { Enter, useMotionReduced } from '@/components/preview-motion';
import { Action, C, Copy, Fab, Field, Header, Icon, Notice, Page, Section, SourceChip, Tile, goBack, s } from '@/components/preview-ui';
import { Fonts } from '@/constants/theme';
import { checkInStreak, localDate, shiftDate, useLocalToday, weekday } from '@/data/dates';
import { weekDays, type Habit } from '@/data/deep-work-preview';
import { canCheckHabit } from '@/data/habits';
import { usePreview } from '@/data/preview-state';
import { useAiAction } from '@/hooks/use-ai-action';
import { Layout } from '@/layout/metrics';
import { useContentWidth } from '@/layout/window';
import { aiService } from '@/lib/ai-service';
import type { InferenceSource } from '@/lib/deep-work-native';

export function HabitsScreen() {
  const { window } = useContentWidth();
  const { state, setState } = usePreview();
  const today = useLocalToday();
  const todayIndex = weekday(today);
  const days = weekDays.map((_, index) => shiftDate(today, index - todayIndex));
  const [chosenDay, setDay] = useState<number>();
  const day = chosenDay ?? todayIndex;
  const date = localDate(days[day]);
  const title = day === todayIndex ? 'Today' : days[day].toLocaleDateString('en', { weekday: 'short', day: 'numeric', month: 'short' });
  const [reflection, setReflection] = useState<{ insight: string; nextStep: string; source: InferenceSource }>();
  const { busy, error, run, reviewInput, finishReview } = useAiAction();
  const compactWeek = !window.isTiny && window.fontScale < 1.3;

  function toggle(habit: Habit) {
    setState((current) => ({
      ...current,
      habits: current.habits.map((item) => {
        if (item.id !== habit.id) return item;
        const checked = item.checkIns.includes(date);
        return {
          ...item,
          checkIns: checked ? item.checkIns.filter((entry) => entry !== date) : [...item.checkIns, date],
        };
      }),
    }));
  }

  function reflect() {
    if (!state.aiMode) {
      router.push({ pathname: '/ai-privacy', params: { origin: 'habits' } });
      return;
    }
    const input = state.habits.slice(0, 8).map((habit) => ({
      title: habit.title, checkedToday: habit.checkIns.includes(localDate(today)),
    }));
    void run((review) => aiService.reflectHabits(state.reflection, input, state.aiMode, review),
      ({ data, source }) => setReflection({ ...data, source }));
  }

  return (
    <Page tab footer={<Fab label="Add habit" onPress={() => router.push('/habit/new')} />}>
      <Enter style={s.tight}>
        <Copy kind="title" header>Habits</Copy>
        <Copy color={C.mutedInk}>Small steps, kept steady.</Copy>
      </Enter>
      <View style={[styles.week, compactWeek ? styles.weekSingleRow : styles.weekWrap]}>
        {weekDays.map((name, index) => {
          const selected = day === index;
          const hasCheckIn = state.habits.some((habit) => habit.checkIns.includes(localDate(days[index])));
          return (
            <Pressable
              key={name}
              hitSlop={compactWeek ? { left: 3, right: 3 } : undefined}
              style={[styles.day, compactWeek ? styles.daySingle : styles.dayWrap, selected && styles.activeDay]}
              accessibilityRole="button"
              accessibilityLabel={days[index].toLocaleDateString('en', { weekday: 'long', day: 'numeric', month: 'long' })}
              accessibilityState={{ selected }}
              onPress={() => setDay(index)}>
              <Text maxFontSizeMultiplier={Layout.fontScale.body} style={[styles.weekDayText, { color: selected ? C.mutedOnDark : C.mutedInk }]}>
                {name}
              </Text>
              <Text maxFontSizeMultiplier={Layout.fontScale.body} style={[styles.weekDateText, { color: selected ? C.surface : C.ink }]}>
                {days[index].getDate()}
              </Text>
              <View style={[styles.weekDot, { backgroundColor: hasCheckIn ? (selected ? C.sun : C.sunStrong) : 'transparent' }]} />
            </Pressable>
          );
        })}
      </View>
      <Section title={title}>
        {state.habits.length ? (
          <View style={styles.timeline}>
            {state.habits.map((habit, index) => (
              <Enter key={habit.id} index={index}>
                <HabitRow
                  habit={habit}
                  checked={habit.checkIns.includes(date)}
                  canCheck={canCheckHabit(habit, day, todayIndex)}
                  streak={checkInStreak(habit.checkIns, today, habit.frequency === 'weekly')}
                  isFirst={index === 0}
                  isLast={index === state.habits.length - 1}
                  onToggle={() => toggle(habit)}
                />
              </Enter>
            ))}
          </View>
        ) : (
          <Enter style={[s.card, styles.emptyCard]}>
            <View style={s.row}>
              <Tile icon="repeat" tint={C.violetTint} color={C.violet} size={44} />
              <View style={[s.flex, s.tight]}>
                <Copy kind="label">No habits yet</Copy>
                <Copy kind="caption" color={C.mutedInk}>Tap + Add habit to track a daily or weekly routine and build your streak.</Copy>
              </View>
            </View>
          </Enter>
        )}
      </Section>
      {reflection && (
        <Enter index={4} style={styles.reflectionCard}>
          <View style={[s.row, s.wrapping]}>
            <Icon name="sparkle" color={C.violet} size={20} />
            <Text maxFontSizeMultiplier={Layout.fontScale.title} style={[s.flex, styles.reflectionTitle]}>
              A short reflection
            </Text>
            <SourceChip source={reflection.source} outlined />
          </View>
          <Copy color={C.violetInk}>{reflection.insight}</Copy>
          {!!reflection.nextStep && <Copy color={C.violetInk}>{reflection.nextStep}</Copy>}
          <View style={s.row}>
            <View style={s.flex} />
            <Action label="Dismiss" mode="text" onPress={() => setReflection(undefined)} />
          </View>
        </Enter>
      )}
      {!reflection && (!!state.habits.length || !!state.reflection) &&
        <Action label={busy ? 'Thinking' : 'Reflect with AI'} icon="sparkle" mode="secondary" onPress={reflect} disabled={busy} />}
      {!!error && <Notice title={error} danger>
        <Action label="Write a reflection" mode="text" onPress={() => router.push('/reflection')} />
      </Notice>}
      <CloudInputReview input={reviewInput} onDecide={finishReview} />
    </Page>
  );
}

export function AddHabitScreen() {
  const { state, setState } = usePreview();
  const [name, setName] = useState(state.habitDraft.name);
  const [frequency, setFrequency] = useState<Habit['frequency']>(state.habitDraft.frequency);
  const [days, setDays] = useState<number[]>(state.habitDraft.days);
  const reduced = useMotionReduced();
  const offset = useSharedValue(0);

  useEffect(() => {
    offset.value = reduced ? 0 : withRepeat(withTiming(-4, { duration: 1500, easing: Easing.inOut(Easing.sin), reduceMotion: ReduceMotion.System }), -1, true);
    return () => { offset.value = 0; };
  }, [offset, reduced]);
  const floating = useAnimatedStyle(() => ({ transform: [{ translateY: offset.value }] }));
  useEffect(() => {
    setState((current) => ({ ...current, habitDraft: { name, frequency, days } }));
  }, [days, frequency, name, setState]);

  return (
    <Page footer={<Action label="Save habit" disabled={!name.trim() || (frequency === 'weekly' && !days.length)} onPress={() => {
      const habit: Habit = {
        id: `habit-${Date.now()}`, title: name.trim(), frequency, days: [...days].sort(), area: 'Personal', icon: 'calendar_month', checkIns: [],
      };
      setState((current) => ({
        ...current, habits: [...current.habits, habit],
        habitDraft: { name: '', frequency: 'daily', days: [] },
      }));
      router.dismissTo('/habits');
    }} />}>
      <Header title="New habit" close back={() => goBack('/habits')} />
      <Animated.View style={[styles.sticker, floating]}>
        <View style={styles.stickerOffset} />
        <View style={styles.stickerIcon}><Icon name="event-available" size={60} /></View>
      </Animated.View>
      <Field label="Name your habit" value={name} onChangeText={setName} placeholder="Morning stretch" maxLength={80} />
      <View style={s.stack}>
        <Copy kind="label">How often</Copy>
        <View style={[s.inset, s.row]}>
          <Action label="Daily" mode={frequency === 'daily' ? 'primary' : 'secondary'} onPress={() => setFrequency('daily')} style={s.flex} />
          <Action label="Weekly" mode={frequency === 'weekly' ? 'primary' : 'secondary'} onPress={() => setFrequency('weekly')} style={s.flex} />
        </View>
        {frequency === 'weekly' && (
          <View style={s.stack}>
            <Copy kind="label">On these days</Copy>
            <View style={styles.dayPickRow}>
              {weekDays.map((day, index) => {
                const selected = days.includes(index);
                return <Pressable key={day} accessibilityRole="button" accessibilityLabel={day} accessibilityState={{ selected }}
                  style={[styles.dayPickCircle, selected && styles.activeDay]}
                  onPress={() => setDays(selected ? days.filter((item) => item !== index) : [...days, index])}>
                  <Copy kind="label" color={selected ? C.surface : C.ink}>{day[0]}</Copy>
                </Pressable>;
              })}
            </View>
          </View>
        )}
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  week: { flexDirection: 'row' },
  weekSingleRow: { flexWrap: 'nowrap', gap: 4 },
  weekWrap: { flexWrap: 'wrap', gap: 6 },
  day: { minHeight: 64, borderRadius: 999, alignItems: 'center', justifyContent: 'center', backgroundColor: C.surface, gap: 4, paddingVertical: 8 },
  daySingle: { flex: 1, minWidth: 0, paddingHorizontal: 2 },
  dayWrap: { flexGrow: 1, minWidth: 52, paddingHorizontal: 8 },
  activeDay: { backgroundColor: C.ink },
  weekDayText: { fontFamily: Fonts.sansBold, fontSize: 12, lineHeight: 14 },
  weekDateText: { fontFamily: Fonts.sansBold, fontSize: 13, lineHeight: 16 },
  weekDot: { width: 8, height: 8, borderRadius: 4 },
  timeline: { gap: 0 },
  emptyCard: { paddingVertical: 16 },
  reflectionCard: { borderRadius: 32, backgroundColor: C.violetTint, padding: 20, gap: 12 },
  reflectionTitle: { fontFamily: Fonts.sansBold, fontSize: 18, lineHeight: 23, color: C.ink },
  dayPickRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 4 },
  dayPickCircle: { flexGrow: 1, minWidth: Layout.touchTarget, minHeight: Layout.touchTarget, borderRadius: 999, alignItems: 'center', justifyContent: 'center', backgroundColor: C.surface, borderWidth: 1, borderColor: C.hairline },
  sticker: { alignSelf: 'center', alignItems: 'center', justifyContent: 'center', width: 108, height: 108, marginVertical: 16 },
  stickerOffset: { width: 66, height: 58, borderRadius: 15, position: 'absolute', backgroundColor: '#E3F3C4', transform: [{ translateX: 5 }, { translateY: 7 }, { rotate: '5deg' }] },
  stickerIcon: { transform: [{ rotate: '-5deg' }] },
});
