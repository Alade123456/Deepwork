import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { aiErrorMessage } from '@/lib/ai-output';
import { useAiRequestScope, type ChooseInference, type InferenceDecision } from '@/lib/ai-service';

export function useAiAction() {
  const active = useRef(false);
  const pending = useRef(false);
  const choiceResolver = useRef<((decision: InferenceDecision) => void) | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [choosing, setChoosing] = useState(false);
  const scope = useAiRequestScope();

  const finishChoice = useCallback((decision: InferenceDecision) => {
    const resolve = choiceResolver.current;
    if (!resolve) return;
    choiceResolver.current = null;
    setChoosing(false);
    resolve(active.current && AppState.currentState === 'active' ? decision : 'cancel');
  }, []);

  const chooseInference = useCallback<ChooseInference>(() => {
    if (!active.current || AppState.currentState !== 'active') return Promise.resolve('cancel');
    return new Promise((resolve) => {
      choiceResolver.current = resolve;
      setChoosing(true);
    });
  }, []);

  useFocusEffect(useCallback(() => {
    active.current = true;
    return () => {
      active.current = false;
      finishChoice('cancel');
    };
  }, [finishChoice]));

  useEffect(() => {
    finishChoice('cancel');
  }, [finishChoice, scope]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (status) => {
      if (status !== 'active') finishChoice('cancel');
    });
    return () => subscription.remove();
  }, [finishChoice]);

  const run = useCallback(async <T,>(request: (choose: ChooseInference) => Promise<T | undefined>, onSuccess: (result: T) => void) => {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError('');
    try {
      const result = await request(chooseInference);
      if (result !== undefined && active.current && AppState.currentState === 'active') onSuccess(result);
    } catch (failure) {
      if (active.current) setError(aiErrorMessage(failure));
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }, [chooseInference]);

  return { busy: busy && !choosing, error, run, choosing, finishChoice };
}
