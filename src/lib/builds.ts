// Local-only persistence model: the working draft, the saved builds and the user's own gates. Pure functions plus a tiny
// key-value interface, so the same code runs on-device (AsyncStorage) and in the selfcheck (in memory).
// Nothing here touches the network.
import { ALL_ATTRIBUTES, MAX_ATTR } from './attributes';
import type { Gate } from './gates';
import type { Values } from './planner';

export interface Draft {
  current: Values;
  cap: Values;
  target: Values;
  /** attribute names, highest priority first */
  priority: string[];
}

export interface SavedBuild extends Draft {
  id: string;
  name: string;
  /** ISO timestamp */
  savedAt: string;
}

export const DRAFT_KEY = 'hbl.draft.v1';
export const BUILDS_KEY = 'hbl.builds.v1';
export const GATES_KEY = 'hbl.gates.v1';
export const MAX_BUILDS = 50;
export const MAX_GATES = 40;
export const MAX_REQS = 3;
export const MAX_NAME = 40;

export interface KV {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}

export const emptyDraft = (): Draft => ({ current: {}, cap: {}, target: {}, priority: [] });

/** Text field to value. Blank or not a number means "not set" (undefined). Clamped to 0..99 and rounded. */
export function parseAttr(text: string): number | undefined {
  const t = text.trim();
  if (t === '' || !/^\d{1,3}$/.test(t)) return undefined;
  return Math.min(MAX_ATTR, parseInt(t, 10));
}

function cleanValues(raw: unknown): Values {
  const out: Values = {};
  if (raw && typeof raw === 'object') {
    for (const name of ALL_ATTRIBUTES) {
      const v = (raw as Record<string, unknown>)[name];
      if (typeof v === 'number' && Number.isFinite(v)) out[name] = Math.min(MAX_ATTR, Math.max(0, Math.round(v)));
    }
  }
  return out;
}

function cleanPriority(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const n of raw) {
    if (typeof n === 'string' && ALL_ATTRIBUTES.includes(n) && !seen.has(n)) {
      seen.add(n);
      out.push(n);
    }
  }
  return out;
}

/** Defensive: whatever is in storage (older version, hand edit, corruption) becomes a valid Draft. */
export function sanitizeDraft(raw: unknown): Draft {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return { current: cleanValues(r.current), cap: cleanValues(r.cap), target: cleanValues(r.target), priority: cleanPriority(r.priority) };
}

export function parseDraft(json: string | null): Draft {
  if (!json) return emptyDraft();
  try {
    return sanitizeDraft(JSON.parse(json));
  } catch {
    return emptyDraft();
  }
}

export function parseBuilds(json: string | null): SavedBuild[] {
  if (!json) return [];
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return [];
  }
  if (!Array.isArray(raw)) return [];
  const out: SavedBuild[] = [];
  const ids = new Set<string>();
  for (const b of raw) {
    if (!b || typeof b !== 'object') continue;
    const o = b as Record<string, unknown>;
    if (typeof o.id !== 'string' || !o.id || ids.has(o.id)) continue;
    ids.add(o.id);
    out.push({
      ...sanitizeDraft(o),
      id: o.id,
      name: typeof o.name === 'string' && o.name.trim() ? o.name.trim().slice(0, MAX_NAME) : 'Untitled build',
      savedAt: typeof o.savedAt === 'string' ? o.savedAt : '',
    });
  }
  return out.slice(0, MAX_BUILDS);
}

export function newBuildId(now: number, rand: () => number = Math.random): string {
  return `b${now.toString(36)}${Math.floor(rand() * 36 ** 4).toString(36).padStart(4, '0')}`;
}

/** Newest first. Past MAX_BUILDS the oldest falls off. A blank name becomes "Untitled build". */
export function addBuild(list: SavedBuild[], draft: Draft, name: string, now: number, rand?: () => number): SavedBuild[] {
  const b: SavedBuild = {
    ...sanitizeDraft(draft),
    id: newBuildId(now, rand),
    name: name.trim().slice(0, MAX_NAME) || 'Untitled build',
    savedAt: new Date(now).toISOString(),
  };
  return [b, ...list].slice(0, MAX_BUILDS);
}

export const removeBuild = (list: SavedBuild[], id: string): SavedBuild[] => list.filter((b) => b.id !== id);

export const draftOf = (b: SavedBuild): Draft => sanitizeDraft(b);

export async function loadDraft(kv: KV): Promise<Draft> {
  try {
    return parseDraft(await kv.getItem(DRAFT_KEY));
  } catch {
    return emptyDraft();
  }
}
export async function loadBuilds(kv: KV): Promise<SavedBuild[]> {
  try {
    return parseBuilds(await kv.getItem(BUILDS_KEY));
  } catch {
    return [];
  }
}
export const saveDraft = (kv: KV, d: Draft) => kv.setItem(DRAFT_KEY, JSON.stringify(d)).catch(() => {});
export const saveBuilds = (kv: KV, l: SavedBuild[]) => kv.setItem(BUILDS_KEY, JSON.stringify(l)).catch(() => {});

