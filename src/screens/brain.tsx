import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { CloudInputReview } from '@/components/cloud-input-review';
import { Enter, Shimmer } from '@/components/preview-motion';
import { Action, AreaChip, C, Check, Chip, Choice, Copy, Field, Header, Icon, IconButton, Notice, Page, SourceChip, goBack, s } from '@/components/preview-ui';
import type { Area, BrainReview } from '@/data/deep-work-preview';
import { taskFromTitle, usePreview } from '@/data/preview-state';
import { appendTasksWithPriorityLimit, taskCategories, type TodayTask } from '@/data/today-preview';
import { useAiAction } from '@/hooks/use-ai-action';
import { aiService, useAiDiagnostics } from '@/lib/ai-service';

import { useWindowClass } from '@/layout/window';

const areaOptions: Area[] = ['Work', 'Creative', 'Study', 'Personal'];
const durationPresets = [15, 25, 45] as const;

function parseMinutes(value: string): number | undefined {
  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) return undefined;
  const parsed = Number(trimmed);
  return parsed >= 1 && parsed <= 240 ? parsed : undefined;
}

export function BrainDumpScreen() {
  const { isShort } = useWindowClass();
  const { failed, manual } = useLocalSearchParams<{ failed?: string; manual?: string }>();
  const { state, setState, sync } = usePreview();
  const { busy, error, run, reviewInput, finishReview } = useAiAction();
  const { status } = useAiDiagnostics();
  const manualTitle = state.taskDraft;
  const [adding, setAdding] = useState(manual === '1');
  const [category, setCategory] = useState<Area>('Personal');
  const [minutesText, setMinutesText] = useState('');
  const [pinTop, setPinTop] = useState(() => state.tasks.filter((task) => task.priority).length < 3);

  const findTasks = useCallback((cloudFallback = false) => {
    if (!state.notes.trim()) return;
    if (!state.aiMode && !cloudFallback) {
      router.push({ pathname: '/ai-privacy', params: { origin: 'brain' } });
      return;
    }
    const notes = state.notes;
    void run((review) => aiService.findTasks(notes, cloudFallback ? 'hybrid' : state.aiMode, review, cloudFallback), ({ data, source }) => {
      const rows = data.map((row) => ({
        ...taskFromTitle(row.title, 'Personal', { priority: row.importance === 'High' }),
        ...row,
      }));
      const review: BrainReview = { notes, rows, selected: rows.map((row) => row.id), source };
      setState((current) => ({ ...current, brainReview: review }));
      router.push('/brain-dump/results');
    });
  }, [run, setState, state.aiMode, state.notes]);

  useFocusEffect(useCallback(() => {
    if (state.brainResume && state.aiMode) {
      setState((current) => ({ ...current, brainResume: false }));
      findTasks();
    }
  }, [findTasks, setState, state.aiMode, state.brainResume]));

  function addTask() {
    if (!manualTitle.trim()) return;
    const minutes = parseMinutes(minutesText);
    const task = taskFromTitle(manualTitle.trim(), category, {
      ...(minutes !== undefined ? { minutes } : {}),
      priority: pinTop,
    });
    setState((current) => {
      if (current.tasks.some((item) => item.title.toLowerCase() === task.title.toLowerCase())) {
        return { ...current, taskDraft: '' };
      }
      return {
        ...current,
        taskDraft: '',
        tasks: appendTasksWithPriorityLimit(current.tasks, [task]),
      };
    });
    router.dismissTo('/today');
  }

  return (
    <Page footer={adding
      ? <Action label="Save task" disabled={!manualTitle.trim()} onPress={addTask} />
      : <Action icon="sparkle" label={busy ? 'Thinking' : 'Find tasks'} disabled={busy || !state.notes.trim()} onPress={() => findTasks()} />
    } contentStyle={styles.content}>
      <Header title={adding ? 'Add task' : 'Brain dump'} close />
      {adding ? (
        <>
          <Field label="Task name" value={manualTitle} onChangeText={(taskDraft) => setState((current) => ({ ...current, taskDraft }))} maxLength={120} placeholder="What needs doing?" />
          <View style={s.tight}>
            <Copy kind="caption">Area</Copy>
            <View style={s.wrap}>
              {areaOptions.map((area) => (
                <Choice key={area} label={area} selected={category === area} dot={taskCategories[area].dot} onPress={() => setCategory(area)} />
              ))}
            </View>
          </View>
          <View style={s.tight}>
            <Copy kind="caption">Duration</Copy>
            <View style={s.wrap}>
              {durationPresets.map((mins) => {
                const value = String(mins);
                const selected = minutesText.trim() === value;
                return (
                  <Choice key={mins} label={`${mins} min`} selected={selected}
                    onPress={() => setMinutesText(selected ? '' : value)} />
                );
              })}
            </View>
            <Field label="Minutes (optional)" value={minutesText} onChangeText={setMinutesText}
              keyboardType="number-pad" maxLength={3} placeholder="e.g. 30" />
          </View>
          <View style={[s.card, s.row, styles.priorityToggle]}>
            <Check checked={pinTop} label="Pin to Top 3 for today" sun round onPress={() => setPinTop(!pinTop)} />
            <View style={[s.flex, s.tight]}>
              <Copy kind="label">Pin to Top 3 for today</Copy>
              <Copy kind="caption" color={C.mutedInk}>Display as a colored priority card at the top of Today.</Copy>
            </View>
          </View>
          <Action label="Back to notes" mode="text" onPress={() => setAdding(false)} />
        </>
      ) : (
        <>
          <Copy color={C.mutedInk}>Write it all down. Messy is fine.</Copy>
          <View style={styles.notesCard}>
            <Field label="Brain dump notes" value={state.notes} onChangeText={(notes) => setState((current) => ({ ...current, notes }))}
              editable={!busy} multiline maxLength={32_000} style={[styles.notes, isShort && styles.shortNotes]} />
            <Copy kind="mono" color={C.mutedInk} style={styles.characters}>{state.notes.length} characters</Copy>
          </View>
          {busy && <Shimmer height={6} />}
          {error || failed === '1' ? (
            <Notice danger title={error || 'The previous request didn’t finish. Your notes are still here.'}>
              <View style={s.wrap}>
                <Action mode="text" label="Try again" onPress={() => findTasks()} disabled={busy || !state.notes.trim()} />
                {status?.status === 'UNAVAILABLE' && status.cloudEnabled && status.online &&
                  <Action mode="text" label="Review cloud option" onPress={() => findTasks(true)} disabled={busy || !state.notes.trim()} />}
                {status?.downloadStatus === 'DOWNLOADABLE' && status.online &&
                  <Action mode="text" label="Download model" onPress={() => router.push('/ai-diagnostics')} />}
                <Action mode="text" label="AI diagnostics" onPress={() => router.push('/ai-diagnostics')} />
                <Action mode="text" label="Add tasks yourself" onPress={() => setAdding(true)} />
              </View>
            </Notice>
          ) : (
            <View style={s.row}>
              <Icon name="lock" size={16} color={C.mutedInk} />
              <Copy kind="caption" color={C.mutedInk} style={s.flex}>{sync.enabled ? 'Cloud sync includes these notes. ' : ''}Hybrid asks you to review these notes before allowing cloud AI processing.</Copy>
            </View>
          )}
          {!error && !busy && <Action label="Add a task manually" mode="text" onPress={() => setAdding(true)} />}
          {!busy && !!state.brainReview && state.brainReview.notes === state.notes &&
            <Action label="Resume task review" mode="text" onPress={() => router.push('/brain-dump/results')} />}
        </>
      )}
      <CloudInputReview input={reviewInput} onDecide={finishReview} />
    </Page>
  );
}

