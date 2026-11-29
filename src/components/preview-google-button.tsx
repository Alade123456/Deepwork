import { isLoaded } from 'expo-font';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text } from 'react-native';

import { images } from '@/constants/images';
import { Fonts, Spacing } from '@/constants/theme';

export function PreviewGoogleButton({ onPress }: { onPress?: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Continue with Google"
      accessibilityState={{ disabled: !onPress }}
      disabled={!onPress}
      onPress={onPress}
      style={styles.button}>
      <Image accessible={false} source={images.googleMark} style={styles.mark} />
      <Text style={[styles.label, isLoaded(Fonts.sansBold) && styles.labelFont]}>
        Continue with Google
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: Spacing.four,
    paddingVertical: 12,
    borderRadius: 999,
    backgroundColor: '#131314',
  },
  mark: { width: 20, height: 20 },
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
