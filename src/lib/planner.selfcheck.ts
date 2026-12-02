// Run: npx tsx src/lib/planner.selfcheck.ts
// Fixture gates have made-up names. The planner takes the gates list as an argument.
import assert from 'node:assert/strict';
import { Gate, gateUnlocked } from './gates';
import { effectiveTarget, nextGate, planGates, targetsOverCap } from './planner';

const G1: Gate = { name: 'Gate A', mode: 'any', need: [['Three-Point', 78]] };
const G2: Gate = { name: 'Gate B', mode: 'any', need: [['Three-Point', 89]] };
const G3: Gate = { name: 'Gate C', mode: 'any', need: [['Three-Point', 85], ['Mid-Range', 85]] };
const G4: Gate = { name: 'Gate D', mode: 'all', need: [['Ball Handle', 85], ['Speed With Ball', 80]] };
const G5: Gate = { name: 'Gate E', mode: 'any', need: [['Ball Handle', 70]] };
const GATES = [G1, G2, G3, G4, G5];

const by = (s: ReturnType<typeof planGates>, name: string) => s.find((x) => x.gate.name === name)!;

// no gates: nothing to plan, no next gate
assert.deepEqual(planGates({ 'Three-Point': 90 }, {}, {}, []), []);
assert.equal(nextGate([]), null);

// empty build: nothing met, closest gate is the cheapest threshold (Ball Handle 70 beats 78)
let s = planGates({}, {}, {}, GATES);
assert.equal(s.length, GATES.length);
assert.ok(s.every((x) => !x.metNow && !x.metAtTarget));
assert.equal(nextGate(s)!.gate.name, 'Gate E');
assert.equal(nextGate(s)!.pointsToGo, 70);

// list order breaks ties
s = planGates({}, {}, {}, [G5, { name: 'Gate F', mode: 'any', need: [['Steal', 70]] }]);
assert.equal(nextGate(s)!.gate.name, 'Gate E');

// "any" gate takes the cheapest route; Mid-Range 83 is 2 points from Gate C even with Three-Point 60
s = planGates({ 'Three-Point': 60, 'Mid-Range': 83 }, {}, {}, GATES);
assert.equal(by(s, 'Gate C').pointsToGo, 2);
assert.equal(by(s, 'Gate A').pointsToGo, 18);

// "all" gate sums the gaps and needs both
s = planGates({ 'Ball Handle': 80, 'Speed With Ball': 75 }, {}, {}, GATES);
assert.equal(by(s, 'Gate D').pointsToGo, 10);
assert.equal(by(s, 'Gate D').metNow, false);

// caps: a gate above every cap is unreachable and never becomes the next gate
s = planGates({ 'Three-Point': 60 }, {}, { 'Three-Point': 80 }, GATES);
assert.equal(by(s, 'Gate A').reachable, true);
assert.equal(by(s, 'Gate B').reachable, false);
assert.equal(by(s, 'Gate B').pointsToGo, null);
// "all" gate with one requirement above cap is unreachable
s = planGates({ 'Ball Handle': 80, 'Speed With Ball': 70 }, {}, { 'Speed With Ball': 75 }, GATES);
assert.equal(by(s, 'Gate D').reachable, false);
// "any" gate with one route above cap keeps the other route
s = planGates({ 'Three-Point': 80, 'Mid-Range': 80 }, {}, { 'Three-Point': 80 }, GATES);
assert.equal(by(s, 'Gate C').reachable, true);
assert.equal(by(s, 'Gate C').pointsToGo, 5);

// target marks what a plan would unlock; unset target means stay put
s = planGates({ 'Three-Point': 70 }, { 'Three-Point': 89 }, {}, GATES);
assert.ok(by(s, 'Gate B').metAtTarget);
assert.ok(!by(s, 'Gate B').metNow);
assert.ok(!by(s, 'Gate E').metAtTarget);
assert.deepEqual(effectiveTarget({ a: 1, b: 2 }, { b: 5 }), { a: 1, b: 5 });

// metNow matches gateUnlocked for every gate
const cur = { 'Three-Point': 86, 'Ball Handle': 70 };
s = planGates(cur, {}, {}, GATES);
for (const x of s) assert.equal(x.metNow, gateUnlocked(cur, x.gate));
// met gates are never "next"
assert.ok(nextGate(s)!.metNow === false);

// everything met or capped out: no next gate
s = planGates({ 'Three-Point': 99, 'Mid-Range': 99, 'Ball Handle': 99, 'Speed With Ball': 99 }, {}, {}, GATES);
assert.equal(nextGate(s), null);

assert.deepEqual(targetsOverCap({ 'Three-Point': 95, Speed: 80 }, { 'Three-Point': 92, Speed: 93 }), ['Three-Point']);

console.log('planner selfcheck passed');
