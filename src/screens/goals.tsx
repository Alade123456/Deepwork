import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Enter, useMotionReduced } from '@/components/preview-motion';
import { InferenceChooser } from '@/components/inference-chooser';
import { Action, Approve, AreaChip, C, Check, Chip, Choice, Copy, Fab, Field, Header, Icon, IconButton, Notice, Page, Section, Sheet, SourceChip, Tile, goBack, s } from '@/components/preview-ui';
import { SwipeToDeleteCard, TaskUndoBar } from '@/components/swipe-delete-card';
import { coachQuestions, weekDays, type Area, type Goal, type GoalFields } from '@/data/deep-work-preview';
import { taskFromTitle, usePreview } from '@/data/preview-state';
import { taskCategories } from '@/data/today-preview';
import { useAiAction } from '@/hooks/use-ai-action';
import { useTaskDelete } from '@/hooks/use-task-delete';
import { aiService } from '@/lib/ai-service';
import type { InferenceSource } from '@/lib/deep-work-native';

import { ResponsiveGrid } from '@/layout/primitives';
import { useWindowClass } from '@/layout/window';

const areas: Area[] = ['Work', 'Study', 'Creative', 'Personal'];

export function GoalsScreen() {
  const { state } = usePreview();
  const [filter, setFilter] = useState<Area | 'All'>('All');
  const goals = state.goals.filter((goal) => filter === 'All' || filter === goal.area);
  const { fontScale } = useWindowClass();

  return (
    <Page tab footer={<Fab label="Add goal" onPress={() => router.push('/goal/new')} />}>
      <Enter style={s.tight}>
        <Copy kind="title" header>Goals</Copy>
        <Copy color={C.mutedInk}>{state.goals.length} active, 1 due soon</Copy>
      </Enter>
      <View style={s.wrap}>
        {(['All', ...areas] as const).map((area) => (
          <Choice key={area} label={area} selected={filter === area} onPress={() => setFilter(area)}
            dot={area === 'All' ? undefined : taskCategories[area].dot} />
        ))}
      </View>
      <ResponsiveGrid minimumItemWidth={144 * Math.max(1, fontScale)} maxColumns={3} gap={12} masonry>
        {goals.map((goal, index) => (
          <Enter key={goal.id} index={index}>
            <Pressable accessibilityRole="button" accessibilityLabel={goal.title}
              onPress={() => router.push({ pathname: '/goal/[id]', params: { id: goal.id } })}
              style={({ pressed }) => [s.card, styles.goalCard, { backgroundColor: taskCategories[goal.area].tint }, pressed && s.pressed]}>
              <AreaChip area={goal.area} white />
              <Copy kind="section">{goal.title}</Copy>
              {goal.id === 'demo' && <Chip label="3 days left" tint={C.sunTint} color={C.sunInk} />}
              <View style={styles.cardFooter}>
                <GoalProgress value={goal.progress} area={goal.area} size={41} />
                {!!goal.deadline && <Copy kind="caption" color={taskCategories[goal.area].ink}>Due {goal.deadline}</Copy>}
              </View>
            </Pressable>
          </Enter>
        ))}
      </ResponsiveGrid>
      {!goals.length && <Copy color={C.mutedInk}>No goals in this area yet.</Copy>}
    </Page>
  );
}

