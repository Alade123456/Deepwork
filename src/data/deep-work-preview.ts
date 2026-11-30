import type { AiMode, InferenceSource } from '@/lib/deep-work-native';
import type { FocusSession } from './focus-session';
import type { TodayTask } from './today-preview';

export type { AiMode } from '@/lib/deep-work-native';
export type Area = TodayTask['category'];

export type Goal = {
  id: string;
  title: string;
  area: Area;
  outcome: string;
  measure: string;
  feasibility: string;
  relevance: string;
  deadline: string;
  progress: number;
  milestones: { title: string; date: string; done: boolean }[];
  taskIds: string[];
  focusedMs?: number;
};

export type GoalFields = Pick<Goal, 'title' | 'outcome' | 'measure' | 'feasibility' | 'relevance' | 'deadline' | 'area'>;
export type GoalDraft = {
  id: string;
  fields: GoalFields;
  milestones: Goal['milestones'];
  tasks: TodayTask[];
  source?: InferenceSource;
};

export type Habit = {
  id: string;
  title: string;
  area: Area;
  icon: 'self_improvement' | 'menu_book' | 'calendar_month' | 'fact_check' | 'draw';
  frequency: 'daily' | 'weekly';
  days: number[];
  checkIns: string[];
};

export const weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const coachQuestions = [
  { title: 'What do you want to achieve?', hint: 'Describe the outcome you want.' },
  { title: 'How will you know it’s done?', hint: 'Pick a number or a clear finish line.' },
  { title: 'What makes this realistic and worthwhile?', hint: 'Think about your time, resources and reasons.' },
  { title: 'When do you want to finish?', hint: 'Set a deadline you can work toward.' },
];

export type BrainReview = {
  notes: string;
  rows: (TodayTask & { importance: string; timing: string })[];
  selected: string[];
  source: InferenceSource;
};

export type PlanBlock = { taskId: string; startMinute: number; minutes: number };
export type DayPlan = { date: string; blocks: PlanBlock[]; source?: InferenceSource };
export type PlanDraftRow = { taskId: string; start: string; duration: string; selected: boolean };
export type HabitDraftSlot = { habitId: string; startMinute: number; minutes?: number };
export type PlanDraft = {
  date: string;
  rows: PlanDraftRow[];
  habitSlots?: HabitDraftSlot[];
  source?: InferenceSource;
};

export type PreviewState = {
  entered: boolean;
  tasks: TodayTask[];
  goals: Goal[];
  habits: Habit[];
  habitDraft: { name: string; frequency: Habit['frequency']; days: number[] };
  planned: DayPlan | null;
  planDraft: PlanDraft | null;
  taskDraft: string;
  reflection: string;
  reflectionDraft: string;
  notes: string;
  brainReview: BrainReview | null;
  brainResume: boolean;
  answers: string[];
  coachStep: number;
  aiMode: AiMode | null;
  reviewDraft: GoalDraft | null;
  focusTodayMs: number;
  focusDate: string;
  session: FocusSession | null;
};

export function newWorkspace(): PreviewState {
  return {
    entered: false,
    tasks: [],
    goals: [],
    habits: [],
    habitDraft: { name: '', frequency: 'daily', days: [] },
    planned: null,
    planDraft: null,
    taskDraft: '',
    reflection: '',
    reflectionDraft: '',
    notes: '',
    brainReview: null,
    brainResume: false,
    answers: coachQuestions.map(() => ''),
    coachStep: 0,
    aiMode: null,
    reviewDraft: null,
    focusTodayMs: 0,
    focusDate: '',
    session: null,
  };
}
