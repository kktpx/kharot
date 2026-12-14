import { CONCESSIONS, FARES, RED_LIGHT_FARE } from "@/data/fares";
import { POLICIES } from "@/data/policies";
import { findPath, familyOf } from "./route";
import type { FamilyId, LeafFareRule, Leg, OptionId, Passenger } from "./types";

function leafFare(rule: LeafFareRule, hops: number): number {
  if (hops <= 0) return 0;
  switch (rule.kind) {
    case "flat":
      return rule.amount;
    case "table":
      return rule.byHops[Math.min(hops, rule.byHops.length) - 1];
    case "step":
      return Math.min(rule.max, rule.first + rule.step * (hops - 1));
    case "range": {
      if (rule.maxHops <= 1) return rule.min;
      const t = Math.min(1, (hops - 1) / (rule.maxHops - 1));
      return Math.round(rule.min + (rule.max - rule.min) * t);
    }
  }
}

/** Fare for a path: zoned families split the paid hops by zone; others use the hop count. */
export function pathFare(family: FamilyId, path: { hops: number; edges: [string, string][] }): number {
  const rule = FARES[family];
  if (family === "red" && path.edges.length > 0 && path.edges.every(([a, b]) => a.startsWith("red-light.") && b.startsWith("red-light."))) {
    return leafFare(RED_LIGHT_FARE as LeafFareRule, path.hops);
  }
  if (rule.kind !== "zoned") return leafFare(rule, path.hops);
  const ext = new Set(rule.extStations);
  let extHops = 0;
  let coreHops = 0;
  for (const [a, b] of path.edges) (ext.has(a) || ext.has(b) ? extHops++ : coreHops++);
  return Math.min(rule.cap, leafFare(rule.core, coreHops) + leafFare(rule.ext, extHops));
}

/** Fare for n hops on a one-zone basis (used for entry fees). */
export function fareFor(family: FamilyId, hops: number): number {
  const rule = FARES[family];
  return leafFare(rule.kind === "zoned" ? rule.core : rule, hops);
}

/** Apply a rider concession to an adult fare. */
export function concessionFare(family: FamilyId, adult: number, passenger: Passenger): { fare: number; applied: boolean } {
  if (passenger === "adult") return { fare: adult, applied: false };
  const c = CONCESSIONS[passenger][family];
  if (!c) return { fare: adult, applied: false };
  const pay = 100 - c.percentOff;
  const x = (adult * pay) / 100;
  const fare = c.round === "up" ? Math.ceil(x) : c.round === "nearestHalfDown" ? Math.ceil(x - 0.5) : Math.floor(x + 0.5);
  return { fare, applied: true };
}

/** Entry fee a second line would charge, capped at the scheme's entry maximum. */
export const entryFee = (family: FamilyId, passenger: Passenger = "adult") =>
  Math.min(POLICIES.joint.entryMax, concessionFare(family, fareFor(family, 1), passenger).fare);

export interface Unit {
  family: FamilyId;
  from: string;
  to: string;
  hops: number;
  fare: number;
  entry: number;
  estimate: boolean;
  /** true when a student/senior concession reduced this fare */
  discounted: boolean;
  /** rider is not adult but no concession price exists for this line */
  noConcession: boolean;
  /** fare before the concession */
  adultFare: number;
}

export function priceLeg(leg: Leg, passenger: Passenger = "adult"): Unit | null {
  const path = findPath(leg.from, leg.to);
  if (!path) return null;
  const family = familyOf(leg.from);
  const adultFare = pathFare(family, path);
  const c = concessionFare(family, adultFare, passenger);
  return {
    family,
    from: leg.from,
    to: leg.to,
    hops: path.hops,
    fare: c.fare,
    entry: entryFee(family, passenger),
    estimate: FARES[family].estimate,
    discounted: c.applied,
    noConcession: passenger !== "adult" && !c.applied,
    adultFare,
  };
}

