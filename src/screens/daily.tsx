import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { CloudInputReview } from '@/components/cloud-input-review';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Enter, Shimmer, useMotionReduced } from '@/components/preview-motion';
import { Action, Approve, C, Check, Chip, Choice, Copy, Field, Header, Icon, Notice, Page, Section, Sheet, SourceChip, Tile, goBack, s } from '@/components/preview-ui';
import { TodayTaskRow } from '@/components/today-task-row';
import { images } from '@/constants/images';
import { blockTime, localDate, useLocalToday } from '@/data/dates';
import type { PlanBlock } from '@/data/deep-work-preview';
import { usePreview } from '@/data/preview-state';
import { taskCategories, type TodayTask } from '@/data/today-preview';
import { useAiAction } from '@/hooks/use-ai-action';
import { aiService } from '@/lib/ai-service';
import type { InferenceSource } from '@/lib/deep-work-native';

import { ResponsiveGrid } from '@/layout/primitives';
import { rs } from '@/layout/metrics';
import { useContentWidth } from '@/layout/window';

export function TodayScreen() {
  const { window } = useContentWidth();
  const { account, state, setState, storageError } = usePreview();
  const today = useLocalToday();
  const completed = state.tasks.filter((task) => task.done).length;
  const ratio = state.tasks.length ? completed / state.tasks.length : 0;
  const reduced = useMotionReduced();
  const ring = useSharedValue(ratio);
  const ringStyle = useAnimatedStyle(() => {
    const step = Math.round(ring.value * 6);
    return { transform: [{ translateY: -20 * step }] };
  });
  useEffect(() => {
    ring.value = reduced ? ratio : withTiming(ratio, { duration: 500 });
  }, [ratio, reduced, ring]);
  const plan = state.planned?.date === localDate(today) ? state.planned : null;
  const focusBlocks = plan?.blocks.flatMap((block) => {
    const task = state.tasks.find((item) => item.id === block.taskId);
    return task ? [{ ...block, task }] : [];
  }) ?? [];
  const next = focusBlocks.find((block) => !block.task.done);
  const priorities = [
    ...state.tasks.filter((task) => !task.done && task.priority),
    ...state.tasks.filter((task) => !task.done && !task.priority),
  ].slice(0, 3);
  const otherTasks = state.tasks.filter((task) => !priorities.includes(task));
  const firstName = account?.displayName?.trim().split(/\s+/)[0];

  const startFocus = (taskId: string) => router.push({ pathname: '/focus/setup', params: { taskId } });
  const addTask = () => router.push({ pathname: '/brain-dump', params: { manual: '1' } });
  const toggleTask = (id: string) => setState((current) => ({
    ...current,
    tasks: current.tasks.map((task) => task.id === id ? { ...task, done: !task.done } : task),
  }));

  return (
    <Page tab>
      <Enter style={s.row}>
        <View style={[s.flex, s.tight]}>
          <Copy color={C.mutedInk}>{today.toLocaleDateString('en', { weekday: 'short', day: 'numeric', month: 'short' })}</Copy>
          <Copy kind="title" header>{firstName ? 'Hello, ' + firstName : 'Today'}</Copy>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Open settings" style={styles.avatar} onPress={() => router.push('/settings')}>
          {firstName ? <Copy kind="label">{firstName[0].toUpperCase()}</Copy> : <Icon name="settings" />}
        </Pressable>
      </Enter>
      {storageError && <Notice title="Workspace storage is unavailable" danger><Copy>Changes may be lost when you close the app.</Copy></Notice>}
      <Enter index={1} style={styles.hero}>
        <Image accessible={false} source={images.todayHeroArt} contentFit="contain" style={[styles.heroArt, { width: rs(112, window.width) }]} />
        {state.session && state.session.phase !== 'complete' ? (
          <>
            <Copy kind="caption" color={C.sun}>Focus session</Copy>
            <Copy kind="heading" color={C.surface} style={styles.heroCopy}>{state.session.target.title}</Copy>
            <Action icon="play-arrow" filled label="Resume focus session" mode="sun" style={styles.heroAction} onPress={() => router.push('/focus/session')} />
          </>
        ) : next ? (
          <>
            <Copy kind="caption" color={C.sun}>Next up</Copy>
            <Copy kind="mono" color={C.mutedOnDark}>{blockTime(next.startMinute)}, {next.minutes} min</Copy>
            <Copy kind="heading" color={C.surface} style={styles.heroCopy}>{next.task.title}</Copy>
            <Action icon="play-arrow" filled label="Start focus" mode="sun" style={styles.heroAction} onPress={() => startFocus(next.taskId)} />
          </>
        ) : (
          <>
            <Copy kind="heading" color={C.surface} style={styles.heroCopy}>{plan ? 'Today is planned' : 'Plan your day'}</Copy>
            <Copy color={C.mutedOnDark} style={styles.heroCopy}>Build a schedule from your tasks. You can review it before applying.</Copy>
            <Action icon="sparkle" label={plan ? 'Review plan' : 'Plan my day'} mode="sun" style={styles.heroAction}
              onPress={() => plan || state.aiMode ? router.push('/plan') : router.push({ pathname: '/ai-privacy', params: { origin: 'plan' } })} />
            {!plan && <Action label="Plan manually" mode="dark-secondary" style={styles.heroAction}
              onPress={() => router.push({ pathname: '/plan', params: { manual: '1' } })} />}
          </>
        )}
      </Enter>

      <Enter index={2}>
        <Section title="Top 3 for today" action={
          <View accessible accessibilityRole="progressbar"
            accessibilityValue={{ min: 0, max: Math.max(1, state.tasks.length), now: completed, text: completed + ' of ' + state.tasks.length + ' done' }}
            style={styles.progress}>
            <View style={styles.ringFrame}>
              <Animated.View style={ringStyle}>
                <Image accessible={false} contentFit="fill" source={images.todayProgressRings} style={styles.rings} />
              </Animated.View>
            </View>
            <Copy kind="mono">{completed} of {state.tasks.length} done</Copy>
          </View>
        }>
          {priorities.map((task, index) => <Enter key={task.id} index={index}>
            <TodayTaskRow task={task} onToggle={toggleTask} onFocus={startFocus} />
          </Enter>)}
          {!priorities.length && <Copy color={C.mutedInk}>{state.tasks.length ? 'All tasks are complete.' : 'Add a task to get started.'}</Copy>}
        </Section>
      </Enter>

      {plan && <Enter index={3}>
        <Section title="Focus blocks" action={<Action label="Review plan" mode="text" onPress={() => router.push('/plan')} />}>
          {focusBlocks.map((block) => (
            <View key={block.taskId} style={s.row}>
              <Copy kind="mono" color={C.mutedInk} style={styles.time}>{blockTime(block.startMinute)}</Copy>
              <View style={[s.flex, s.inset, s.row, { backgroundColor: taskCategories[block.task.category].tint }]}>
                <Copy kind="label" style={s.flex}>{block.task.title}</Copy>
                <Copy kind="mono">{block.minutes} min</Copy>
              </View>
            </View>
          ))}
          {!focusBlocks.length && <Copy color={C.mutedInk}>No focus blocks selected for today.</Copy>}
        </Section>
      </Enter>}
      <Section title="Other tasks" action={<Action label="Add task" mode="text" onPress={addTask} />}>
        {!!otherTasks.length && <View style={styles.otherTasks}>
          {otherTasks.map((task, index) => <TodayTaskRow key={task.id} task={task} divider={index > 0} onToggle={toggleTask}
            onFocus={task.done ? undefined : startFocus} />)}
        </View>}
      </Section>

      <Enter index={4}>
        <ResponsiveGrid minimumItemWidth={140 * Math.max(1, window.fontScale)} maxColumns={2} gap={12}>
          <Pressable accessibilityRole="button" accessibilityLabel="Brain dump" style={[s.card, s.flex, styles.shortcut, { backgroundColor: C.violetTint }]} onPress={() => router.push('/brain-dump')}>
            <Icon name="edit-note" color={C.violetInk} />
            <Copy kind="label">Brain dump</Copy>
            <Copy kind="caption" color={C.violetInk}>Turn rough notes into tasks</Copy>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Reflect" style={[s.card, s.flex, styles.shortcut, { backgroundColor: C.sunTint }]} onPress={() => router.push('/reflection')}>
            <Icon name="bedtime" color={C.sunInk} />
            <Copy kind="label">Reflect</Copy>
            <Copy kind="caption" color={C.sunInk}>One minute, optional</Copy>
          </Pressable>
        </ResponsiveGrid>
      </Enter>
    </Page>
  );
}

