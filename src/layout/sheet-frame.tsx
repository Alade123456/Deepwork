import type { PropsWithChildren, ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Layout } from './metrics';
import { useSheetSize } from './window';

export function SheetFrame({ children, footer }: PropsWithChildren<{ footer?: ReactNode }>) {
  const { width, maxHeight } = useSheetSize();

  return (
    <View style={[styles.frame, { width: width || '100%', maxHeight }]}>
      <ScrollView style={styles.scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
        {children}
      </ScrollView>
      {footer && <View style={[styles.content, styles.footer]}>{footer}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { alignSelf: 'center', maxWidth: Layout.sheetMaxWidth, minHeight: 0 },
  scroll: { flexGrow: 0, flexShrink: 1, minHeight: 0 },
  content: { paddingHorizontal: Layout.margin.compact, paddingTop: Layout.gap.inline, paddingBottom: Layout.margin.tiny, gap: Layout.margin.tiny },
  footer: { flexShrink: 0, paddingTop: Layout.gap.standard, gap: Layout.gap.standard },
});
