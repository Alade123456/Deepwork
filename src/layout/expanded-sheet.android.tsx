import { Host, ModalBottomSheet, RNHostView, type ModalBottomSheetRef } from '@expo/ui/jetpack-compose';
import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { TodayColors } from '@/constants/theme';
import type { ExpandedSheetProps } from './expanded-sheet';
import { sheetWidthModifiers } from './sheet-width.android';

export function ExpandedAndroidSheet({ width, onClose, children }: ExpandedSheetProps) {
  const sheetRef = useRef<ModalBottomSheetRef>(null);
  const lastHeightRef = useRef(0);
  const frameRef = useRef<number | null>(null);

  useEffect(() => () => {
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
  }, []);

  return (
    <Host style={StyleSheet.absoluteFill} pointerEvents="none">
      <ModalBottomSheet
        ref={sheetRef}
        skipPartiallyExpanded
        onDismissRequest={onClose}
        containerColor={TodayColors.surface}
        scrimColor="#1B183866"
        modifiers={sheetWidthModifiers(width)}>
        <RNHostView matchContents={{ vertical: true }}>
          <View
            style={width > 0 ? { width } : undefined}
            onLayout={({ nativeEvent }) => {
              const height = Math.round(nativeEvent.layout.height);
              if (height <= 0 || height === lastHeightRef.current) return;
              lastHeightRef.current = height;
              if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
              frameRef.current = requestAnimationFrame(() => {
                frameRef.current = null;
                void sheetRef.current?.expand().catch(() => {});
              });
            }}>
            {children}
          </View>
        </RNHostView>
      </ModalBottomSheet>
    </Host>
  );
}