export function AddGoalScreen() {
  const { state, setState } = usePreview();
  function guide() {
    router.replace(state.aiMode ? '/goal/coach' : { pathname: '/ai-privacy', params: { origin: 'coach' } });
  }

  return (
    <Sheet expanded onClose={() => goBack('/goals')} footer={<View style={s.tight}>
        {state.reviewDraft && <Action label="Resume goal review" mode="text"
        onPress={() => router.replace({ pathname: '/goal/review', params: { mode: state.reviewDraft?.source ? 'guided' : 'manual' } })} />}
      <Action label="Cancel" mode="text" onPress={() => goBack('/goals')} />
      </View>}>
      <Tile icon="track-changes" size={52} />
      <View style={s.tight}>
        <Copy kind="title" header>New goal</Copy>
        <Copy color={C.mutedInk}>Start with an idea. We’ll turn it into something you can measure.</Copy>
      </View>
      <Pressable accessibilityRole="button" aria-label="Guide me with AI" onPress={guide} style={[s.card, s.row, styles.guided]}>
        <Tile icon="sparkle" tint={C.violet} color={C.surface} />
        <View style={[s.flex, s.tight]}>
          <Copy kind="label">Guide me with AI</Copy>
          <Chip label="Recommended" tint={C.sunTint} color={C.sunInk} />
          <Copy kind="caption">Answer four short questions and review an editable goal proposal.</Copy>
        </View>
        <Icon name="chevron-right" />
      </Pressable>
      <Pressable accessibilityRole="button" aria-label="I'll write it myself" onPress={() => {
        setState((current) => ({ ...current, reviewDraft: null }));
        router.replace({ pathname: '/goal/review', params: { mode: 'manual' } });
      }} style={[s.card, s.row, styles.outlined]}>
        <Tile icon="edit" tint={C.mutedSurface} color={C.ink} />
        <View style={[s.flex, s.tight]}>
          <Copy kind="label">I’ll write it myself</Copy>
          <Copy kind="caption">Set the outcome, measure and deadline yourself.</Copy>
        </View>
        <Icon name="chevron-right" />
      </Pressable>
    </Sheet>
  );
}

export function GoalCoachScreen() {
  const { state, setState } = usePreview();
  const { busy, error, run, choosing, finishChoice } = useAiAction();
  const [suggestions, setSuggestions] = useState<{ step: number; answers: string[]; source: InferenceSource }>();
  const step = state.coachStep;
  const setStep = (coachStep: number) => setState((current) => ({ ...current, coachStep }));
  const question = coachQuestions[step];
  const answer = state.answers[step] ?? '';

  const write = (value: string) => setState((current) => ({
    ...current,
    answers: current.answers.map((text, index) => step === index ? value : text),
  }));
  function next() {
    if (step < coachQuestions.length - 1) {
      setStep(step + 1);
      return;
    }
    void run((review) => aiService.buildGoal(state.answers, state.aiMode, review), ({ data, source }) => {
      const { milestones, tasks, ...fields } = data;
      setState((current) => ({ ...current, reviewDraft: {
        id: 'goal-' + Date.now(),
        fields: { ...fields, area: 'Personal' },
        milestones: [...new Set(milestones)].map((title) => ({ title, date: '', done: false })),
        tasks: [...new Set(tasks)].map((title) => taskFromTitle(title)),
        source,
      } }));
      router.push({ pathname: '/goal/review', params: { mode: 'guided' } });
    });
  }

  function manual() {
    const [outcome, measure, feasibility, deadline] = state.answers;
    setState((current) => ({ ...current, reviewDraft: {
      id: current.reviewDraft?.id ?? 'goal-' + Date.now(),
      fields: { title: outcome, outcome, measure, feasibility, relevance: '', deadline, area: 'Personal' },
      milestones: [], tasks: [],
    } }));
    router.push({ pathname: '/goal/review', params: { mode: 'manual' } });
  }

  return (
    <Page contentStyle={styles.coachContent} footer={
      <>
        <Action label={busy ? 'Thinking' : step === coachQuestions.length - 1 ? 'Build goal' : 'Next'}
          onPress={next} disabled={busy || (step === coachQuestions.length - 1 ? !state.answers[0].trim() : !answer.trim())} />
        {step < coachQuestions.length - 1 && <Action label="Skip question" mode="text" onPress={next} disabled={busy} />}
        {step === coachQuestions.length - 1 && <Action label="Write goal manually" mode="text" onPress={manual} disabled={busy} />}
      </>
    }>
      <View style={s.row}>
        <IconButton label="Go back" icon="arrow-back" onPress={() => step > 0 ? setStep(step - 1) : goBack('/goals')} />
        <View style={[s.flex, s.tight]}>
          <View style={styles.stepRail}>
            {coachQuestions.map((item, index) => <View key={item.title} style={[styles.stepBar, index <= step && { backgroundColor: C.violet }]} />)}
          </View>
          <Copy kind="caption" color={C.mutedInk}>Question {step + 1} of {coachQuestions.length}</Copy>
        </View>
      </View>
      {!!step && !!state.answers[0] && <Chip label={`Outcome: ${state.answers[0]}`} icon="check-circle" filled tint={C.surface} />}
      <Enter key={step} style={s.stack}>
        <Copy kind="title" header>{question.title}</Copy>
        <Copy color={C.mutedInk}>{question.hint}</Copy>
        <Field label="Your answer" value={answer} onChangeText={write} editable={!busy} multiline maxLength={200} style={[s.multiline, styles.activeField]} />
        <Copy kind="mono" color={C.mutedInk} style={styles.endText}>{answer.length} of 200</Copy>
        {suggestions?.step === step && <View style={s.wrap}>
          <SourceChip source={suggestions.source} />
          {suggestions.answers.map((suggestion) => <Choice key={suggestion} label={suggestion} selected={answer === suggestion} onPress={() => { if (!busy) write(suggestion); }} />)}
        </View>}
        <Action label="Suggest answers" icon="sparkle" mode="text" disabled={busy} onPress={() => {
          void run((review) => aiService.coachSuggestions(question.title, state.answers.slice(0, step), state.aiMode, review),
            ({ data, source }) => setSuggestions({ step, answers: [...new Set(data)], source }));
        }} />
        {!!error && <Notice title={error} danger><Action label="Write goal manually" mode="text" onPress={manual} /></Notice>}
      </Enter>
      <InferenceChooser open={choosing} onDecide={finishChoice} />
    </Page>
  );
}

