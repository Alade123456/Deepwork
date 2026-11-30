export const taskCategories = {
  Work: { tint: '#D8EAFE', dot: '#2B80E0', ink: '#0F4C8A' },
  Creative: { tint: '#FFD9EA', dot: '#DC2F86', ink: '#9A1B5A' },
  Study: { tint: '#E3F3C4', dot: '#549410', ink: '#3C6410' },
  Personal: { tint: '#FFDFC9', dot: '#DC6420', ink: '#8E3B0B' },
} as const;

export type TodayTask = {
  id: string;
  title: string;
  category: keyof typeof taskCategories;
  minutes?: number;
  priority?: boolean;
  done: boolean;
};

const shortDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const shortMonths = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

/** Split tasks into up to 3 Top-3 priority cards (keeping done priorities visible) and remaining tasks. */
export function selectTodayTasks(tasks: readonly TodayTask[]): {
  priorities: TodayTask[];
  otherTasks: TodayTask[];
} {
  const explicit = tasks.filter((task) => task.priority).slice(0, 3);
  const topIds = new Set(explicit.map((task) => task.id));
  const fillers = tasks.filter((task) => !topIds.has(task.id) && !task.done).slice(0, 3 - explicit.length);
  for (const task of fillers) topIds.add(task.id);
  return {
    priorities: [...explicit, ...fillers],
    otherTasks: tasks.filter((task) => !topIds.has(task.id)),
  };
}

/** Toggle completion on a task, promoting an auto-filled Top 3 item so it stays visible when checked. */
export function toggleTodayTask(tasks: readonly TodayTask[], id: string, inTopThree = false): TodayTask[] {
  const explicitCount = tasks.filter((task) => task.priority).length;
  return tasks.map((task) => {
    if (task.id !== id) return task;
    const done = !task.done;
    const promote = inTopThree && done && !task.priority && explicitCount < 3;
    return promote ? { ...task, done, priority: true } : { ...task, done };
  });
}

/** Append new tasks while capping total priority-pinned tasks at 3 (preferring active tasks). */
export function appendTasksWithPriorityLimit(
  existing: readonly TodayTask[],
  additions: readonly TodayTask[],
): TodayTask[] {
  const existingIds = new Set(existing.map((task) => task.id));
  const uniqueAdditions = additions.filter((task) => !existingIds.has(task.id));
  const keptPriorityIds = new Set(
    [
      ...uniqueAdditions.filter((task) => task.priority),
      ...existing.filter((task) => task.priority && !task.done),
      ...existing.filter((task) => task.priority && task.done),
    ]
      .slice(0, 3)
      .map((task) => task.id),
  );
  return [...existing, ...uniqueAdditions].map((task) =>
    task.priority && !keptPriorityIds.has(task.id) ? { ...task, priority: false } : task,
  );
}

/** Time-of-day greeting for the Today screen header. */
export function greetingForHour(hour: number, firstName?: string): string {
  const base = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const name = firstName?.trim();
  return name ? `${base}, ${name}` : base;
}

export type DeletedTaskSnapshot = {
  task: TodayTask;
  index: number;
  goalIds: string[];
  planDate?: string;
  planBlock?: { taskId: string; startMinute: number; minutes: number };
  planCleared?: { date: string; blocks: { taskId: string; startMinute: number; minutes: number }[] };
  planDraftRow?: { taskId: string; start: string; duration: string; selected: boolean };
};

type TaskWorkspaceLike<
  TGoal extends { id: string; taskIds: string[] },
  TPlan extends { date: string; blocks: { taskId: string; startMinute: number; minutes: number }[] },
  TDraft extends { date: string; rows: { taskId: string; start: string; duration: string; selected: boolean }[] },
  TSession extends { target: { taskId?: string } },
> = {
  tasks: TodayTask[];
  goals: TGoal[];
  planned: TPlan | null;
  planDraft: TDraft | null;
  session: TSession | null;
};

/** Remove a task and clean references across goals, day plan, draft, and focus session, returning an undo snapshot. */
export function removeTaskFromWorkspace<
  TGoal extends { id: string; taskIds: string[] },
  TPlan extends { date: string; blocks: { taskId: string; startMinute: number; minutes: number }[] },
  TDraft extends { date: string; rows: { taskId: string; start: string; duration: string; selected: boolean }[] },
  TSession extends { target: { taskId?: string } },
