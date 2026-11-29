import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { CloudInputReview } from '@/components/cloud-input-review';
import { Enter, useMotionReduced } from '@/components/preview-motion';
import { Action, C, Check, Chip, Copy, Fab, Field, Header, Icon, Notice, Page, Section, SourceChip, Tile, goBack, s } from '@/components/preview-ui';
import { checkInStreak, localDate, shiftDate, useLocalToday, weekday } from '@/data/dates';
import { weekDays, type Habit } from '@/data/deep-work-preview';
import { usePreview } from '@/data/preview-state';
import { taskCategories } from '@/data/today-preview';
import { useAiAction } from '@/hooks/use-ai-action';
import { aiService } from '@/lib/ai-service';
import type { InferenceSource } from '@/lib/deep-work-native';

const habitIcons = {
  self_improvement: 'accessibility-new',
  menu_book: 'menu-book',
  calendar_month: 'calendar-month',
  draw: 'brush',
} as const satisfies Record<Habit['icon'], string>;

export function HabitsScreen() {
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
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.week}>
        {weekDays.map((name, index) => (
          <Pressable key={name} style={[styles.day, day === index && styles.activeDay]} accessibilityRole="button"
            accessibilityLabel={days[index].toLocaleDateString('en', { weekday: 'long', day: 'numeric', month: 'long' })}
            accessibilityState={{ selected: day === index }} onPress={() => setDay(index)}>
            <Copy kind="caption" color={day === index ? C.surface : C.mutedInk}>{name}</Copy>
            <Copy kind="mono" color={day === index ? C.surface : C.ink}>{days[index].getDate()}</Copy>
            <View style={[styles.dot, { backgroundColor: state.habits.some((habit) => habit.checkIns.includes(localDate(days[index]))) ? C.sun : 'transparent' }]} />
          </Pressable>
        ))}
      </ScrollView>
      <Section title={title}>
        {state.habits.map((habit, index) => {
          const tint = taskCategories[habit.area];
          const streak = checkInStreak(habit.checkIns, today, habit.frequency === 'weekly');
          const canCheck = day <= todayIndex && (habit.frequency === 'daily' || habit.days.includes(day));
          return (
            <Enter key={habit.id} index={index} style={[s.card, s.row, styles.row]}>
              {canCheck && <Check checked={habit.checkIns.includes(date)} label={`Check in: ${habit.title}`} sun round onPress={() => toggle(habit)} />}
              <Tile icon={habitIcons[habit.icon] ?? 'calendar-month'} color={tint.ink} tint={tint.tint} size={38} />
              <View style={[s.flex, s.tight]}>
                <Copy kind="label">{habit.title}</Copy>
                <Enter key={streak}>
                  <Copy kind="caption" color={C.mutedInk}>{streak}-{habit.frequency === 'daily' ? 'day' : 'week'} streak</Copy>
                </Enter>
                <View style={s.wrap}>
                  <View style={styles.history}>
                    {weekDays.map((name, i) => <Enter key={name} index={i}>
                      <View style={[styles.dot, { backgroundColor: habit.checkIns.includes(localDate(days[i])) ? tint.dot : tint.tint }]} />
                    </Enter>)}
                  </View>
                  <Chip label={habit.frequency === 'daily' ? 'Daily' : habit.days.length === 1 && habit.days[0] === 6 ? 'Weekly on Sunday' : `Weekly on ${habit.days.map((i) => weekDays[i]).join(', ')}`} />
                </View>
              </View>
            </Enter>
          );
        })}
        {!state.habits.length && <Copy color={C.mutedInk}>Add a habit you want to do regularly.</Copy>}
      </Section>
      {reflection && (
        <Enter index={4} style={[s.card, { backgroundColor: C.violetTint }]}>
          <View style={s.row}>
            <Icon name="sparkle" color={C.violetInk} size={18} />
            <Copy kind="label" style={s.flex}>A short reflection</Copy>
            <SourceChip source={reflection.source} />
          </View>
          <Copy color={C.violetInk}>{reflection.insight}</Copy>
          <Copy color={C.violetInk}>{reflection.nextStep}</Copy>
          <View style={s.row}>
            <View style={s.flex} />
            <Action label="Dismiss" mode="text" onPress={() => setReflection(undefined)} />
          </View>
        </Enter>
      )}
      {!reflection && (!!state.habits.length || !!state.reflection) &&
        <Action label={busy ? 'Thinking' : 'Reflect with AI'} mode="secondary" onPress={reflect} disabled={busy} />}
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
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.week}>
              {weekDays.map((day, index) => {
                const selected = days.includes(index);
                return <Pressable key={day} accessibilityRole="button" accessibilityLabel={day} accessibilityState={{ selected }}
                  style={[styles.day, styles.weekPick, selected && styles.activeDay]}
                  onPress={() => setDays(selected ? days.filter((item) => item !== index) : [...days, index])}>
                  <Copy kind="label" color={selected ? C.surface : C.ink}>{day[0]}</Copy>
                </Pressable>;
              })}
            </ScrollView>
          </View>
        )}
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  week: { flexDirection: 'row', minWidth: '100%', columnGap: 4 },
  day: { flexGrow: 1, minWidth: 48, minHeight: 56, borderRadius: 999, alignItems: 'center', justifyContent: 'center', backgroundColor: C.surface, gap: 1 },
  activeDay: { backgroundColor: C.ink },
  weekPick: { minHeight: 48, borderWidth: 1, borderColor: C.hairline },
  dot: { width: 6, height: 6, borderRadius: 3 },
  row: { paddingLeft: 4, paddingVertical: 9, gap: 7 },
  history: { flexDirection: 'row', gap: 3 },
  sticker: { alignSelf: 'center', alignItems: 'center', justifyContent: 'center', width: 108, height: 108, marginVertical: 16 },
  stickerOffset: { width: 66, height: 58, borderRadius: 15, position: 'absolute', backgroundColor: '#E3F3C4', transform: [{ translateX: 5 }, { translateY: 7 }, { rotate: '5deg' }] },
  stickerIcon: { transform: [{ rotate: '-5deg' }] },
});
