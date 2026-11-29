import { usePathname } from 'expo-router';
import { Tabs, TabList, TabSlot, TabTrigger } from 'expo-router/ui';
import { useEffect } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useMotionReduced } from '@/components/preview-motion';
import { C, Copy, Icon } from '@/components/preview-ui';

const destinations = [
  { name: 'today', label: 'Today', href: '/today', icon: 'today' },
  { name: 'goals', label: 'Goals', href: '/goals', icon: 'track_changes' },
  { name: 'habits', label: 'Habits', href: '/habits', icon: 'repeat' },
] as const;

export default function TabsLayout() {
  const pathname = usePathname();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduceMotion = useMotionReduced();
  const opacity = useSharedValue(1);
  const sceneStyle = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  useEffect(() => {
    opacity.set(0.65);
    opacity.set(withTiming(1, { duration: reduceMotion ? 100 : 140 }));
  }, [opacity, pathname, reduceMotion]);
  return (
    <Tabs options={{ backBehavior: 'initialRoute' }} activityEnabled style={styles.root}>
      <Animated.View style={[styles.slot, sceneStyle]}>
        <TabSlot style={styles.slot} />
      </Animated.View>
      <TabList style={[styles.navigation, { width: Math.max(0, Math.min(420, width - 40 - insets.left - insets.right)), marginBottom: insets.bottom + 7 }]}>
        {destinations.map((dest) => {
          const active = pathname === dest.href;
          const color = active ? C.ink : C.mutedOnDark;
          return (
            <TabTrigger key={dest.name} name={dest.name} href={dest.href}
              accessibilityRole="tab" accessibilityLabel={dest.label} accessibilityState={{ selected: active }}
              style={[styles.tab, active && styles.active]}>
              <View style={styles.label}>
                <Icon name={dest.icon} size={20} color={color} />
                <Copy kind="caption" color={color} style={styles.text}>{dest.label}</Copy>
              </View>
            </TabTrigger>
          );
        })}
      </TabList>
    </Tabs>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: C.background },
  slot: { flex: 1 },
  navigation: { alignSelf: 'center', marginTop: 4, minHeight: 64, flexDirection: 'row', alignItems: 'stretch', padding: 8, gap: 4, borderRadius: 999, backgroundColor: C.ink },
  tab: { flex: 1, minWidth: 0, minHeight: 48, paddingHorizontal: 4, alignItems: 'center', justifyContent: 'center', borderRadius: 999 },
  active: { backgroundColor: C.surface },
  label: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 },
  text: { flexShrink: 1 },
});
