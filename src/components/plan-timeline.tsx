import { isLoaded } from 'expo-font';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Line, Svg } from 'react-native-svg';

import { Enter } from '@/components/preview-motion';
import { Action, AreaChip, C, Check, Chip, Choice, Copy, Field, Icon, Sheet, s } from '@/components/preview-ui';
import { Fonts } from '@/constants/theme';
import type { Habit } from '@/data/deep-work-preview';
import {
  PLAN_DEFAULT_HABIT_MINUTES,
  PLAN_DEFAULT_TASK_MINUTES,
  findTaskConflict,
  formatMinuteInput,
  formatTimeRange,
  formatTimelineTime,
  parsePlanDuration,
  parsePlanTime,
  type EditablePlanRow,
  type PlanSwapTarget,
  type PlanTimelineItem,
} from '@/data/plan-preview';
import { taskCategories } from '@/data/today-preview';
import { Layout, positiveOr } from '@/layout/metrics';
import { useWindowClass } from '@/layout/window';

const DURATION_PRESETS = [15, 25, 30, 45, 60] as const;

type PlanTimelineRowProps = {
  item: PlanTimelineItem;
  index: number;
  isFirst: boolean;
  isLast: boolean;
  showConnector: boolean;
  onSwapPress: (target: PlanSwapTarget) => void;
};

/** Single timeline entry matching Stitch 1.4: left timestamp, SVG dotted rail + dot, and colored block/pill/gap. */
export function PlanTimelineRow({
  item,
  index,
  isFirst,
  isLast,
  showConnector,
  onSwapPress,
}: PlanTimelineRowProps) {
  const { fontScale } = useWindowClass();
  const fallbackHeight = item.kind === 'gap' ? 36 : item.kind === 'habit' ? 68 : 108;
  const [rowHeight, setRowHeight] = useState(fallbackHeight);
  const timeWidth = Math.min(98, Math.max(62, Math.round(64 * Math.min(fontScale, 1.5))));
  const monoRegular = isLoaded(Fonts.monoRegular) ? Fonts.monoRegular : undefined;
  const monoBold = isLoaded(Fonts.monoBold) ? Fonts.monoBold : undefined;
  const sansBold = isLoaded(Fonts.sansBold) ? Fonts.sansBold : undefined;

  const dotColor =
    item.kind === 'habit'
      ? taskCategories[item.habit.area].dot
      : item.kind === 'task'
        ? taskCategories[item.row.task.category].dot
        : item.kind === 'unplaced'
          ? C.sun
          : undefined;

  const timeLabel =
    item.kind === 'habit' || item.kind === 'task'
      ? formatTimelineTime(item.startMinute)
      : item.kind === 'unplaced'
        ? 'Unplaced'
        : '';

  return (
    <Enter
      index={index}
      style={styles.row}
    >
      <View
        style={styles.rowInner}
        onLayout={({ nativeEvent }) => setRowHeight(positiveOr(nativeEvent.layout.height, fallbackHeight))}
      >
        <View style={[styles.timeColumn, { width: timeWidth }]}>
          {!!timeLabel && (
            <Text
              maxFontSizeMultiplier={Layout.fontScale.body}
              style={[
                item.kind === 'unplaced' ? styles.unplacedTime : styles.timeText,
                item.kind === 'unplaced'
                  ? (sansBold ? { fontFamily: sansBold } : undefined)
                  : (monoRegular ? { fontFamily: monoRegular } : undefined),
              ]}
            >
              {timeLabel}
            </Text>
          )}
        </View>

        <View style={styles.rail}>
          {showConnector && (
            <View pointerEvents="none" style={styles.connector}>
              <Svg width={4} height={rowHeight}>
                <Line
                  x1={2}
                  y1={isFirst ? rowHeight / 2 : 0}
                  x2={2}
                  y2={isLast ? rowHeight / 2 : rowHeight}
                  stroke={C.outline}
                  strokeOpacity={0.5}
                  strokeWidth={2}
                  strokeDasharray="2 5"
                  strokeLinecap="round"
                />
              </Svg>
            </View>
          )}
          {dotColor && <View style={[styles.dot, { backgroundColor: dotColor }]} />}
        </View>

        <View style={styles.cardColumn}>
          {item.kind === 'habit' && (
            <HabitTimelinePill
              habit={item.habit}
              minutes={item.minutes}
              monoFont={monoBold}
              onSwap={() =>
                onSwapPress({
                  kind: 'habit',
                  habitId: item.habit.id,
                  title: item.habit.title,
                  startMinute: item.startMinute,
                  minutes: item.minutes,
                })
              }
            />
          )}

          {item.kind === 'task' && (
            <TaskTimelineCard
              row={item.row}
              startMinute={item.startMinute}
              minutes={item.minutes}
              monoFont={monoRegular}
              monoBoldFont={monoBold}
              onSwap={() =>
                onSwapPress({
                  kind: 'task',
                  taskId: item.row.task.id,
                  title: item.row.task.title,
                  startMinute: item.startMinute,
                  minutes: item.minutes,
                  selected: true,
                })
              }
            />
          )}

          {item.kind === 'gap' && (
            <View style={styles.gapPill}>
              <Text
                maxFontSizeMultiplier={Layout.fontScale.body}
                style={[styles.gapText, monoRegular ? { fontFamily: monoRegular } : undefined]}
              >
                {item.minutes} min free
              </Text>
            </View>
          )}

          {item.kind === 'unplaced' && (
            <UnplacedTaskCard
              row={item.row}
              sansBoldFont={sansBold}
              onSwap={() =>
                onSwapPress({
                  kind: 'task',
                  taskId: item.row.task.id,
                  title: item.row.task.title,
                  startMinute: parsePlanTime(item.row.start) ?? 570,
                  minutes: parsePlanDuration(item.row.duration) ?? item.row.task.minutes ?? PLAN_DEFAULT_TASK_MINUTES,
                  selected: false,
                })
              }
            />
          )}
        </View>
      </View>
    </Enter>
  );
}