const fieldLabels = [
  ['title', 'Your goal'], ['outcome', 'Outcome'], ['measure', 'Measure'], ['feasibility', 'Feasibility'],
  ['relevance', 'Relevance'], ['deadline', 'Deadline'],
] as const;

export function GoalReviewScreen() {
  const { mode, id } = useLocalSearchParams<{ mode?: string; id?: string }>();
  const { state, setState } = usePreview();
  const existing = state.goals.find((goal) => goal.id === id);
  const draft = existing ? null : state.reviewDraft;
  const [source] = useState(draft?.source);
  const guided = mode === 'guided' && !!source;
  const [goalId] = useState(() => existing?.id ?? draft?.id ?? `goal-${Date.now()}`);
  const [fields, setFields] = useState<GoalFields>(() => existing ?? draft?.fields ?? {
    title: '', area: 'Personal', outcome: '', measure: '', feasibility: '', relevance: '', deadline: '',
  });
  const [editing, setEditing] = useState(!guided);
  const [milestones, setMilestones] = useState(() => existing?.milestones ?? draft?.milestones ?? []);
  const [tasks, setTasks] = useState(() => draft?.tasks ?? []);
  const [selectedM, selectM] = useState(milestones.map((item) => item.title));
  const [selectedT, selectT] = useState(tasks.map((item) => item.id));
  function toggle(value: string, selected: string[], set: (values: string[]) => void) {
    set(selected.includes(value) ? selected.filter((item) => item !== value) : [...selected, value]);
  }
  function update(field: typeof fieldLabels[number][0] | 'area', value: string) {
    const nextFields = { ...fields, [field]: value };
    setFields(nextFields);
    saveDraft(nextFields, milestones, tasks);
  }
  function saveDraft(nextFields: GoalFields, nextMilestones: Goal['milestones'], nextTasks: typeof tasks) {
    if (!existing) setState((current) => ({
      ...current, reviewDraft: { id: goalId, fields: nextFields, milestones: nextMilestones, tasks: nextTasks, source },
    }));
  }
  function save() {
    const approvedTasks = tasks.filter((task) => selectedT.includes(task.id) && task.title.trim())
      .map((task) => ({ ...task, title: task.title.trim(), category: fields.area }));
    const goal: Goal = {
      ...existing, ...fields, id: goalId, title: fields.title.trim(), progress: existing?.progress ?? 0,
      milestones: milestones.filter((item) => selectedM.includes(item.title)),
      taskIds: [...(existing?.taskIds ?? []), ...approvedTasks.map((task) => task.id)],
    };
    setState((current) => ({
      ...current,
      goals: current.goals.some((item) => item.id === goalId) ? current.goals.map((item) => item.id === goalId ? goal : item) : [...current.goals, goal],
      tasks: [...current.tasks, ...approvedTasks.filter((task) => !current.tasks.some((item) => item.id === task.id))],
      reviewDraft: null, coachStep: 0, answers: coachQuestions.map(() => ''),
    }));
    if (existing) goBack('/goals');
    else {
      router.dismissTo('/goals');
      router.push({ pathname: '/goal/[id]', params: { id: goalId } });
    }
  }

  return (
    <Page contentStyle={styles.detailContent} footer={
      <View style={s.stack}>
        <Copy kind="caption" color={C.mutedInk} style={s.center}>Nothing is saved until you approve.</Copy>
        <View style={s.row}>
          <Action label={editing ? 'Preview' : 'Edit'} mode="secondary" style={s.flex} onPress={() => setEditing(!editing)} />
          <Approve label="Approve and save" disabled={!fields.title.trim()} onApprove={save} />
        </View>
      </View>
    }>
      <Header title={existing ? 'Edit goal' : 'Review your goal'} back={() => goBack('/goals')} trailing={source && <SourceChip source={source} />} />
      {editing ? (
        <View style={s.stack}>
          {fieldLabels.map(([key, label]) => <Field key={key} label={label} value={fields[key]} maxLength={key === 'title' ? 100 : 180} onChangeText={(value) => update(key, value)} />)}
          <Copy kind="label">Area</Copy>
          <View style={s.wrap}>
            {areas.map((area) => <Choice key={area} label={area} selected={fields.area === area} onPress={() => update('area', area)} dot={taskCategories[area].dot} />)}
          </View>
          {!guided && !existing && <Action mode="text" label="Add milestone" onPress={() => {
            const title = `Milestone ${milestones.length + 1}`;
            const nextMilestones = [...milestones, { title, date: '', done: false }];
            setMilestones(nextMilestones);
            saveDraft(fields, nextMilestones, tasks);
            selectM([...selectedM, title]);
          }} />}
        </View>
      ) : (
        <>
          <View style={[s.card, styles.goalHero]}>
            <Copy kind="caption" color={C.mutedOnDark}>Your goal</Copy>
            <Copy kind="heading" color={C.surface}>{fields.title || 'Name your goal'}</Copy>
          </View>
          <View style={s.card}>
            {fieldLabels.slice(1).map(([key, label], index) => (
              <View key={key} style={[s.row, styles.fieldRow, index > 0 && s.rule]}>
                <Copy color={C.mutedInk}>{label}</Copy>
                <Copy kind="label" style={[s.flex, styles.endText]}>{fields[key] || 'To be set'}</Copy>
              </View>
            ))}
          </View>
        </>
      )}
      {!!milestones.length && (
        <Section title="Milestones">
          {milestones.map((item, index) => <Enter key={index} index={index} style={[s.card, s.row, styles.compactCard]}>
            <Check checked={selectedM.includes(item.title)} label={item.title} onPress={() => toggle(item.title, selectedM, selectM)} />
            {editing && !existing ? (
              <View style={s.flex}><Field label="Milestone" value={item.title} onChangeText={(text) => {
                const nextMilestones = milestones.map((milestone, i) => i === index ? { ...milestone, title: text } : milestone);
                setMilestones(nextMilestones);
                saveDraft(fields, nextMilestones, tasks);
                selectM(selectedM.map((entry) => entry === item.title ? text : entry));
              }} /></View>
            ) : <Copy kind="label" style={[s.flex, !selectedM.includes(item.title) && s.disabled]}>{item.title}</Copy>}
            {!!item.date && <Copy kind="mono" color={C.mutedInk}>{item.date}</Copy>}
          </Enter>)}
        </Section>
      )}
      {!!tasks.length && (
        <Section title="First tasks">
          {tasks.map((item, index) => <Enter key={item.id} index={index} style={[s.card, s.row, styles.compactCard]}>
            <Check checked={selectedT.includes(item.id)} label={item.title} onPress={() => toggle(item.id, selectedT, selectT)} />
            <View style={[s.flex, s.tight, !selectedT.includes(item.id) && s.disabled]}>
              {editing ? <Field label="Task name" value={item.title} maxLength={120} onChangeText={(title) => {
                const nextTasks = tasks.map((task) => task.id === item.id ? { ...task, title } : task);
                setTasks(nextTasks);
                saveDraft(fields, milestones, nextTasks);
              }} /> : <Copy kind="label">{item.title}</Copy>}
            </View>
          </Enter>)}
        </Section>
      )}
    </Page>
  );
}

