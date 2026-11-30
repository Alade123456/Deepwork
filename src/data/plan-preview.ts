import type { Habit, HabitDraftSlot, PlanBlock, PlanDraftRow } from './deep-work-preview';
import type { TodayTask } from './today-preview';

export const PLAN_MIN_DURATION = 5;
export const PLAN_MAX_DURATION = 120;
export const PLAN_DEFAULT_TASK_MINUTES = 25;
export const PLAN_DEFAULT_HABIT_MINUTES = 10;
export const PLAN_DAY_START = 480; // 8:00 am
export const PLAN_TASK_START = 570; // 9:30 am
export const PLAN_DAY_END = 1320; // 10:00 pm
export const PLAN_TASK_GAP = 15;
export const PLAN_MAX_AUTO_TASKS = 4;

export type EditablePlanRow = {
  task: TodayTask;
  start: string;
  duration: string;
  selected: boolean;
};

export type PlanTimelineItem =
  | {
      kind: 'habit';
      id: string;
      habit: Habit;
      startMinute: number;
      minutes?: number;
      layoutMinutes: number;
    }
  | {
      kind: 'task';
      id: string;
      row: EditablePlanRow;
      startMinute: number;
      minutes: number;
    }
  | {
      kind: 'gap';
      id: string;
      startMinute: number;
      minutes: number;
    }
  | {
      kind: 'unplaced';
      id: string;
      row: EditablePlanRow;
    };

export type PlanSwapTarget =
  | { kind: 'task'; taskId: string; title: string; startMinute: number; minutes: number; selected: boolean }
  | { kind: 'habit'; habitId: string; title: string; startMinute: number; minutes?: number };

type Interval = { startMinute: number; endMinute: number };

const HABIT_ANCHOR_MINUTES = [480, 780, 1080, 1200]; // 8:00 am, 1:00 pm, 6:00 pm, 8:00 pm

function snapUp(minute: number, step = 5): number {
  return Math.ceil(minute / step) * step;
}

function overlaps(a: Interval, b: Interval): boolean {
  return a.startMinute < b.endMinute && a.endMinute > b.startMinute;
}

/** Find the earliest non-overlapping start minute inside [minStart, min(maxStart, 1440 - duration)]. */
export function findNextFreeStart(
  occupied: readonly Interval[],
  duration: number,
  minStart = PLAN_TASK_START,
  maxEnd = PLAN_DAY_END,
  gap = PLAN_TASK_GAP,
): number {
  const safeDuration = Math.max(PLAN_MIN_DURATION, Math.min(PLAN_MAX_DURATION, duration));
  const sorted = [...occupied].sort((a, b) => a.startMinute - b.startMinute);
  let candidate = Math.max(0, snapUp(minStart));

  for (const item of sorted) {
    if (candidate + safeDuration <= item.startMinute) break;
    if (candidate < item.endMinute) {
      candidate = snapUp(item.endMinute + gap);
    }
  }

  if (candidate + safeDuration <= maxEnd) return candidate;

  // Retry without mandatory buffer if the day is tight.
  candidate = Math.max(0, snapUp(minStart));
  for (const item of sorted) {
    if (candidate + safeDuration <= item.startMinute) break;
    if (candidate < item.endMinute) {
      candidate = snapUp(item.endMinute);
    }
  }
  return Math.min(candidate, Math.max(0, 1440 - safeDuration));
}

/** Parse 24-hour ("9:30", "13:00") or 12-hour ("9:30 am", "1:00 pm") time strings into minutes since midnight. */
export function parsePlanTime(value: string): number | null {
  const trimmed = value.trim().toLowerCase();
  if (!trimmed) return null;

  const twelveHour = /^(\d{1,2})(?::([0-5]\d))?\s*(am|pm)$/.exec(trimmed);
  if (twelveHour) {
    const rawHour = Number(twelveHour[1]);
    const minute = twelveHour[2] ? Number(twelveHour[2]) : 0;
    if (rawHour < 1 || rawHour > 12) return null;
    const period = twelveHour[3];
    const hour24 = period === 'am' ? (rawHour === 12 ? 0 : rawHour) : rawHour === 12 ? 12 : rawHour + 12;
    return hour24 * 60 + minute;
  }

  const twentyFourHour = /^(\d{1,2}):([0-5]\d)$/.exec(trimmed);
  if (twentyFourHour) {
    const hour = Number(twentyFourHour[1]);
    const minute = Number(twentyFourHour[2]);
    if (hour < 0 || hour > 23) return null;
    return hour * 60 + minute;
  }

  return null;
}