function SwapCircleButton({ label, subtle, onPress }: { label: string; subtle?: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [styles.swapTouch, pressed && s.pressed]}
    >
      <View style={[styles.swapCircle, subtle && styles.swapCircleSubtle]}>
        <Icon name="swap-horiz" size={20} color={C.ink} />
      </View>
    </Pressable>
  );
}

function HabitTimelinePill({
  habit,
  minutes,
  monoFont,
  onSwap,
}: {
  habit: Habit;
  minutes?: number;
  monoFont?: string;
  onSwap: () => void;
}) {
  const area = taskCategories[habit.area];
  return (
    <View style={[styles.habitPill, { backgroundColor: area.tint }]}>
      <View style={styles.habitContent}>
        <Copy kind="label" style={styles.cardTitle}>
          {habit.title}
        </Copy>
        {minutes !== undefined && (
          <View style={styles.whitePill}>
            <Text
              maxFontSizeMultiplier={Layout.fontScale.body}
              style={[styles.pillText, { color: area.ink }, monoFont ? { fontFamily: monoFont } : undefined]}
            >
              {minutes} min
            </Text>
          </View>
        )}
      </View>
      <SwapCircleButton label={`Swap ${habit.title}`} subtle onPress={onSwap} />
    </View>
  );
}

function TaskTimelineCard({
  row,
  startMinute,
  minutes,
  monoFont,
  monoBoldFont,
  onSwap,
}: {
  row: EditablePlanRow;
  startMinute: number;
  minutes: number;
  monoFont?: string;
  monoBoldFont?: string;
  onSwap: () => void;
}) {
  const area = taskCategories[row.task.category];
  return (
    <View style={[styles.taskCard, { backgroundColor: area.tint }]}>
      <View style={styles.taskCardTop}>
        <View style={styles.taskCardBody}>
          <Text
            maxFontSizeMultiplier={Layout.fontScale.body}
            style={[styles.rangeText, { color: area.ink }, monoFont ? { fontFamily: monoFont } : undefined]}
          >
            {formatTimeRange(startMinute, minutes)}
          </Text>
          <Copy kind="label" style={styles.cardTitle}>
            {row.task.title}
          </Copy>
          <View style={styles.chipsRow}>
            <AreaChip area={row.task.category} white />
            <View style={styles.whitePill}>
              <Text
                maxFontSizeMultiplier={Layout.fontScale.body}
                style={[styles.pillText, { color: C.mutedInk }, monoBoldFont ? { fontFamily: monoBoldFont } : undefined]}
              >
                {minutes} min
              </Text>
            </View>
          </View>
        </View>
        <SwapCircleButton label={`Swap ${row.task.title}`} onPress={onSwap} />
      </View>
    </View>
  );
}

