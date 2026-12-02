// Dark theme. bg and the three surfaces are the measured tokens from the tracker prototype.
export const T = {
  bg: '#0c0f14',
  s1: '#181a21',
  s2: '#232630',
  s3: '#333640',
  text: '#ffffff',
  text2: '#acb3bf',
  text3: '#8f98ad',
  edge: '#707a8f', // input outlines: 3:1 or better on s1 and s2 (WCAG 1.4.11)
  accent: '#f5b942',
  accentText: '#0c0f14',
  ok: '#3ddc97',
  warn: '#f5b942',
  bad: '#ff8a82',
  radius: 8,
  accentSoft: 'rgba(245,185,66,0.28)', // planned points on a bar: graphic only, never text
  accentWash: 'rgba(245,185,66,0.10)', // tint behind the number-one row and the next gate
  hero: '#1b1c1f', // hero card surface
} as const;

/** WCAG relative luminance contrast ratio between two #rrggbb colors. */
export function contrast(a: string, b: string): number {
  const lum = (hex: string) => {
    const n = parseInt(hex.slice(1), 16);
    const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * Geometry of a ring of `n` ticks in a square of `size`. The tick width shrinks as the count grows so that neighbours
 * never touch, even at the 40-gate maximum. Pure, so the selfcheck can prove it.
 */
export function tickGeometry(size: number, n: number) {
  const len = Math.round(size * 0.15);
  const radius = size / 2 - len / 2;
  const slot = (2 * Math.PI * radius) / Math.max(n, 1);
  const w = Math.max(2, Math.min(Math.round(size * 0.06), Math.floor(slot * 0.5)));
  // gap between neighbouring ticks measured on the inner end, where they sit closest
  const innerGap = n > 1 ? 2 * (radius - len / 2) * Math.sin(Math.PI / n) - w : Infinity;
  return { len, radius, w, innerGap };
}
