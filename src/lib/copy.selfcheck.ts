// Run: npx tsx src/lib/copy.selfcheck.ts
// Audits everything we ship or submit: no em or en dashes, no preloaded gate anywhere, subtitle length,
// the required disclaimer, app identity, no network code, and an exact dependency allowlist.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { ACCURACY_NOTE, APP_NAME, COST_NOTE, DISCLAIMER, HOW_IT_WORKS, PRIVACY_STATEMENT, SUBTITLE, TITLES } from '../constants/copy';
import { ATTR_ES, GROUP_ES, STRINGS } from '../constants/i18n';
import { ATTRIBUTE_GROUPS } from './attributes';

const root = join(__dirname, '..', '..');

function scanText(label: string, text: string) {
  assert.ok(!/[\u2014\u2013]/.test(text), `${label}: em or en dash found`);
}

// 1. in-app copy
const copy = [APP_NAME, SUBTITLE, ...Object.values(TITLES), DISCLAIMER, PRIVACY_STATEMENT, ACCURACY_NOTE, COST_NOTE, ...HOW_IT_WORKS];
copy.forEach((c, i) => scanText(`copy[${i}]`, c));
assert.equal(APP_NAME, 'Hoop Build Lab');
assert.ok(SUBTITLE.length <= 30, `subtitle is ${SUBTITLE.length} chars`);
assert.equal(DISCLAIMER, 'Unofficial fan tool, not affiliated with or endorsed by any game publisher or league.');
assert.ok(PRIVACY_STATEMENT.startsWith('This app collects nothing'));

// 1b. English and Spanish tables: same keys, nothing empty, no dashes in Spanish, same {placeholders} per key
const enKeys = Object.keys(STRINGS.en).sort();
assert.deepEqual(Object.keys(STRINGS.es).sort(), enKeys, 'en and es must have exactly the same keys');
const tokens = (v: string) => (v.match(/\{\w+\}/g) ?? []).sort().join(',');
for (const k of enKeys) {
  const e = (STRINGS.en as Record<string, string>)[k];
  const x = (STRINGS.es as Record<string, string>)[k];
  assert.ok(e.trim() !== '' && x.trim() !== '', `i18n ${k}: empty value`);
  scanText(`i18n.en.${k}`, e);
  scanText(`i18n.es.${k}`, x);
  assert.equal(tokens(e), tokens(x), `i18n ${k}: placeholders differ between en and es`);
}
for (const g of ATTRIBUTE_GROUPS) {
  assert.ok(GROUP_ES[g.group], `no Spanish for group ${g.group}`);
  g.names.forEach((n) => assert.ok(ATTR_ES[n], `no Spanish for attribute ${n}`));
}
Object.values({ ...ATTR_ES, ...GROUP_ES }).forEach((v) => scanText('attr/group es', v));

// 2. every text file in the project (not installed packages, the machine-written lockfile or build output)
const SKIP = new Set(['node_modules', '.expo', 'dist', 'ios', 'android', 'web', 'package-lock.json', '.git']);
const TEXT = /\.(ts|tsx|js|json|md|py|txt|html)$/;
let scanned = 0;
(function walk(dir: string) {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (TEXT.test(name)) {
      scanText(p.slice(root.length + 1), readFileSync(p, 'utf8'));
      scanned++;
    }
  }
})(root);
assert.ok(scanned > 10, `only scanned ${scanned} files`);

// 3. app.json: identity, no permissions
const app = JSON.parse(readFileSync(join(root, 'app.json'), 'utf8')).expo;
assert.equal(app.name, APP_NAME);
assert.equal(app.ios.bundleIdentifier, 'com.thestaleysocial.hoopbuildlab');
assert.equal(app.android.package, 'com.thestaleysocial.hoopbuildlab');
assert.deepEqual(app.android.permissions ?? [], []);
assert.equal(app.ios.infoPlist?.NSCameraUsageDescription, undefined);
assert.equal(Object.keys(app.ios.infoPlist ?? {}).filter((k) => k.endsWith('UsageDescription')).length, 0, 'no usage descriptions: we ask for no permission');

// 4. offline only: exact dependency allowlist (nothing that phones home) and no network code in src
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const ALLOWED = [
  '@expo/vector-icons', '@react-native-async-storage/async-storage', 'expo', 'expo-constants', 'expo-font', 'expo-linking', 'expo-router',
  'expo-splash-screen', 'expo-status-bar', 'expo-system-ui', 'react', 'react-dom', 'react-native', 'react-native-gesture-handler',
  'react-native-reanimated', 'react-native-safe-area-context', 'react-native-screens', 'react-native-worklets',
];
assert.deepEqual(Object.keys(pkg.dependencies).sort(), [...ALLOWED].sort(), 'dependency set changed: re-audit for network or tracking before allowing');
const NET = /\bfetch\s*\(|XMLHttpRequest|WebSocket|https?:\/\/|navigator\.sendBeacon|from ['"][^'"]*(expo-updates|expo-notifications|analytics|sentry|firebase|amplitude|segment|admob|ads)/i;
(function walk(dir: string) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(ts|tsx)$/.test(name) && !/selfcheck/.test(name)) {
      assert.ok(!NET.test(readFileSync(p, 'utf8')), `${p}: network or analytics reference`);
    }
  }
})(join(root, 'src'));

// 5. nothing preloaded: gates are user data. gates.ts exports no non-empty table, and no source or store text carries
// a gate name or the old cost key. This file is skipped because it holds the list.
const gatesMod = require('./gates') as Record<string, unknown>;
for (const [k, v] of Object.entries(gatesMod)) {
  assert.ok(!(Array.isArray(v) && v.length > 0), `gates.ts exports a non-empty array: ${k}`);
  assert.ok(!(v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length > 0), `gates.ts exports a non-empty table: ${k}`);
}
assert.ok(!('GATES' in gatesMod), 'gates.ts must not export GATES');
const PRELOADED = ['Quick Release', 'Clean Look', 'Smooth Arc', 'Quick Burst', 'Handle Surge', 'Crossover Master', 'Calibrated', 'vc_cost', 'VC_COST'];
// the public export ships without store/, so the two store files are scanned only where they exist
const scanFiles: string[] = [join(root, 'store', 'listing.md'), join(root, 'store', 'description.ios.txt')].filter((f) => existsSync(f));
(function walk(dir: string) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (name !== 'copy.selfcheck.ts') scanFiles.push(p);
  }
})(join(root, 'src'));
for (const f of scanFiles) {
  const text = readFileSync(f, 'utf8');
  for (const bad of PRELOADED) assert.ok(!text.includes(bad), `${f.slice(root.length + 1)}: preloaded gate text "${bad}"`);
}

console.log(`copy selfcheck passed: ${enKeys.length} en and es keys match, ${copy.length} strings and ${scanned} files clean, no permissions, dependency allowlist exact, no network code`);
