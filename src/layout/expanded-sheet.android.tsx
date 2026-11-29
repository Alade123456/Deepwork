import { Host, ModalBottomSheet, RNHostView } from '@expo/ui/jetpack-compose';
import { StyleSheet } from 'react-native';

import { TodayColors } from '@/constants/theme';
import type { ExpandedSheetProps } from './expanded-sheet';
import { sheetWidthModifiers } from './sheet-width.android';

export function ExpandedAndroidSheet({ width, onClose, children }: ExpandedSheetProps) {
  return (
    <Host style={StyleSheet.absoluteFill} pointerEvents="none">
      <ModalBottomSheet skipPartiallyExpanded onDismissRequest={onClose}
        containerColor={TodayColors.surface} scrimColor="#1B183866" modifiers={sheetWidthModifiers(width)}>
        <RNHostView matchContents={{ vertical: true }}>{children}</RNHostView>
      </ModalBottomSheet>
    </Host>
  );
}
