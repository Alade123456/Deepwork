import { useState, type PropsWithChildren, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View, type ViewProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Layout, positiveOr } from './metrics';
import { ContentColumn } from './primitives';
import { useChrome } from './window';

export function Screen({ children, footer, tab = false, scroll = true, style, contentStyle, footerStyle }: PropsWithChildren<{
  footer?: ReactNode;
  tab?: boolean;
  scroll?: boolean;
  style?: ViewProps['style'];
  contentStyle?: ViewProps['style'];
  footerStyle?: ViewProps['style'];
}>) {
  const [viewportHeight, setViewportHeight] = useState<number>();
  const [footerHeight, setFooterHeight] = useState<number>(Layout.fab.minHeight);
  const hasFooter = Boolean(footer);
  const chrome = useChrome({ tab, fabHeight: tab && hasFooter ? footerHeight : 0 });
  const inlineFooter = !tab && hasFooter && viewportHeight !== undefined && viewportHeight < 360;
  const column = (
    <ContentColumn style={[styles.body, contentStyle, { paddingBottom: tab || !hasFooter || inlineFooter ? chrome.bottom + Layout.margin.compact : Layout.gap.standard }]}>
      {children}
      {inlineFooter && <View style={styles.footer}>{footer}</View>}
    </ContentColumn>
  );

  return (
    <SafeAreaView style={[styles.fill, style]} edges={['left', 'right', 'top']}>
      <KeyboardAvoidingView onLayout={({ nativeEvent }) => setViewportHeight(nativeEvent.layout.height)} style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {scroll ? (
          <ScrollView style={styles.fill} contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
            {column}
          </ScrollView>
        ) : column}
        {hasFooter && !inlineFooter && (tab ? (
          <View pointerEvents="box-none" style={[styles.floatingFooter, { bottom: chrome.fabBottom }]}>
            <ContentColumn pointerEvents="box-none"
              onLayout={({ nativeEvent }) => setFooterHeight(positiveOr(nativeEvent.layout.height, Layout.fab.minHeight))}>
              {footer}
            </ContentColumn>
          </View>
        ) : (
          <View style={footerStyle}>
            <ContentColumn style={[styles.footer, { paddingBottom: chrome.bottom + Layout.gap.standard }]}>
              {footer}
            </ContentColumn>
          </View>
        ))}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, minHeight: 0 },
  scroll: { flexGrow: 1 },
  body: { flexGrow: 1, paddingTop: Layout.gap.inline, gap: Layout.gap.section },
  footer: { paddingTop: Layout.gap.standard, gap: Layout.gap.small },
  floatingFooter: { position: 'absolute', left: 0, right: 0 },
});
