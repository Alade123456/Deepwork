import type { InferenceSource } from './deep-work-native';

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('INVALID_RESPONSE');
  return value as Record<string, unknown>;
}

function text(value: unknown, max: number, required = true) {
  if (typeof value !== 'string' || value.length > max || (required && !value.trim())) {
    throw new Error('INVALID_RESPONSE');
  }
  return value.trim();
}

function list<T>(value: unknown, max: number, parse: (item: unknown) => T) {
  if (!Array.isArray(value) || value.length > max) throw new Error('INVALID_RESPONSE');
  return value.map(parse);
}

function integer(value: unknown, min: number, max: number) {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) {
    throw new Error('INVALID_RESPONSE');
  }
  return value;
}

export function sourceLabel(source: InferenceSource) {
  if (source === 'ON_DEVICE') return 'On device';
  if (source === 'IN_CLOUD') return 'Cloud';
  throw new Error('INVALID_RESPONSE');
}

const messages: Record<string, string> = {
  FIREBASE_UNAVAILABLE: 'AI needs a configured Android build. You can continue manually.',
  CLOUD_CONSENT: 'Choose how AI may process your request before continuing.',
  CLOUD_DISABLED: 'Cloud AI is currently paused. Try Device only or continue manually.',
  MODEL_DOWNLOADING: 'Gemini Nano is downloading. Keep your connection on, then try again.',
  MODEL_DOWNLOAD_REQUIRED: 'Gemini Nano needs to download. Try again while connected.',
  MODEL_DOWNLOAD_OFFLINE: 'Connect to the internet to download Gemini Nano, then try again.',
  MODEL_UNAVAILABLE: 'This phone cannot use the on-device model right now. Check AI diagnostics or add tasks manually.',
  MODEL_CHECK_FAILED: 'Deep Work couldn’t check the on-device model. Try again or check AI diagnostics.',
  OFFLINE: 'Cloud AI needs a connection. Try Device only or continue manually.',
  BUSY: 'The on-device model is busy. Try again in a moment.',
  DEVICE_QUOTA: 'Your phone reached its on-device AI limit. Continue manually for now.',
  TOO_LONG: 'This input is too long for the on-device model. Shorten it or continue manually.',
  BACKGROUND: 'Keep Deep Work open while the request runs, then try again.',
  APP_CHECK: 'Firebase couldn’t verify this installation. Device-only and manual work are available.',
  CLOUD_ACCESS: 'Firebase denied access to Cloud AI. You can check AI diagnostics or continue manually.',
  CLOUD_CONFIG: 'Cloud AI is unavailable for this Firebase project. You can continue manually.',
  CLOUD_MODEL: 'The configured Gemini model is unavailable. You can check AI diagnostics or continue manually.',
  CLOUD_QUOTA: 'Cloud AI has reached its usage limit. Try again later or continue manually.',
  AI_TIMEOUT: 'AI took too long. Your input is still here. Try again or continue manually.',
  INPUT_BLOCKED: 'Gemini couldn’t process this input. Try rephrasing it or continue manually.',
  OUTPUT_LIMIT: 'AI stopped before finishing its answer. Try a shorter request or continue manually.',
  INVALID_REQUEST: 'This input couldn’t be processed. Edit it and try again.',
  INVALID_RESPONSE: 'The AI response couldn’t be used. Try again or continue manually.',
};

export function getErrorCode(error: unknown) {
  if (error && typeof error === 'object' && 'code' in error && typeof error.code === 'string') return error.code;
  return error instanceof Error ? error.message : '';
}

export function aiErrorMessage(error: unknown) {
  return messages[diagnosticsErrorCode(error)] ?? 'AI couldn’t complete this request. Try again or continue manually.';
}

export function diagnosticsErrorCode(error: unknown) {
  const code = getErrorCode(error);
  return Object.hasOwn(messages, code) ? code : 'AI_FAILED';
}

export const output = {
  coachSuggestions(value: unknown) {
    return list(record(value).suggestions, 3, (item) => text(item, 120));
  },
  buildGoal(value: unknown) {
    const goal = record(value);
    return {
      title: text(goal.title, 100),
      outcome: text(goal.outcome, 180),
      measure: text(goal.measure, 180, false),
      feasibility: text(goal.feasibility, 180, false),
      relevance: text(goal.relevance, 180, false),
      deadline: text(goal.deadline, 80, false),
      milestones: list(goal.milestones, 3, (item) => text(item, 100)),
      tasks: list(goal.tasks, 3, (item) => text(item, 120)),
    };
  },
  findTasks(value: unknown) {
    return list(record(value).tasks, 6, (item) => {
      const task = record(item);
      const importance = text(task.importance, 16);
      if (!['High', 'Medium', 'Low', 'Review'].includes(importance)) throw new Error('INVALID_RESPONSE');
      return { title: text(task.title, 120), importance, timing: text(task.timing, 60, false) || 'Set date' };
    });
  },
  planDay(value: unknown, taskCount: number) {
    const blocks = list(record(value).blocks, 5, (item) => {
      const block = record(item);
      return {
        taskNumber: integer(block.taskNumber, 1, taskCount),
        startMinute: integer(block.startMinute, 480, 1260),
        minutes: integer(block.minutes, 5, 120),
      };
    }).sort((a, b) => a.startMinute - b.startMinute);
    if (new Set(blocks.map((block) => block.taskNumber)).size !== blocks.length ||
        blocks.some((block, index) => index > 0 && blocks[index - 1].startMinute + blocks[index - 1].minutes > block.startMinute) ||
        blocks.some((block) => block.startMinute + block.minutes > 1320)) {
      throw new Error('INVALID_RESPONSE');
    }
    return blocks;
  },
  reflectHabits(value: unknown) {
    const reflection = record(value);
    return { insight: text(reflection.insight, 240), nextStep: text(reflection.nextStep, 200) };
  },
};
