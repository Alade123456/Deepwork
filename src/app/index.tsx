import { useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View, type LayoutRectangle } from 'react-native';
import { Easing, ReduceMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { useMotionReduced } from '@/components/preview-motion';
import { SplashView } from '@/components/splash-view';
import { SplashColors } from '@/constants/theme';
import { usePreview } from '@/data/preview-state';
import { SignInScreen } from '@/screens/sign-in';

export default function SplashRoute() {
  const router = useRouter();
  const { ready: workspaceReady, account, state } = usePreview();
  const reduced = useMotionReduced();
  const reveal = useSharedValue(0);
  const [ready, setReady] = useState(false);
  const [target, setTarget] = useState<LayoutRectangle>();
  const [layoutFallback, setLayoutFallback] = useState(false);
  const running = useRef(false);
  const finish = useCallback(() => router.replace(state.entered || account ? '/today' : '/entry'), [account, router, state.entered]);
  const handleReady = useCallback(() => setReady(true), []);

  useEffect(() => { router.prefetch('/entry'); }, [router]);

  useEffect(() => {
    if (!ready) return;
    SplashScreen.hide();
    const timer = setTimeout(() => setLayoutFallback(true), 220);
    return () => clearTimeout(timer);
  }, [ready]);

  useEffect(() => {
    if (!ready || !workspaceReady || (!target && !layoutFallback) || running.current) return;
    running.current = true;
    reveal.value = withTiming(1, {
      duration: reduced ? 100 : 1600, easing: Easing.linear, reduceMotion: ReduceMotion.Never,
    }, (finished) => { if (finished) scheduleOnRN(finish); });
  }, [finish, layoutFallback, ready, reduced, reveal, target, workspaceReady]);

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <View style={StyleSheet.absoluteFill} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <SignInScreen intro={{ reveal, reduced, onArtworkLayout: setTarget }} />
      </View>
      <SplashView onReady={handleReady} reveal={reveal} target={target} reduced={reduced} />
    </View>
  );
}

const styles = StyleSheet.create({ root: { flex: 1, backgroundColor: SplashColors.background } });
