import { createContext, useContext, type PropsWithChildren } from 'react';
import { PixelRatio, Platform, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Layout, horizontalMargin, positiveOr, sheetMaxHeight, windowClass } from './metrics';

const NavHeightContext = createContext<number>(Layout.nav.minHeight);

export function useWindowClass() {
  const { width, height, fontScale } = useWindowDimensions();
  return windowClass(width, height, positiveOr(fontScale, PixelRatio.getFontScale()));
}

export function TabChromeProvider({ navHeight, children }: PropsWithChildren<{ navHeight: number }>) {
  return <NavHeightContext.Provider value={navHeight}>{children}</NavHeightContext.Provider>;
}

export function useChrome({ tab = false, fabHeight = 0 }: { tab?: boolean; fabHeight?: number } = {}) {
  const insets = useSafeAreaInsets();
  const navHeight = Math.max(Layout.nav.minHeight, positiveOr(useContext(NavHeightContext), Layout.nav.minHeight));
  const navBottom = insets.bottom + Layout.nav.systemGap;
  const fabBottom = navBottom + navHeight + Layout.fab.navGap;
  const occupiedBottom = fabHeight > 0 ? fabBottom + fabHeight : navBottom + navHeight;

  return {
    top: insets.top,
    bottom: tab ? occupiedBottom + Layout.nav.contentGap : insets.bottom,
    navBottom,
    fabBottom,
  };
}

export function useContentWidth() {
  const window = useWindowClass();
  const insets = useSafeAreaInsets();
  const margin = horizontalMargin(window);
  const safeWidth = Math.max(0, window.width - insets.left - insets.right);
  return { window, margin, safeWidth, width: Math.max(0, safeWidth - 2 * margin) };
}

export function useSheetSize() {
  const { window, safeWidth } = useContentWidth();
  const insets = useSafeAreaInsets();
  return {
    maxHeight: sheetMaxHeight(window.height, insets.top, insets.bottom, Platform.OS === 'android'),
    width: Math.min(Layout.sheetMaxWidth, safeWidth),
  };
}
