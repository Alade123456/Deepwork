import assert from 'node:assert/strict';
import test from 'node:test';

import { chunkRows, gridColumns, horizontalMargin, popoverPlacement, rs, sheetMaxHeight, windowClass } from '../src/layout/metrics.ts';

test('classifies Android window widths and recalculates margins after rotation', () => {
  const cases = [
    [320, 568, 'compact', 16],
    [360, 640, 'compact', 20],
    [412, 915, 'compact', 20],
    [600, 960, 'medium', 24],
    [839, 960, 'medium', 24],
    [840, 1280, 'expanded', 32],
  ];
  for (const [width, height, sizeClass, margin] of cases) {
    const window = windowClass(width, height, 2);
    assert.equal(window.sizeClass, sizeClass);
    assert.equal(horizontalMargin(window), margin);
    assert.equal(window.fontScale, 2);
  }
  assert.equal(windowClass(320, 568, 1.3).isShort, true);
  assert.equal(windowClass(960, 600, 1.3).isLandscape, true);
});

test('reduces columns when cards no longer fit including their gutters', () => {
  assert.equal(gridColumns(372, 144, 12, 3), 2);
  assert.equal(gridColumns(496, 144, 12, 3), 3);
  assert.equal(gridColumns(288, 144, 12, 3), 1);
  assert.equal(gridColumns(300, 144, 12, 3), 2);
  assert.equal(gridColumns(372, 288, 12, 3), 1);
  assert.equal(gridColumns(0, 144, 12, 3), 1);
});

test('preserves reference visual size and clamps scaling outside phone widths', () => {
  assert.equal(rs(100, 412), 100);
  assert.equal(rs(100, 160), 80);
  assert.equal(rs(100, 960), 125);
  assert.equal(rs(100, Number.NaN), 100);
});

test('caps sheet height safely for Android drag handle and system insets', () => {
  assert.equal(sheetMaxHeight(915, 28, 24, true), 811);
  assert.equal(sheetMaxHeight(640, 24, 48, true), 516);
  assert.equal(sheetMaxHeight(960, 24, 24, true), 859.2);
  assert.equal(sheetMaxHeight(0, 24, 24, true), 0);
});

test('chunks grid items into fixed rows and preserves side-by-side cards on compact phones', () => {
  assert.deepEqual(chunkRows(['a', 'b'], 2), [['a', 'b']]);
  assert.deepEqual(chunkRows(['a', 'b', 'c'], 2), [['a', 'b'], ['c']]);
  assert.deepEqual(chunkRows(['a', 'b'], 1), [['a'], ['b']]);
  assert.deepEqual(chunkRows([], 2), []);

  // Compact inner widths: 320dp -> 288dp, 360dp -> 320dp, 412dp -> 372dp
  assert.equal(gridColumns(288, 128, 12, 2), 2);
  assert.equal(gridColumns(320, 128, 12, 2), 2);
  assert.equal(gridColumns(320, 128 * 1.15, 12, 2), 2);
  assert.equal(gridColumns(320, 128 * 1.3, 12, 2), 1);
  assert.equal(gridColumns(372, 128 * 1.3, 12, 2), 2);
  assert.equal(gridColumns(372, 128 * 1.5, 12, 2), 1);
});

test('places task action pop-out below or above without clipping insets', () => {
  const below = popoverPlacement({ x: 20, y: 260, width: 372, height: 76 }, 412, 915, 28, 24, 76);
  assert.equal(below.placement, 'below');
  assert.equal(below.compact, false);
  assert.equal(below.cardTop, 260);
  assert.equal(below.barTop, 346);
  assert.equal(below.left, 20);
  assert.equal(below.width, 372);

  const above = popoverPlacement({ x: 20, y: 780, width: 372, height: 76 }, 412, 915, 28, 24, 76);
  assert.equal(above.placement, 'above');
  assert.equal(above.compact, false);
  assert.equal(above.cardTop, 780);
  assert.equal(above.barTop, 694);

  const narrow = popoverPlacement({ x: 4, y: 32, width: 312, height: 76 }, 320, 568, 24, 16, 76, 16);
  assert.equal(narrow.left, 16);
  assert.equal(narrow.width, 288);
  assert.ok(narrow.cardTop >= 36);

  const shortLandscape = popoverPlacement({ x: 24, y: 120, width: 520, height: 180 }, 568, 320, 0, 24, 120, 20);
  assert.equal(shortLandscape.compact, true);
});
