export type SizeClass = 'compact' | 'medium' | 'expanded';

export const Layout = {
  stitchWidth: 412,
  tinyWidth: 360,
  mediumWidth: 600,
  expandedWidth: 840,
  shortHeight: 600,
  margin: { tiny: 16, compact: 20, medium: 24, expanded: 32 },
  gap: { small: 4, standard: 8, inline: 12, section: 28 },
  contentMaxWidth: 560,
  sheetMaxWidth: 480,
  sheetHeightRatio: 0.92,
  touchTarget: 48,
  actionMinHeight: 56,
  fontScale: { display: 1.2, title: 1.5, body: 2 },
  nav: { minHeight: 64, maxWidth: 420, systemGap: 7, contentGap: 12 },
  fab: { minHeight: 56, navGap: 16 },
} as const;

export function windowClass(width: number, height: number, fontScale: number) {
  const safeWidth = positiveOr(width, 0);
  const safeHeight = positiveOr(height, 0);
  const sizeClass: SizeClass = safeWidth >= Layout.expandedWidth
    ? 'expanded'
    : safeWidth >= Layout.mediumWidth ? 'medium' : 'compact';

  return {
    width: safeWidth,
    height: safeHeight,
    sizeClass,
    isTiny: safeWidth > 0 && safeWidth < Layout.tinyWidth,
    isShort: safeHeight > 0 && safeHeight < Layout.shortHeight,
    isLandscape: safeHeight > 0 && safeWidth > safeHeight,
    fontScale: positiveOr(fontScale, 1),
  };
}

export function horizontalMargin({ sizeClass, isTiny }: Pick<ReturnType<typeof windowClass>, 'sizeClass' | 'isTiny'>) {
  return Layout.margin[isTiny ? 'tiny' : sizeClass];
}

export function positiveOr(value: number, fallback: number) {
  return Number.isFinite(value) && value > 0 ? value : fallback;
}

export function fit(value: number, { min, max }: { min: number; max: number }) {
  return Math.min(max, Math.max(min, Number.isNaN(value) ? min : value));
}

export function rs(size: number, width: number) {
  if (!Number.isFinite(size) || size <= 0) return 0;
  return fit(size * positiveOr(width, Layout.stitchWidth) / Layout.stitchWidth, { min: size * 0.8, max: size * 1.25 });
}

export function gridColumns(availableWidth: number, minimumItemWidth: number, gap: number, maxColumns: number) {
  const width = positiveOr(availableWidth, 0);
  const minimum = positiveOr(minimumItemWidth, 1);
  const gutter = positiveOr(gap, 0);
  const count = Math.floor((width + gutter) / (minimum + gutter));
  return Math.max(1, Math.min(Math.floor(positiveOr(maxColumns, 1)), count));
}
