/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://unistyl.es/), etc.
 */

import { Platform } from 'react-native';

export const SplashColors = {
  background: '#FFFFFF',
  ink: '#1B1838',
} as const;

export const AuthColors = {
  highlight: '#FFC53D',
  link: '#4A3DF0',
  mutedInk: '#55526F',
} as const;

export const TodayColors = {
  background: '#F4F3F9',
  surface: SplashColors.background,
  ink: SplashColors.ink,
  mutedInk: AuthColors.mutedInk,
  mutedOnDark: '#B6B5BF',
  outline: '#8A87A2',
  hairline: '#DEDBEA',
  mutedSurface: '#ECEAF4',
  sun: AuthColors.highlight,
  sunStrong: '#A86C00',
  sunTint: '#FFF0BF',
  sunInk: '#6A4700',
  disabledOutline: '#C8C5D8',
  violet: AuthColors.link,
  violetTint: '#E6E3FF',
  violetInk: '#2A2290',
  dangerInk: '#851C3B',
} as const;

export const Colors = {
  light: {
    text: '#000000',
    background: '#ffffff',
    backgroundElement: '#F0F0F3',
    backgroundSelected: '#E0E1E6',
    textSecondary: '#60646C',
  },
  dark: {
    text: '#ffffff',
    background: '#000000',
    backgroundElement: '#212225',
    backgroundSelected: '#2E3135',
    textSecondary: '#B0B4BA',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = {
  sansRegular: 'PlusJakartaSans-Regular',
  sansMedium: 'PlusJakartaSans-Medium',
  sansBold: 'PlusJakartaSans-Bold',
  sansExtraBold: 'PlusJakartaSans-ExtraBold',
  monoRegular: 'SpaceMono-Regular',
  monoBold: 'SpaceMono-Bold',
} as const;

export const FontAssets = {
  [Fonts.sansRegular]: require('@/assets/fonts/plus-jakarta-sans/PlusJakartaSans-Regular.ttf'),
  [Fonts.sansMedium]: require('@/assets/fonts/plus-jakarta-sans/PlusJakartaSans-Medium.ttf'),
  [Fonts.sansBold]: require('@/assets/fonts/plus-jakarta-sans/PlusJakartaSans-Bold.ttf'),
  [Fonts.sansExtraBold]: require('@/assets/fonts/plus-jakarta-sans/PlusJakartaSans-ExtraBold.ttf'),
  [Fonts.monoRegular]: require('@/assets/fonts/space-mono/SpaceMono-Regular.ttf'),
  [Fonts.monoBold]: require('@/assets/fonts/space-mono/SpaceMono-Bold.ttf'),
};

export const Typography = {
  default: { fontFamily: Fonts.sansMedium, fontSize: 16, lineHeight: 24 },
  small: { fontFamily: Fonts.sansMedium, fontSize: 14, lineHeight: 20 },
  smallBold: { fontFamily: Fonts.sansBold, fontSize: 14, lineHeight: 20 },
  title: { fontFamily: Fonts.sansExtraBold, fontSize: 48, lineHeight: 52 },
  subtitle: { fontFamily: Fonts.sansBold, fontSize: 32, lineHeight: 44 },
  link: { fontFamily: Fonts.sansRegular, fontSize: 14, lineHeight: 30 },
  linkPrimary: { fontFamily: Fonts.sansRegular, fontSize: 14, lineHeight: 30, color: '#3c87f7' },
  code: { fontFamily: Fonts.monoRegular, fontSize: 12 },
  metadata: { fontFamily: Fonts.monoRegular, fontSize: 13, lineHeight: 18 },
  numeral: { fontFamily: Fonts.monoBold, fontSize: 32, lineHeight: 36 },
  timer: { fontFamily: Fonts.monoBold, fontSize: 72, lineHeight: 80, letterSpacing: -2.16 },
} as const;

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