function UnplacedTaskCard({
  row,
  sansBoldFont,
  onSwap,
}: {
  row: EditablePlanRow;
  sansBoldFont?: string;
  onSwap: () => void;
}) {
  return (
    <View style={styles.unplacedCard}>
      <View style={styles.taskCardTop}>
        <View style={styles.taskCardBody}>
          <Copy kind="label" style={styles.cardTitle}>
            {row.task.title}
          </Copy>
          <View style={styles.chipsRow}>
            <View style={styles.whitePill}>
              <Text
                maxFontSizeMultiplier={Layout.fontScale.body}
                style={[styles.pillText, { color: C.sunInk }, sansBoldFont ? { fontFamily: sansBoldFont } : undefined]}
              >
                Needs a time
              </Text>
            </View>
          </View>
        </View>
        <SwapCircleButton label={`Assign time for ${row.task.title}`} onPress={onSwap} />
      </View>
    </View>
  );
}

/** Stable inline editor row shown when the user toggles "Edit plan". */
export function PlanEditRow({
  row,
  index,
  onEdit,
}: {
  row: EditablePlanRow;
  index: number;
  onEdit: (taskId: string, change: Partial<EditablePlanRow>) => void;
}) {
  const area = taskCategories[row.task.category];
  return (
    <Enter index={index} style={[styles.taskCard, { backgroundColor: row.selected ? area.tint : C.sunTint }]}>
      <View style={styles.taskCardTop}>
        <Check
          label={`Include ${row.task.title}`}
          checked={row.selected}
          onPress={() => onEdit(row.task.id, { selected: !row.selected })}
        />
        <View style={styles.taskCardBody}>
          <Copy kind="label" style={styles.cardTitle}>
            {row.task.title}
          </Copy>
          <View style={styles.chipsRow}>
            <AreaChip area={row.task.category} white />
            {!row.selected && <Chip label="Unplaced" tint={C.surface} color={C.sunInk} />}
          </View>
        </View>
      </View>
      {row.selected && (
        <View style={styles.inlineEditRow}>
          <View style={styles.inlineField}>
            <Field
              label="Start (e.g. 9:30 or 1:00 pm)"
              value={row.start}
              maxLength={12}
              onChangeText={(start) => onEdit(row.task.id, { start })}
            />
          </View>
          <View style={styles.inlineField}>
            <Field
              label="Minutes"
              value={row.duration}
              keyboardType="number-pad"
              maxLength={3}
              onChangeText={(duration) => onEdit(row.task.id, { duration })}
            />
          </View>
        </View>
      )}
    </Enter>
  );
}

type PlanBlockSheetProps = {
  target: PlanSwapTarget | null;
  rows: readonly EditablePlanRow[];
  timeline: readonly PlanTimelineItem[];
  nextFreeMinute: number;
  onClose: () => void;
  onSaveTask: (taskId: string, startMinute: number, minutes: number, selected: boolean) => void;
  onSaveHabit: (habitId: string, startMinute: number, minutes?: number) => void;
  onSwap: (source: PlanSwapTarget, destination: PlanSwapTarget) => void;
};

/** Bottom sheet opened by the swap/assign button on any timeline row. */
export function PlanBlockSheet({ target, ...props }: PlanBlockSheetProps) {
  if (!target) return null;
  const key = target.kind === 'task' ? `task-${target.taskId}-${target.startMinute}-${target.selected}` : `habit-${target.habitId}-${target.startMinute}`;
  return <PlanBlockSheetContent key={key} target={target} {...props} />;
}

