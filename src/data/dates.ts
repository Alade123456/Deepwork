import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

export function localDate(date = new Date()) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part, index) => index === 0 ? String(part) : String(part).padStart(2, '0')).join('-');
}

export function shiftDate(date: Date, days: number) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days, 12);
}

export function weekday(date: Date) {
  return (date.getDay() + 6) % 7;
}

export function checkInStreak(checkIns: string[], date: Date, weekly: boolean) {
  const keys = new Set(checkIns);
  if (weekly) {
    const weeks = new Set(checkIns.map((day) => {
      const checked = new Date(day + 'T12:00:00');
      return localDate(shiftDate(checked, -weekday(checked)));
    }));
    const start = shiftDate(date, -weekday(date));
    let week = weeks.has(localDate(start)) ? start : shiftDate(start, -7);
    let count = 0;
    while (weeks.has(localDate(week))) {
      count++;
      week = shiftDate(week, -7);
    }
    return count;
  }
  let day = keys.has(localDate(date)) ? date : shiftDate(date, -1);
  let count = 0;
  while (keys.has(localDate(day))) {
    count++;
    day = shiftDate(day, -1);
  }
  return count;
}

export function useLocalToday() {
  const [date, setDate] = useState(() => new Date());
  useEffect(() => {
    function refresh() {
      const now = new Date();
      setDate((previous) => localDate(previous) === localDate(now) ? previous : now);
    }
    const interval = setInterval(refresh, 30_000);
    const subscription = AppState.addEventListener('change', (status) => { if (status === 'active') refresh(); });
    return () => { clearInterval(interval); subscription.remove(); };
  }, []);
  return date;
}

export function blockTime(minute: number) {
  const time = new Date(2000, 0, 1, Math.floor(minute / 60), minute % 60);
  return time.toLocaleTimeString('en', { hour: 'numeric', minute: '2-digit' });
}
