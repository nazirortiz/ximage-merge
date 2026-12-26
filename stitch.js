// Layout and seam detection. No DOM access, so it can be tested in Node.

export const MAX_SIDE = 32767;
export const MAX_AREA = 16384 * 16384;

function toRows(items, mode) {
  if (mode === 'horizontal') return [items];
  if (mode === 'vertical') return items.map((item) => [item]);
  const rows = [];
  for (let i = 0; i < items.length; i += 2) rows.push(items.slice(i, i + 2));
  return rows;
}

/**
 * Place images edge to edge. Images in a row share its height and all rows
 * share the same width. Edges are rounded once, so no seams are left between
 * neighbours.
 */
export function layout(sizes, mode) {
  const rows = toRows(sizes, mode).map((row) => {
    const height = Math.max(...row.map((s) => s.height));
    const widths = row.map((s) => (s.width * height) / s.height);
    return { height, widths, width: widths.reduce((a, b) => a + b, 0) };
  });
  let width = Math.max(...rows.map((r) => r.width));
  let height = rows.reduce((sum, r) => sum + (r.height * width) / r.width, 0);
  const shrink = Math.min(1, MAX_SIDE / width, MAX_SIDE / height, Math.sqrt(MAX_AREA / (width * height)));
  width *= shrink;
  height *= shrink;

  const boxes = [];
  let y = 0;
  for (const row of rows) {
    const scale = width / row.width;
    const bottom = y + row.height * scale;
    let x = 0;
    for (const w of row.widths) {
      const right = x + w * scale;
      boxes.push({
        x: Math.round(x), y: Math.round(y),
        width: Math.round(right) - Math.round(x), height: Math.round(bottom) - Math.round(y),
      });
      x = right;
    }
    y = bottom;
  }
  return { width: Math.round(width), height: Math.round(y), boxes, shrunk: shrink < 1 };
}

function contrast(edge) {
  let total = 0;
  for (let c = 0; c < 3; c++) {
    let mean = 0;
    for (let i = c; i < edge.length; i += 3) mean += edge[i];
    mean /= edge.length / 3;
    for (let i = c; i < edge.length; i += 3) total += Math.abs(edge[i] - mean);
  }
  return total / edge.length;
}

/**
 * Negative when two edges continue each other. Matching flat edges score about
 * zero: they fit, but prove nothing.
 */
function seam(a, b, lengthA, lengthB) {
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff += Math.abs(a[i] - b[i]);
  diff /= a.length;
  const mismatch = Math.abs(lengthA - lengthB) / Math.max(lengthA, lengthB);
  return diff - Math.min(contrast(a), contrast(b)) / 2 + (mismatch > 0.02 ? 15 + 100 * mismatch : 0);
}

function permutations(list) {
  if (list.length < 2) return [list];
  return list.flatMap((item, i) =>
    permutations([...list.slice(0, i), ...list.slice(i + 1)]).map((rest) => [item, ...rest]));
}

/**
 * Guess how segments fit together.
 * Each piece is { width, height, top, bottom, left, right }, where the edges
 * are RGB arrays of equal length.
 */
export function detect(pieces) {
  const original = pieces.map((_, i) => i);
  const fallback = { mode: 'vertical', order: original, confident: false };
  if (pieces.length < 2) return fallback;

  const across = (a, b) => seam(pieces[a].right, pieces[b].left, pieces[a].height, pieces[b].height);
  const down = (a, b) => seam(pieces[a].bottom, pieces[b].top, pieces[a].width, pieces[b].width);
  const modes = ['vertical', 'horizontal'];
  if (pieces.length >= 4 && pieces.length % 2 === 0) modes.push('grid');

  const score = (order, mode) => {
    const seams = [];
    order.forEach((piece, i) => {
      if (mode === 'vertical' && i) seams.push(down(order[i - 1], piece));
      if (mode === 'horizontal' && i) seams.push(across(order[i - 1], piece));
      if (mode === 'grid') {
        if (i % 2) seams.push(across(order[i - 1], piece));
        if (i >= 2) seams.push(down(order[i - 2], piece));
      }
    });
    return seams.reduce((a, b) => a + b, 0) / seams.length;
  };
  const best = (orders) => orders
    .flatMap((order) => modes.map((mode) => ({ order, mode, score: score(order, mode) })))
    .reduce((a, b) => (b.score < a.score ? b : a));

  let winner = best([original]);
  if (pieces.length <= 4) {
    // Post order is usually right, so another order must be clearly better.
    const any = best(permutations(original));
    if (any.score < winner.score - 3) winner = any;
  }
  return winner.score < -1.5
    ? { mode: winner.mode, order: winner.order, confident: true }
    : fallback;
}