/** Format minutes since midnight for editable 24-hour text inputs ("9:30", "13:00"). */
export function formatMinuteInput(minute: number): string {
  const clamped = Math.max(0, Math.min(1439, Math.round(minute)));
  const hours = Math.floor(clamped / 60);
  const mins = String(clamped % 60).padStart(2, '0');
  return `${hours}:${mins}`;
}

function clockParts(minute: number): { clock: string; period: 'am' | 'pm' } {
  const normalized = ((Math.round(minute) % 1440) + 1440) % 1440;
  const hour24 = Math.floor(normalized / 60);
  const mins = String(normalized % 60).padStart(2, '0');
  const period = hour24 >= 12 ? 'pm' : 'am';
  const hour12 = hour24 % 12 || 12;
  return { clock: `${hour12}:${mins}`, period };
}

/** Format a single timeline timestamp matching Stitch 1.4 ("8:00 am", "1:00 pm"). */
export function formatTimelineTime(minute: number): string {
  const { clock, period } = clockParts(minute);
  return `${clock} ${period}`;
}

/** Format a block time range matching Stitch 1.4 ("9:30 to 10:15 am", "11:30 am to 12:00 pm"). */
export function formatTimeRange(startMinute: number, minutes: number): string {
  const start = clockParts(startMinute);
  const end = clockParts(startMinute + minutes);
  if (start.period === end.period) {
    return `${start.clock} to ${end.clock} ${end.period}`;
  }
  return `${start.clock} ${start.period} to ${end.clock} ${end.period}`;
}

/** Parse a task duration string ("5".."120") or return null if invalid. */
export function parsePlanDuration(value: string): number | null {
  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  if (parsed < PLAN_MIN_DURATION || parsed > PLAN_MAX_DURATION) return null;
  return parsed;
}

/** Return the first conflicting selected task if [startMinute, startMinute + minutes] overlaps another task. */
export function findTaskConflict(
  rows: readonly EditablePlanRow[],
  taskId: string,
  startMinute: number,
  minutes: number,
): EditablePlanRow | undefined {
  const candidate: Interval = { startMinute, endMinute: startMinute + minutes };
  return rows.find((row) => {
    if (!row.selected || row.task.id === taskId) return false;
    const otherStart = parsePlanTime(row.start);
    const otherMinutes = parsePlanDuration(row.duration);
    if (otherStart === null || otherMinutes === null) return false;
    return overlaps(candidate, { startMinute: otherStart, endMinute: otherStart + otherMinutes });
  });
}

function safeTaskMinutes(task: Pick<TodayTask, 'minutes'>): number {
  const raw = task.minutes ?? PLAN_DEFAULT_TASK_MINUTES;
  return Math.max(PLAN_MIN_DURATION, Math.min(PLAN_MAX_DURATION, Math.round(raw)));
}

/** Return habits scheduled for the provided local date. */
export function selectDueHabits(habits: readonly Habit[], date: Date): Habit[] {
  const dayIndex = (date.getDay() + 6) % 7;
  return habits.filter((habit) => habit.frequency === 'daily' || habit.days.includes(dayIndex));
}

