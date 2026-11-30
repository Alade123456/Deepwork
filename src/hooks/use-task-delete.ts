import { useCallback, useEffect, useRef, useState } from 'react';

import { usePreview } from '@/data/preview-state';
import { removeTaskFromWorkspace, restoreTaskToWorkspace, type DeletedTaskSnapshot } from '@/data/today-preview';

const UNDO_TIMEOUT_MS = 4500;

/** Delete tasks with temporary undo state so accidental swipes can be reversed cleanly. */
export function useTaskDelete() {
  const { state, setState } = usePreview();
  const [deleted, setDeleted] = useState<DeletedTaskSnapshot | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = useCallback(() => {
    if (timer.current !== null) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  }, []);

  useEffect(() => clearTimer, [clearTimer]);

  const dismissUndo = useCallback(() => {
    clearTimer();
    setDeleted(null);
  }, [clearTimer]);

  const deleteTask = useCallback((taskId: string) => {
    const preview = removeTaskFromWorkspace(state, taskId);
    setState((current) => {
      const next = removeTaskFromWorkspace(current, taskId);
      return next.patch ? { ...current, ...next.patch } : current;
    });
    if (preview.deleted) {
      clearTimer();
      setDeleted(preview.deleted);
      timer.current = setTimeout(() => {
        timer.current = null;
        setDeleted(null);
      }, UNDO_TIMEOUT_MS);
    }
  }, [clearTimer, setState, state]);

  const undoDelete = useCallback(() => {
    if (!deleted) return;
    const snapshot = deleted;
    dismissUndo();
    setState((current) => ({ ...current, ...restoreTaskToWorkspace(current, snapshot) }));
  }, [deleted, dismissUndo, setState]);

  return { deleted, deleteTask, undoDelete, dismissUndo };
}