export function BrainResultsScreen() {
  const { state, setState } = usePreview();
  const [editing, setEditing] = useState<string>();
  const [minutesDraft, setMinutesDraft] = useState('');
  const review = state.brainReview;
  if (!review) return <Page><Header title="Brain dump results" back={() => goBack('/brain-dump')} /><Copy>Add notes to find tasks.</Copy></Page>;
  const { rows, selected } = review;
  const validRows = rows.filter((row) => row.title.trim());
  const approved = validRows.filter((row) => selected.includes(row.id));
  const allSelected = validRows.length !== 0 && validRows.length === approved.length;

  function editReview(next: BrainReview) {
    setState((current) => ({ ...current, brainReview: next }));
  }

  function updateRow(id: string, patch: Partial<BrainReview['rows'][number]>) {
    setState((current) => {
      if (!current.brainReview) return current;
      return {
        ...current,
        brainReview: {
          ...current.brainReview,
          rows: current.brainReview.rows.map((item) => item.id === id ? { ...item, ...patch } : item),
        },
      };
    });
  }

  function save() {
    setState((current) => {
      const names = new Set(current.tasks.map((task) => task.title.toLowerCase()));
      const existingIds = new Set(current.tasks.map((task) => task.id));
      const additions: TodayTask[] = [];
      for (const item of approved) {
        const title = item.title.trim();
        if (names.has(title.toLowerCase()) || existingIds.has(item.id)) continue;
        additions.push({
          id: item.id,
          title,
          category: item.category,
          ...(item.minutes !== undefined ? { minutes: item.minutes } : {}),
          ...(item.priority ? { priority: true } : {}),
          done: false,
        });
        names.add(title.toLowerCase());
      }
      return { ...current, tasks: appendTasksWithPriorityLimit(current.tasks, additions), brainReview: null };
    });
    router.dismissTo('/today');
  }

  return (
    <Page contentStyle={styles.content} footer={
      <View style={s.row}>
        <Action label="Back to notes" mode="text" style={s.flex} onPress={() => goBack('/brain-dump')} />
        <Action label={`Save ${approved.length} ${approved.length === 1 ? 'task' : 'tasks'}`} style={s.flex} disabled={!approved.length} onPress={save} />
      </View>
    }>
      <Header title={`${rows.length} ${rows.length === 1 ? 'task' : 'tasks'} found`} back={() => goBack('/brain-dump')}
        trailing={<SourceChip source={review.source} />} />
      <Copy color={C.mutedInk}>Review and edit. Only the ones you select are saved.</Copy>
      {!rows.length && <Action label="Add a task manually" onPress={() => router.replace({ pathname: '/brain-dump', params: { manual: '1' } })} />}
      <View style={s.row}>
        <Copy kind="mono" color={C.mutedInk} style={s.flex}>{approved.length} of {rows.length} selected</Copy>
        <Action label={allSelected ? 'Deselect all' : 'Select all'} mode="text" onPress={() => editReview({ ...review, selected: allSelected ? [] : validRows.map((row) => row.id) })} />
      </View>
      <View style={s.stack}>
        {rows.map((row, index) => {
          const checked = selected.includes(row.id);
          const isEditing = editing === row.id;
          return (
            <Enter key={row.id} index={index} style={[s.card, s.row, styles.result]}>
              <Check label={row.title} checked={checked} onPress={() => editReview({ ...review, selected: checked ? selected.filter((id) => id !== row.id) : [...selected, row.id] })} />
              <View style={[s.flex, s.tight, !checked && !isEditing && s.disabled]}>
                {isEditing ? (
                  <View style={s.stack}>
                    <Field label="Task title" maxLength={120} value={row.title} onChangeText={(title) => updateRow(row.id, { title })} />
                    <View style={s.wrap}>
                      {areaOptions.map((area) => (
                        <Choice key={area} label={area} selected={row.category === area} dot={taskCategories[area].dot}
                          onPress={() => updateRow(row.id, { category: area })} />
                      ))}
                    </View>
                    <Field label="Minutes (optional)" value={minutesDraft}
                      keyboardType="number-pad" maxLength={3} placeholder="e.g. 25"
                      onChangeText={(value) => {
                        setMinutesDraft(value);
                        updateRow(row.id, { minutes: parseMinutes(value) });
                      }} />
                    <Choice label="Top 3 priority" selected={Boolean(row.priority)}
                      onPress={() => updateRow(row.id, { priority: !row.priority })} />
                  </View>
                ) : (
                  <>
                    <Copy kind="label">{row.title || 'Untitled task'}</Copy>
                    <View style={s.wrap}>
                      <Chip label={row.importance} tint={row.importance === 'High' ? '#FFE2E6' : C.mutedSurface} />
                      <AreaChip area={row.category} />
                      {row.priority && <Chip label="Top 3" tint={C.sunTint} color={C.sunInk} />}
                      <Chip label={row.minutes ? `${row.minutes} min` : 'Estimate?'} mono />
                      <Chip label={row.timing} />
                    </View>
                  </>
                )}
              </View>
              <IconButton label={isEditing ? 'Finish editing task' : `Edit ${row.title}`} icon={isEditing ? 'check' : 'edit'}
                onPress={() => {
                  if (isEditing) {
                    setEditing(undefined);
                  } else {
                    setMinutesDraft(row.minutes !== undefined ? String(row.minutes) : '');
                    setEditing(row.id);
                  }
                }} />
            </Enter>
          );
        })}
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  content: { gap: 14 },
  notesCard: { backgroundColor: C.surface, borderRadius: 24, padding: 16, gap: 8 },
  notes: { minHeight: 210, textAlignVertical: 'top', paddingHorizontal: 0, borderWidth: 0 },
  shortNotes: { minHeight: 112 },
  characters: { textAlign: 'right' },
  priorityToggle: { paddingLeft: 4, paddingVertical: 8, gap: 6 },
  result: { paddingVertical: 7, paddingLeft: 4, paddingRight: 6, gap: 5 },
});
