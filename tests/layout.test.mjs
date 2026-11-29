import assert from 'node:assert/strict';
import test from 'node:test';

import { gridColumns, horizontalMargin, rs, windowClass } from '../src/layout/metrics.ts';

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
