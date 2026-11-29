import { isLoaded } from 'expo-font';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Fonts, Spacing, TodayColors } from '@/constants/theme';
import { Icon } from '@/icons/Icon';
import { Layout } from '@/layout/metrics';

export function PreviewGoogleButton({ onPress }: { onPress?: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Continue with Google"
      accessibilityState={{ disabled: !onPress }}
      disabled={!onPress}
      onPress={onPress}
      style={styles.button}>
      <View style={styles.mark}>
        <Icon name="google-g" size={20} />
      </View>
      <Text maxFontSizeMultiplier={Layout.fontScale.body} style={[styles.label, isLoaded(Fonts.sansBold) && styles.labelFont]}>
        Continue with Google
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: Layout.actionMinHeight,
    minWidth: Layout.touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: Spacing.four,
    paddingVertical: 12,
    borderRadius: 999,
    backgroundColor: '#131314',
  },
  mark: { width: 28, height: 28, borderRadius: 14, backgroundColor: TodayColors.surface, alignItems: 'center', justifyContent: 'center' },
  label: {
    flexShrink: 1,
    color: '#E3E3E3',
    textAlign: 'center',
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '700',
  },
  labelFont: { fontFamily: Fonts.sansBold, fontWeight: 'normal' },
});