function PlanBlockSheetContent({
  target,
  rows,
  timeline,
  nextFreeMinute,
  onClose,
  onSaveTask,
  onSaveHabit,
  onSwap,
}: Omit<PlanBlockSheetProps, 'target'> & { target: PlanSwapTarget }) {
  const defaultStart = target.kind === 'task' && !target.selected ? nextFreeMinute : target.startMinute;
  const [startText, setStartText] = useState(() => formatTimelineTime(defaultStart));
  const [durationText, setDurationText] = useState(() =>
    target.kind === 'task'
      ? String(target.minutes)
      : target.minutes !== undefined
        ? String(target.minutes)
        : '',
  );

  const parsedStart = parsePlanTime(startText);
  const taskDuration = target.kind === 'task' ? parsePlanDuration(durationText) : null;
  const habitDuration =
    target.kind === 'habit'
      ? durationText.trim() === ''
        ? undefined
        : parsePlanDuration(durationText)
      : undefined;

  const durationValid = target.kind === 'task' ? taskDuration !== null : habitDuration !== null;
  const effectiveDuration =
    target.kind === 'task'
      ? taskDuration ?? target.minutes
      : habitDuration ?? PLAN_DEFAULT_HABIT_MINUTES;

  const endFitsDay = parsedStart !== null && parsedStart + effectiveDuration <= 1440;
  const conflict =
    target.kind === 'task' && parsedStart !== null && taskDuration !== null
      ? findTaskConflict(rows, target.taskId, parsedStart, taskDuration)
      : undefined;

  const canSave = parsedStart !== null && durationValid && endFitsDay && !conflict;

  const swapCandidates: PlanSwapTarget[] = timeline.flatMap((entry): PlanSwapTarget[] => {
    if (entry.kind === 'task' && !(target.kind === 'task' && entry.row.task.id === target.taskId)) {
      return [{
        kind: 'task',
        taskId: entry.row.task.id,
        title: entry.row.task.title,
        startMinute: entry.startMinute,
        minutes: entry.minutes,
        selected: true,
      }];
    }
    if (entry.kind === 'habit' && !(target.kind === 'habit' && entry.habit.id === target.habitId)) {
      return [{
        kind: 'habit',
        habitId: entry.habit.id,
        title: entry.habit.title,
        startMinute: entry.startMinute,
        minutes: entry.minutes,
      }];
    }
    if (entry.kind === 'unplaced' && !(target.kind === 'task' && entry.row.task.id === target.taskId)) {
      return [{
        kind: 'task',
        taskId: entry.row.task.id,
        title: entry.row.task.title,
        startMinute: parsePlanTime(entry.row.start) ?? nextFreeMinute,
        minutes: parsePlanDuration(entry.row.duration) ?? entry.row.task.minutes ?? PLAN_DEFAULT_TASK_MINUTES,
        selected: false,
      }];
    }
    return [];
  });

  return (
    <Sheet
      onClose={onClose}
      footer={
        <View style={s.row}>
          {target.kind === 'task' && target.selected ? (
            <Action
              label="Unplace"
              mode="secondary"
              style={s.flex}
              onPress={() => {
                onSaveTask(target.taskId, target.startMinute, target.minutes, false);
                onClose();
              }}
            />
          ) : (
            <Action label="Cancel" mode="secondary" style={s.flex} onPress={onClose} />
          )}
          <Action
            label={target.kind === 'task' && !target.selected ? 'Place block' : 'Save time'}
            style={s.flex}
            disabled={!canSave}
            onPress={() => {
              if (!canSave || parsedStart === null) return;
              if (target.kind === 'task' && taskDuration !== null) {
                onSaveTask(target.taskId, parsedStart, taskDuration, true);
              } else if (target.kind === 'habit') {
                onSaveHabit(target.habitId, parsedStart, habitDuration ?? undefined);
              }
              onClose();
            }}
          />
        </View>
      }
    >
      <View style={s.tight}>
        <Copy kind="title" header>
          {target.title}
        </Copy>
        <Copy color={C.mutedInk}>
          {target.kind === 'task'
            ? target.selected
              ? formatTimeRange(target.startMinute, target.minutes)
              : 'Unplaced · Needs a time'
            : `Scheduled around ${formatTimelineTime(target.startMinute)}`}
        </Copy>
      </View>

      <View style={s.stack}>
        <Field
          label="Start time (e.g. 9:30 am or 14:00)"
          value={startText}
          onChangeText={setStartText}
          maxLength={12}
          placeholder="9:30 am"
        />
        <View style={s.wrap}>
          <Choice
            label={`Next free (${formatTimelineTime(nextFreeMinute)})`}
            selected={parsedStart === nextFreeMinute}
            onPress={() => setStartText(formatTimelineTime(nextFreeMinute))}
          />
          {target.kind === 'habit' && (
            <Choice
              label="8:00 am"
              selected={parsedStart === 480}
              onPress={() => setStartText(formatTimelineTime(480))}
            />
          )}
          <Choice
            label="1:00 pm"
            selected={parsedStart === 780}
            onPress={() => setStartText(formatTimelineTime(780))}
          />
        </View>
      </View>

      <View style={s.stack}>
        <Copy kind="caption">
          {target.kind === 'habit' ? 'Duration (optional, 5–120 min)' : 'Duration (5–120 min)'}
        </Copy>
        <View style={s.wrap}>
          {(target.kind === 'habit' ? ([10, 15, 25, 30] as const) : DURATION_PRESETS).map((mins) => {
            const value = String(mins);
            const selected = durationText.trim() === value;
            return (
              <Choice
                key={mins}
                label={`${mins} min`}
                selected={selected}
                onPress={() => setDurationText(target.kind === 'habit' && selected ? '' : value)}
              />
            );
          })}
        </View>
        <Field
          label={target.kind === 'habit' ? 'Minutes (optional)' : 'Minutes'}
          value={durationText}
          onChangeText={setDurationText}
          keyboardType="number-pad"
          maxLength={3}
          placeholder={target.kind === 'habit' ? 'Optional' : '25'}
        />
      </View>

      {parsedStart === null && (
        <Copy kind="caption" color={C.dangerInk}>
          Enter a valid time like 9:30 am or 14:30.
        </Copy>
      )}
      {parsedStart !== null && !durationValid && (
        <Copy kind="caption" color={C.dangerInk}>
          Duration must be between 5 and 120 minutes.
        </Copy>
      )}
      {parsedStart !== null && durationValid && !endFitsDay && (
        <Copy kind="caption" color={C.dangerInk}>
          Block must finish before midnight.
        </Copy>
      )}
      {conflict && (
        <Copy kind="caption" color={C.dangerInk}>
          Overlaps “{conflict.task.title}” ({formatMinuteInput(parsePlanTime(conflict.start) ?? 0)}). Pick another time or swap below.
        </Copy>
      )}

      {!!swapCandidates.length && (
        <View style={s.stack}>
          <Copy kind="caption" color={C.mutedInk}>
            Swap slot with
          </Copy>
          <View style={s.wrap}>
            {swapCandidates.map((candidate) => {
              const id = candidate.kind === 'task' ? candidate.taskId : candidate.habitId;
              const slotLabel =
                candidate.kind === 'task' && !candidate.selected
                  ? 'Unplaced'
                  : formatTimelineTime(candidate.startMinute);
              return (
                <Choice
                  key={`${candidate.kind}-${id}`}
                  label={`${candidate.title} · ${slotLabel}`}
                  selected={false}
                  onPress={() => {
                    onSwap(target, candidate);
                    onClose();
                  }}
                />
              );
            })}
          </View>
        </View>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  row: { alignSelf: 'stretch' },
  rowInner: { flexDirection: 'row', alignItems: 'center', paddingVertical: 6 },
  timeColumn: { paddingRight: 8, alignItems: 'flex-end', justifyContent: 'center' },
  timeText: { fontSize: 12, lineHeight: 16, color: C.mutedInk, textAlign: 'right' },
  unplacedTime: { fontSize: 12, lineHeight: 16, fontWeight: '700', color: C.sunInk, textAlign: 'right' },
  rail: { width: 16, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center', marginRight: 8 },
  connector: { ...StyleSheet.absoluteFill, alignItems: 'center' },
  dot: { width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: C.background, zIndex: 2 },
  cardColumn: { flex: 1, minWidth: 0 },
  habitPill: {
    minHeight: 56,
    borderRadius: 28,
    paddingLeft: 16,
    paddingRight: 6,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  habitContent: { flex: 1, minWidth: 0, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  taskCard: {
    borderRadius: 24,
    paddingLeft: 16,
    paddingRight: 8,
    paddingVertical: 14,
    gap: 10,
  },
  taskCardTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  taskCardBody: { flex: 1, minWidth: 0, gap: 6 },
  rangeText: { fontSize: 12, lineHeight: 16 },
  cardTitle: { fontSize: 16, lineHeight: 21, color: C.ink },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, paddingTop: 2 },
  whitePill: {
    minHeight: 28,
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: C.surface,
    justifyContent: 'center',
  },
  pillText: { fontSize: 12, lineHeight: 16, fontWeight: '700' },
  inlineEditRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  inlineField: { flex: 1, minWidth: 112 },
  gapPill: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: 'rgba(138, 135, 162, 0.6)',
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  gapText: { fontSize: 12, lineHeight: 16, color: C.mutedInk },
  unplacedCard: {
    borderRadius: 24,
    backgroundColor: C.sunTint,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: C.outline,
    paddingLeft: 16,
    paddingRight: 8,
    paddingVertical: 14,
  },
  swapTouch: { width: Layout.touchTarget, height: Layout.touchTarget, alignItems: 'center', justifyContent: 'center' },
  swapCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: C.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  swapCircleSubtle: { backgroundColor: 'rgba(255, 255, 255, 0.85)' },
});
