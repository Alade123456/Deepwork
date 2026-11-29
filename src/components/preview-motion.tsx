import { useEffect, useRef, useState, type PropsWithChildren } from 'react';
import { AccessibilityInfo, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeIn, FadeInDown, Easing, ReduceMotion, cancelAnimation, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import { TodayColors } from '@/constants/theme';

export function useMotionReduced() {
  const [reduced, setReduced] = useState(useReducedMotion());
  useEffect(() => {
    let mounted = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      if (mounted) setReduced(value);
    });
    const listener = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduced);
    return () => { mounted = false; listener.remove(); };
  }, []);
  return reduced;
}

export function Enter({ children, index = 0, style }: PropsWithChildren<{ index?: number; style?: StyleProp<ViewStyle> }>) {
  const reduced = useMotionReduced();
  return (
    <Animated.View
      style={style}
      entering={reduced
        ? FadeIn.duration(100).reduceMotion(ReduceMotion.Never)
        : FadeInDown.duration(320).delay(Math.min(index, 5) * 40).reduceMotion(ReduceMotion.System)}>
      {children}
    </Animated.View>
  );
}

export function Shimmer({ height }: { height: number }) {
  const reduced = useMotionReduced();
  const [width, setWidth] = useState(0);
  const position = useSharedValue(0);
  useEffect(() => {
    position.value = 0;
    if (!reduced) position.value = withRepeat(withTiming(1, { duration: 860, easing: Easing.linear }), -1);
    return () => cancelAnimation(position);
  }, [position, reduced]);
  const movement = useAnimatedStyle(() => ({ transform: [{ translateX: (width + 80) * position.value - 80 }], opacity: reduced ? 0 : .66 }));
  return (
    <View style={[styles.shimmer, { height }]} onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}>
      <Animated.View style={[styles.shimmerBand, movement]} />
    </View>
  );
}

export function CheckBurst({ active }: { active: boolean }) {
  const first = useRef(true);
  const reduced = useMotionReduced();
  const progress = useSharedValue(0);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    progress.value = 0;
    if (active && !reduced) {
      progress.value = withSequence(withSpring(0.75, { damping: 19, stiffness: 270 }), withTiming(1, { duration: 230 }));
    }
  }, [active, progress, reduced]);

  return (
    <View pointerEvents="none" style={styles.sparkBox} accessible={false} aria-hidden>
      {Array.from({ length: 6 }, (_, index) => <Spark key={index} index={index} progress={progress} />)}
    </View>
  );
}

function Spark({ index, progress }: { index: number; progress: { value: number } }) {
  const angle = index * Math.PI / 3;
  const style = useAnimatedStyle(() => ({
    opacity: 3 * progress.value * (1 - progress.value),
    transform: [
      { translateX: Math.cos(angle) * (10 + progress.value * 18) },
      { translateY: Math.sin(angle) * (10 + progress.value * 18) },
      { rotate: `${angle}rad` },
    ],
  }));
  return <Animated.View style={[styles.spark, style]} />;
}

const styles = StyleSheet.create({
  shimmer: { borderRadius: 24, backgroundColor: TodayColors.violetTint, overflow: 'hidden' },
  shimmerBand: { width: 60, height: '100%', backgroundColor: TodayColors.surface, borderRadius: 24 },
  sparkBox: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  spark: { position: 'absolute', width: 6, height: 2, borderRadius: 2, backgroundColor: TodayColors.sun },
});
