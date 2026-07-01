import { test } from 'node:test';
import assert from 'node:assert/strict';
import { measureVectorText, hasGlyph } from '../js/utils/VectorFont.js';

// Only the letters actually used by in-game text need glyphs (YAGNI) —
// this guards against regressions like a missing 'Z' breaking "FRENZY".
const USED_LETTERS = 'ABCDEFGHIKLMNOPRSTUVWXYZ';

test('every letter currently used by in-game text has a defined glyph', () => {
  for (const ch of USED_LETTERS) {
    assert.ok(hasGlyph(ch), `missing glyph for letter "${ch}"`);
  }
});

test('every digit 0-9 has a defined glyph', () => {
  for (let d = 0; d <= 9; d++) {
    assert.ok(hasGlyph(String(d)), `missing glyph for digit "${d}"`);
  }
});

test('measureVectorText scales linearly with size', () => {
  const small = measureVectorText('HELLO', 10);
  const big = measureVectorText('HELLO', 20);
  assert.ok(Math.abs(big - small * 2) < 0.01);
});