type EditableBlock = { task: TodayTask; start: string; duration: string; selected: boolean };

function editableBlock(task: TodayTask, startMinute: number, minutes: number, selected: boolean): EditableBlock {
  const hours = Math.floor(startMinute / 60);
  const minute = String(startMinute % 60).padStart(2, '0');
  return { task, start: hours + ':' + minute, duration: String(minutes), selected };
}

function defaultBlocks(tasks: TodayTask[], approved: PlanBlock[] = []) {
  const approvedTasks = new Map(approved.map((block) => [block.taskId, block]));
  return [
    ...tasks.filter((task) => approvedTasks.has(task.id)),
    ...tasks.filter((task) => !approvedTasks.has(task.id)),
  ].map((task, index) => {
    const block = approvedTasks.get(task.id);
    return editableBlock(task, block?.startMinute ?? Math.min(1260, 540 + index * 40), block?.minutes ?? task.minutes ?? 25, !!block);
  });
}

function approvedBlocks(rows: EditableBlock[]) {
  const blocks: PlanBlock[] = [];
  for (const row of rows.filter((item) => item.selected)) {
    const start = /^(\d{1,2}):([0-5]\d)$/.exec(row.start);
    if (!start || !/^\d+$/.test(row.duration)) return null;
    const startMinute = Number(start[1]) * 60 + Number(start[2]);
    const minutes = Number(row.duration);
    if (minutes < 5 || minutes > 120 || startMinute + minutes > 1440) return null;
    blocks.push({ taskId: row.task.id, startMinute, minutes });
  }
  blocks.sort((a, b) => a.startMinute - b.startMinute);
  return blocks.some((block, index) => index > 0 && blocks[index - 1].startMinute + blocks[index - 1].minutes > block.startMinute) ? null : blocks;
}

