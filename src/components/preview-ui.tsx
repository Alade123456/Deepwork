import { BottomSheet, Host, RNHostView, Switch } from '@expo/ui';
import { router, type Href } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState, type PropsWithChildren, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text, TextInput, View, type StyleProp, type TextInputProps, type TextStyle, type ViewStyle } from 'react-native';
import { Screen } from '@/layout/screen';
import { ExpandedAndroidSheet } from '@/layout/expanded-sheet';
import { SheetFrame } from '@/layout/sheet-frame';
import { sheetWidthModifiers } from '@/layout/sheet-width';
import { Layout } from '@/layout/metrics';
import { useSheetSize, useWindowClass } from '@/layout/window';

import { Fonts, TodayColors as C, Typography } from '@/constants/theme';
import type { Area } from '@/data/deep-work-preview';
import { taskCategories } from '@/data/today-preview';
import { Icon, type IconName } from '@/icons/Icon';
import { sourceLabel } from '@/lib/ai-output';
import type { InferenceSource } from '@/lib/deep-work-native';

import { CheckBurst, Enter, useMotionReduced } from './preview-motion';

export { C, Icon, type IconName };

const type = StyleSheet.create({
  hero: { fontFamily: Fonts.sansExtraBold, fontSize: 36, lineHeight: 39, letterSpacing: -0.9 },
  title: { fontFamily: Fonts.sansExtraBold, fontSize: 30, lineHeight: 34, letterSpacing: -0.6 },
  heading: { fontFamily: Fonts.sansExtraBold, fontSize: 24, lineHeight: 28, letterSpacing: -0.45 },
  section: { fontFamily: Fonts.sansBold, fontSize: 21, lineHeight: 25, letterSpacing: -0.28 },
  label: { fontFamily: Fonts.sansBold, fontSize: 15, lineHeight: 20 },
  body: Typography.small,
  caption: { fontFamily: Fonts.sansMedium, fontSize: 12, lineHeight: 17 },
  mono: Typography.metadata,
  number: Typography.numeral,
});

export function Copy({ children, kind = 'body', color, style, header = false, maxFontSizeMultiplier }: {
  children: ReactNode; kind?: keyof typeof type; color?: string; style?: StyleProp<TextStyle>; header?: boolean; maxFontSizeMultiplier?: number;
}) {
  const scale = kind === 'number' ? Layout.fontScale.display : ['hero', 'title', 'heading', 'section'].includes(kind) ? Layout.fontScale.title : Layout.fontScale.body;
  return <Text maxFontSizeMultiplier={maxFontSizeMultiplier ?? scale} accessibilityRole={header ? 'header' : undefined} style={[type[kind], { color: color ?? C.ink }, style]}>{children}</Text>;
}

export function goBack(fallback: Href = '/today') {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}

export function Header({ title, trailing, back, close = false }: {
  title: string; trailing?: ReactNode; back?: () => void; close?: boolean;
}) {
  return (
    <View style={[s.row, !!trailing && s.wrapping]}>
      <IconButton icon={close ? 'close' : 'arrow-back'} label={close ? 'Close' : 'Go back'} onPress={back ?? (() => goBack())} />
      <Copy kind="heading" header style={s.flex}>{title}</Copy>
      {trailing}
    </View>
  );
}

export function Page({ children, footer, tab = false, style, contentStyle, footerStyle }: PropsWithChildren<{
  footer?: ReactNode; tab?: boolean; style?: StyleProp<ViewStyle>; contentStyle?: StyleProp<ViewStyle>; footerStyle?: StyleProp<ViewStyle>;
}>) {
  return (
    <Screen tab={tab} footer={footer} style={[s.page, style]} contentStyle={contentStyle} footerStyle={footerStyle}>
      <StatusBar style="dark" />
      {children}
    </Screen>
  );
}

export function Sheet({ children, footer, onClose, expanded = true }: PropsWithChildren<{ footer?: ReactNode; onClose: () => void; expanded?: boolean }>) {
  const { width } = useSheetSize();
  const body = <SheetFrame footer={footer}>{children}</SheetFrame>;
  if (expanded && Platform.OS === 'android') return <ExpandedAndroidSheet width={width} onClose={onClose}>{body}</ExpandedAndroidSheet>;
  return (
    <BottomSheet isPresented onDismiss={onClose} containerColor={C.surface}
      scrimColor="#1B183866" contentPadding={0} modifiers={sheetWidthModifiers(width)}>
      {Platform.OS === 'web' ? body : <RNHostView matchContents={{ vertical: true }}>{body}</RNHostView>}
    </BottomSheet>
  );
}

