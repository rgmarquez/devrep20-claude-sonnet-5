// Minimal stroke-based vector font (line segments only, no filled glyphs),
// so all on-screen text is rendered the same way as the game's vector objects.
// Each glyph is a list of strokes; each stroke is a polyline in a 4(w) x 6(h) unit cell.

const SEG = {
  // 7-segment layout points
  TL: [0, 0], TR: [4, 0], ML: [0, 3], MR: [4, 3], BL: [0, 6], BR: [4, 6],
};

const DIGIT_SEGMENTS = {
  '0': ['top', 'topleft', 'topright', 'bottomleft', 'bottomright', 'bottom'],
  '1': ['topright', 'bottomright'],
  '2': ['top', 'topright', 'middle', 'bottomleft', 'bottom'],
  '3': ['top', 'topright', 'middle', 'bottomright', 'bottom'],
  '4': ['topleft', 'topright', 'middle', 'bottomright'],
  '5': ['top', 'topleft', 'middle', 'bottomright', 'bottom'],
  '6': ['top', 'topleft', 'middle', 'bottomleft', 'bottomright', 'bottom'],
  '7': ['top', 'topright', 'bottomright'],
  '8': ['top', 'topleft', 'topright', 'middle', 'bottomleft', 'bottomright', 'bottom'],
  '9': ['top', 'topleft', 'topright', 'middle', 'bottomright', 'bottom'],
};

const SEGMENT_LINES = {
  top: [SEG.TL, SEG.TR],
  topleft: [SEG.TL, SEG.ML],
  topright: [SEG.TR, SEG.MR],
  middle: [SEG.ML, SEG.MR],
  bottomleft: [SEG.ML, SEG.BL],
  bottomright: [SEG.MR, SEG.BR],
  bottom: [SEG.BL, SEG.BR],
};

function digitStrokes(ch) {
  const segs = DIGIT_SEGMENTS[ch] || [];
  return segs.map((s) => SEGMENT_LINES[s]);
}

const LETTER_STROKES = {
  A: [[[0, 6], [0, 2], [2, 0], [4, 2], [4, 6]], [[0, 4], [4, 4]]],
  C: [[[4, 1], [2, 0], [0, 2], [0, 4], [2, 6], [4, 5]]],
  D: [[[0, 0], [0, 6]], [[0, 0], [2, 0], [4, 2], [4, 4], [2, 6], [0, 6]]],
  E: [[[4, 0], [0, 0], [0, 6], [4, 6]], [[0, 3], [3, 3]]],
  G: [[[4, 1], [2, 0], [0, 2], [0, 4], [2, 6], [4, 5], [4, 3], [2, 3]]],
  H: [[[0, 0], [0, 6]], [[4, 0], [4, 6]], [[0, 3], [4, 3]]],
  I: [[[1, 0], [3, 0]], [[2, 0], [2, 6]], [[1, 6], [3, 6]]],
  L: [[[0, 0], [0, 6], [4, 6]]],
  M: [[[0, 6], [0, 0], [2, 3], [4, 0], [4, 6]]],
  N: [[[0, 6], [0, 0], [4, 6], [4, 0]]],
  O: [[[2, 0], [0, 2], [0, 4], [2, 6], [4, 4], [4, 2], [2, 0]]],
  P: [[[0, 6], [0, 0], [3, 0], [4, 1], [4, 2], [3, 3], [0, 3]]],
  R: [[[0, 6], [0, 0], [3, 0], [4, 1], [4, 2], [3, 3], [0, 3]], [[2, 3], [4, 6]]],
  S: [[[4, 1], [2, 0], [0, 1], [0, 2], [4, 4], [4, 5], [2, 6], [0, 5]]],
  T: [[[0, 0], [4, 0]], [[2, 0], [2, 6]]],
  U: [[[0, 0], [0, 4], [2, 6], [4, 4], [4, 0]]],
  V: [[[0, 0], [2, 6], [4, 0]]],
  W: [[[0, 0], [1, 6], [2, 3], [3, 6], [4, 0]]],
  Y: [[[0, 0], [2, 3], [4, 0]], [[2, 3], [2, 6]]],
  F: [[[0, 6], [0, 0], [4, 0]], [[0, 3], [3, 3]]],
  K: [[[0, 0], [0, 6]], [[4, 0], [0, 3], [4, 6]]],
  B: [[[0, 0], [0, 6]], [[0, 0], [3, 0], [4, 1], [4, 2], [3, 3], [0, 3]], [[0, 3], [3, 3], [4, 4], [4, 5], [3, 6], [0, 6]]],
  X: [[[0, 0], [4, 6]], [[4, 0], [0, 6]]],
  Z: [[[0, 0], [4, 0], [0, 6], [4, 6]]],
  "'": [[[2, 0], [1, 2]]],
  '!': [[[2, 0], [2, 4]], [[2, 5], [2, 6]]],
};

function charStrokes(ch) {
  if (ch === ' ') return [];
  if (ch >= '0' && ch <= '9') return digitStrokes(ch);
  const upper = ch.toUpperCase();
  return LETTER_STROKES[upper] || [];
}

/** Returns true if a printable (non-space) character has a defined glyph. */
export function hasGlyph(ch) {
  if (ch === ' ') return true;
  return charStrokes(ch).length > 0;
}

/**
 * Draws a string using vector line strokes.
 * @param {CanvasRenderingContext2D} ctx
 * @param {string} text
 * @param {number} x top-left x
 * @param {number} y top-left y
 * @param {number} size glyph height in pixels (width scales proportionally)
 * @param {string} color stroke color
 */
export function drawVectorText(ctx, text, x, y, size, color = '#fff') {
  const cellW = size * (4 / 6);
  const spacing = cellW * 0.35;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1, size * 0.08);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  let cursorX = x;
  for (const ch of text) {
    const strokes = charStrokes(ch);
    for (const stroke of strokes) {
      ctx.beginPath();
      stroke.forEach(([px, py], i) => {
        const sx = cursorX + (px / 4) * cellW;
        const sy = y + (py / 6) * size;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      });
      ctx.stroke();
    }
    cursorX += cellW + spacing;
  }
  ctx.restore();
}

/** Returns the total pixel width a string would render at, for centering. */
export function measureVectorText(text, size) {
  const cellW = size * (4 / 6);
  const spacing = cellW * 0.35;
  return text.length * (cellW + spacing) - spacing;
}
