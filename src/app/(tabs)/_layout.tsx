import { usePathname } from 'expo-router';
import { Tabs, TabList, TabSlot, TabTrigger } from 'expo-router/ui';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useMotionReduced } from '@/components/preview-motion';
import { C, Copy, Icon } from '@/components/preview-ui';

import { Layout } from '@/layout/metrics';
import { TabChromeProvider, useChrome, useContentWidth } from '@/layout/window';

const destinations = [
  { name: 'today', label: 'Today', href: '/today', icon: 'today' },
  { name: 'goals', label: 'Goals', href: '/goals', icon: 'track-changes' },
  { name: 'habits', label: 'Habits', href: '/habits', icon: 'repeat' },
] as const;

export default function TabsLayout() {
  const pathname = usePathname();
  const { width, safeWidth, window } = useContentWidth();
  const { navBottom } = useChrome();
  const [navHeight, setNavHeight] = useState<number>(Layout.nav.minHeight);
  const pillWidth = Math.min(width, Layout.nav.maxWidth);
  const stackLabels = window.isTiny || window.fontScale >= 1.3;
  const insets = useSafeAreaInsets();
  const reduceMotion = useMotionReduced();
  const opacity = useSharedValue(1);
  const sceneStyle = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  useEffect(() => {
    opacity.set(0.65);
    opacity.set(withTiming(1, { duration: reduceMotion ? 100 : 140 }));
  }, [opacity, pathname, reduceMotion]);
  return (
    <TabChromeProvider navHeight={navHeight}>
      <Tabs options={{ backBehavior: 'initialRoute' }} activityEnabled style={styles.root}>
        <Animated.View style={[styles.slot, sceneStyle]}>
          <TabSlot style={styles.slot} />
        </Animated.View>
        <TabList asChild>
          <View onLayout={({ nativeEvent }) => setNavHeight(nativeEvent.layout.height)}
          style={[styles.navigation, { width: pillWidth, left: insets.left + (safeWidth - pillWidth) / 2, bottom: navBottom }]}>
            {destinations.map((dest) => {
              const active = pathname === dest.href;
              const color = active ? C.ink : C.mutedOnDark;
              return (
                <TabTrigger key={dest.name} name={dest.name} href={dest.href}
                  accessibilityRole="tab" accessibilityLabel={dest.label} aria-selected={active}
                  style={[styles.tab, active && styles.active]}>
                  <View style={[styles.label, stackLabels && styles.stacked]}>
                    <Icon name={dest.icon} filled={active} color={color} />
                    <Copy kind="caption" color={color} style={styles.text}>{dest.label}</Copy>
                  </View>
                </TabTrigger>
              );
            })}
          </View>
        </TabList>
      </Tabs>
    </TabChromeProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.background },
  slot: { flex: 1 },
  navigation: { position: 'absolute', minHeight: Layout.nav.minHeight, flexDirection: 'row', alignItems: 'stretch', padding: 8, gap: 4, borderRadius: 999, backgroundColor: C.ink },
  tab: { flex: 1, minWidth: Layout.touchTarget, minHeight: Layout.touchTarget, paddingHorizontal: 4, alignItems: 'center', justifyContent: 'center', borderRadius: 999 },
  active: { backgroundColor: C.surface },
  label: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 },
  stacked: { flexDirection: 'column' },
  text: { flexShrink: 1, textAlign: 'center' },
});
