import type { Habit } from './deep-work-preview';

const fullWeekDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const;
const shortWeekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

/** Whether a habit can be checked in for the selected weekday index within the current week. */
export function canCheckHabit(habit: Pick<Habit, 'frequency' | 'days'>, dayIndex: number, todayIndex: number): boolean {
  if (dayIndex < 0 || dayIndex > todayIndex) return false;
  return habit.frequency === 'daily' || habit.days.includes(dayIndex);
}

/** Number of filled streak dots (0..7) for the bottom streak indicator. */
export function habitFilledDots(streak: number): number {
  if (!Number.isFinite(streak) || streak <= 0) return 0;
  return Math.min(7, Math.floor(streak));
}

/** Human-readable schedule chip text matching the Stitch 4.1 Habits reference. */
export function habitFrequencyLabel(habit: Pick<Habit, 'frequency' | 'days'>): string {
  if (habit.frequency === 'daily') return 'Daily';
  const validDays = habit.days.filter((day) => Number.isInteger(day) && day >= 0 && day < fullWeekDays.length);
  if (validDays.length === 0) return 'Weekly';
  if (validDays.length === 1) return `Weekly on ${fullWeekDays[validDays[0]]}`;
  return `Weekly on ${validDays.map((day) => shortWeekDays[day]).join(', ')}`;
}

/** Formatted streak counter label for daily and weekly habits. */
export function habitStreakLabel(streak: number, frequency: Habit['frequency']): string {
  const safeStreak = Number.isFinite(streak) && streak > 0 ? Math.floor(streak) : 0;
  return `${safeStreak}-${frequency === 'daily' ? 'day' : 'week'} streak`;
}
