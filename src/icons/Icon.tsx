import { useEffect, type ComponentProps } from 'react';
import { StyleSheet, View, type ColorValue } from 'react-native';
import { Circle, Svg, SvgXml } from 'react-native-svg';

import { TodayColors } from '@/constants/theme';

import { registry } from './registry.generated';

export type IconName = string;

type IconProps = {
  name: IconName;
  filled?: boolean;
  size?: number;
  color?: ColorValue;
  accessibilityLabel?: string;
};

export function Icon({ name, filled = false, size = 24, color = TodayColors.ink, accessibilityLabel }: IconProps) {
  const key = filled ? name + '-fill' : name;
  const xml = Object.hasOwn(registry, key) ? registry[key] : undefined;
  const fallback = <MissingIcon name={key} />;

  return (
    <View
      accessible={Boolean(accessibilityLabel)}
      accessibilityRole={accessibilityLabel ? 'image' : undefined}
      accessibilityLabel={accessibilityLabel}
      aria-hidden={!accessibilityLabel}
      accessibilityElementsHidden={!accessibilityLabel}
      importantForAccessibility={accessibilityLabel ? 'yes' : 'no-hide-descendants'}
      pointerEvents="none"
      style={[styles.frame, { width: size, height: size }]}>
      {xml ? <SvgXml xml={xml} width={size} height={size} color={color} fallback={fallback} onError={ignoreParseError} /> : fallback}
    </View>
  );
}

function MissingIcon({ name }: Pick<ComponentProps<typeof Icon>, 'name'>) {
  useEffect(() => {
    if (__DEV__) console.warn('Deep Work icon is unavailable: ' + name);
  }, [name]);

  if (__DEV__) return <View style={styles.warning} />;
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24">
      <Circle cx={12} cy={12} r={8} fill="none" stroke={TodayColors.outline} strokeWidth={2} />
    </Svg>
  );
}

function ignoreParseError() {
  // The fallback renders in the same slot and reports the icon name in development.
}

const styles = StyleSheet.create({
  frame: { alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  warning: { width: 24, height: 24, borderWidth: 2, borderColor: '#D22727', borderStyle: 'dashed' },
});