/** Build non-overlapping default rows for PlanScreen and merge any saved draft edits. */
export function buildPlanRows(
  tasks: readonly TodayTask[],
  approved: readonly PlanBlock[] = [],
  draftRows?: readonly PlanDraftRow[],
): EditablePlanRow[] {
  const approvedMap = new Map(approved.map((block) => [block.taskId, block]));
  const occupied: Interval[] = [];
  const rows: EditablePlanRow[] = [];

  if (approvedMap.size > 0) {
    const ordered = [
      ...tasks.filter((task) => approvedMap.has(task.id)).sort((a, b) => approvedMap.get(a.id)!.startMinute - approvedMap.get(b.id)!.startMinute),
      ...tasks.filter((task) => !approvedMap.has(task.id)),
    ];
    for (const task of ordered) {
      const block = approvedMap.get(task.id);
      if (block) {
        occupied.push({ startMinute: block.startMinute, endMinute: block.startMinute + block.minutes });
        rows.push({
          task,
          start: formatMinuteInput(block.startMinute),
          duration: String(block.minutes),
          selected: true,
        });
      } else {
        const minutes = safeTaskMinutes(task);
        const startMinute = findNextFreeStart(occupied, minutes, PLAN_TASK_START, PLAN_DAY_END, PLAN_TASK_GAP);
        rows.push({
          task,
          start: formatMinuteInput(startMinute),
          duration: String(minutes),
          selected: false,
        });
      }
    }
  } else {
    const ordered = [
      ...tasks.filter((task) => task.priority && !task.done),
      ...tasks.filter((task) => !task.priority && !task.done),
      ...tasks.filter((task) => task.done),
    ];
    let placedCount = 0;
    for (const task of ordered) {
      const minutes = safeTaskMinutes(task);
      const candidateStart = findNextFreeStart(occupied, minutes, PLAN_TASK_START, PLAN_DAY_END, PLAN_TASK_GAP);
      const fitsDay = candidateStart + minutes <= PLAN_DAY_END;
      const shouldPlace = !task.done && placedCount < PLAN_MAX_AUTO_TASKS && fitsDay;

      if (shouldPlace) {
        occupied.push({ startMinute: candidateStart, endMinute: candidateStart + minutes });
        placedCount++;
      }

      rows.push({
        task,
        start: formatMinuteInput(candidateStart),
        duration: String(minutes),
        selected: shouldPlace,
      });
    }
  }

  if (!draftRows?.length) return rows;
  const draftMap = new Map(draftRows.map((row) => [row.taskId, row]));
  return rows.map((row) => {
    const edit = draftMap.get(row.task.id);
    return edit ? { ...row, start: edit.start, duration: edit.duration, selected: edit.selected } : row;
  });
}

/** Validate selected rows into sorted, non-overlapping PlanBlocks, or return null if invalid. */
export function validateApprovedBlocks(rows: readonly EditablePlanRow[]): PlanBlock[] | null {
  const blocks: PlanBlock[] = [];
  for (const row of rows.filter((item) => item.selected)) {
    const startMinute = parsePlanTime(row.start);
    const minutes = parsePlanDuration(row.duration);
    if (startMinute === null || minutes === null || startMinute + minutes > 1440) return null;
    blocks.push({ taskId: row.task.id, startMinute, minutes });
  }
  blocks.sort((a, b) => a.startMinute - b.startMinute);
  const hasOverlap = blocks.some(
    (block, index) => index > 0 && blocks[index - 1].startMinute + blocks[index - 1].minutes > block.startMinute,
  );
  return hasOverlap ? null : blocks;
}

/** Compute displayed habit slots around scheduled tasks, preserving any explicit user overrides. */
export function resolveHabitSlots(
  rows: readonly EditablePlanRow[],
  dueHabits: readonly Habit[],
  habitSlots: readonly HabitDraftSlot[] = [],
): HabitDraftSlot[] {
  const occupied: Interval[] = [];
  for (const row of rows) {
    if (!row.selected) continue;
    const startMinute = parsePlanTime(row.start);
    const minutes = parsePlanDuration(row.duration);
    if (startMinute !== null && minutes !== null) {
      occupied.push({ startMinute, endMinute: startMinute + minutes });
    }
  }

  const slotMap = new Map(habitSlots.map((slot) => [slot.habitId, slot]));
  const resolved = new Map<string, HabitDraftSlot>();

  for (const habit of dueHabits) {
    const explicit = slotMap.get(habit.id);
    if (!explicit) continue;
    const layoutMinutes = explicit.minutes ?? PLAN_DEFAULT_HABIT_MINUTES;
    occupied.push({ startMinute: explicit.startMinute, endMinute: explicit.startMinute + layoutMinutes });
    resolved.set(habit.id, explicit);
  }

  for (const habit of dueHabits) {
    if (resolved.has(habit.id)) continue;
    const duration = PLAN_DEFAULT_HABIT_MINUTES;
    let chosen: number | undefined;
    for (const anchor of HABIT_ANCHOR_MINUTES) {
      const candidate: Interval = { startMinute: anchor, endMinute: anchor + duration };
      if (!occupied.some((item) => overlaps(candidate, item))) {
        chosen = anchor;
        break;
      }
    }
    if (chosen === undefined) {
      chosen = findNextFreeStart(occupied, duration, PLAN_DAY_START, PLAN_DAY_END, 10);
    }
    occupied.push({ startMinute: chosen, endMinute: chosen + duration });
    resolved.set(habit.id, { habitId: habit.id, startMinute: chosen });
  }

  return dueHabits.map((habit) => resolved.get(habit.id)!);
}

