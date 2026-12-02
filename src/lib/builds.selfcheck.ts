// Run: npx tsx src/lib/builds.selfcheck.ts
import assert from 'node:assert/strict';
import { ATTRIBUTE_GROUPS } from './attributes';
import {
  BUILDS_KEY, DRAFT_KEY, GATES_KEY, KV, MAX_BUILDS, MAX_GATES, addBuild, addGate, buildGate, draftToState, emptyDraft, loadBuilds, loadDraft,
  loadGates, moveItem, newBuildId, parseAttr, parseBuilds, parseDraft, parseGates, removeBuild, removeGate, sanitizeDraft, sanitizeGates,
  saveBuilds, saveDraft, saveGates,
} from './builds';
import { Gate, nextBuy } from './gates';

// input parsing: blank/garbage is "not set", never invented, clamped to 99
assert.equal(parseAttr(''), undefined);
assert.equal(parseAttr('  '), undefined);
assert.equal(parseAttr('abc'), undefined);
assert.equal(parseAttr('-5'), undefined);
assert.equal(parseAttr('7.5'), undefined);
assert.equal(parseAttr('0'), 0);
assert.equal(parseAttr('63'), 63);
assert.equal(parseAttr('250'), 99);
assert.equal(parseAttr('1000'), undefined);

// sanitize: unknown attributes, NaN, strings, out of range, duplicate priority all cleaned
const dirty = sanitizeDraft({
  current: { 'Three-Point': 63.4, 'Not An Attr': 50, 'Mid-Range': 'x', Speed: 500, Steal: -3, 'Free Throw': NaN },
  cap: { 'Three-Point': 92 }, target: null,
  priority: ['Three-Point', 'Three-Point', 'Nope', 7, 'Speed'],
});
assert.deepEqual(dirty.current, { 'Three-Point': 63, Speed: 99, Steal: 0 });
assert.deepEqual(dirty.priority, ['Three-Point', 'Speed']);
assert.deepEqual(dirty.target, {});

// corrupt storage never throws
assert.deepEqual(parseDraft('{not json'), emptyDraft());
assert.deepEqual(parseDraft(null), emptyDraft());
assert.deepEqual(parseBuilds('{"a":1}'), []);
assert.deepEqual(parseBuilds('nope'), []);

// add / remove / cap on count
let list = addBuild([], { ...emptyDraft(), current: { 'Three-Point': 70 } }, '  Shooter  ', 1_000, () => 0.5);
assert.equal(list.length, 1);
assert.equal(list[0].name, 'Shooter');
assert.equal(list[0].savedAt, new Date(1_000).toISOString());
list = addBuild(list, emptyDraft(), '   ', 2_000, () => 0.1);
assert.equal(list[0].name, 'Untitled build');
assert.equal(list[1].name, 'Shooter', 'newest first');
assert.notEqual(list[0].id, list[1].id);
assert.deepEqual(removeBuild(list, list[0].id).map((b) => b.name), ['Shooter']);
for (let i = 0; i < MAX_BUILDS + 10; i++) list = addBuild(list, emptyDraft(), `b${i}`, 10_000 + i, () => i / 100);
assert.equal(list.length, MAX_BUILDS);
assert.equal(newBuildId(5, () => 0).length, 1 + (5).toString(36).length + 4);
assert.equal(addBuild([], emptyDraft(), 'x'.repeat(100), 1).at(0)!.name.length, 40);