export function PlanScreen() {
  const { manual } = useLocalSearchParams<{ manual?: string }>();
  const { state, setState } = usePreview();
  const date = localDate(useLocalToday());
  const plan = state.planned?.date === date ? state.planned : null;
  const tasks = state.tasks.filter((item) => !item.done || plan?.blocks.some((block) => block.taskId === item.id));
  const draft = state.planDraft?.date === date ? state.planDraft : null;
  const rows = defaultBlocks(tasks, plan?.blocks).map((row) => {
    const edit = draft?.rows.find((item) => item.taskId === row.task.id);
    return edit ? { ...row, ...edit } : row;
  });
  const [editing, setEditing] = useState(manual === '1');
  const source = draft ? draft.source : manual === '1' ? undefined : plan?.source;

  function saveDraft(nextRows: EditableBlock[], nextSource: InferenceSource | undefined) {
    const rows = nextRows.map(({ task, start, duration, selected }) => ({ taskId: task.id, start, duration, selected }));
    setState((current) => ({ ...current, planDraft: { date, rows, source: nextSource } }));
  }
  const { busy, error, run, reviewInput, finishReview } = useAiAction();
  const started = useRef(false);

  function generate() {
    if (!state.aiMode) {
      router.push({ pathname: '/ai-privacy', params: { origin: 'plan' } });
      return;
    }
    const inputs = tasks.filter((task) => !task.done).slice(0, 12);
    if (!inputs.length) return;
    void run((review) => aiService.planDay(inputs.map(({ title, minutes }) => ({ title, minutes })),
      state.habits.slice(0, 8).map((habit) => habit.title), state.aiMode, review), ({ data, source }) => {
      saveDraft(defaultBlocks(tasks, data.map(({ taskNumber, ...block }) => ({ ...block, taskId: inputs[taskNumber - 1].id }))), source);
      setEditing(false);
    });
  }

  useEffect(() => {
    if (started.current || !state.aiMode || manual === '1' || plan || draft || !tasks.some((task) => !task.done)) return;
    started.current = true;
    generate();
  });

  const blocks = approvedBlocks(rows);
  const enabled = blocks && blocks.length > 0;
  function editRow(index: number, change: Partial<EditableBlock>) {
    saveDraft(rows.map((row, position) => position === index ? { ...row, ...change } : row), source);
  }

  return (
    <Page contentStyle={styles.planContent} footer={!busy && !!rows.length && (
      <View style={s.stack}>
        <View style={s.row}>
          <Action label={editing ? 'Finish editing' : 'Edit plan'} mode="secondary" style={s.flex} onPress={() => setEditing(!editing)} />
          <Approve label="Apply plan" disabled={!enabled} onApprove={() => {
            if (!enabled) return;
            setState((current) => ({ ...current, planned: { date, blocks, source }, planDraft: null }));
            router.dismissTo('/today');
          }} />
        </View>
      </View>
    )}>
      <Header title={source ? 'Your plan for today' : 'Plan your day'} trailing={source && <SourceChip source={source} />} />
      {busy ? <View accessibilityRole="progressbar" style={s.stack}>
        <Copy kind="label" color={C.violetInk}>Thinking</Copy>
        <Shimmer height={82} />
      </View> : <>
        {error && <Notice title={error} danger>
          <Action label="Plan manually" mode="text" onPress={() => { saveDraft(rows, undefined); setEditing(true); }} />
        </Notice>}
        {!rows.length ? <Notice title="Add a task before planning">
          <Action label="Add a task" mode="text" onPress={() => router.replace({ pathname: '/brain-dump', params: { manual: '1' } })} />
        </Notice> : <>
          <Copy color={C.mutedInk}>Choose focus blocks and review them before applying.</Copy>
          {!blocks && <Copy color={C.violetInk}>Use 24-hour start times and non-overlapping blocks of 5 to 120 minutes.</Copy>}
          {rows.map((row, index) => {
            if (!editing && !row.selected) return null;
            const area = taskCategories[row.task.category];
            return <Enter key={row.task.id} index={index} style={[s.card, { backgroundColor: area.tint }]}>
              <View style={s.row}>
                {editing && <Check label={'Include ' + row.task.title} checked={row.selected} onPress={() => editRow(index, { selected: !row.selected })} />}
                <Copy kind="label" style={s.flex}>{row.task.title}</Copy>
                {!editing && <Chip tint={C.surface} label={row.start + ' · ' + row.duration + ' min'} mono />}
              </View>
              {editing && row.selected && <View style={s.row}>
                <View style={s.flex}><Field label="Start (HH:MM)" value={row.start} maxLength={5} onChangeText={(start) => editRow(index, { start })} /></View>
                <View style={s.flex}><Field label="Minutes" value={row.duration} keyboardType="number-pad" maxLength={3} onChangeText={(duration) => editRow(index, { duration })} /></View>
              </View>}
            </Enter>;
          })}
          {!editing && !rows.some((row) => row.selected) && <Action label="Choose blocks manually" mode="secondary" onPress={() => setEditing(true)} />}
          {tasks.some((task) => !task.done) && <Action label="Suggest a plan with AI" icon="sparkle" mode="text" onPress={generate} />}
        </>}
      </>}
      <CloudInputReview input={reviewInput} onDecide={finishReview} />
    </Page>
  );
}

