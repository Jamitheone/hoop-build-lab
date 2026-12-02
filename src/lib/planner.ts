// Build Planner logic. Pure, no I/O. The gates come in as an argument (they are user data).
// It only reads gates.ts. It never prices anything: cost per point stays unknown.
import { Gate, Attrs, gateUnlocked } from './gates';

export type Values = Record<string, number>;

export interface Need {
  stat: string;
  need: number;
  have: number;
  /** points still missing at the current value (0 when met) */
  gap: number;
  /** a cap is set for this stat and the requirement is higher than it */
  aboveCap: boolean;
}

export interface GateStatus {
  gate: Gate;
  needs: Need[];
  metNow: boolean;
  metAtTarget: boolean;
  /** false when no route to this gate fits under the entered caps */
  reachable: boolean;
  /** fewest points to reach the gate from current values, null when unreachable */
  pointsToGo: number | null;
}

/** Target values override current values where set; unset targets mean "stay where I am". */
export function effectiveTarget(current: Values, target: Values): Attrs {
  return { ...current, ...target };
}

export function planGates(current: Values, target: Values, caps: Values, gates: Gate[]): GateStatus[] {
  const tgt = effectiveTarget(current, target);
  return gates.map((gate) => {
    const needs: Need[] = gate.need.map(([stat, need]) => {
      const have = current[stat] ?? 0;
      return { stat, need, have, gap: Math.max(0, need - have), aboveCap: caps[stat] !== undefined && need > caps[stat] };
    });
    const metNow = gateUnlocked(current, gate);
    const open = needs.filter((n) => !n.aboveCap);
    let reachable: boolean;
    let pointsToGo: number | null;
    if (metNow) {
      reachable = true;
      pointsToGo = 0;
    } else if (gate.mode === 'all') {
      reachable = open.length === needs.length;
      pointsToGo = reachable ? needs.reduce((s, n) => s + n.gap, 0) : null;
    } else {
      reachable = open.length > 0;
      pointsToGo = reachable ? Math.min(...open.map((n) => n.gap)) : null;
    }
    return { gate, needs, metNow, metAtTarget: gateUnlocked(tgt, gate), reachable, pointsToGo };
  });
}

/** The closest gate not yet met that fits under the caps. Ties go to list order. Null when none. */
export function nextGate(statuses: GateStatus[]): GateStatus | null {
  let best: GateStatus | null = null;
  for (const s of statuses) {
    if (s.metNow || !s.reachable || s.pointsToGo === null) continue;
    if (best === null || s.pointsToGo < (best.pointsToGo as number)) best = s;
  }
  return best;
}

/** Stats where the target is above the entered cap (the UI warns, it does not block). */
export function targetsOverCap(target: Values, caps: Values): string[] {
  return Object.keys(target).filter((k) => caps[k] !== undefined && target[k] > caps[k]);
}