// gates: user data, validated on the way in and out of storage
const ga: Gate = { name: 'Gate A', mode: 'any', need: [['Three-Point', 80]] };
const gb: Gate = { name: 'Gate B', mode: 'all', need: [['Steal', 50], ['Block', 60]] };
assert.deepEqual(sanitizeGates([ga, gb]), [ga, gb], 'valid gates are kept');
assert.deepEqual(sanitizeGates([{ ...ga, name: '  Gate A  ' }]), [ga], 'name is trimmed');
assert.deepEqual(sanitizeGates([ga, { ...gb, name: 'gate a' }]), [ga], 'duplicate name refused, case-insensitive');
assert.deepEqual(sanitizeGates([{ ...ga, need: [['Three-Point', 0]] }]), [], 'threshold 0 dropped');
assert.deepEqual(sanitizeGates([{ ...ga, need: [['Three-Point', 100]] }]), [], 'threshold 100 dropped');
assert.deepEqual(sanitizeGates([{ ...ga, need: [['Three-Point', 80.5]] }]), [], 'non-integer threshold dropped');
assert.deepEqual(sanitizeGates([{ ...ga, need: [['Three-Point', '80']] }]), [], 'string threshold dropped');
assert.deepEqual(sanitizeGates([{ ...ga, need: [['Not An Attr', 80]] }]), [], 'unknown attribute dropped');
assert.deepEqual(sanitizeGates([{ ...ga, need: [['Steal', 50], ['Steal', 60]] }]), [], 'attribute used twice dropped');
assert.deepEqual(sanitizeGates([{ ...ga, need: [] }]), [], 'no requirement dropped');
const four: [string, number][] = [['Steal', 50], ['Block', 50], ['Speed', 50], ['Agility', 50]];
assert.deepEqual(sanitizeGates([{ ...gb, need: four }]), [], 'more than 3 requirements: the whole gate is dropped, never trimmed');
assert.deepEqual(sanitizeGates([{ ...gb, need: four.slice(0, 3) }]).length, 1, 'exactly 3 requirements is fine');
assert.deepEqual(sanitizeGates([{ ...ga, mode: 'some' }]), [], 'bad mode dropped');
assert.deepEqual(sanitizeGates([{ ...ga, name: '' }, { ...ga, name: '   ' }, { ...ga, name: 'x'.repeat(41) }, { ...ga, name: 7 }]), [], 'bad names dropped');
assert.equal(sanitizeGates([{ ...ga, name: 'x'.repeat(40) }]).length, 1, '40 char name is fine');
assert.deepEqual(sanitizeGates([null, 5, 'x', [], ga]), [ga], 'junk entries skipped');
assert.deepEqual(sanitizeGates({ a: 1 }), []);

// corrupt storage is an empty list, never a crash
assert.deepEqual(parseGates('{not json'), []);
assert.deepEqual(parseGates(null), []);
assert.deepEqual(parseGates('{"a":1}'), []);
assert.deepEqual(parseGates(JSON.stringify([ga, gb])), [ga, gb]);

// addGate / removeGate
let gl = addGate([], ga);
assert.deepEqual(gl, [ga]);
const same = addGate(gl, { ...ga, name: ' GATE A ' });
assert.equal(same, gl, 'taken name returns the same list');
assert.equal(addGate(gl, { ...gb, need: [['Steal', 0]] }), gl, 'invalid gate returns the same list');
gl = addGate(gl, gb);
assert.deepEqual(gl.map((g) => g.name), ['Gate A', 'Gate B'], 'new gates go to the end');
assert.deepEqual(removeGate(gl, 'Gate A').map((g) => g.name), ['Gate B']);
assert.equal(removeGate(gl, 'Nope').length, 2);
let many: Gate[] = [];
for (let i = 0; i < MAX_GATES + 5; i++) many = addGate(many, { name: `G${i}`, mode: 'any', need: [['Steal', 50]] });
assert.equal(many.length, MAX_GATES, 'cap of 40 on add');
assert.equal(sanitizeGates(Array.from({ length: 60 }, (_, i) => ({ name: `G${i}`, mode: 'any', need: [['Steal', 50]] }))).length, MAX_GATES, 'cap of 40 on load');