export interface OptionResult {
  id: OptionId;
  /** total for the whole day (one-way or round trip) */
  total: number;
  /** per leg: what this option charges, same order as legs */
  perLeg: { unit: Unit; covered: boolean; charged: number | null }[];
  /** journeys the leg-gap rule produced (joint option only) */
  journeys?: number;
  /** day40: Red/Purple fares before and after the cap (already × trips) */
  cap?: { sum: number; limit: number };
  /** joint45: how each journey was reduced */
  groups?: { sum: number; waived: number; fare: number; minutes: number; splitBy?: "window" | "duration" }[];
}

export interface CompareInput {
  legs: Leg[];
  /** minutes spent changing between leg i and leg i+1 */
  gaps: number[];
  passenger: Passenger;
  /** 1 = one-way, 2 = round trip (same route back) */
  trips: 1 | 2;
}

export function calcOptions({ legs, gaps, passenger, trips }: CompareInput): OptionResult[] | null {
  const units: Unit[] = [];
  for (const leg of legs) {
    const u = priceLeg(leg, passenger);
    if (!u) return null;
    units.push(u);
  }
  if (!units.length) return null;

  // 1 · Unregistered: every leg at its normal fare
  const regularOne = units.reduce((s, u) => s + u.fare, 0);
  const regular: OptionResult = {
    id: "regular",
    total: regularOne * trips,
    perLeg: units.map((unit) => ({ unit, covered: false, charged: unit.fare })),
  };

  // 2 · 40 THB/day (student 30): only Red/Purple legs are inside the cap
  const cap = passenger === "student" ? POLICIES.dayCap.student : POLICIES.dayCap.adult; // senior cap unconfirmed: adult cap
  const inCap = (u: Unit) => POLICIES.dayCap.families.includes(u.family);
  const capSum = units.filter(inCap).reduce((s, u) => s + u.fare, 0) * trips;
  const otherSum = units.filter((u) => !inCap(u)).reduce((s, u) => s + u.fare, 0) * trips;
  const day40: OptionResult = {
    id: "day40",
    total: Math.min(cap, capSum) + otherSum,
    cap: capSum > 0 ? { sum: capSum, limit: cap } : undefined,
    perLeg: units.map((unit) => ({
      unit,
      covered: inCap(unit),
      charged: inCap(unit) ? null : unit.fare,
    })),
  };

  // 3 · 17–45 joint ticket: group legs changed within the window into one journey
  // A new journey starts when the next tap-in is later than the window, or when the whole
  // journey would pass the maximum duration. Ride time is estimated from the station count.
  const ride = (u: Unit) => Math.round(u.hops * POLICIES.joint.rideMinPerHop);
  const groups: Unit[][] = [[units[0]]];
  const minutes: number[] = [ride(units[0])];
  const splitBy: ("window" | "duration" | undefined)[] = [undefined];
  for (let i = 1; i < units.length; i++) {
    const gap = gaps[i - 1] ?? POLICIES.defaultTransferMin;
    const last = groups.length - 1;
    const withNext = minutes[last] + gap + ride(units[i]);
    if (gap > POLICIES.joint.transferWindowMin) {
      groups.push([units[i]]);
      minutes.push(ride(units[i]));
      splitBy.push("window");
    } else if (withNext > POLICIES.joint.maxJourneyMin) {
      groups.push([units[i]]);
      minutes.push(ride(units[i]));
      splitBy.push("duration");
    } else {
      groups[last].push(units[i]);
      minutes[last] = withNext;
    }
  }
  const groupInfo = groups.map((g, gi) => {
    const sum = g.reduce((s, u) => s + u.fare, 0);
    const waived = g.slice(1).reduce((s, u) => s + u.entry, 0);
    return { sum, waived, fare: Math.min(POLICIES.joint.max, sum - waived, sum), minutes: minutes[gi], splitBy: splitBy[gi] };
  });
  const jointOne = groupInfo.reduce((s, g) => s + g.fare, 0);
  const joint45: OptionResult = {
    id: "joint45",
    total: jointOne * trips,
    journeys: groups.length,
    groups: groupInfo,
    perLeg: units.map((unit) => ({ unit, covered: true, charged: null })),
  };

  return [regular, day40, joint45];
}

export const cheapest = (opts: OptionResult[]): OptionId =>
  opts.reduce((a, b) => (b.total < a.total ? b : a)).id;
