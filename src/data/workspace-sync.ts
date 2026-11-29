import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useRef, useState, type Dispatch, type RefObject, type SetStateAction } from 'react';
import { AppState } from 'react-native';

import { deepWorkNative } from '@/lib/deep-work-native';

import type { PreviewState } from './deep-work-preview';

type Records = Record<string, string>;
type Metadata = { enabled: boolean; uid?: string; baseline?: Records; pending?: Records };
type Status = 'Off' | 'Pending' | 'Up to date' | 'Needs attention';

const deviceKey = '@deep-work/sync-device';
let deviceRequest: Promise<string> | undefined;

function deviceIdentity() {
  return deviceRequest ??= (async () => {
    const stored = await AsyncStorage.getItem(deviceKey);
    if (stored) return stored;
    const id = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
    await AsyncStorage.setItem(deviceKey, id);
    return id;
  })().catch((error: unknown) => { deviceRequest = undefined; throw error; });
}

const collections = { task: 'tasks', goal: 'goals', habit: 'habits' } as const;
const fields = {
  drafts: ['notes', 'brainReview', 'habitDraft', 'planDraft', 'taskDraft', 'answers', 'coachStep', 'reviewDraft'],
  reflection: ['reflection', 'reflectionDraft'],
  plan: ['planned'],
  ai: ['aiMode'],
  timer: ['session'],
  focus: ['focusTodayMs', 'focusDate'],
} as const satisfies Record<string, readonly (keyof PreviewState)[]>;

function encode(state: PreviewState): Records {
  const records: Records = {};
  for (const prefix of Object.keys(collections) as (keyof typeof collections)[]) {
    for (const item of state[collections[prefix]]) records[prefix + '_' + item.id] = JSON.stringify(item);
  }
  for (const [section, keys] of Object.entries(fields)) {
    records['state_' + section] = JSON.stringify(Object.fromEntries(keys.map((key) => [key, state[key]])));
  }
  return records;
}

function decode(state: PreviewState, records: Records): PreviewState {
  const next = { ...state };
  for (const [prefix, collection] of Object.entries(collections)) {
    const items = new Map<string, unknown>(state[collection].map((item) => [item.id, item]));
    for (const [key, value] of Object.entries(records)) {
      if (!key.startsWith(prefix + '_')) continue;
      const id = key.slice(prefix.length + 1);
      const item = JSON.parse(value);
      if (item === null) items.delete(id);
      else if (item.id === id && typeof item.title === 'string') items.set(id, item);
    }
    Object.assign(next, { [collection]: [...items.values()] });
  }
  for (const [section, keys] of Object.entries(fields)) {
    const value = records['state_' + section];
    if (!value) continue;
    const record = JSON.parse(value);
    if (record && typeof record === 'object') {
      for (const key of keys) if (Object.hasOwn(record, key)) Object.assign(next, { [key]: record[key] });
    }
  }
  return next;
}

function changes(before: Records, after: Records): Records {
  const result: Records = {};
  for (const [id, value] of Object.entries(after)) if (value !== before[id]) result[id] = value;
  for (const id of Object.keys(before)) if (!(id in after)) result[id] = 'null';
  return result;
}

