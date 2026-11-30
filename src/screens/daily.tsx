import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { InferenceChooser } from '@/components/inference-chooser';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { PlanBlockSheet, PlanEditRow, PlanTimelineRow } from '@/components/plan-timeline';
import { Enter, Shimmer, useMotionReduced } from '@/components/preview-motion';
import { Action, Approve, C, Choice, Copy, Field, Header, Icon, Notice, Page, Section, Sheet, SourceChip, Tile, goBack, s } from '@/components/preview-ui';
import { SwipeToDeleteCard, TaskUndoBar } from '@/components/swipe-delete-card';
import { TodayTaskRow } from '@/components/today-task-row';
import { images } from '@/constants/images';
import { blockTime, localDate, useLocalToday } from '@/data/dates';
import type { HabitDraftSlot } from '@/data/deep-work-preview';
import {
  PLAN_DEFAULT_TASK_MINUTES,
  buildPlanRows,
  buildPlanTimeline,
  formatMinuteInput,
  resolveHabitSlots,
  selectDueHabits,
  suggestFreeSlotForItem,
  swapPlanItems,
  validateApprovedBlocks,
  type EditablePlanRow,
  type PlanSwapTarget,
} from '@/data/plan-preview';
import { usePreview } from '@/data/preview-state';
import { formatTodayDate, greetingForHour, selectTodayTasks, taskCategories, toggleTodayTask } from '@/data/today-preview';
import { useAiAction } from '@/hooks/use-ai-action';
import { useTaskDelete } from '@/hooks/use-task-delete';
import { aiService } from '@/lib/ai-service';
import type { InferenceSource } from '@/lib/deep-work-native';

import { ResponsiveGrid } from '@/layout/primitives';
import { Layout, rs } from '@/layout/metrics';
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
  const { priorities, otherTasks } = selectTodayTasks(state.tasks);
  const firstName = account?.displayName?.trim().split(/\s+/)[0];

  const startFocus = (taskId: string) => router.push({ pathname: '/focus/setup', params: { taskId } });
  const addTask = () => router.push({ pathname: '/brain-dump', params: { manual: '1' } });
  const toggleTask = (id: string, inTopThree = false) => setState((current) => ({
    ...current,
    tasks: toggleTodayTask(current.tasks, id, inTopThree),
  }));
  const { deleted, deleteTask, undoDelete, dismissUndo } = useTaskDelete();

  return (
    <Page tab footer={deleted && <TaskUndoBar title={deleted.task.title} onUndo={undoDelete} onDismiss={dismissUndo} />}>
      <Enter style={s.row}>
        <View style={[s.flex, s.tight]}>
          <Copy color={C.mutedInk}>{formatTodayDate(today)}</Copy>
          <Copy kind="title" header>{greetingForHour(today.getHours(), firstName)}</Copy>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Open settings" style={styles.avatarTouch} onPress={() => router.push('/settings')}>
          <View style={styles.avatar}>
            {firstName ? <Copy kind="heading" style={styles.avatarInitial}>{firstName[0].toUpperCase()}</Copy> : <Icon name="settings" />}
          </View>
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
            <Copy kind="heading" color={C.surface} style={styles.heroCopy}>{plan ? 'Today is planned' : 'Plan your day in one tap'}</Copy>
            <Copy color={C.mutedOnDark} style={styles.heroCopy}>A realistic schedule from your tasks, habits and free time. You review it first.</Copy>
            <Action icon="sparkle" label={plan ? 'Review plan' : 'Plan my day'} mode="sun" style={styles.heroAction}
              onPress={() => router.push('/plan')} />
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
            <SwipeToDeleteCard radius={24} label={task.title} task={{ ...task, priority: true }} onDelete={() => deleteTask(task.id)}>
              <TodayTaskRow task={task} priority onToggle={(id) => toggleTask(id, true)} onFocus={startFocus} />
            </SwipeToDeleteCard>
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
          {otherTasks.map((task, index) => (
            <SwipeToDeleteCard key={task.id} radius={0} label={task.title} task={task} onDelete={() => deleteTask(task.id)}>
              <TodayTaskRow task={task} divider={index > 0} onToggle={(id) => toggleTask(id, false)} />
            </SwipeToDeleteCard>
          ))}
        </View>}
      </Section>

      <Enter index={4}>
        <ResponsiveGrid minimumItemWidth={128 * Math.max(1, window.fontScale)} maxColumns={2} gap={12}>
          <Pressable accessibilityRole="button" accessibilityLabel="Brain dump" style={[s.card, styles.shortcut, { backgroundColor: C.violetTint }]} onPress={() => router.push('/brain-dump')}>
            <Icon name="edit-note" color={C.violet} />
            <View style={s.tight}>
              <Copy kind="heading" style={styles.toolTitle}>Brain dump</Copy>
              <Copy kind="caption" color={C.violetInk}>Turn rough notes into tasks</Copy>
            </View>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Reflect" style={[s.card, styles.shortcut, { backgroundColor: C.sunTint }]} onPress={() => router.push('/reflection')}>
            <Icon name="bedtime" color={C.sunInk} />
            <View style={s.tight}>
              <Copy kind="heading" style={styles.toolTitle}>Reflect</Copy>
              <Copy kind="caption" color={C.sunInk}>One minute, optional</Copy>
            </View>
          </Pressable>
        </ResponsiveGrid>
      </Enter>
    </Page>
  );
}