function GoalProgress({ value, area, size }: { value: number; area: Area; size: number }) {
  const color = taskCategories[area];
  const reduced = useMotionReduced();
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.value = reduced ? value : withTiming(value, { duration: 500 });
  }, [progress, reduced, value]);
  const ringStyle = useAnimatedStyle(() => {
    const percent = progress.value;
    return {
      borderTopColor: percent > 0 ? color.dot : color.tint,
      borderRightColor: percent > 25 ? color.dot : color.tint,
      borderBottomColor: percent > 50 ? color.dot : color.tint,
      borderLeftColor: percent > 75 ? color.dot : color.tint,
      transform: [{ rotate: `${percent * 1.8 - 55}deg` }],
    };
  });
  return (
    <View style={[styles.progressRing, { width: size, height: size, borderRadius: size / 2 }]} accessible accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: value }}>
      <Animated.View style={[styles.goalRingBorder, { borderRadius: size / 2, borderWidth: size > 50 ? 6 : 3 }, ringStyle]} />
      <Copy kind={size > 50 ? 'label' : 'caption'}>{value}%</Copy>
    </View>
  );
}

export function GoalDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, setState } = usePreview();
  const [menu, setMenu] = useState(false);
  const { deleted, deleteTask, undoDelete, dismissUndo } = useTaskDelete();
  const goal = state.goals.find((item) => item.id === id);
  if (!goal) return <Page><Header title="Goal unavailable" back={() => goBack('/goals')} /><Copy>This goal isn’t in the current preview session.</Copy></Page>;
  const tasks = state.tasks.filter((task) => goal.taskIds.includes(task.id));
  const total = tasks.filter((task) => task.done).length;
  const progress = goal.progress;
  const focusTask = tasks.find((task) => !task.done);
  const focus = () => router.push({ pathname: '/focus/setup', params: { goalId: goal.id, taskId: focusTask?.id ?? '' } });
  const minutes = Math.floor((goal.focusedMs ?? (goal.id === 'brand' ? 205 * 60_000 : 0)) / 60_000);

  function toggleMilestone(index: number) {
    setState((current) => ({
      ...current,
      goals: current.goals.map((item) => {
        if (item.id !== id) return item;
        const milestones = item.milestones.map((milestone, i) => i === index ? { ...milestone, done: !milestone.done } : milestone);
        return { ...item, milestones, progress: Math.round(100 * milestones.filter((milestone) => milestone.done).length / milestones.length) };
      }),
    }));
  }

  return (
    <Page contentStyle={styles.detailContent} footer={<Action icon="play-arrow" filled label="Start focus" onPress={focus} />}>
      <View style={s.row}>
        <IconButton icon="arrow-back" label="Go back" onPress={() => goBack('/goals')} />
        <View style={s.flex} />
        <IconButton icon="edit" label="Edit goal" onPress={() => router.push({ pathname: '/goal/review', params: { id } })} />
        <IconButton icon="more-vert" label="More goal actions" onPress={() => setMenu(!menu)} />
      </View>
      {menu && <Action label="Back to goals" mode="secondary" onPress={() => router.dismissTo('/goals')} />}
      <Enter style={s.tight}>
        <AreaChip area={goal.area} />
        <Copy kind="title" header>{goal.title}</Copy>
        {!!goal.deadline && <Copy kind="mono" color={C.mutedInk}>Due {goal.deadline}</Copy>}
      </Enter>

      <Enter index={1} style={s.card}>
        <View style={s.row}>
          <GoalProgress value={progress} area={goal.area} size={72} />
          <View style={[s.flex, s.tight]}>
            <Copy kind="label">Tasks</Copy>
            <View style={styles.barTrack}><View style={[styles.barFill, { width: `${tasks.length ? (total / tasks.length) * 100 : 0}%` }]} /></View>
            <Copy kind="mono">{total} of {tasks.length} done</Copy>
          </View>
        </View>
        <Copy kind="label">Outcome progress</Copy>
        <Copy color={C.mutedInk}>{goal.measure || goal.outcome || 'Track your outcome through milestones.'}</Copy>
        <Copy kind="caption" color={C.mutedInk}>Outcome moves when milestones are met. Tasks track the work behind them.</Copy>
      </Enter>

      <Section title="Milestones">
        <View style={s.card}>
          {goal.milestones.map((item, index) => <View key={`${item.title}-${index}`} style={s.row}>
            <Check checked={item.done} label={item.title} round sun onPress={() => toggleMilestone(index)} />
            <Copy style={s.flex}>{item.title}</Copy><Copy kind="mono" color={C.mutedInk}>{item.date}</Copy>
          </View>)}
          {!goal.milestones.length && <Copy color={C.mutedInk}>No milestones for this goal yet.</Copy>}
        </View>
      </Section>

      <Section title="Focus this week">
        <View style={s.card}>
          <View style={s.wrap}>
            <Copy kind="number">{Math.floor(minutes / 60)} h {minutes % 60} min</Copy>
            <Copy kind="caption" color={C.mutedInk}>focused on this goal</Copy>
          </View>
          <View style={styles.week}>
            {weekDays.map((day, index) => <Enter key={day} index={index} style={styles.weekColumn}>
              <View style={[styles.weekTrack, { backgroundColor: taskCategories[goal.area].tint }]}>
                <View style={[styles.weekFill, { backgroundColor: taskCategories[goal.area].dot, height: minutes && index < 5 ? `${[32, 54, 29, 78, 42][index]}%` : 0 }]} />
              </View>
              <Copy kind="caption" color={C.mutedInk}>{day[0]}</Copy>
            </Enter>)}
          </View>
        </View>
      </Section>

      <Section title="Next tasks">
        {deleted && <TaskUndoBar title={deleted.task.title} onUndo={undoDelete} onDismiss={dismissUndo} />}
        {tasks.map((task) => (
          <SwipeToDeleteCard key={task.id} radius={24} label={task.title} task={task} onDelete={() => deleteTask(task.id)}>
            <View style={[s.card, s.row, styles.compactCard]}>
              <Check checked={task.done} label={task.title} sun round onPress={() => setState((current) => ({
                ...current, tasks: current.tasks.map((item) => item.id === task.id ? { ...item, done: !item.done } : item),
              }))} />
              <View style={[s.flex, s.tight]}>
                <Copy kind="label">{task.title}</Copy>
                {!!task.minutes && <Chip label={`${task.minutes} min`} mono />}
              </View>
            </View>
          </SwipeToDeleteCard>
        ))}
        {!tasks.length && <Copy color={C.mutedInk}>No tasks linked to this goal yet.</Copy>}
      </Section>
    </Page>
  );
}

