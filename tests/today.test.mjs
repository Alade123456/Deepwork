import assert from 'node:assert/strict';
import test from 'node:test';

import {
  appendTasksWithPriorityLimit,
  formatTodayDate,
  greetingForHour,
  removeTaskFromWorkspace,
  restoreTaskToWorkspace,
  selectTodayTasks,
  toggleTodayTask,
} from '../src/data/today-preview.ts';

test('keeps completed Top 3 priorities visible and fills remaining slots with open tasks', () => {
  const tasks = [
    { id: '1', title: 'Draft brand guidelines intro', category: 'Work', minutes: 45, priority: true, done: false },
    { id: '2', title: 'Storyboard demo video', category: 'Creative', minutes: 25, priority: true, done: false },
    { id: '3', title: 'Outline ethics essay', category: 'Study', priority: true, done: true },
    { id: '4', title: 'Email Mr. Okoye', category: 'Work', minutes: 10, done: false },
    { id: '5', title: 'Renew data bundle', category: 'Personal', minutes: 5, done: false },
  ];

  const { priorities, otherTasks } = selectTodayTasks(tasks);
  assert.deepEqual(priorities.map((task) => task.id), ['1', '2', '3']);
  assert.deepEqual(otherTasks.map((task) => task.id), ['4', '5']);
});

test('auto-fills Top 3 from open tasks when fewer than 3 explicit priorities exist and keeps checked Top 3 items in place', () => {
  const tasks = [
    { id: '1', title: 'Task A', category: 'Work', done: false },
    { id: '2', title: 'Task B', category: 'Creative', done: false },
    { id: '3', title: 'Task C', category: 'Study', done: false },
    { id: '4', title: 'Task D', category: 'Personal', done: false },
  ];

  const initial = selectTodayTasks(tasks);
  assert.deepEqual(initial.priorities.map((t) => t.id), ['1', '2', '3']);
  assert.deepEqual(initial.otherTasks.map((t) => t.id), ['4']);

  const toggled = toggleTodayTask(tasks, '1', true);
  const afterToggle = selectTodayTasks(toggled);
  assert.deepEqual(afterToggle.priorities.map((t) => t.id), ['1', '2', '3']);
  assert.equal(afterToggle.priorities[0].done, true);
  assert.equal(afterToggle.priorities[0].priority, true);
});

test('caps total pinned priorities at 3 when appending new priority tasks', () => {
  const existing = [
    { id: '1', title: 'Done priority', category: 'Study', priority: true, done: true },
    { id: '2', title: 'Open priority A', category: 'Work', priority: true, done: false },
    { id: '3', title: 'Open priority B', category: 'Creative', priority: true, done: false },
  ];
  const incoming = [
    { id: '4', title: 'New priority C', category: 'Personal', minutes: 15, priority: true, done: false },
  ];

  const next = appendTasksWithPriorityLimit(existing, incoming);
  const pinnedIds = next.filter((t) => t.priority).map((t) => t.id);
  assert.deepEqual(pinnedIds, ['2', '3', '4']);
  assert.equal(next.find((t) => t.id === '1')?.priority, false);
});

test('formats time-of-day greetings and short dates consistently', () => {
  assert.equal(greetingForHour(9, 'Tola'), 'Good morning, Tola');
  assert.equal(greetingForHour(14, 'Tola'), 'Good afternoon, Tola');
  assert.equal(greetingForHour(19), 'Good evening');
  assert.equal(formatTodayDate(new Date(2026, 10, 27, 12)), 'Fri 27 Nov');
});

test('removes deleted task references across goals, day plan, draft, and focus session and restores cleanly on undo', () => {
  const initialState = {
    tasks: [
      { id: 't1', title: 'Draft outline', category: 'Work', minutes: 30, priority: true, done: false },
      { id: 't2', title: 'Sketch header', category: 'Creative', minutes: 20, priority: false, done: false },
    ],
    goals: [
      { id: 'g1', taskIds: ['t1', 't2'] },
    ],
    planned: {
      date: '2026-11-30',
      blocks: [{ taskId: 't1', startMinute: 540, minutes: 30 }],
    },
    planDraft: {
      date: '2026-11-30',
      rows: [
        { taskId: 't1', start: '9:00', duration: '30', selected: true },
        { taskId: 't2', start: '10:00', duration: '20', selected: false },
      ],
    },
    session: { target: { taskId: 't1', title: 'Draft outline' } },
  };

  const { patch, deleted } = removeTaskFromWorkspace(initialState, 't1');
  assert.ok(patch);
  assert.ok(deleted);
  assert.deepEqual(patch.tasks.map((task) => task.id), ['t2']);
  assert.deepEqual(patch.goals[0].taskIds, ['t2']);
  assert.equal(patch.planned, null);
  assert.deepEqual(patch.planDraft?.rows.map((row) => row.taskId), ['t2']);
  assert.equal(patch.session?.target.taskId, undefined);

  const afterDelete = { ...initialState, ...patch };
  const restored = { ...afterDelete, ...restoreTaskToWorkspace(afterDelete, deleted) };
  assert.deepEqual(restored.tasks.map((task) => task.id), ['t1', 't2']);
  assert.deepEqual(restored.goals[0].taskIds, ['t2', 't1']);
  assert.deepEqual(restored.planned?.blocks, [{ taskId: 't1', startMinute: 540, minutes: 30 }]);
  assert.deepEqual(restored.planDraft?.rows.map((row) => row.taskId), ['t2', 't1']);

  const duplicateUndo = restoreTaskToWorkspace(restored, deleted);
  assert.equal(duplicateUndo.tasks?.length, 2);
});
