import Animated, { Extrapolation, interpolate, useAnimatedStyle, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { isLoaded } from 'expo-font';
import { Image } from 'expo-image';
import { Link, router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type LayoutRectangle } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { PreviewGoogleButton } from '@/components/preview-google-button';
import { images } from '@/constants/images';
import { AuthColors, Fonts, Spacing, SplashColors, Typography } from '@/constants/theme';
import { usePreview } from '@/data/preview-state';
import { getErrorCode } from '@/lib/ai-service';

const SIDE_PADDING = Spacing.four;
const ACTION_GAP = 12;
const REFERENCE_ARTWORK_TOP = 58;

type Intro = {
  reveal: SharedValue<number>;
  reduced: boolean;
  onArtworkLayout: (bounds: LayoutRectangle) => void;
};

export function SignInScreen({ intro }: { intro?: Intro }) {
  const { ready, signIn, enterGuest } = usePreview();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const artwork = useRef<ComponentRef<typeof View>>(null);
  const visible = useSharedValue(1);
  const reveal = intro?.reveal ?? visible;
  const reduced = intro?.reduced ?? false;

  const headingMotion = useAnimatedStyle(() => ({
    opacity: reduced ? reveal.value : interpolate(reveal.value, [0.74, 0.87], [0, 1], Extrapolation.CLAMP),
  }));
  const highlightMotion = useAnimatedStyle(() => ({
    opacity: reduced ? reveal.value : interpolate(reveal.value, [0.778, 0.908], [0, 1], Extrapolation.CLAMP),
  }));
  const actionsMotion = useAnimatedStyle(() => ({
    opacity: reduced ? reveal.value : interpolate(reveal.value, [0.8, 0.97], [0, 1], Extrapolation.CLAMP),
    transform: [{ translateY: reduced ? 0 : interpolate(reveal.value, [0.78, 0.99], [24, 0], Extrapolation.CLAMP) }],
  }));
  const artMotion = useAnimatedStyle(() => ({ opacity: reduced ? reveal.value : 0 }));
  const insets = useSafeAreaInsets();
  const [viewportHeight, setViewportHeight] = useState<number>();
  const artworkMaxWidth = viewportHeight === undefined ? 260 : Math.min(260, viewportHeight * 0.4);
  const paddingTop = Math.max(Spacing.three, REFERENCE_ARTWORK_TOP - insets.top);
  const headlineFont = isLoaded(Fonts.sansExtraBold) && styles.headlineFont;
  const bodyFont = isLoaded(Fonts.sansMedium) && styles.bodyFont;
  const labelFont = isLoaded(Fonts.sansBold) && styles.labelFont;

  async function enter(useGoogle: boolean) {
    if (pending || !ready) return;
    setPending(true);
    setError('');
    try {
      await (useGoogle ? signIn() : enterGuest());
      router.dismissTo('/today');
    } catch (failure) {
      if (getErrorCode(failure) !== 'AUTH_CANCELLED') {
        setError(useGoogle ? 'Google sign-in is unavailable. Try again or continue as a guest.' : 'Couldn’t open the guest workspace. Try again.');
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop }]}
        onLayout={({ nativeEvent }) => setViewportHeight(nativeEvent.layout.height)}>
        <View ref={artwork} collapsable={false} style={[styles.illustration, { maxWidth: artworkMaxWidth }]}
          onLayout={() => {
            if (!intro) return;
            artwork.current?.measureInWindow((x, y, width, height) => intro.onArtworkLayout({ x, y, width, height }));
          }}>
          <Animated.View style={[StyleSheet.absoluteFill, intro && artMotion]}>
            <Image accessible={false} contentFit="contain" source={images.splashIllustration} style={StyleSheet.absoluteFill} />
          </Animated.View>
        </View>

        <View style={styles.intro}>
          <View
            accessible
            accessibilityLabel="Turn big goals into focused days."
            accessibilityRole="header">
            <Animated.Text accessible={false} style={[styles.headline, headlineFont, headingMotion]}>
              Turn big goals into
            </Animated.Text>
            <Animated.View style={[styles.highlightedLine, highlightMotion]}>
              <View pointerEvents="none" style={styles.highlight} />
              <Animated.Text accessible={false} style={[styles.headline, headlineFont, headingMotion]}>
                focused days.
              </Animated.Text>
            </Animated.View>
          </View>
          <Animated.Text style={[styles.description, bodyFont, highlightMotion]}>
            Plan with AI that starts on your phone, then do one thing at a time.
          </Animated.Text>
        </View>

        <Animated.View style={[styles.actions, actionsMotion]}>
          <PreviewGoogleButton onPress={pending || !ready ? undefined : () => { void enter(true); }} />
          <Pressable accessibilityRole="button" accessibilityLabel="Try without an account"
            accessibilityState={{ disabled: pending || !ready }} disabled={pending || !ready}
            onPress={() => { void enter(false); }}
            style={({ pressed }) => [styles.button, styles.guestButton, pressed && styles.pressed]}>
            <Text style={[styles.label, labelFont]}>Try without an account</Text>
          </Pressable>
          <View style={styles.footer}>
            <Link href="/sign-up" push style={[styles.signUpLink, labelFont]}>
              Create an account
            </Link>
            <Text style={[styles.caption, bodyFont]}>
              Signing in opens a separate local workspace.
            </Text>
            {!!error && <Text accessibilityLiveRegion="polite" style={[styles.caption, labelFont]}>{error}</Text>}
          </View>
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}

const { fontFamily, ...bodyStyle } = Typography.default;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: SplashColors.background },
  content: {
    flexGrow: 1,
    justifyContent: 'space-between',
    gap: Spacing.four,
    alignSelf: 'center',
    width: '100%',
    maxWidth: 460,
    paddingHorizontal: SIDE_PADDING,
    paddingBottom: Spacing.three,
  },
  illustration: { alignSelf: 'center', width: '100%', aspectRatio: 1075 / 1463 },
  intro: { gap: Spacing.three },
  headline: {
    color: SplashColors.ink,
    fontSize: 36,
    lineHeight: 40,
    fontWeight: '800',
    letterSpacing: -0.72,
    includeFontPadding: false,
  },
  headlineFont: { fontFamily: Fonts.sansExtraBold, fontWeight: 'normal' },
  highlightedLine: { alignSelf: 'flex-start', maxWidth: '100%' },
  highlight: {
    position: 'absolute',
    left: -4,
    right: -4,
    bottom: 4,
    height: 16,
    borderRadius: 8,
    backgroundColor: AuthColors.highlight,
    transform: [{ rotate: '-1.5deg' }],
  },
  description: { ...bodyStyle, color: AuthColors.mutedInk, maxWidth: 350 },
  bodyFont: { fontFamily },
  actions: { gap: ACTION_GAP },
  button: {
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.four,
    paddingVertical: 12,
    borderRadius: 999,
  },
  guestButton: { backgroundColor: '#ECEAF4' },
  pressed: { backgroundColor: '#DEDBEA' },
  label: {
    flexShrink: 1,
    color: SplashColors.ink,
    textAlign: 'center',
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '700',
  },
  labelFont: { fontFamily: Fonts.sansBold, fontWeight: 'normal' },
  footer: { marginTop: Spacing.one, gap: Spacing.one },
  signUpLink: {
    alignSelf: 'center',
    textAlign: 'center',
    color: AuthColors.link,
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 20,
    paddingVertical: 14,
    paddingHorizontal: Spacing.three,
    textDecorationLine: 'underline',
  },
  caption: { color: AuthColors.mutedInk, textAlign: 'center', fontSize: 12, lineHeight: 17 },
});