export function Tile({ icon, tint = C.violetTint, color = C.violet, size = 44 }: {
  icon: IconName; tint?: string; color?: string; size?: number;
}) {
  return <View style={[s.tile, { width: size, height: size, backgroundColor: tint }]}><Icon name={icon} color={color} /></View>;
}

export function IconButton({ icon, label, onPress, tone = 'light' }: { icon: IconName; label: string; onPress: () => void; tone?: 'light' | 'dark' | 'sun' }) {
  const fill = tone === 'dark' ? '#302B55' : tone === 'sun' ? C.sun : C.surface;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
      style={({ pressed }) => [s.iconButton, { backgroundColor: fill }, pressed && s.pressed]}>
      <Icon name={icon} color={tone === 'dark' ? C.surface : C.ink} />
    </Pressable>
  );
}

export function Action({ label, onPress, mode = 'primary', icon, filled, disabled, style, iconOnly = false }: {
  label: string; onPress: () => void; mode?: 'primary' | 'secondary' | 'text' | 'sun' | 'dark-secondary'; icon?: IconName; filled?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle>; iconOnly?: boolean;
}) {
  const fill = { primary: C.ink, secondary: C.mutedSurface, text: 'transparent', sun: C.sun, 'dark-secondary': '#302B55' }[mode];
  const color = mode === 'primary' || mode === 'dark-secondary' ? C.surface : mode === 'text' ? C.violet : C.ink;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress}
      android_ripple={{ color: '#8A87A23D', borderless: false }}
      style={({ pressed }) => [s.action, mode === 'text' && s.textAction, { backgroundColor: fill }, style, disabled && s.disabled, pressed && s.pressed]}>
      {icon && <Icon name={icon} color={color} filled={filled} />}
      {!iconOnly && <Copy kind="label" color={color} style={s.actionLabel}>{label}</Copy>}
    </Pressable>
  );
}

export function Approve({ label, onApprove, disabled }: { label: string; onApprove: () => void; disabled?: boolean }) {
  const [confirmed, setConfirmed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const reduced = useMotionReduced();
  useEffect(() => () => clearTimeout(timer.current), []);
  return <Action label={confirmed ? 'Approved' : label} icon={confirmed ? 'check' : undefined} disabled={disabled || confirmed} style={s.flex}
    onPress={() => {
      if (confirmed || timer.current !== undefined) return;
      setConfirmed(true);
      if (reduced) onApprove();
      else timer.current = setTimeout(onApprove, 140);
    }} />;
}

export function Fab({ label, onPress }: { label: string; onPress: () => void }) {
  const { isTiny, fontScale } = useWindowClass();
  return <Action label={label} icon="add" iconOnly={isTiny || fontScale >= 1.3} onPress={onPress} style={s.fab} />;
}

export function Chip({ label, tint = C.mutedSurface, color = C.ink, icon, filled, dot, mono, style }: {
  label: string; tint?: string; color?: string; icon?: IconName; filled?: boolean; dot?: string; mono?: boolean; style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[s.chip, { backgroundColor: tint }, style]}>
      {dot && <View style={[s.dot, { backgroundColor: dot }]} />}
      {icon && <Icon name={icon} color={color} size={14} filled={filled} />}
      <Copy kind={mono ? 'mono' : 'caption'} color={color} style={s.chipLabel}>{label}</Copy>
    </View>
  );
}

export function AreaChip({ area, white }: { area: Area; white?: boolean }) {
  const color = taskCategories[area];
  return <Chip label={area} tint={white ? C.surface : color.tint} color={color.ink} dot={color.dot} />;
}

export function SourceChip({ source, outlined = false }: { source: InferenceSource; outlined?: boolean }) {
  const [open, setOpen] = useState(false);
  const cloud = source === 'IN_CLOUD';
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={sourceLabel(source)} accessibilityState={{ expanded: open }}
      accessibilityHint={cloud ? 'This request was processed by cloud Gemini.' : 'This request was processed on this phone.'}
      onPress={() => setOpen(!open)} style={s.source}>
      <Chip label={open ? (cloud ? 'Processed by cloud Gemini' : 'Processed on this phone') : sourceLabel(source)}
        color={cloud ? C.violetInk : C.ink} tint={cloud ? C.violetTint : C.surface} icon={cloud ? 'cloud' : 'mobile'}
        style={outlined && !cloud ? { borderWidth: 1, borderColor: C.outline } : undefined} />
    </Pressable>
  );
}

