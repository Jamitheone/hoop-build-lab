// Design scale: six type sizes, one system-font pairing (system sans for words, system mono for numerals), one radius rule.
import { Platform } from 'react-native';

export const TYPE = { cap: 12, sm: 14, base: 16, title: 20, head: 28, disp: 44 } as const;

/** Numerals read like a scoreboard: tabular system mono. Words stay in the system sans. */
export const MONO = Platform.select({
  ios: 'Menlo',
  android: 'monospace',
  default: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
}) as string;

/** Radius rule: cards 16, controls 12, pills and bars full. */
export const R = { card: 16, ctl: 12, full: 999 } as const;

/** Minimum touch target. */
export const HIT = 48;