/** One raw value to a valid Gate, or null. Name trimmed 1 to 40 chars, mode any or all, 1 to 3 distinct known attributes,
 *  each threshold a whole number 1 to 99. A gate with a bad part is dropped whole, never half-kept. */
export function cleanGate(raw: unknown): Gate | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  if (typeof o.name !== 'string') return null;
  const name = o.name.trim();
  if (name.length < 1 || name.length > MAX_NAME) return null;
  if (o.mode !== 'any' && o.mode !== 'all') return null;
  if (!Array.isArray(o.need) || o.need.length < 1 || o.need.length > MAX_REQS) return null;
  const seen = new Set<string>();
  const need: [string, number][] = [];
  for (const r of o.need) {
    if (!Array.isArray(r) || r.length !== 2) return null;
    const [attr, v] = r;
    if (typeof attr !== 'string' || !ALL_ATTRIBUTES.includes(attr) || seen.has(attr)) return null;
    if (typeof v !== 'number' || !Number.isInteger(v) || v < 1 || v > MAX_ATTR) return null;
    seen.add(attr);
    need.push([attr, v]);
  }
  return { name, mode: o.mode, need };
}

const sameName = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** Keeps only valid gates, first one wins on a repeated name (case-insensitive), at most MAX_GATES. */
export function sanitizeGates(raw: unknown): Gate[] {
  if (!Array.isArray(raw)) return [];
  const out: Gate[] = [];
  for (const r of raw) {
    const g = cleanGate(r);
    if (g && !out.some((x) => sameName(x.name, g.name))) out.push(g);
    if (out.length >= MAX_GATES) break;
  }
  return out;
}

export function parseGates(json: string | null): Gate[] {
  if (!json) return [];
  try {
    return sanitizeGates(JSON.parse(json));
  } catch {
    return [];
  }
}

/** Appends the gate (trimmed). Returns the same list when the gate is invalid, the name is taken or the list is full. */
export function addGate(list: Gate[], gate: Gate): Gate[] {
  const g = cleanGate(gate);
  if (!g || list.length >= MAX_GATES || list.some((x) => sameName(x.name, g.name))) return list;
  return [...list, g];
}

export interface ReqRow {
  attr: string | null;
  value: number | undefined;
}

export type GateErr = 'nameBlank' | 'nameLong' | 'nameTaken' | 'full' | 'noReq' | 'reqIncomplete' | 'attrRepeat' | 'valueRange' | 'invalid';

/** Add-a-gate form to a Gate, or an error code (the sentence for it lives in i18n, in both languages). Blank rows are ignored.
 *  Pure so the screen stays thin and the selfcheck can pin every code. */
export function buildGate(list: Gate[], name: string, rows: ReqRow[], mode: Gate['mode']): { gate: Gate } | { error: GateErr } {
  const n = name.trim();
  if (n === '') return { error: 'nameBlank' };
  if (n.length > MAX_NAME) return { error: 'nameLong' };
  if (list.some((g) => sameName(g.name, n))) return { error: 'nameTaken' };
  if (list.length >= MAX_GATES) return { error: 'full' };
  const used = rows.filter((r) => r.attr !== null || r.value !== undefined);
  if (used.length === 0) return { error: 'noReq' };
  if (used.some((r) => r.attr === null || r.value === undefined)) return { error: 'reqIncomplete' };
  if (new Set(used.map((r) => r.attr)).size !== used.length) return { error: 'attrRepeat' };
  if (used.some((r) => (r.value as number) < 1 || (r.value as number) > MAX_ATTR)) return { error: 'valueRange' };
  const g = cleanGate({ name: n, mode: used.length > 1 ? mode : 'any', need: used.map((r) => [r.attr, r.value]) });
  return g ? { gate: g } : { error: 'invalid' };
}

export const removeGate = (list: Gate[], name: string): Gate[] => list.filter((g) => g.name !== name);

export async function loadGates(kv: KV): Promise<Gate[]> {
  try {
    return parseGates(await kv.getItem(GATES_KEY));
  } catch {
    return [];
  }
}
export const saveGates = (kv: KV, l: Gate[]) => kv.setItem(GATES_KEY, JSON.stringify(l)).catch(() => {});

/** Move one entry of an ordered list up (-1) or down (+1). Out of range returns the list unchanged. */
export function moveItem(list: string[], index: number, dir: -1 | 1): string[] {
  const j = index + dir;
  if (index < 0 || index >= list.length || j < 0 || j >= list.length) return list;
  const out = list.slice();
  [out[index], out[j]] = [out[j], out[index]];
  return out;
}

/** Draft to the engine's state shape. Only attributes with BOTH current and cap set take part in next-buy. */
export function draftToState(d: Draft, groups: { group: string; names: string[] }[]) {
  const attrs: Record<string, [string, number, number][]> = {};
  for (const g of groups) {
    const rows: [string, number, number][] = [];
    for (const n of g.names) {
      const cur = d.current[n];
      const cap = d.cap[n];
      if (cur !== undefined && cap !== undefined) rows.push([n, cur, cap]);
    }
    attrs[g.group] = rows;
  }
  return { attrs, priority: d.priority };
}
