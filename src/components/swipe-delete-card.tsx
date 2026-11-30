import { useCallback, useEffect, useMemo, useRef, type PropsWithChildren } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture, type PanGestureConfig } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { useMotionReduced } from '@/components/preview-motion';
import { Copy, C, Icon, s } from '@/components/preview-ui';
import { Layout, positiveOr } from '@/layout/metrics';

const SWIPE_ACTIVATE_OFFSET = 12;
const VERTICAL_FAIL_OFFSET = 10;
const MIN_DISMISS_TRAVEL = 36;
const MIN_DISMISS_DISTANCE = 88;
const DISMISS_RATIO = 0.34;
const FLING_VELOCITY_THRESHOLD = 750;
const DRAG_TOSS = 0.05;

export function SwipeToDeleteCard({
  onDelete,
  radius = 24,
  label,
  children,
}: PropsWithChildren<{
  onDelete: () => void;
  radius?: number;
  label: string;
}>) {
  const reduced = useMotionReduced();
  const translateX = useSharedValue(0);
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

  const commitDelete = useCallback(() => {
    onDeleteRef.current();
  }, []);

  const panConfig = useMemo<PanGestureConfig>(() => ({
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
  }), [cardWidth, commitDelete, dismissed, reducedMotion, translateX]);

  const panGesture = usePanGesture(panConfig);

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
      transform: [{ translateX: x }],
      opacity: Math.max(0.25, 1 - Math.abs(x) / (width * 1.15)),
    };
  });

  return (
    <View
      style={[styles.container, { borderRadius: radius }]}
      accessibilityActions={[{ name: 'delete', label: `Delete ${label}` }]}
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
      <GestureDetector gesture={panGesture} touchAction="pan-y">
        <Animated.View style={foregroundStyle}>
          {children}
        </Animated.View>
      </GestureDetector>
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