export function Choice({ label, selected, onPress, dot }: { label: string; selected: boolean; onPress: () => void; dot?: string }) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress}
      style={({ pressed }) => [s.choice, selected && { backgroundColor: C.ink }, pressed && s.pressed]}>
      {dot && <View style={[s.dot, { backgroundColor: dot }]} />}
      <Copy style={s.chipLabel} kind="caption" color={selected ? C.surface : C.ink}>{label}</Copy>
    </Pressable>
  );
}

export function Check({ checked, label, onPress, sun = false, round = false }: {
  checked: boolean; label: string; onPress: () => void; sun?: boolean; round?: boolean;
}) {
  const fill = sun ? C.sun : C.violet;
  return (
    <Pressable accessibilityRole="checkbox" accessibilityLabel={label} accessibilityState={{ checked }}
      onPress={onPress} style={({ pressed }) => [s.checkTarget, pressed && s.pressed]}>
      <View style={[s.check, round && { borderRadius: 12 }, checked && { backgroundColor: fill, borderColor: fill }]}>
        {checked && <Icon size={16} name="check" color={sun ? C.ink : C.surface} />}
      </View>
      {sun && <CheckBurst active={checked} />}
    </Pressable>
  );
}

export function Field({ label, style, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={s.tight}>
      <Copy kind="caption">{label}</Copy>
      <TextInput maxFontSizeMultiplier={Layout.fontScale.body} accessibilityLabel={label} placeholderTextColor={C.mutedInk} {...props} style={[s.input, style]} />
    </View>
  );
}

export function Toggle({ value, onChange, label, disabled }: { value: boolean; onChange: (value: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <Host matchContents>
      <Switch testID={label} value={value} onValueChange={onChange} disabled={disabled} />
    </Host>
  );
}

export function Section({ title, children, action }: PropsWithChildren<{ title: string; action?: ReactNode }>) {
  return (
    <View style={s.stack}>
      <View style={s.row}><Copy header kind="section" style={s.flex}>{title}</Copy>{action}</View>
      {children}
    </View>
  );
}

export function Notice({ title, children, danger = false }: PropsWithChildren<{ title: string; danger?: boolean }>) {
  return (
    <Enter style={[s.card, { backgroundColor: danger ? '#FFE2E6' : C.violetTint }]}>
      <View style={s.row}>
        <Icon name={danger ? 'error' : 'info'} color={danger ? C.dangerInk : C.violetInk} size={19} />
        <Copy kind="label" color={danger ? '#851C3B' : C.violetInk} style={s.flex}>{title}</Copy>
      </View>
      {children}
    </Enter>
  );
}

export const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.background },
  flex: { flex: 1, minWidth: 0 },
  wrapping: { flexWrap: 'wrap' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  stack: { gap: 12 },
  tight: { gap: 5 },
  card: { borderRadius: 24, backgroundColor: C.surface, padding: 16, gap: 8 },
  inset: { borderRadius: 16, backgroundColor: C.mutedSurface, padding: 12, gap: 5 },
  rule: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.hairline },
  center: { textAlign: 'center' },
  pressed: { opacity: 0.78, transform: [{ scale: 0.97 }] },
  disabled: { opacity: 0.52 },
  iconButton: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  tile: { borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  action: { minWidth: Layout.touchTarget, maxWidth: '100%', minHeight: Layout.actionMinHeight, borderRadius: 999, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', gap: 8, paddingHorizontal: 14, paddingVertical: 9 },
  textAction: { minHeight: 48, paddingHorizontal: 4 },
  actionLabel: { textAlign: 'center', flexShrink: 1 },
  fab: { alignSelf: 'flex-end', minHeight: 52, borderRadius: 20, paddingHorizontal: 16 },
  chip: { alignSelf: 'flex-start', minHeight: 26, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 9, paddingVertical: 3, borderRadius: 999, flexShrink: 1 },
  chipLabel: { flexShrink: 1 },
  source: { minHeight: 48, justifyContent: 'center', flexShrink: 1 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  choice: { minWidth: Layout.touchTarget, maxWidth: '100%', flexShrink: 1, minHeight: Layout.touchTarget, backgroundColor: C.surface, borderRadius: 999, paddingHorizontal: 10, alignItems: 'center', justifyContent: 'center', gap: 5, flexDirection: 'row' },
  checkTarget: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  check: { width: 24, height: 24, backgroundColor: C.surface, borderColor: C.outline, borderRadius: 6, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  input: { borderColor: C.outline, borderWidth: 1, borderRadius: 16, backgroundColor: C.surface, minHeight: 52, color: C.ink, fontFamily: Fonts.sansMedium, fontSize: 16, paddingHorizontal: 14, paddingVertical: 10 },
  multiline: { minHeight: 120, textAlignVertical: 'top' },
});