>(
  state: TaskWorkspaceLike<TGoal, TPlan, TDraft, TSession>,
  taskId: string,
): {
  patch: TaskWorkspaceLike<TGoal, TPlan, TDraft, TSession> | null;
  deleted: DeletedTaskSnapshot | null;
} {
  const index = state.tasks.findIndex((task) => task.id === taskId);
  if (index === -1) return { patch: null, deleted: null };

  const task = state.tasks[index];
  const goalIds = state.goals.filter((goal) => goal.taskIds.includes(taskId)).map((goal) => goal.id);
  const planBlock = state.planned?.blocks.find((block) => block.taskId === taskId);
  const remainingBlocks = state.planned ? state.planned.blocks.filter((block) => block.taskId !== taskId) : null;
  const clearedPlan = state.planned && remainingBlocks && remainingBlocks.length === 0 ? state.planned : undefined;
  const planDraftRow = state.planDraft?.rows.find((row) => row.taskId === taskId);

  return {
    patch: {
      tasks: state.tasks.filter((item) => item.id !== taskId),
      goals: state.goals.map((goal) =>
        goal.taskIds.includes(taskId)
          ? { ...goal, taskIds: goal.taskIds.filter((id) => id !== taskId) }
          : goal,
      ),
      planned: state.planned
        ? (remainingBlocks && remainingBlocks.length > 0 ? { ...state.planned, blocks: remainingBlocks } : null)
        : null,
      planDraft: state.planDraft
        ? { ...state.planDraft, rows: state.planDraft.rows.filter((row) => row.taskId !== taskId) }
        : null,
      session: state.session && state.session.target.taskId === taskId
        ? { ...state.session, target: { ...state.session.target, taskId: undefined } }
        : state.session,
    },
    deleted: {
      task,
      index,
      goalIds,
      ...(state.planned && planBlock ? { planDate: state.planned.date, planBlock } : {}),
      ...(clearedPlan ? { planCleared: clearedPlan } : {}),
      ...(planDraftRow ? { planDraftRow } : {}),
    },
  };
}

/** Restore a previously deleted task and its goal / schedule links without duplicating existing items. */
export function restoreTaskToWorkspace<
  TGoal extends { id: string; taskIds: string[] },
  TPlan extends { date: string; blocks: { taskId: string; startMinute: number; minutes: number }[] },
  TDraft extends { date: string; rows: { taskId: string; start: string; duration: string; selected: boolean }[] },
  TSession extends { target: { taskId?: string } },
>(
  state: TaskWorkspaceLike<TGoal, TPlan, TDraft, TSession>,
  snapshot: DeletedTaskSnapshot,
): Partial<TaskWorkspaceLike<TGoal, TPlan, TDraft, TSession>> {
  const taskExists = state.tasks.some((item) => item.id === snapshot.task.id);
  const insertAt = Math.max(0, Math.min(snapshot.index, state.tasks.length));
  const tasks = taskExists
    ? state.tasks
    : [...state.tasks.slice(0, insertAt), snapshot.task, ...state.tasks.slice(insertAt)];

  const goals = snapshot.goalIds.length
    ? state.goals.map((goal) =>
      snapshot.goalIds.includes(goal.id) && !goal.taskIds.includes(snapshot.task.id)
        ? { ...goal, taskIds: [...goal.taskIds, snapshot.task.id] }
        : goal,
    )
    : state.goals;

  let planned = state.planned;
  if (snapshot.planBlock && snapshot.planDate) {
    if (state.planned && state.planned.date === snapshot.planDate) {
      if (!state.planned.blocks.some((block) => block.taskId === snapshot.task.id)) {
        const blocks = [...state.planned.blocks, snapshot.planBlock].sort((a, b) => a.startMinute - b.startMinute);
        planned = { ...state.planned, blocks };
      }
    } else if (!state.planned && snapshot.planCleared && snapshot.planCleared.date === snapshot.planDate) {
      planned = snapshot.planCleared as TPlan;
    }
  }

  let planDraft = state.planDraft;
  if (snapshot.planDraftRow && state.planDraft && (!snapshot.planDate || state.planDraft.date === snapshot.planDate)) {
    if (!state.planDraft.rows.some((row) => row.taskId === snapshot.task.id)) {
      planDraft = { ...state.planDraft, rows: [...state.planDraft.rows, snapshot.planDraftRow] };
    }
  }

  return { tasks, goals, planned, planDraft };
}

/** Format local date as e.g. "Fri 27 Nov" matching Stitch 1.3. */
export function formatTodayDate(date: Date): string {
  return `${shortDays[date.getDay()]} ${date.getDate()} ${shortMonths[date.getMonth()]}`;
}
