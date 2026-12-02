// Run: npx tsx src/lib/gates.selfcheck.ts
// Hand-written checks of the pure gate logic. Fixture gates carry made-up names on purpose: the app ships none.
import assert from 'node:assert/strict';
import * as G from './gates';
import { COST_PER_POINT, Gate, gateUnlocked, nextBuy, pairsFromState, unlockedGates } from './gates';

// the module exports no gate table at all
assert.ok(!('GATES' in G), 'gates.ts must not export a preloaded table');
assert.equal(COST_PER_POINT, null, 'cost per point stays unknown');

const A: Gate = { name: 'Gate A', mode: 'any', need: [['Three-Point', 80]] };
const B: Gate = { name: 'Gate B', mode: 'all', need: [['Ball Handle', 70], ['Speed With Ball', 60]] };
const C: Gate = { name: 'Gate C', mode: 'any', need: [['Steal', 50], ['Block', 50]] };
const fixtures = [A, B, C];

// any mode: one route is enough, the boundary value counts
assert.ok(gateUnlocked({ Steal: 50 }, C));
assert.ok(gateUnlocked({ Block: 99 }, C));
assert.ok(!gateUnlocked({ Steal: 49, Block: 49 }, C));
assert.ok(gateUnlocked({ 'Three-Point': 80 }, A));
assert.ok(!gateUnlocked({ 'Three-Point': 79 }, A));

// all mode: every requirement must hold
assert.ok(gateUnlocked({ 'Ball Handle': 70, 'Speed With Ball': 60 }, B));
assert.ok(!gateUnlocked({ 'Ball Handle': 70, 'Speed With Ball': 59 }, B));
assert.ok(!gateUnlocked({ 'Ball Handle': 69, 'Speed With Ball': 99 }, B));

// a missing stat reads as 0
assert.ok(!gateUnlocked({}, A));
assert.ok(!gateUnlocked({ 'Ball Handle': 99 }, B));

// list of gates: order is kept, empty list gives empty result
assert.deepEqual(unlockedGates({}, fixtures), []);
assert.deepEqual(unlockedGates({ Block: 60, 'Three-Point': 90 }, fixtures), ['Gate A', 'Gate C']);
assert.deepEqual(unlockedGates({ Block: 60, 'Three-Point': 90 }, [C, A]), ['Gate C', 'Gate A']);
assert.deepEqual(unlockedGates({ 'Three-Point': 99 }, []), []);

// pairs: groups flatten to name -> [current, cap], a later duplicate wins
const state: G.State = {
  attrs: { One: [['Steal', 40, 70], ['Block', 30, 60]], Two: [['Block', 35, 65]] },
  priority: ['Block', 'Steal'],
};
assert.deepEqual(pairsFromState(state), { Steal: [40, 70], Block: [35, 65] });
assert.deepEqual(pairsFromState({ attrs: {} }), {});

// next buy: first priority entry with room under its cap, priority order kept, unknown names skipped
let nb = nextBuy(state);
assert.equal(nb.pick, 'Block');
assert.deepEqual(nb.in_priority_order, [{ attr: 'Block', now: 35, cap: 65 }, { attr: 'Steal', now: 40, cap: 70 }]);
assert.equal(nb.cost_per_point, null);
nb = nextBuy({ attrs: { One: [['Steal', 70, 70], ['Block', 10, 60]] }, priority: ['Steal', 'Nope', 'Block'] });
assert.equal(nb.pick, 'Block', 'a maxed attribute and an unknown name are skipped');
assert.deepEqual(nb.in_priority_order.map((r) => r.attr), ['Block']);
nb = nextBuy({ attrs: { One: [['Steal', 70, 70]] }, priority: ['Steal'] });
assert.equal(nb.pick, null);
assert.deepEqual(nextBuy({ attrs: {} }).in_priority_order, []);
assert.equal(nextBuy({ attrs: {}, priority: ['toString'] }).pick, null, 'prototype names never match');

console.log('gates selfcheck passed');
