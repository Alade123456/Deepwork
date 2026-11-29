import { Children, isValidElement, useState } from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';

import { Layout, gridColumns, horizontalMargin, positiveOr } from './metrics';
import { useContentWidth, useWindowClass } from './window';

type FlowProps = ViewProps & { gap?: number; padding?: number };

export function Stack({ gap = Layout.gap.standard, padding, style, ...props }: FlowProps) {
  return <View {...props} style={[styles.stack, { gap, padding }, style]} />;
}

export function Row({ gap = Layout.gap.standard, padding, wrap, style, ...props }: FlowProps & { wrap?: boolean }) {
  return <View {...props} style={[styles.row, { gap, padding, flexWrap: wrap ? 'wrap' : 'nowrap' }, style]} />;
}

export function ContentColumn({ maxWidth, style, ...props }: ViewProps & { maxWidth?: number }) {
  const window = useWindowClass();
  return <View {...props} style={[styles.column, {
    paddingHorizontal: horizontalMargin(window),
    maxWidth: maxWidth ?? (window.sizeClass === 'compact' ? undefined : Layout.contentMaxWidth),
  }, style]} />;
}

export function ResponsiveGrid({ children, minimumItemWidth, maxColumns, gap = Layout.gap.standard, masonry = false, style }: {
  children: React.ReactNode;
  minimumItemWidth: number;
  maxColumns: number;
  gap?: number;
  masonry?: boolean;
  style?: ViewProps['style'];
}) {
  const items = Children.toArray(children);
  const { width } = useContentWidth();
  const [measuredWidth, setMeasuredWidth] = useState<number>();
  const available = measuredWidth ?? width;
  const columns = gridColumns(available, minimumItemWidth, gap, maxColumns);
  const itemWidth = Math.max(0, (available - (columns - 1) * gap) / columns);

  return (
    <View style={style} onLayout={({ nativeEvent }) => setMeasuredWidth(positiveOr(nativeEvent.layout.width, 0) || undefined)}>
      {masonry ? (
        <Row gap={gap} style={styles.lanes}>
          {Array.from({ length: columns }, (_, column) => (
            <Stack key={column} gap={gap} style={styles.lane}>
              {items.filter((_, index) => index % columns === column)}
            </Stack>
          ))}
        </Row>
      ) : (
        <Row gap={gap} wrap style={styles.lanes}>
          {items.map((item, index) => <View key={isValidElement(item) ? item.key : index} style={{ width: itemWidth || '100%' }}>{item}</View>)}
        </Row>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { flexDirection: 'column' },
  row: { flexDirection: 'row', alignItems: 'center' },
  column: { alignSelf: 'center', width: '100%', minWidth: 0 },
  lanes: { alignItems: 'flex-start' },
  lane: { flex: 1, minWidth: 0 },
});
