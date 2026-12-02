// Run: npx tsx src/lib/theme.selfcheck.ts
import assert from 'node:assert/strict';
import { T, contrast, tickGeometry } from '../constants/theme';

// measured tracker tokens must not drift
assert.equal(T.bg, '#0c0f14');
assert.equal(T.s1, '#181a21');
assert.equal(T.s2, '#232630');
assert.equal(T.s3, '#333640');

// accessibility: WCAG AA (4.5:1) for every text color on every surface it is drawn on
const surfaces = [T.bg, T.s1, T.s2];
for (const fg of [T.text, T.text2, T.text3, T.accent, T.ok, T.bad]) {
  for (const bg of surfaces) assert.ok(contrast(fg, bg) >= 4.5, `${fg} on ${bg} = ${contrast(fg, bg).toFixed(2)}`);
}
assert.ok(contrast(T.accentText, T.accent) >= 4.5, 'text on accent button');
// text on the s3 chip surface is only text/text2
for (const fg of [T.text, T.text2]) assert.ok(contrast(fg, T.s3) >= 4.5, `${fg} on s3`);

// input outlines need 3:1 against the surfaces they sit on
for (const bg of [T.s1, T.s2]) assert.ok(contrast(T.edge, bg) >= 3, `edge on ${bg}`);

// the hero surface and the tinted next-gate row (amber wash over s1) carry text too
const blend = (fg: string, a: number, bg: string) => {
  const c = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [f, b] = [c(fg), c(bg)];
  return '#' + f.map((v, i) => Math.round(v * a + b[i] * (1 - a)).toString(16).padStart(2, '0')).join('');
};
const wash = blend(T.accent, 0.1, T.s1);
for (const bg of [T.hero, wash]) {
  for (const fg of [T.text, T.text2, T.accent, T.ok, T.bad]) assert.ok(contrast(fg, bg) >= 4.5, `${fg} on ${bg} = ${contrast(fg, bg).toFixed(2)}`);
}
assert.ok(contrast(T.edge, T.hero) >= 3, 'ring and outline on hero');

// the gate ring: ticks never touch or overflow at any count from 1 to the 40-gate maximum, at every size we draw it
for (const size of [76, 88, 120]) {
  for (let n = 1; n <= 40; n++) {
    const g = tickGeometry(size, n);
    assert.ok(g.w >= 2, `tick width ${size}/${n}`);
    assert.ok(g.innerGap >= 1, `ticks touch at size ${size}, ${n} gates (gap ${g.innerGap.toFixed(2)})`);
    assert.ok(g.radius + g.len / 2 <= size / 2 + 0.5, `ticks overflow at size ${size}, ${n} gates`);
  }
}

console.log('theme selfcheck passed: measured tokens intact, AA contrast on all text pairs');