/** Build the complete Stitch 1.4 timeline: placed habits/tasks, short free-time gaps, and unplaced tasks. */
export function buildPlanTimeline(
  rows: readonly EditablePlanRow[],
  dueHabits: readonly Habit[],
  habitSlots: readonly HabitDraftSlot[] = [],
): PlanTimelineItem[] {
  const placedItems: Extract<PlanTimelineItem, { kind: 'habit' | 'task' }>[] = [];
  const unplacedItems: Extract<PlanTimelineItem, { kind: 'unplaced' }>[] = [];

  for (const row of rows) {
    if (!row.selected) {
      unplacedItems.push({ kind: 'unplaced', id: `unplaced-${row.task.id}`, row });
      continue;
    }
    const startMinute = parsePlanTime(row.start);
    const minutes = parsePlanDuration(row.duration);
    if (startMinute === null || minutes === null) {
      unplacedItems.push({ kind: 'unplaced', id: `unplaced-${row.task.id}`, row });
      continue;
    }
    placedItems.push({
      kind: 'task',
      id: `task-${row.task.id}`,
      row,
      startMinute,
      minutes,
    });
  }

  const resolvedHabits = resolveHabitSlots(rows, dueHabits, habitSlots);
  const habitById = new Map(dueHabits.map((habit) => [habit.id, habit]));
  for (const slot of resolvedHabits) {
    const habit = habitById.get(slot.habitId);
    if (!habit) continue;
    placedItems.push({
      kind: 'habit',
      id: `habit-${habit.id}`,
      habit,
      startMinute: slot.startMinute,
      minutes: slot.minutes,
      layoutMinutes: slot.minutes ?? PLAN_DEFAULT_HABIT_MINUTES,
    });
  }

  placedItems.sort((a, b) => {
    if (a.startMinute !== b.startMinute) return a.startMinute - b.startMinute;
    if (a.kind === b.kind) return 0;
    return a.kind === 'habit' ? -1 : 1;
  });

  const timeline: PlanTimelineItem[] = [];
  for (let index = 0; index < placedItems.length; index++) {
    const item = placedItems[index];
    if (index > 0) {
      const prev = placedItems[index - 1];
      const prevDuration = prev.kind === 'task' ? prev.minutes : prev.layoutMinutes;
      const prevEnd = prev.startMinute + prevDuration;
      const gap = item.startMinute - prevEnd;
      if (gap >= 5 && gap <= 30) {
        timeline.push({
          kind: 'gap',
          id: `gap-${prevEnd}-${item.startMinute}`,
          startMinute: prevEnd,
          minutes: gap,
        });
      }
    }
    timeline.push(item);
  }

  return [...timeline, ...unplacedItems];
}

/** Shift overlapping selected task rows forward cleanly so edits/swaps stay valid. */
function normalizeTaskRows(rows: readonly EditablePlanRow[], pinnedTaskId?: string): EditablePlanRow[] {
  const placed = rows
    .filter((row) => row.selected)
    .map((row) => ({
      row,
      start: parsePlanTime(row.start) ?? PLAN_TASK_START,
      duration: parsePlanDuration(row.duration) ?? safeTaskMinutes(row.task),
    }))
    .sort((a, b) => {
      if (a.start !== b.start) return a.start - b.start;
      if (a.row.task.id === pinnedTaskId) return -1;
      if (b.row.task.id === pinnedTaskId) return 1;
      return 0;
    });

  const updated = new Map<string, EditablePlanRow>();
  let cursor = 0;

  for (const item of placed) {
    let start = item.start;
    if (start < cursor) {
      start = snapUp(cursor);
    }
    if (start + item.duration > 1440) {
      updated.set(item.row.task.id, { ...item.row, selected: false });
      continue;
    }
    cursor = start + item.duration;
    updated.set(item.row.task.id, {
      ...item.row,
      start: formatMinuteInput(start),
      duration: String(item.duration),
      selected: true,
    });
  }

  return rows.map((row) => updated.get(row.task.id) ?? row);
}

