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