const styles = StyleSheet.create({
  goalCard: { minHeight: 172, justifyContent: 'space-between', padding: 14 },
  cardFooter: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 6 },
  guided: { backgroundColor: C.violetTint, borderWidth: 1.5, borderColor: C.violet },
  outlined: { borderWidth: 1, borderColor: C.hairline },
  coachContent: { flexGrow: 1, justifyContent: 'flex-end', gap: 16, paddingBottom: 14 },
  stepRail: { flexDirection: 'row', gap: 4 },
  stepBar: { flex: 1, height: 4, borderRadius: 2, backgroundColor: C.hairline },
  activeField: { borderColor: C.violet },
  endText: { textAlign: 'right' },
  fieldRow: { minHeight: 48 },
  goalHero: { backgroundColor: C.ink, borderRadius: 28, padding: 20 },
  compactCard: { minHeight: 56, paddingLeft: 4, paddingVertical: 3 },
  detailContent: { gap: 18 },
  progressRing: { alignItems: 'center', justifyContent: 'center', backgroundColor: C.surface },
  goalRingBorder: { ...StyleSheet.absoluteFill },
  barTrack: { height: 8, borderRadius: 8, backgroundColor: C.sunTint, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 8, backgroundColor: C.sun },
  week: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-around', gap: 6 },
  weekColumn: { alignItems: 'center', gap: 5 },
  weekTrack: { width: 12, height: 48, borderRadius: 12, overflow: 'hidden', justifyContent: 'flex-end' },
  weekFill: { width: '100%', borderRadius: 12 },
});
