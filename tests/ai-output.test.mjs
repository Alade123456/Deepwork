import assert from 'node:assert/strict';
import test from 'node:test';
import { aiErrorMessage, diagnosticsErrorCode, output, sourceLabel } from '../src/lib/ai-output.ts';

test('maps only actual Firebase inference sources', () => {
  assert.equal(sourceLabel('ON_DEVICE'), 'On device');
  assert.equal(sourceLabel('IN_CLOUD'), 'Cloud');
  assert.throws(() => sourceLabel('HYBRID'), /INVALID_RESPONSE/);
  assert.throws(() => sourceLabel(undefined), /INVALID_RESPONSE/);
});

test('validates task results and leaves an uncertain date unset', () => {
  const task = { title: 'Outline notes', importance: 'Review', timing: '' };
  assert.deepEqual(output.findTasks({ tasks: [task] }), [{ ...task, timing: 'Set date' }]);
  assert.throws(() => output.findTasks({ tasks: [{ ...task, importance: 'Urgent!' }] }), /INVALID_RESPONSE/);
  assert.throws(() => output.coachSuggestions({ suggestions: 'Monday' }), /INVALID_RESPONSE/);
  assert.throws(() => output.reflectHabits({ insight: 'Test', nextStep: 42 }), /INVALID_RESPONSE/);
});

test('requires concrete identity and allows blank uncertain SMART goal fields', () => {
  const goal = { title: 'Finish draft', outcome: 'A finished draft', measure: '', feasibility: '', relevance: '', deadline: '', milestones: [], tasks: [] };
  assert.deepEqual(output.buildGoal(goal), goal);
  assert.throws(() => output.buildGoal({ ...goal, title: '   ' }), /INVALID_RESPONSE/);
});

test('rejects unknown, duplicate, and overlapping scheduled tasks', () => {
  const first = { taskNumber: 1, startMinute: 540, minutes: 30 };
  const second = { taskNumber: 2, startMinute: 600, minutes: 25 };
  assert.deepEqual(output.planDay({ blocks: [second, first] }, 2), [first, second]);
  assert.throws(() => output.planDay({ blocks: [first, second] }, 1), /INVALID_RESPONSE/);
  assert.throws(() => output.planDay({ blocks: [first, { ...second, taskNumber: 1 }] }, 2), /INVALID_RESPONSE/);
  assert.throws(() => output.planDay({ blocks: [first, { ...second, startMinute: 555 }] }, 2), /INVALID_RESPONSE/);
});

test('shows safe error messages and suppresses raw SDK details', () => {
  assert.match(aiErrorMessage({ code: 'APP_CHECK' }), /verify this installation/);
  assert.match(aiErrorMessage({ code: 'BUSY' }), /busy/);
  assert.match(aiErrorMessage(new Error('OFFLINE')), /needs a connection/);
  assert.match(aiErrorMessage(new Error('DEVICE_QUOTA')), /limit/);
  assert.match(aiErrorMessage(new Error('TOO_LONG')), /too long/);
  assert.match(aiErrorMessage(new Error('INVALID_RESPONSE')), /couldn’t be used/);
  assert.match(aiErrorMessage({ code: 'CLOUD_CONFIG' }), /Firebase project/);
  assert.match(aiErrorMessage({ code: 'AI_TIMEOUT' }), /took too long/);
  assert.equal(diagnosticsErrorCode({ code: 'CLOUD_QUOTA' }), 'CLOUD_QUOTA');
  assert.equal(diagnosticsErrorCode({ code: 'constructor' }), 'AI_FAILED');
  assert.doesNotMatch(aiErrorMessage(new Error('raw SDK request text')), /raw SDK/);
});