// form to gate: one plain message per problem, blank rows ignored, one requirement forces mode any
const ok = buildGate([], ' Gate Z ', [{ attr: 'Steal', value: 50 }, { attr: null, value: undefined }], 'all');
assert.deepEqual(ok, { gate: { name: 'Gate Z', mode: 'any', need: [['Steal', 50]] } });
assert.deepEqual(buildGate([], 'Q', [{ attr: 'Steal', value: 50 }, { attr: 'Block', value: 40 }], 'all'), { gate: { name: 'Q', mode: 'all', need: [['Steal', 50], ['Block', 40]] } });
const err = (r: ReturnType<typeof buildGate>) => ('error' in r ? r.error : '');
assert.equal(err(buildGate([], 'x'.repeat(41), [{ attr: 'Steal', value: 5 }], 'any')), 'nameLong');
assert.equal(err(buildGate([], '  ', [{ attr: 'Steal', value: 50 }], 'any')), 'nameBlank');
assert.equal(err(buildGate([ga], 'gate a', [{ attr: 'Steal', value: 50 }], 'any')), 'nameTaken');
assert.equal(err(buildGate([], 'Q', [{ attr: null, value: undefined }], 'any')), 'noReq');
assert.equal(err(buildGate([], 'Q', [{ attr: 'Steal', value: undefined }], 'any')), 'reqIncomplete');
assert.equal(err(buildGate([], 'Q', [{ attr: null, value: 40 }], 'any')), 'reqIncomplete');
assert.equal(err(buildGate([], 'Q', [{ attr: 'Steal', value: 0 }], 'any')), 'valueRange');
assert.equal(err(buildGate([], 'Q', [{ attr: 'Steal', value: 5 }, { attr: 'Steal', value: 6 }], 'any')), 'attrRepeat');
assert.equal(err(buildGate(many, 'New', [{ attr: 'Steal', value: 5 }], 'any')), 'full');

// ordering
assert.deepEqual(moveItem(['a', 'b', 'c'], 1, -1), ['b', 'a', 'c']);
assert.deepEqual(moveItem(['a', 'b', 'c'], 1, 1), ['a', 'c', 'b']);
assert.deepEqual(moveItem(['a', 'b'], 0, -1), ['a', 'b']);
assert.deepEqual(moveItem(['a', 'b'], 1, 1), ['a', 'b']);
assert.deepEqual(moveItem(['a', 'b'], 5, 1), ['a', 'b']);

// round trip through an in-memory key-value store (same interface the device store satisfies)
const mem = new Map<string, string>();
const kv: KV = { getItem: async (k) => mem.get(k) ?? null, setItem: async (k, v) => void mem.set(k, v) };
(async () => {
  assert.deepEqual(await loadDraft(kv), emptyDraft());
  const d = { current: { 'Three-Point': 63 }, cap: { 'Three-Point': 92 }, target: { 'Three-Point': 85 }, priority: ['Three-Point'] };
  await saveDraft(kv, d);
  assert.deepEqual(await loadDraft(kv), d);
  assert.ok(mem.has(DRAFT_KEY));
  await saveBuilds(kv, list);
  assert.deepEqual(await loadGates(kv), []);
  await saveGates(kv, gl);
  assert.deepEqual(await loadGates(kv), gl);
  assert.ok(mem.has(GATES_KEY));
  await kv.setItem(GATES_KEY, '{oops');
  assert.deepEqual(await loadGates(kv), [], 'corrupt stored gates load as empty');
  await saveGates(kv, gl);
  assert.deepEqual(await loadBuilds(kv), list);
  assert.ok(mem.has(BUILDS_KEY));
  // a failing store degrades to empty, never throws
  const bad: KV = { getItem: async () => { throw new Error('x'); }, setItem: async () => { throw new Error('x'); } };
  assert.deepEqual(await loadDraft(bad), emptyDraft());
  assert.deepEqual(await loadBuilds(bad), []);
  assert.deepEqual(await loadGates(bad), []);
  await saveGates(bad, gl);
  await saveDraft(bad, d);

  // next-buy wiring: only attributes with both current and cap enter the engine; unknown stays unknown
  const draft = { current: { 'Three-Point': 63, 'Ball Handle': 55, Speed: 67 }, cap: { 'Three-Point': 63, 'Ball Handle': 93 }, target: {}, priority: ['Three-Point', 'Ball Handle', 'Speed'] };
  const out = nextBuy(draftToState(draft, ATTRIBUTE_GROUPS));
  assert.equal(out.pick, 'Ball Handle', 'Three-Point is at cap, Speed has no cap entered');
  assert.deepEqual(out.in_priority_order, [{ attr: 'Ball Handle', now: 55, cap: 93 }]);
  assert.equal(out.cost_per_point, null);
  console.log('builds selfcheck passed');
})();
