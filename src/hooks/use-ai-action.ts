import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { aiErrorMessage } from '@/lib/ai-output';
import { useAiRequestScope, type CloudReviewDecision, type ReviewCloudInput } from '@/lib/ai-service';

export function useAiAction() {
  const active = useRef(false);
  const pending = useRef(false);
  const reviewResolver = useRef<((decision: CloudReviewDecision) => void) | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [reviewInput, setReviewInput] = useState<string | null>(null);
  const scope = useAiRequestScope();

  const finishReview = useCallback((decision: CloudReviewDecision) => {
    const resolve = reviewResolver.current;
    if (!resolve) return;
    reviewResolver.current = null;
    setReviewInput(null);
    resolve(active.current && AppState.currentState === 'active' ? decision : 'cancel');
  }, []);

  const reviewCloudInput = useCallback<ReviewCloudInput>((input) => {
    if (!active.current || AppState.currentState !== 'active') return Promise.resolve('cancel');
    return new Promise((resolve) => {
      reviewResolver.current = resolve;
      setReviewInput(input);
    });
  }, []);

  useFocusEffect(useCallback(() => {
    active.current = true;
    return () => {
      active.current = false;
      finishReview('cancel');
    };
  }, [finishReview]));

  useEffect(() => {
    finishReview('cancel');
  }, [finishReview, scope]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (status) => {
      if (status !== 'active') finishReview('cancel');
    });
    return () => subscription.remove();
  }, [finishReview]);

  const run = useCallback(async <T,>(request: (review: ReviewCloudInput) => Promise<T | undefined>, onSuccess: (result: T) => void) => {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError('');
    try {
      const result = await request(reviewCloudInput);
      if (result !== undefined && active.current && AppState.currentState === 'active') onSuccess(result);
    } catch (failure) {
      if (active.current) setError(aiErrorMessage(failure));
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }, [reviewCloudInput]);

  return { busy, error, run, reviewInput, finishReview };
}
