import assert from 'node:assert/strict';
import test from 'node:test';

import { canCheckHabit, habitFilledDots, habitFrequencyLabel, habitStreakLabel } from '../src/data/habits.ts';

test('allows checking daily and scheduled weekly habits only up to today', () => {
  const daily = { frequency: 'daily', days: [] };
  const sundayWeekly = { frequency: 'weekly', days: [6] };
  const mwfWeekly = { frequency: 'weekly', days: [0, 2, 4] };

  assert.equal(canCheckHabit(daily, 0, 4), true);
  assert.equal(canCheckHabit(daily, 4, 4), true);
  assert.equal(canCheckHabit(daily, 5, 4), false);
  assert.equal(canCheckHabit(daily, -1, 4), false);

  assert.equal(canCheckHabit(sundayWeekly, 4, 4), false);
  assert.equal(canCheckHabit(sundayWeekly, 6, 4), false);
  assert.equal(canCheckHabit(sundayWeekly, 6, 6), true);

  assert.equal(canCheckHabit(mwfWeekly, 2, 4), true);
  assert.equal(canCheckHabit(mwfWeekly, 3, 4), false);
});

test('clamps streak dots between 0 and 7 and formats labels', () => {
  assert.equal(habitFilledDots(-2), 0);
  assert.equal(habitFilledDots(0), 0);
  assert.equal(habitFilledDots(1), 1);
  assert.equal(habitFilledDots(6), 6);
  assert.equal(habitFilledDots(7), 7);
  assert.equal(habitFilledDots(14), 7);
  assert.equal(habitFilledDots(Number.NaN), 0);

  assert.equal(habitStreakLabel(6, 'daily'), '6-day streak');
  assert.equal(habitStreakLabel(2, 'weekly'), '2-week streak');
  assert.equal(habitStreakLabel(0, 'daily'), '0-day streak');

  assert.equal(habitFrequencyLabel({ frequency: 'daily', days: [] }), 'Daily');
  assert.equal(habitFrequencyLabel({ frequency: 'weekly', days: [6] }), 'Weekly on Sunday');
  assert.equal(habitFrequencyLabel({ frequency: 'weekly', days: [0] }), 'Weekly on Monday');
  assert.equal(habitFrequencyLabel({ frequency: 'weekly', days: [0, 2, 4] }), 'Weekly on Mon, Wed, Fri');
  assert.equal(habitFrequencyLabel({ frequency: 'weekly', days: [] }), 'Weekly');
});
