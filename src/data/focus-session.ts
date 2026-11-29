import type { Area } from './deep-work-preview';

export type FocusTarget = { title: string; area: Area; taskId?: string; goalId?: string };

export type FocusSession = {
  id: string;
  target: FocusTarget;
  durationMs: number;
  offerBreak: boolean;
  focusedMs: number;
  breakMs: number;
  phase: 'running' | 'paused' | 'break' | 'complete';
  since: number;
  logged: boolean;
  controller?: string;
};

export const breakDuration = 5 * 60_000;
export const focusLength = (session: FocusSession, now: number) =>
  Math.min(session.durationMs, session.focusedMs + (session.phase === 'running' ? Math.max(0, now - session.since) : 0));

export const breakLength = (session: FocusSession, now: number) =>
  session.breakMs + (session.phase === 'break' ? Math.min(breakDuration, Math.max(0, now - session.since)) : 0);

export function clock(ms: number, roundUp = false) {
  const seconds = Math.max(0, roundUp ? Math.ceil(ms / 1000) : Math.floor(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