function planSummaryText(taskCount: number, habitCount: number): string {
  const parts: string[] = [];
  if (taskCount > 0) parts.push(`${taskCount} ${taskCount === 1 ? 'task' : 'tasks'}`);
  if (habitCount > 0) parts.push(`${habitCount} ${habitCount === 1 ? 'habit' : 'habits'}`);
  return `${parts.join(' and ')}. Nothing changes until you apply.`;
}

export function PlanScreen() {
  const { manual } = useLocalSearchParams<{ manual?: string }>();
  const { state, setState } = usePreview();
  const today = useLocalToday();
  const date = localDate(today);
  const plan = state.planned?.date === date ? state.planned : null;
  const tasks = state.tasks.filter((item) => !item.done || plan?.blocks.some((block) => block.taskId === item.id));
  const dueHabits = selectDueHabits(state.habits, today);
  const draft = state.planDraft?.date === date ? state.planDraft : null;
  const rows = buildPlanRows(tasks, plan?.blocks, draft?.rows);
  const habitSlots = draft?.habitSlots ?? [];
  const timeline = buildPlanTimeline(rows, dueHabits, habitSlots);
  const [editing, setEditing] = useState(manual === '1');
  const [swapTarget, setSwapTarget] = useState<PlanSwapTarget | null>(null);
  const source = draft ? draft.source : manual === '1' ? undefined : plan?.source;

  function saveDraft(
    nextRows: EditablePlanRow[],
    nextHabitSlots: HabitDraftSlot[],
    nextSource: InferenceSource | undefined,
  ) {
    setState((current) => ({
      ...current,
      planDraft: {
        date,
        rows: nextRows.map(({ task, start, duration, selected }) => ({ taskId: task.id, start, duration, selected })),
        habitSlots: nextHabitSlots,
        source: nextSource,
      },
    }));
  }

  const { busy, error, run, choosing, finishChoice } = useAiAction();
  const started = useRef(false);

  function generate() {
    if (!state.aiMode) {
      router.push({ pathname: '/ai-privacy', params: { origin: 'plan' } });
      return;
    }
    const inputs = tasks.filter((task) => !task.done).slice(0, 12);
    if (!inputs.length) return;
    void run(
      (review) => aiService.planDay(
        inputs.map(({ title, minutes }) => ({ title, minutes })),
        dueHabits.slice(0, 8).map((habit) => habit.title),
        state.aiMode,
        review,
      ),
      ({ data, source: nextSource }) => {
        const aiBlocks = data.map(({ taskNumber, ...block }) => ({ ...block, taskId: inputs[taskNumber - 1].id }));
        saveDraft(buildPlanRows(tasks, aiBlocks), [], nextSource);
        setEditing(false);
      },
    );
  }

  useEffect(() => {
    if (started.current || !state.aiMode || manual === '1' || plan || draft || !tasks.some((task) => !task.done)) return;
    started.current = true;
    generate();
  });

  const blocks = validateApprovedBlocks(rows);
  const enabled = Boolean(blocks && blocks.length > 0);
  const nextFreeMinute = swapTarget
    ? suggestFreeSlotForItem(
        rows,
        dueHabits,
        habitSlots,
        swapTarget.kind === 'task' ? swapTarget.minutes : swapTarget.minutes ?? PLAN_DEFAULT_TASK_MINUTES,
        swapTarget.kind === 'task' ? swapTarget.taskId : swapTarget.habitId,
      )
    : 570;

  function editRow(taskId: string, change: Partial<EditablePlanRow>) {
    saveDraft(
      rows.map((row) => (row.task.id === taskId ? { ...row, ...change } : row)),
      habitSlots,
      source,
    );
  }

  function saveTaskSlot(taskId: string, startMinute: number, minutes: number, selected: boolean) {
    saveDraft(
      rows.map((row) =>
        row.task.id === taskId
          ? { ...row, start: formatMinuteInput(startMinute), duration: String(minutes), selected }
          : row,
      ),
      habitSlots,
      source,
    );
  }

  function saveHabitSlot(habitId: string, startMinute: number, minutes?: number) {
    const resolved = resolveHabitSlots(rows, dueHabits, habitSlots);
    const nextHabits = resolved.map((slot) =>
      slot.habitId === habitId
        ? { habitId, startMinute, ...(minutes !== undefined ? { minutes } : {}) }
        : slot,
    );
    saveDraft(rows, nextHabits, source);
  }

  function handleSwap(from: PlanSwapTarget, to: PlanSwapTarget) {
    const swapped = swapPlanItems(rows, dueHabits, habitSlots, from, to);
    saveDraft(swapped.rows, swapped.habitSlots, source);
  }

  return (
    <Page
      contentStyle={styles.planContent}
      footerStyle={styles.planFooter}
      footer={!busy && !!rows.length && (
        <View style={s.stack}>
          <Copy kind="caption" color={!blocks ? C.dangerInk : C.mutedInk} style={s.center}>
            {!blocks
              ? 'Use valid times (e.g. 9:30 or 1:00 pm) with non-overlapping 5–120 min blocks.'
              : !enabled
                ? 'Place at least one task block to apply your plan.'
                : 'You can change any block after applying.'}
          </Copy>
          <View style={s.row}>
            <Action
              label={editing ? 'Done editing' : 'Edit plan'}
              mode="secondary"
              style={s.flex}
              onPress={() => setEditing(!editing)}
            />
            <Approve
              label="Apply plan"
              disabled={!enabled}
              onApprove={() => {
                if (!enabled || !blocks) return;
                setState((current) => ({ ...current, planned: { date, blocks, source }, planDraft: null }));
                router.dismissTo('/today');
              }}
            />
          </View>
        </View>
      )}
    >
      <Header
        title="Your plan for today"
        trailing={source && <SourceChip source={source} outlined />}
      />

      {busy ? (
        <View accessibilityRole="progressbar" style={s.stack}>
          <Copy kind="label" color={C.violetInk}>Thinking</Copy>
          <Shimmer height={72} />
          <Shimmer height={96} />
          <Shimmer height={96} />
        </View>
      ) : (
        <>
          {error && (
            <Notice title={error} danger>
              <View style={s.wrap}>
                <Action label="Try again" mode="text" onPress={generate} />
                <Action label="Edit manually" mode="text" onPress={() => { saveDraft(rows, habitSlots, undefined); setEditing(true); }} />
              </View>
            </Notice>
          )}

          {!rows.length ? (
            <Notice title="Add a task before planning">
              <Action label="Add a task" mode="text" onPress={() => router.replace({ pathname: '/brain-dump', params: { manual: '1' } })} />
            </Notice>
          ) : (
            <>
              <Copy color={C.mutedInk} style={styles.planSubtitle}>
                {planSummaryText(tasks.length, dueHabits.length)}
              </Copy>

              {editing ? (
                <View style={s.stack}>
                  {rows.map((row, index) => (
                    <PlanEditRow key={row.task.id} row={row} index={index} onEdit={editRow} />
                  ))}
                  {tasks.some((task) => !task.done) && (
                    <Action label="Suggest a plan with AI" icon="sparkle" mode="text" onPress={generate} />
                  )}
                </View>
              ) : (
                <View style={styles.timeline}>
                  {timeline.map((item, index) => (
                    <PlanTimelineRow
                      key={item.id}
                      item={item}
                      index={index}
                      isFirst={index === 0}
                      isLast={index === timeline.length - 1}
                      showConnector={timeline.length > 1}
                      onSwapPress={setSwapTarget}
                    />
                  ))}
                  {!source && tasks.some((task) => !task.done) && (
                    <Action label="Suggest a plan with AI" icon="sparkle" mode="text" onPress={generate} />
                  )}
                </View>
              )}
            </>
          )}
        </>
      )}

      <PlanBlockSheet
        target={swapTarget}
        rows={rows}
        timeline={timeline}
        nextFreeMinute={nextFreeMinute}
        onClose={() => setSwapTarget(null)}
        onSaveTask={saveTaskSlot}
        onSaveHabit={saveHabitSlot}
        onSwap={handleSwap}
      />
      <InferenceChooser open={choosing} onDecide={finishChoice} />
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
  avatarTouch: { width: Layout.touchTarget, height: Layout.touchTarget, alignItems: 'center', justifyContent: 'center' },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.sunTint, alignItems: 'center', justifyContent: 'center' },
  avatarInitial: { fontSize: 18, lineHeight: 22 },
  hero: { minHeight: 176, borderRadius: 32, padding: 20, gap: 9, backgroundColor: C.ink, overflow: 'hidden' },
  heroArt: { aspectRatio: 112 / 104, position: 'absolute', top: -19, right: -22 },
  heroCopy: { width: '82%', maxWidth: 270 },
  heroAction: { alignSelf: 'flex-start', marginTop: 5 },
  progress: { minHeight: 32, flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4, backgroundColor: C.surface },
  ringFrame: { width: 20, height: 20, overflow: 'hidden' },
  rings: { width: 20, height: 140 },
  otherTasks: { borderRadius: 24, overflow: 'hidden', backgroundColor: C.surface },
  shortcut: { alignSelf: 'stretch', flexGrow: 1, minHeight: 112, justifyContent: 'space-between' },
  toolTitle: { fontSize: 18, lineHeight: 23 },
  time: { flexBasis: '18%', flexShrink: 1 },
  count: { textAlign: 'right' },
  planContent: { gap: 14 },
  planSubtitle: { marginTop: -4 },
  timeline: { gap: 0 },
  planFooter: { borderTopWidth: 1, borderTopColor: C.hairline, backgroundColor: C.background },
});
