import { isLoaded } from 'expo-font';
import { Image } from 'expo-image';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { StyleSheet, Text, useWindowDimensions, View, type LayoutRectangle } from 'react-native';
import Animated, { Easing, Extrapolation, interpolate, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { images } from '@/constants/images';
import { Fonts, SplashColors } from '@/constants/theme';

const ARTWORK_ASPECT_RATIO = 1075 / 1463;
const ARTWORK_GAP = 40;
const RING_SIZE = 48;
const WORDMARK_GAP = 12;
const WORDMARK_LINE_HEIGHT = 35;
const MAX_FONT_SCALE = 1.5;
const arcColors = ['#4A3DF0', '#6557F4', '#A95CE2', '#E96CAF', '#FFAB62', '#FFC53D', '#E96CAF', '#8153EE'];

export function SplashView({ onReady, reveal, target, reduced }: {
  onReady: () => void;
  reveal: SharedValue<number>;
  target?: LayoutRectangle;
  reduced: boolean;
}) {
  const { fontScale = 1 } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const art = useRef<ComponentRef<typeof View>>(null);
  const [origin, setOrigin] = useState<LayoutRectangle>();
  const [stage, setStage] = useState<{ width: number; height: number }>();
  // The measured stage gives web hydration and Android the same starting geometry.
  const width = stage?.width ?? 0;
  const height = stage?.height ?? 0;
  const [artworkSettled, setArtworkSettled] = useState(false);
  const [ringSettled, setRingSettled] = useState(false);
  const safeHeight = height - insets.top - insets.bottom;
  const brandHeight = ARTWORK_GAP + RING_SIZE + WORDMARK_GAP + WORDMARK_LINE_HEIGHT * Math.min(fontScale, MAX_FONT_SCALE);
  const paddingTop = Math.max(insets.top, (height * 154) / 884);
  const artworkWidth = Math.max(0, Math.min(300, width - insets.left - insets.right - 40,
    (safeHeight - (paddingTop - insets.top) - brandHeight - 16) * ARTWORK_ASPECT_RATIO));
  const showArtwork = artworkWidth > 0;

  useEffect(() => {
    if (!stage) return;
    if (ringSettled && (artworkSettled || !showArtwork)) {
      onReady();
      return;
    }
    // A cached image can miss its load callback on the web.
    const fallback = setTimeout(onReady, 500);
    return () => clearTimeout(fallback);
  }, [artworkSettled, onReady, ringSettled, showArtwork, stage]);

  const artworkMotion = useAnimatedStyle(() => {
    const t = reveal.value;
    const move = Easing.inOut(Easing.cubic)(interpolate(t, [0.7375, 1], [0, 1], Extrapolation.CLAMP));
    const scale = origin && target && origin.width > 0 ? target.width / origin.width : 0.8;
    const shiftX = origin && target ? target.x + target.width / 2 - (origin.x + origin.width / 2) : 0;
    const shiftY = origin && target ? target.y + target.height / 2 - (origin.y + origin.height / 2) : -95;
    return {
      opacity: reduced ? 1 - t : interpolate(t, [0, 0.31], [0, 1], Extrapolation.CLAMP),
      transform: [
        { translateX: reduced ? 0 : shiftX * move },
        { translateY: reduced ? 0 : shiftY * move + Math.max(0, 1 - t / 0.31) * 12 },
        { scale: reduced ? 1 : 1 + (scale - 1) * move },
      ],
    };
  });
  const ringImage = useAnimatedStyle(() => ({
    opacity: reduced ? 1 - reveal.value : interpolate(reveal.value, [0.54, 0.64, 0.72, 0.86], [0, 1, 1, 0], Extrapolation.CLAMP),
  }));
  const wordmark = useAnimatedStyle(() => ({
    opacity: reduced ? 1 - reveal.value : interpolate(reveal.value, [0.43, 0.68, 0.73, 0.865], [0, 1, 1, 0], Extrapolation.CLAMP),
  }));

  return (
    <View pointerEvents="none" accessibilityElementsHidden={false} onLayout={({ nativeEvent }) => {
      const { width, height } = nativeEvent.layout;
      if (width > 0 && height > 0) setStage({ width, height });
    }}
      style={[styles.screen, { paddingTop, paddingLeft: insets.left + 20, paddingRight: insets.right + 20, paddingBottom: insets.bottom }]}>
      <View ref={art} collapsable={false} style={{ width: artworkWidth, aspectRatio: ARTWORK_ASPECT_RATIO }}
        onLayout={() => art.current?.measureInWindow((x, y, w, h) => setOrigin({ x, y, width: w, height: h }))}>
        <Animated.View style={[StyleSheet.absoluteFill, artworkMotion]}>
          <Image accessible={false} contentFit="contain" onLoad={() => setArtworkSettled(true)} onError={() => setArtworkSettled(true)}
            source={images.splashIllustration} style={StyleSheet.absoluteFill} />
        </Animated.View>
      </View>
      <View style={styles.brand}>
        <View style={styles.ring}>
          {Array.from({ length: 32 }, (_, i) => <ArcTick key={i} index={i} reveal={reveal} reduced={reduced} />)}
          <Animated.View style={[StyleSheet.absoluteFill, ringImage]}>
            <Image accessible={false} contentFit="contain" onLoad={() => setRingSettled(true)} onError={() => setRingSettled(true)}
              source={images.focusRing} style={StyleSheet.absoluteFill} />
          </Animated.View>
        </View>
        <Animated.View style={wordmark}>
          <Text accessibilityRole="header" maxFontSizeMultiplier={MAX_FONT_SCALE}
            style={[styles.wordmark, isLoaded(Fonts.sansExtraBold) && styles.wordmarkFont]}>
            Deep Work
          </Text>
        </Animated.View>
      </View>
    </View>
  );
}

function ArcTick({ index, reveal, reduced }: { index: number; reveal: SharedValue<number>; reduced: boolean }) {
  const debut = 0.17 + index * 0.012;
  const show = useAnimatedStyle(() => ({
    opacity: reduced ? 0 : interpolate(reveal.value, [debut, debut + 0.012, 0.58, 0.65], [0, 1, 1, 0], Extrapolation.CLAMP),
  }));
  return (
    <Animated.View style={[styles.arc, { transform: [{ rotate: `${index * 11.25}deg` }] }, show]}>
      <View style={[styles.tick, { backgroundColor: arcColors[Math.floor(index / 4)] }]} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  screen: { ...StyleSheet.absoluteFill, alignItems: 'center' },
  brand: { alignItems: 'center', marginTop: ARTWORK_GAP, gap: WORDMARK_GAP },
  ring: { width: RING_SIZE, height: RING_SIZE, alignItems: 'center', justifyContent: 'center' },
  arc: { position: 'absolute', width: 4, height: 42, alignItems: 'center' },
  tick: { width: 4, height: 5, borderRadius: 2 },
  wordmark: { color: SplashColors.ink, fontSize: 30, fontWeight: '800', lineHeight: WORDMARK_LINE_HEIGHT, letterSpacing: -0.6, includeFontPadding: false, textAlign: 'center' },
  wordmarkFont: { fontFamily: Fonts.sansExtraBold, fontWeight: 'normal' },
});
