// Pure logic: which user-entered gates are unlocked at given attribute values, and what to buy next.
// A gate is a name the user picks plus one to three attribute requirements. This app ships with no gates:
// the list is user data (see builds.ts), so every function that needs gates takes them as an argument. No I/O here.

/** Cost per attribute point is UNKNOWN. No source ever shows a price. Never invent a number here. */
export const COST_PER_POINT: null = null;

export type GateMode = 'any' | 'all';

export interface Gate {
  name: string;
  /** "any" = OR across requirements, "all" = AND */
  mode: GateMode;
  need: [string, number][];
}

export type Attrs = Record<string, number>;

/** attrs: {stat_name: current_value}. A missing stat reads as 0. */
export function gateUnlocked(attrs: Attrs, gate: Gate): boolean {
  const hits = gate.need.map(([stat, need]) => (attrs[stat] ?? 0) >= need);
  return gate.mode === 'all' ? hits.every(Boolean) : hits.some(Boolean);
}

/** Names of every gate satisfied by the given attrs, in list order. */
export function unlockedGates(attrs: Attrs, gates: Gate[]): string[] {
  return gates.filter((g) => gateUnlocked(attrs, g)).map((g) => g.name);
}

export interface State {
  attrs: Record<string, [string, number, number][]>;
  priority?: string[];
}

/** state.attrs groups of [name, current, cap]. Returns {name: [current, cap]}; a later duplicate wins. */
export function pairsFromState(state: State): Record<string, [number, number]> {
  const out: Record<string, [number, number]> = {};
  for (const grp of Object.values(state.attrs)) {
    for (const p of grp) out[p[0]] = [p[1], p[2]];
  }
  return out;
}

export interface NextBuy {
  pick: string | null;
  in_priority_order: { attr: string; now: number; cap: number }[];
  /** Always null. UNKNOWN is a real answer; the UI must show "unknown". */
  cost_per_point: null;
}

/** Next attribute to buy: first entry in state.priority that still has room under its cap. */
export function nextBuy(state: State): NextBuy {
  const pairs = pairsFromState(state);
  const room: { attr: string; now: number; cap: number }[] = [];
  for (const n of state.priority ?? []) {
    const p = Object.prototype.hasOwnProperty.call(pairs, n) ? pairs[n] : undefined;
    if (p && p[0] < p[1]) room.push({ attr: n, now: p[0], cap: p[1] });
  }
  return {
    pick: room.length ? room[0].attr : null,
    in_priority_order: room,
    cost_per_point: COST_PER_POINT,
  };
}