const prompts = ['What went well', 'What got in the way', 'First step for tomorrow'];
const promptHints = ['What went well today?', 'What made it harder to focus?', 'What is your first step tomorrow?'];

export function ReflectionScreen() {
  const { state, setState } = usePreview();
  const [draft, setDraft] = useState(state.reflectionDraft || state.reflection);
  const [prompt, setPrompt] = useState(0);
  const close = () => goBack();

  return (
    <Sheet onClose={close} footer={<View style={s.row}>
        <Action label="Skip" mode="text" style={s.flex} onPress={close} />
        <Action label="Save reflection" style={s.flex} disabled={!draft.trim()} onPress={() => {
          setState((current) => ({ ...current, reflection: draft.trim(), reflectionDraft: '' }));
          close();
        }} />
      </View>}>
      <Tile icon="bedtime" tint={C.sunTint} color={C.sunInk} size={52} />
      <View style={s.tight}>
        <Copy kind="title" header>How did today go?</Copy>
        <Copy color={C.mutedInk}>A minute is enough. Skip it any time.</Copy>
      </View>
      <View style={s.wrap}>
        {prompts.map((label, index) => <Choice key={label} label={label} selected={prompt === index} onPress={() => setPrompt(index)} />)}
      </View>
      <Field label="Your reflection" value={draft} onChangeText={(text) => {
        setDraft(text);
        setState((current) => ({ ...current, reflectionDraft: text }));
      }} placeholder={promptHints[prompt]} multiline maxLength={280} style={s.multiline} />
      <Copy kind="mono" color={C.mutedInk} style={styles.count}>{draft.length} of 280</Copy>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  avatar: { minWidth: 48, minHeight: 48, borderRadius: 24, backgroundColor: C.sunTint, alignItems: 'center', justifyContent: 'center' },
  hero: { minHeight: 176, borderRadius: 32, padding: 20, gap: 9, backgroundColor: C.ink, overflow: 'hidden' },
  heroArt: { aspectRatio: 112 / 104, position: 'absolute', top: -19, right: -22 },
  heroCopy: { width: '82%', maxWidth: 270 },
  heroAction: { alignSelf: 'flex-start', marginTop: 5 },
  progress: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 4, backgroundColor: C.surface },
  ringFrame: { width: 20, height: 20, overflow: 'hidden' },
  rings: { width: 20, height: 140 },
  otherTasks: { borderRadius: 24, overflow: 'hidden', backgroundColor: C.surface },
  shortcut: { alignSelf: 'stretch', minHeight: 108, justifyContent: 'space-between' },
  time: { flexBasis: '18%', flexShrink: 1 },
  count: { textAlign: 'right' },
  planContent: { gap: 12 },
});
