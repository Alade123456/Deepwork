import assert from 'node:assert/strict';
import test from 'node:test';

import {
  buildPlanRows,
  buildPlanTimeline,
  formatTimeRange,
  formatTimelineTime,
  parsePlanTime,
  selectDueHabits,
  swapPlanItems,
  validateApprovedBlocks,
} from '../src/data/plan-preview.ts';

test('parses 12-hour and 24-hour times and formats Stitch 1.4 timeline ranges', () => {
  assert.equal(parsePlanTime('8:00 am'), 480);
  assert.equal(parsePlanTime('9:30'), 570);
  assert.equal(parsePlanTime('1:00 pm'), 780);
  assert.equal(parsePlanTime('12:00 pm'), 720);
  assert.equal(parsePlanTime('12:15 am'), 15);
  assert.equal(parsePlanTime('24:00'), null);
  assert.equal(parsePlanTime('9:75'), null);

  assert.equal(formatTimelineTime(480), '8:00 am');
  assert.equal(formatTimelineTime(780), '1:00 pm');
  assert.equal(formatTimeRange(570, 45), '9:30 to 10:15 am');
  assert.equal(formatTimeRange(690, 30), '11:30 am to 12:00 pm');
});

test('packs multi-duration tasks without overlap so Apply plan stays valid by default', () => {
  const tasks = [
    { id: 't1', title: 'Cook', category: 'Personal', minutes: 45, priority: true, done: false },
    { id: 't2', title: 'Define small routine adjustments', category: 'Personal', minutes: 25, priority: true, done: false },
    { id: 't3', title: 'Track daily routine completion', category: 'Personal', minutes: 25, priority: false, done: false },
    { id: 't4', title: 'Review weekly progress', category: 'Personal', minutes: 25, priority: false, done: false },
    { id: 't5', title: 'Go to school', category: 'Creative', minutes: 25, priority: false, done: false },
  ];

  const rows = buildPlanRows(tasks);
  const blocks = validateApprovedBlocks(rows);
  assert.ok(blocks, 'default blocks should be valid and non-overlapping');
  assert.equal(blocks.length, 4);
  assert.equal(rows[0].start, '9:30');
  assert.equal(rows[1].start, '10:30');
  assert.equal(rows[4].selected, false, '5th task starts unplaced when auto-placing top 4');

  for (let index = 1; index < blocks.length; index++) {
    assert.ok(
      blocks[index - 1].startMinute + blocks[index - 1].minutes <= blocks[index].startMinute,
      'consecutive default blocks must not overlap',
    );
  }
});

test('filters daily and weekday-scheduled weekly habits and builds timeline with gaps and unplaced tasks', () => {
  // 2026-11-30 is Monday (weekday index 0)
  const monday = new Date(2026, 10, 30, 10, 0);
  const habits = [
    { id: 'h1', title: 'Morning stretch', area: 'Personal', icon: 'self_improvement', frequency: 'daily', days: [], checkIns: [] },
    { id: 'h2', title: 'Read 20 pages', area: 'Study', icon: 'menu_book', frequency: 'weekly', days: [0, 3], checkIns: [] },
    { id: 'h3', title: 'Weekend reset', area: 'Work', icon: 'fact_check', frequency: 'weekly', days: [5], checkIns: [] },
  ];

  const due = selectDueHabits(habits, monday);
  assert.deepEqual(due.map((habit) => habit.id), ['h1', 'h2']);

  const tasks = [
    { id: 't1', title: 'Draft brand guidelines intro', category: 'Work', minutes: 45, priority: true, done: false },
    { id: 't2', title: 'Storyboard demo video', category: 'Creative', minutes: 25, priority: true, done: false },
    { id: 't3', title: 'Outline ethics essay', category: 'Study', minutes: 30, priority: true, done: false },
    { id: 't4', title: 'Email Mr. Okoye about logo revisions', category: 'Work', minutes: 10, priority: false, done: false },
  ];
  const approved = [
    { taskId: 't1', startMinute: 570, minutes: 45 }, // 9:30 - 10:15
    { taskId: 't2', startMinute: 630, minutes: 25 }, // 10:30 - 10:55 (15 min gap before)
    { taskId: 't3', startMinute: 690, minutes: 30 }, // 11:30 - 12:00
  ];

  const rows = buildPlanRows(tasks, approved);
  const timeline = buildPlanTimeline(rows, due);

  assert.deepEqual(
    timeline.map((item) => item.kind),
    ['habit', 'task', 'gap', 'task', 'task', 'habit', 'unplaced'],
  );
  assert.equal(timeline[0].kind === 'habit' && timeline[0].startMinute, 480);
  assert.equal(timeline[2].kind === 'gap' && timeline[2].minutes, 15);
  assert.equal(timeline[5].kind === 'habit' && timeline[5].startMinute, 780);
  assert.equal(timeline[6].kind === 'unplaced' && timeline[6].row.task.id, 't4');
});

test('swapping an unplaced task with a scheduled block preserves valid non-overlapping schedule', () => {
  const tasks = [
    { id: 't1', title: 'Draft brand guidelines intro', category: 'Work', minutes: 45, priority: true, done: false },
    { id: 't2', title: 'Storyboard demo video', category: 'Creative', minutes: 25, priority: true, done: false },
    { id: 't3', title: 'Email Mr. Okoye', category: 'Work', minutes: 30, priority: false, done: false },
  ];
  const rows = buildPlanRows(tasks, [
    { taskId: 't1', startMinute: 570, minutes: 45 },
    { taskId: 't2', startMinute: 630, minutes: 25 },
  ]);

  const unplaced = { kind: 'task', taskId: 't3', title: 'Email Mr. Okoye', startMinute: 570, minutes: 30, selected: false };
  const placed = { kind: 'task', taskId: 't2', title: 'Storyboard demo video', startMinute: 630, minutes: 25, selected: true };

  const swapped = swapPlanItems(rows, [], [], unplaced, placed);
  const blocks = validateApprovedBlocks(swapped.rows);
  assert.ok(blocks);
  assert.deepEqual(blocks.map((block) => block.taskId), ['t1', 't3']);
  assert.equal(swapped.rows.find((row) => row.task.id === 't2')?.selected, false);
});
