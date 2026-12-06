import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const css = readFileSync(new URL('../public/redesign.css', import.meta.url), 'utf8');

test('option letters are filled badges in the student accent colour', () => {
  assert.match(css, /\.answer-option :is\(\.option-letter,\.booklet-option-letter\)\{[^}]*background:var\(--accent\);color:var\(--on-accent,#fff\)/);
});

test('graded options recolour the badge: key green, wrong pick red, other locked options tinted', () => {
  assert.match(css, /\.answer-option\.correct :is\(\.option-letter,\.booklet-option-letter\)\{background:#28a76d;color:#fff\}/);
  assert.match(css, /\.answer-option\.incorrect :is\(\.option-letter,\.booklet-option-letter\)\{background:#d94a4a;color:#fff\}/);
  assert.match(css, /\.answer-option:has\(input:disabled\):not\(\.correct,\.incorrect\) :is\(\.option-letter,\.booklet-option-letter\)\{background:var\(--rs-accent-tint\)/);
});
