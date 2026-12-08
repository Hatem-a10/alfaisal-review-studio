import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('a lone last tile in a More tools section spans the full row', () => {
  const css = readFileSync(new URL('../public/redesign.css', import.meta.url), 'utf8');
  assert.match(css, /\.mobile-tools-grid>button:last-child:nth-child\(odd\)\{grid-column:1\/-1\}/);
});
