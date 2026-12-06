import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {GRADIENTS} from '../public/accent-gradients.mjs';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('every accent gradient has its own hero motif and Ocean keeps the original waves', () => {
  const css = read('public/hero-patterns.css');
  const images = new Map(GRADIENTS.map(g => {
    const m = css.match(new RegExp(`html\\[data-palette=${g.id}\\]\\{--pal-img:(url\\("data:image/svg\\+xml,[^"]+"\\))`));
    assert.ok(m, `motif for ${g.id}`);
    assert.doesNotMatch(m[1], /[<>#]/, `${g.id} motif is URL-encoded`);
    return [g.id, m[1]];
  }));
  assert.equal(new Set(images.values()).size, GRADIENTS.length);
  const waves = read('public/redesign.css').match(/\.assessment-theme-1,\.stain-1\)\{--st-img:(url\("[^"]+"\))/)[1];
  assert.equal(images.get('ocean'), waves);
});

test('motifs respect reduced motion, stay behind the text and load after redesign.css', () => {
  const css = read('public/hero-patterns.css');
  assert.match(css, /@media \(prefers-reduced-motion:reduce\)\{[^}]*::before\{animation:none\}/);
  assert.match(css, /::before\{[^}]*z-index:-1;pointer-events:none/);
  assert.match(css, /mask-image:linear-gradient\(100deg,transparent 24%/);
  const html = read('public/index.html');
  assert.ok(html.indexOf('hero-patterns.css') > html.indexOf('redesign.css'));
  assert.match(read('public/phase1-runtime.mjs'), /root\.dataset\.palette=palette\.id/);
});

test('hero-patterns.css is up to date with its generator', () => {
  const before = read('public/hero-patterns.css');
  execFileSync(process.execPath, [new URL('../scripts/build-hero-patterns.mjs', import.meta.url).pathname]);
  assert.equal(read('public/hero-patterns.css'), before);
});
