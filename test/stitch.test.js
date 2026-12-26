import assert from 'node:assert/strict';
import { test } from 'node:test';
import { detect, layout, MAX_AREA, MAX_SIDE } from '../stitch.js';

// A synthetic picture: a different, strongly varying colour at each point.
const pixel = (x, y) => [
  128 + 120 * Math.sin(x / 31 + y / 57),
  128 + 120 * Math.cos(x / 43 - y / 29),
  128 + 120 * Math.sin(x / 71 + y / 19 + 1),
];

function piece(x, y, width, height) {
  const line = (at) => Array.from({ length: 96 }, (_, i) => at((i + 0.5) / 96)).flat();
  return {
    width, height,
    top: line((t) => pixel(x + t * width, y)),
    bottom: line((t) => pixel(x + t * width, y + height - 1)),
    left: line((t) => pixel(x, y + t * height)),
    right: line((t) => pixel(x + width - 1, y + t * height)),
  };
}

test('detects vertical, horizontal and grid splits', () => {
  const vertical = [0, 1, 2].map((i) => piece(0, i * 300, 800, 300));
  const horizontal = [0, 1, 2].map((i) => piece(i * 300, 0, 300, 800));
  const grid = [[0, 0], [400, 0], [0, 400], [400, 400]].map(([x, y]) => piece(x, y, 400, 400));
  assert.deepEqual(detect(vertical), { mode: 'vertical', order: [0, 1, 2], confident: true });
  assert.deepEqual(detect(horizontal), { mode: 'horizontal', order: [0, 1, 2], confident: true });
  assert.deepEqual(detect(grid), { mode: 'grid', order: [0, 1, 2, 3], confident: true });
});

test('restores shuffled segments', () => {
  const shuffled = [2, 0, 3, 1].map((i) => piece(0, i * 300, 800, 300));
  assert.deepEqual(detect(shuffled), { mode: 'vertical', order: [1, 3, 0, 2], confident: true });
});

test('does not claim a match for flat edges', () => {
  const flat = Array(96 * 3).fill(255);
  const blank = { width: 100, height: 100, top: flat, bottom: flat, left: flat, right: flat };
  assert.deepEqual(detect([blank, blank]), { mode: 'vertical', order: [0, 1], confident: false });
});

test('layout leaves no gaps when sizes differ', () => {
  const { boxes, width, height } = layout(
    [{ width: 801, height: 300 }, { width: 799, height: 301 }, { width: 640, height: 211 }], 'vertical');
  let y = 0;
  for (const box of boxes) {
    assert.equal(box.y, y);
    assert.equal(box.width, width);
    y += box.height;
  }
  assert.equal(y, height);
});

test('layout stays within canvas limits', () => {
  const plan = layout(Array(4).fill({ width: 4096, height: 20000 }), 'vertical');
  assert.ok(plan.shrunk);
  assert.ok(plan.height <= MAX_SIDE && plan.width * plan.height <= MAX_AREA * 1.001);
});
