import { useCallback, useEffect, useMemo, useRef, useState, type PropsWithChildren } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View, type HostInstance } from 'react-native';
import {
  GestureDetector,
  useCompetingGestures,
  useLongPressGesture,
  usePanGesture,
  type LongPressGestureConfig,
  type PanGestureConfig,
} from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { useMotionReduced } from '@/components/preview-motion';
import { Chip, Copy, C, Icon, s } from '@/components/preview-ui';
import { taskCategories, type TodayTask } from '@/data/today-preview';
import { Layout, horizontalMargin, popoverPlacement, positiveOr, type PopoverAnchor } from '@/layout/metrics';
import { useWindowClass } from '@/layout/window';

const SWIPE_ACTIVATE_OFFSET = 12;
const VERTICAL_FAIL_OFFSET = 10;
const MIN_DISMISS_TRAVEL = 36;
const MIN_DISMISS_DISTANCE = 88;
const DISMISS_RATIO = 0.34;
const FLING_VELOCITY_THRESHOLD = 750;
const DRAG_TOSS = 0.05;
const LONG_PRESS_DURATION_MS = 420;
const LONG_PRESS_MAX_DISTANCE = 10;

export function SwipeToDeleteCard({
  onDelete,
  radius = 24,
  label,
  task,
  children,
}: PropsWithChildren<{
  onDelete: () => void;
  radius?: number;
  label: string;
  task?: Pick<TodayTask, 'title' | 'category' | 'minutes' | 'priority' | 'done'>;
}>) {
  const reduced = useMotionReduced();
  const window = useWindowClass();
  const dimensions = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const [menuOpen, setMenuOpen] = useState(false);
  const [anchor, setAnchor] = useState<PopoverAnchor | null>(null);
  const [barHeight, setBarHeight] = useState(76);

  const containerRef = useRef<HostInstance>(null);
  const translateX = useSharedValue(0);
  const holdScale = useSharedValue(1);
  const popoverProgress = useSharedValue(0);
  const cardWidth = useSharedValue(320);
  const dismissed = useSharedValue(false);
  const reducedMotion = useSharedValue(reduced);
  const onDeleteRef = useRef(onDelete);

  useEffect(() => {
    reducedMotion.set(reduced);
  }, [reduced, reducedMotion]);

  useEffect(() => {
    onDeleteRef.current = onDelete;
  }, [onDelete]);

  useEffect(() => {
    if (!menuOpen) {
      popoverProgress.set(0);
      return;
    }
    popoverProgress.set(reduced ? withTiming(1, { duration: 110 }) : withSpring(1, { damping: 20, stiffness: 300 }));
  }, [menuOpen, popoverProgress, reduced]);

  const commitDelete = useCallback(() => {
    onDeleteRef.current();
  }, []);

  const openPopOut = useCallback(() => {
    const node = containerRef.current;
    if (!node?.measureInWindow) {
      setAnchor(null);
      setMenuOpen(true);
      return;
    }
    node.measureInWindow((x, y, width, height) => {
      if (width > 0 && height > 0) setAnchor({ x, y, width, height });
      else setAnchor(null);
      setMenuOpen(true);
    });
  }, []);

  const closeMenu = useCallback(() => {
    setMenuOpen(false);
  }, []);

  const confirmMenuDelete = useCallback(() => {
    setMenuOpen(false);
    onDeleteRef.current();
  }, []);

  const panConfig = useMemo<PanGestureConfig>(() => ({
    enabled: !menuOpen,
    activeOffsetX: [-SWIPE_ACTIVATE_OFFSET, SWIPE_ACTIVATE_OFFSET],
    failOffsetY: [-VERTICAL_FAIL_OFFSET, VERTICAL_FAIL_OFFSET],
    onUpdate: (event) => {
      'worklet';
      if (dismissed.get()) return;
      translateX.set(event.translationX);
    },
    onDeactivate: (event) => {
      'worklet';
      if (dismissed.get()) return;
      const width = cardWidth.get() > 0 ? cardWidth.get() : 320;
      const threshold = Math.max(MIN_DISMISS_DISTANCE, width * DISMISS_RATIO);
      const travel = Math.abs(event.translationX);
      const projected = event.translationX + DRAG_TOSS * event.velocityX;
      const pastThreshold = Math.abs(projected) >= threshold && travel >= MIN_DISMISS_TRAVEL;
      const fastFling = Math.abs(event.velocityX) >= FLING_VELOCITY_THRESHOLD
        && travel >= MIN_DISMISS_TRAVEL
        && event.translationX * event.velocityX > 0;

      if (!event.canceled && (pastThreshold || fastFling)) {
        dismissed.set(true);
        const direction = travel >= 1 ? (event.translationX > 0 ? 1 : -1) : (event.velocityX > 0 ? 1 : -1);
        const target = direction * (width + 32);
        translateX.set(withTiming(
          target,
          { duration: reducedMotion.get() ? 60 : 180 },
          (finished) => {
            'worklet';
            if (finished) scheduleOnRN(commitDelete);
          },
        ));
        return;
      }

      translateX.set(reducedMotion.get()
        ? withTiming(0, { duration: 90 })
        : withSpring(0, { damping: 20, stiffness: 260, mass: 0.9 }));
    },
  }), [cardWidth, commitDelete, dismissed, menuOpen, reducedMotion, translateX]);

  const longPressConfig = useMemo<LongPressGestureConfig>(() => ({
    enabled: !menuOpen,
    minDuration: LONG_PRESS_DURATION_MS,
    maxDistance: LONG_PRESS_MAX_DISTANCE,
    onBegin: () => {
      'worklet';
      if (dismissed.get()) return;
      holdScale.set(withTiming(0.985, { duration: reducedMotion.get() ? 60 : 180 }));
    },
    onActivate: () => {
      'worklet';
      if (dismissed.get()) return;
      holdScale.set(1);
      scheduleOnRN(openPopOut);
    },
    onFinalize: () => {
      'worklet';
      holdScale.set(reducedMotion.get()
        ? withTiming(1, { duration: 80 })
        : withSpring(1, { damping: 20, stiffness: 260 }));
    },
  }), [dismissed, holdScale, menuOpen, openPopOut, reducedMotion]);

  const panGesture = usePanGesture(panConfig);
  const longPressGesture = useLongPressGesture(longPressConfig);
  const composedGesture = useCompetingGestures(panGesture, longPressGesture);

  const trackStyle = useAnimatedStyle(() => {
    const width = cardWidth.get() > 0 ? cardWidth.get() : 320;
    const threshold = Math.max(MIN_DISMISS_DISTANCE, width * DISMISS_RATIO);
    const active = Math.abs(translateX.get()) >= threshold;
    return {
      backgroundColor: active ? '#FAD0D6' : '#FFE2E6',
      opacity: Math.abs(translateX.get()) > 2 ? 1 : 0,
    };
  });

  const leftActionStyle = useAnimatedStyle(() => {
    const width = cardWidth.get() > 0 ? cardWidth.get() : 320;
    const threshold = Math.max(MIN_DISMISS_DISTANCE, width * DISMISS_RATIO);
    const x = translateX.get();
    return {
      opacity: x > 8 ? 1 : 0,
      transform: [{ scale: x >= threshold ? 1.05 : 0.96 }],
    };
  });

  const rightActionStyle = useAnimatedStyle(() => {
    const width = cardWidth.get() > 0 ? cardWidth.get() : 320;
    const threshold = Math.max(MIN_DISMISS_DISTANCE, width * DISMISS_RATIO);
    const x = translateX.get();
    return {
      opacity: x < -8 ? 1 : 0,
      transform: [{ scale: -x >= threshold ? 1.05 : 0.96 }],
    };
  });

  const foregroundStyle = useAnimatedStyle(() => {
    const width = cardWidth.get() > 0 ? cardWidth.get() : 320;
    const x = translateX.get();
    return {
      transform: [{ translateX: x }, { scale: holdScale.get() }],
      opacity: Math.max(0.25, 1 - Math.abs(x) / (width * 1.15)),
    };
  });

  const popOutStyle = useAnimatedStyle(() => {
    const progress = popoverProgress.get();
    return {
      opacity: progress,
      transform: [{ scale: 0.94 + progress * 0.06 }],
    };
  });

  const margin = horizontalMargin(window);
  const fallbackAnchor: PopoverAnchor = {
    x: margin,
    y: Math.max(insets.top + 24, dimensions.height * 0.35),
    width: Math.min(Layout.sheetMaxWidth, Math.max(200, dimensions.width - margin * 2)),
    height: 76,
  };
  const layout = popoverPlacement(
    anchor ?? fallbackAnchor,
    dimensions.width,
    dimensions.height,
    insets.top,
    insets.bottom,
    barHeight,
    margin,
  );
  const category = task ? taskCategories[task.category] : undefined;

  const previewCard = (
    <View style={[
      styles.previewCard,
      { borderRadius: radius || 20, backgroundColor: task?.priority && category ? category.tint : C.surface },
    ]}>
      <Copy kind="label" style={task?.done ? styles.completedTitle : undefined}>
        {task?.title ?? label}
      </Copy>
      {task && (
        <View style={s.wrap}>
          {category && <Chip label={task.category} tint={task.priority ? C.surface : category.tint} color={category.ink} dot={category.dot} />}
          {task.minutes !== undefined && <Chip label={`${task.minutes} min`} tint={task.priority ? C.surface : C.mutedSurface} color={C.mutedInk} mono />}
        </View>
      )}
    </View>
  );

  const actionBar = (
    <Animated.View
      style={[styles.popBar, popOutStyle]}
      onLayout={({ nativeEvent }) => {
        const measured = positiveOr(nativeEvent.layout.height, 0);
        if (measured > 0) setBarHeight(measured);
      }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Cancel deleting ${label}`}
        onPress={closeMenu}
        style={({ pressed }) => [styles.popButton, styles.cancelButton, pressed && s.pressed]}>
        <Copy kind="label">Cancel</Copy>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Delete ${label}`}
        onPress={confirmMenuDelete}
        style={({ pressed }) => [styles.popButton, styles.deleteButton, pressed && s.pressed]}>
        <Icon name="delete" size={20} color={C.dangerInk} />
        <Copy kind="label" color={C.dangerInk}>Delete task</Copy>
      </Pressable>
    </Animated.View>
  );

  return (
    <View
      ref={containerRef}
      collapsable={false}
      style={[styles.container, { borderRadius: radius }]}
      accessibilityActions={[{ name: 'delete', label: `Delete ${label}` }]}
      accessibilityHint="Hold and press or slide left or right to delete"
      onAccessibilityAction={(event) => {
        if (event.nativeEvent.actionName === 'delete') onDeleteRef.current();
      }}
      onLayout={({ nativeEvent }) => {
        const measured = positiveOr(nativeEvent.layout.width, 0);
        if (measured > 0) cardWidth.set(measured);
      }}>
      <Animated.View pointerEvents="none" style={[styles.track, trackStyle]}>
        <Animated.View style={[styles.actionBadge, leftActionStyle]}>
          <Icon name="delete" size={20} color={C.dangerInk} />
          <Copy kind="label" color={C.dangerInk}>Delete</Copy>
        </Animated.View>
        <Animated.View style={[styles.actionBadge, rightActionStyle]}>
          <Copy kind="label" color={C.dangerInk}>Delete</Copy>
          <Icon name="delete" size={20} color={C.dangerInk} />
        </Animated.View>
      </Animated.View>
      <GestureDetector gesture={composedGesture} touchAction="pan-y">
        <Animated.View style={foregroundStyle}>
          {children}
        </Animated.View>
      </GestureDetector>

      <Modal
        transparent
        statusBarTranslucent
        animationType="fade"
        visible={menuOpen}
        onRequestClose={closeMenu}>
        <View style={styles.modalRoot}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close task actions"
            onPress={closeMenu}
            style={styles.backdrop}
          />
          {layout.compact ? (
            <ScrollView
              bounces={false}
              style={{ maxHeight: layout.safeBottom - layout.safeTop, marginTop: layout.safeTop }}
              contentContainerStyle={[styles.compactOverlay, { width: layout.width, alignSelf: 'center' }]}>
              {previewCard}
              {actionBar}
            </ScrollView>
          ) : (
            <>
              <View style={[styles.floatingBox, { top: layout.cardTop, left: layout.left, width: layout.width }]}>
                {previewCard}
              </View>
              <View style={[styles.floatingBox, { top: layout.barTop, left: layout.left, width: layout.width }]}>
                {actionBar}
              </View>
            </>
          )}
        </View>
      </Modal>
    </View>
  );
}

