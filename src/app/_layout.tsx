import '../global.css';

import { useFonts } from 'expo-font';
import { DefaultTheme, ThemeProvider, usePathname } from 'expo-router';
import { Stack } from 'expo-router/stack';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { FontAssets, SplashColors, TodayColors } from '@/constants/theme';
import { ScreenErrorBoundary, WorkspaceErrorBoundary } from '@/components/workspace-error-boundary';
import { PreviewProvider } from '@/data/preview-state';

const theme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, background: TodayColors.background },
};

void SplashScreen.preventAutoHideAsync();
if (process.env.EXPO_OS === 'android') SplashScreen.setOptions({ duration: 0 });

export default function RootLayout() {
  const pathname = usePathname();
  const [fontsLoaded, fontError] = useFonts(FontAssets);
  const [rootLaidOut, setRootLaidOut] = useState(false);

  useEffect(() => {
    if (rootLaidOut && pathname !== '/') SplashScreen.hide();
  }, [pathname, rootLaidOut]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <GestureHandlerRootView style={styles.root}>
      <WorkspaceErrorBoundary>
        <PreviewProvider>
          <ThemeProvider value={theme}>
            <View style={styles.root} onLayout={() => setRootLaidOut(true)}>
              <Stack unstable_screenErrorBoundary={ScreenErrorBoundary} screenOptions={{ headerShown: false, animation: 'fade', contentStyle: styles.body }}>
                <Stack.Screen name="index" options={launchOptions} />
                <Stack.Screen name="entry" options={launchOptions} />
                <Stack.Screen name="reflection" options={sheetOptions} />
                <Stack.Screen name="goal/new" options={sheetOptions} />
                <Stack.Screen name="ai-privacy" options={sheetOptions} />
                <Stack.Screen name="focus/setup" options={sheetOptions} />
                <Stack.Screen name="focus/session" options={{ contentStyle: styles.focus }} />
              </Stack>
            </View>
          </ThemeProvider>
        </PreviewProvider>
      </WorkspaceErrorBoundary>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: SplashColors.background },
  launch: { backgroundColor: SplashColors.background },
  body: { backgroundColor: TodayColors.background },
  transparent: { backgroundColor: 'transparent' },
  focus: { backgroundColor: '#141127' },
});

const launchOptions = { animation: 'none', contentStyle: styles.launch } as const;
const sheetOptions = { animation: 'none', presentation: 'transparentModal', contentStyle: styles.transparent } as const;
