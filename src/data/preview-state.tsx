import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type Dispatch, type PropsWithChildren, type SetStateAction } from 'react';
import { AppState } from 'react-native';

import { prepareAi, resetAiDiagnostics } from '@/lib/ai-service';
import { deepWorkNative, type Account } from '@/lib/deep-work-native';
import { newWorkspace, type Area, type PreviewState } from './deep-work-preview';
import { useWorkspaceSync } from './workspace-sync';
import type { TodayTask } from './today-preview';

type Workspace = { account: Account | null; state: PreviewState };
type PreviewContextValue = Workspace & {
  ready: boolean;
  storageError: boolean;
  setState: Dispatch<SetStateAction<PreviewState>>;
  enterGuest: () => Promise<void>;
  signIn: () => Promise<void>;
  linkGuest: () => Promise<void>;
  importGuest: () => Promise<void>;
  signOut: () => Promise<void>;
  clearData: () => Promise<void>;
  sync: ReturnType<typeof useWorkspaceSync>;
};

const PreviewContext = createContext<PreviewContextValue | null>(null);
const storageKey = (account: Account | null) => '@deep-work/workspace/v1/' + (account ? 'account/' + account.uid : 'guest');

async function read(account: Account | null) {
  const raw = await AsyncStorage.getItem(storageKey(account));
  if (!raw) return newWorkspace();
  const state: unknown = JSON.parse(raw);
  if (!state || typeof state !== 'object' || !('tasks' in state) || !Array.isArray(state.tasks)) {
    throw new Error('Invalid workspace data');
  }
  return { ...newWorkspace(), ...state as Partial<PreviewState>, brainResume: false };
}

export function PreviewProvider({ children }: PropsWithChildren) {
  const [workspace, setWorkspace] = useState<Workspace>({ account: null, state: newWorkspace() });
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const initialized = useRef(false);
  const writes = useRef(Promise.resolve());
  const transition = useRef(false);
  const current = useRef(workspace);

  const load = useCallback(async (account: Account | null) => {
    await writes.current;
    let state = newWorkspace();
    try {
      state = await read(account);
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
    const next = { account, state };
    current.current = next;
    setWorkspace(next);
    resetAiDiagnostics();
  }, []);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    const user = deepWorkNative?.currentUser().catch(() => null) ?? Promise.resolve(null);
    void user.then(load).finally(() => setReady(true));
  }, [load]);

  useEffect(() => {
    void prepareAi();
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'active') void prepareAi();
    });
    return () => subscription.remove();
  }, []);

  const activeKey = storageKey(workspace.account);
  const setState = useCallback<PreviewContextValue['setState']>((change) => {
    setWorkspace((previous) => {
      if (storageKey(previous.account) !== activeKey) return previous;
      const state = typeof change === 'function' ? change(previous.state) : change;
      return state === previous.state ? previous : { ...previous, state };
    });
  }, [activeKey]);

  useEffect(() => {
    current.current = workspace;
    if (!ready || storageError) return;
    const snapshot = JSON.stringify({ ...workspace.state, brainResume: false });
    writes.current = writes.current.then(() => AsyncStorage.setItem(activeKey, snapshot))
      .catch(() => setStorageError(true));
  }, [activeKey, ready, storageError, workspace]);

  const sync = useWorkspaceSync(activeKey, !workspace.account, ready && !storageError, workspace.state, setState, writes);

  async function changeAccount(resolve: () => Promise<Account | null>) {
    if (transition.current) throw new Error('AUTH_BUSY');
    transition.current = true;
    sync.pause();
    try {
      const account = await resolve();
      if (storageKey(account) !== storageKey(current.current.account)) await load(account);
      setWorkspace((previous) => ({ ...previous, state: { ...previous.state, entered: true } }));
    } finally {
      transition.current = false;
      sync.resume();
    }
  }

  function enterGuest() {
    return changeAccount(async () => {
      if (current.current.account) await deepWorkNative?.signOut();
      return null;
    });
  }

  function signIn() {
    return changeAccount(() => deepWorkNative?.signIn(false) ?? Promise.reject(new Error('AUTH_UNAVAILABLE')));
  }

  function linkGuest() {
    return changeAccount(async () => {
      if (current.current.account || !sync.enabled || !deepWorkNative) throw new Error('SYNC_AUTH');
      await writes.current;
      const state = current.current.state;
      const account = await deepWorkNative.signIn(true);
      const key = storageKey(account);
      if (!(await AsyncStorage.getItem(key))) {
        await AsyncStorage.setItem(key, JSON.stringify({ ...state, brainResume: false }));
      }
      const guestKey = storageKey(null) + '/sync';
      const metadata = await AsyncStorage.getItem(guestKey);
      if (metadata && JSON.parse(metadata).uid === account.uid) {
        await AsyncStorage.setItem(key + '/sync', metadata);
        await AsyncStorage.setItem(guestKey, JSON.stringify({ enabled: false }));
      }
      return account;
    });
  }

  async function importGuest() {
    if (!workspace.account) throw new Error('SYNC_AUTH');
    await writes.current;
    const guest = await read(null);
    const defaults = newWorkspace();
    setState((account) => {
      const merged = { ...account };
      for (const key of ['tasks', 'goals', 'habits'] as const) {
        const existing = new Set(account[key].map(({ id }) => id));
        Object.assign(merged, { [key]: [...account[key], ...guest[key].filter(({ id }) => !existing.has(id))] });
      }
      for (const key of ['notes', 'brainReview', 'taskDraft', 'habitDraft', 'answers', 'coachStep', 'reviewDraft',
        'planned', 'planDraft', 'reflection', 'reflectionDraft', 'aiMode', 'session'] as const) {
        if (JSON.stringify(account[key]) === JSON.stringify(defaults[key])) Object.assign(merged, { [key]: guest[key] });
      }
      if (!account.focusDate) {
        merged.focusDate = guest.focusDate;
        merged.focusTodayMs = guest.focusTodayMs;
      }
      return merged;
    });
  }

  async function clearData() {
    await sync.configure(false);
    await writes.current;
    await AsyncStorage.removeItem(activeKey);
    setStorageError(false);
    setState({ ...newWorkspace(), entered: true });
    resetAiDiagnostics();
  }

  return <PreviewContext.Provider value={{
    ...workspace, ready, storageError, setState, sync, enterGuest, signIn, linkGuest, importGuest, signOut: enterGuest, clearData,
  }}>{children}</PreviewContext.Provider>;
}

export function usePreview() {
  const context = useContext(PreviewContext);
  if (!context) throw new Error('PreviewProvider is required');
  return context;
}

export function taskFromTitle(
  title: string,
  category: Area = 'Personal',
  details: Pick<Partial<TodayTask>, 'minutes' | 'priority'> = {},
): TodayTask {
  const id = 'task-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
  return { id, title, category, done: false, ...details };
}