export function useWorkspaceSync(key: string, guest: boolean, ready: boolean, state: PreviewState,
  setState: Dispatch<SetStateAction<PreviewState>>, writes: RefObject<Promise<void>>) {
  const storageKey = key + '/sync';
  const [deviceId, setDeviceId] = useState<string>();
  useEffect(() => { void deviceIdentity().then(setDeviceId).catch(() => {}); }, []);
  const [status, setStatus] = useState<Status>('Off');
  const [revision, setRevision] = useState(0);
  const [config, setConfig] = useState<{ key: string; enabled: boolean }>();
  const latest = useRef(state);
  const generation = useRef(0);
  const paused = useRef(false);
  const active = useRef<Promise<void> | undefined>(undefined);
  const writable = useRef(storageKey);
  useEffect(() => { latest.current = state; }, [state]);
  useEffect(() => {
    writable.current = storageKey;
    generation.current++;
  }, [storageKey]);
  const enabled = config?.key === storageKey && config.enabled;
  const available = typeof deepWorkNative?.workspaceSyncUid === 'function';

  useEffect(() => {
    let stale = false;
    void AsyncStorage.getItem(storageKey).then((raw) => {
      if (!stale && writable.current === storageKey) {
        setStatus('Off');
        setConfig({ key: storageKey, enabled: raw ? JSON.parse(raw).enabled === true : false });
      }
    }).catch(() => { if (!stale) setStatus('Needs attention'); });
    return () => { stale = true; };
  }, [storageKey]);

  useEffect(() => {
    const native = deepWorkNative;
    if (!ready || !enabled || !native || !available) return;
    const sync = () => {
      if (paused.current || active.current || AppState.currentState !== 'active') return;
      const token = generation.current;
      const current = () => token === generation.current && storageKey === writable.current;
      active.current = (async () => {
        await writes.current;
        const raw = await AsyncStorage.getItem(storageKey);
        const metadata: Metadata = raw ? JSON.parse(raw) : { enabled: false };
        if (!current() || !metadata.enabled) return;
        const uid = await native.workspaceSyncUid(guest);
        if (!current()) return;
        if (metadata.uid && metadata.uid !== uid) throw new Error('SYNC_AUTH');
        const startState = latest.current;
        const snapshot = encode(startState);
        const baseline = metadata.baseline;
        const remote = await native.readWorkspaceSync(guest, uid);
        if (!current()) return;
        const pending = baseline ? { ...metadata.pending, ...changes(baseline, snapshot) }
          : Object.fromEntries(Object.entries(snapshot).filter(([id]) => !(id in remote)));
        if (Object.keys(pending).length) {
          setStatus('Pending');
          await AsyncStorage.setItem(storageKey, JSON.stringify({ enabled: true, uid, baseline: baseline ?? snapshot, pending }));
          if (!current()) return;
          await native.writeWorkspaceSync(guest, uid, pending, baseline?.state_timer ?? '', false);
        }
        if (!current()) return;
        const confirmed = Object.keys(pending).length ? await native.readWorkspaceSync(guest, uid) : remote;
        if (!current()) return;
        const merged = decode(startState, confirmed);
        const confirmedBaseline = encode(merged);
        await AsyncStorage.setItem(storageKey, JSON.stringify({ enabled: true, uid, baseline: confirmedBaseline }));
        if (!current()) return;
        setState((previous) => {
          const next = decode(previous, { ...confirmed, ...changes(snapshot, encode(previous)) });
          return JSON.stringify(next) === JSON.stringify(previous) ? previous : next;
        });
        setStatus('Up to date');
      })().catch((error: unknown) => {
        if (!current()) return;
        const code = error instanceof Error ? error.message : '';
        setStatus(code.includes('SYNC_OFFLINE') ? 'Pending' : 'Needs attention');
      }).finally(() => { active.current = undefined; });
    };
    const debounce = setTimeout(sync, 500);
    const interval = setInterval(sync, 8000);
    const listener = AppState.addEventListener('change', (value) => { if (value === 'active') sync(); });
    return () => { clearTimeout(debounce); clearInterval(interval); listener.remove(); };
  }, [storageKey, guest, available, ready, enabled, revision, state, setState, writes]);

  return {
    status: enabled ? status === 'Off' ? 'Pending' : status : status === 'Needs attention' ? status : 'Off',
    enabled,
    available,
    deviceId,
    takeOverTimer: async () => {
      const native = deepWorkNative;
      if (!native || !deviceId || !enabled || paused.current) throw new Error('SYNC_UNAVAILABLE');
      paused.current = true;
      const token = ++generation.current;
      try {
        await active.current;
        const uid = await native.workspaceSyncUid(guest);
        const remote = await native.readWorkspaceSync(guest, uid);
        const before = remote.state_timer;
        const session = decode(latest.current, remote).session;
        if (!before || !session || token !== generation.current) throw new Error('SYNC_TIMER');
        const value = JSON.stringify({ session: { ...session, controller: deviceId } });
        await native.writeWorkspaceSync(guest, uid, { state_timer: value }, before, true);
        if (token === generation.current) {
          const raw = await AsyncStorage.getItem(storageKey);
          const metadata: Metadata = raw ? JSON.parse(raw) : { enabled: false };
          if (token !== generation.current || !metadata.enabled) return;
          await AsyncStorage.setItem(storageKey, JSON.stringify({
            ...metadata, baseline: { ...metadata.baseline, state_timer: value },
          }));
          if (token !== generation.current) return;
          setState((previous) => ({ ...previous, session: { ...session, controller: deviceId } }));
          setRevision((old) => old + 1);
        }
      } finally {
        paused.current = false;
      }
    },
    retry: () => { setStatus('Pending'); setRevision((value) => value + 1); },
    pause: () => { paused.current = true; generation.current++; },
    resume: () => { paused.current = false; setRevision((value) => value + 1); },
    configure: async (value: boolean) => {
      if (value && !available) throw new Error('SYNC_UNAVAILABLE');
      paused.current = true;
      generation.current++;
      try {
        await active.current;
        await AsyncStorage.setItem(storageKey, JSON.stringify({ enabled: value }));
      } finally {
        paused.current = false;
      }
      if (writable.current !== storageKey) return;
      setStatus(value ? 'Pending' : 'Off');
      setConfig({ key: storageKey, enabled: value });
    },
  };
}
