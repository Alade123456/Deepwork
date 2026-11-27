import { isLoaded } from 'expo-font';
import { Platform, Text, type TextProps } from 'react-native';

import { Fonts, Typography, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ThemedTextProps = TextProps & {
  type?: keyof typeof Typography;
  themeColor?: ThemeColor;
};

export function ThemedText({ style, type = 'default', themeColor, ...rest }: ThemedTextProps) {
  const theme = useTheme();
  const textStyle = Typography[type];
  const usesMonospace =
    textStyle.fontFamily === Fonts.monoRegular || textStyle.fontFamily === Fonts.monoBold;
  const fontFamily = isLoaded(textStyle.fontFamily)
    ? textStyle.fontFamily
    : usesMonospace
      ? Platform.select({ ios: 'Menlo', default: 'monospace' })
      : undefined;

  return (
    <Text
      style={[{ color: theme[themeColor ?? 'text'] }, textStyle, { fontFamily }, style]}
      {...rest}
    />
  );
}