export function TaskUndoBar({
  title,
  onUndo,
  onDismiss,
}: {
  title: string;
  onUndo: () => void;
  onDismiss: () => void;
}) {
  return (
    <View style={styles.undoBar} accessibilityLiveRegion="polite">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Dismiss deleted notice for ${title}`}
        onPress={onDismiss}
        style={[s.flex, styles.undoTextWrap]}>
        <Copy kind="caption" color={C.surface}>Deleted “{title}”</Copy>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Undo deleting ${title}`}
        onPress={onUndo}
        style={({ pressed }) => [styles.undoButton, pressed && s.pressed]}>
        <Copy kind="label" color={C.ink}>Undo</Copy>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { position: 'relative', overflow: 'hidden' },
  track: {
    ...StyleSheet.absoluteFill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  actionBadge: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  modalRoot: { flex: 1 },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: '#1B183866' },
  floatingBox: { position: 'absolute' },
  compactOverlay: { gap: 10, paddingBottom: 12 },
  previewCard: {
    padding: 16,
    gap: 8,
    elevation: 6,
    shadowColor: C.ink,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 16,
  },
  completedTitle: { color: C.mutedInk, textDecorationLine: 'line-through' },
  popBar: {
    borderRadius: 24,
    backgroundColor: C.surface,
    padding: 10,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    elevation: 8,
    shadowColor: C.ink,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 20,
  },
  popButton: {
    flexGrow: 1,
    flexBasis: 112,
    minHeight: Layout.touchTarget,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  cancelButton: { backgroundColor: C.mutedSurface },
  deleteButton: { backgroundColor: '#FFE2E6' },
  undoBar: {
    minHeight: Layout.touchTarget + 4,
    borderRadius: 20,
    backgroundColor: C.ink,
    paddingLeft: 16,
    paddingRight: 8,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  undoTextWrap: { minHeight: Layout.touchTarget, justifyContent: 'center' },
  undoButton: {
    minWidth: Layout.touchTarget,
    minHeight: Layout.touchTarget,
    borderRadius: 16,
    backgroundColor: C.sun,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