/** Find a free start time for a task or habit excluding itself from occupied intervals. */
export function suggestFreeSlotForItem(
  rows: readonly EditablePlanRow[],
  dueHabits: readonly Habit[],
  habitSlots: readonly HabitDraftSlot[],
  duration: number,
  excludeId: string,
): number {
  const occupied: Interval[] = [];
  for (const row of rows) {
    if (!row.selected || row.task.id === excludeId) continue;
    const startMinute = parsePlanTime(row.start);
    const minutes = parsePlanDuration(row.duration);
    if (startMinute !== null && minutes !== null) {
      occupied.push({ startMinute, endMinute: startMinute + minutes });
    }
  }
  for (const slot of resolveHabitSlots(rows, dueHabits, habitSlots)) {
    if (slot.habitId === excludeId) continue;
    const minutes = slot.minutes ?? PLAN_DEFAULT_HABIT_MINUTES;
    occupied.push({ startMinute: slot.startMinute, endMinute: slot.startMinute + minutes });
  }
  return findNextFreeStart(occupied, duration, PLAN_TASK_START, PLAN_DAY_END, PLAN_TASK_GAP);
}

/** Swap two timeline entries (task<->task, unplaced<->task, habit<->task, habit<->habit) without creating overlaps. */
export function swapPlanItems(
  rows: readonly EditablePlanRow[],
  dueHabits: readonly Habit[],
  habitSlots: readonly HabitDraftSlot[],
  source: PlanSwapTarget,
  target: PlanSwapTarget,
): { rows: EditablePlanRow[]; habitSlots: HabitDraftSlot[] } {
  const resolvedHabits = resolveHabitSlots(rows, dueHabits, habitSlots);
  let nextRows = [...rows];
  let nextHabitSlots = [...resolvedHabits];

  if (source.kind === 'task' && target.kind === 'task') {
    if (source.selected && target.selected) {
      nextRows = nextRows.map((row) => {
        if (row.task.id === source.taskId) return { ...row, start: formatMinuteInput(target.startMinute) };
        if (row.task.id === target.taskId) return { ...row, start: formatMinuteInput(source.startMinute) };
        return row;
      });
      nextRows = normalizeTaskRows(nextRows, target.startMinute < source.startMinute ? source.taskId : target.taskId);
    } else if (!source.selected && target.selected) {
      nextRows = nextRows.map((row) => {
        if (row.task.id === source.taskId) return { ...row, selected: true, start: formatMinuteInput(target.startMinute) };
        if (row.task.id === target.taskId) return { ...row, selected: false };
        return row;
      });
      nextRows = normalizeTaskRows(nextRows, source.taskId);
    } else if (source.selected && !target.selected) {
      nextRows = nextRows.map((row) => {
        if (row.task.id === target.taskId) return { ...row, selected: true, start: formatMinuteInput(source.startMinute) };
        if (row.task.id === source.taskId) return { ...row, selected: false };
        return row;
      });
      nextRows = normalizeTaskRows(nextRows, target.taskId);
    }
    return { rows: nextRows, habitSlots: nextHabitSlots };
  }

  if (source.kind === 'habit' && target.kind === 'habit') {
    nextHabitSlots = nextHabitSlots.map((slot) => {
      if (slot.habitId === source.habitId) return { ...slot, startMinute: target.startMinute };
      if (slot.habitId === target.habitId) return { ...slot, startMinute: source.startMinute };
      return slot;
    });
    return { rows: nextRows, habitSlots: nextHabitSlots };
  }

  const taskTarget = source.kind === 'task' ? source : (target as Extract<PlanSwapTarget, { kind: 'task' }>);
  const habitTarget = source.kind === 'habit' ? source : (target as Extract<PlanSwapTarget, { kind: 'habit' }>);

  if (taskTarget.selected) {
    nextRows = nextRows.map((row) =>
      row.task.id === taskTarget.taskId ? { ...row, start: formatMinuteInput(habitTarget.startMinute) } : row,
    );
    nextRows = normalizeTaskRows(nextRows, taskTarget.taskId);
    nextHabitSlots = nextHabitSlots.map((slot) =>
      slot.habitId === habitTarget.habitId ? { ...slot, startMinute: taskTarget.startMinute } : slot,
    );
  } else {
    const freeStart = suggestFreeSlotForItem(nextRows, dueHabits, nextHabitSlots, habitTarget.minutes ?? PLAN_DEFAULT_HABIT_MINUTES, habitTarget.habitId);
    nextRows = nextRows.map((row) =>
      row.task.id === taskTarget.taskId ? { ...row, selected: true, start: formatMinuteInput(habitTarget.startMinute) } : row,
    );
    nextRows = normalizeTaskRows(nextRows, taskTarget.taskId);
    nextHabitSlots = nextHabitSlots.map((slot) =>
      slot.habitId === habitTarget.habitId ? { ...slot, startMinute: freeStart } : slot,
    );
  }

  return { rows: nextRows, habitSlots: nextHabitSlots };
}
