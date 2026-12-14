import { FAMILIES, LINES } from "@/data/lines";
import { STATIONS, STATIONS_BY_LINE, EXTRA_EDGES } from "@/data/stations";
import { INTERCHANGES } from "@/data/interchanges";
import type { Family, FamilyId, Interchange, Line, Station } from "./types";

export const stationById = new Map<string, Station>(STATIONS.map((s) => [s.id, s]));
export const lineById = new Map<string, Line>(LINES.map((l) => [l.id, l]));
export const familyById = new Map<FamilyId, Family>(FAMILIES.map((f) => [f.id, f]));

export const familyOf = (stationId: string): FamilyId => {
  const st = stationById.get(stationId);
  if (!st) throw new Error(`Unknown station ${stationId}`);
  return lineById.get(st.lineId)!.family;
};

export const linesOfFamily = (family: FamilyId): Line[] => LINES.filter((l) => l.family === family);

const hubByStation = new Map<string, Interchange>();
for (const hub of INTERCHANGES) for (const id of hub.stationIds) hubByStation.set(id, hub);
export const hubOf = (stationId: string): Interchange | undefined => hubByStation.get(stationId);

/** Neighbours on the same line (weight 1 each). */
const lineAdj = new Map<string, string[]>();
const link = (a: string, b: string) => {
  (lineAdj.get(a) ?? lineAdj.set(a, []).get(a)!).push(b);
  (lineAdj.get(b) ?? lineAdj.set(b, []).get(b)!).push(a);
};
for (const stations of Object.values(STATIONS_BY_LINE)) {
  for (let i = 0; i + 1 < stations.length; i++) link(stations[i].id, stations[i + 1].id);
}
for (const [a, b] of EXTRA_EDGES) link(a, b);

export interface PathResult {
  /** every station id walked, including both ends (hub twins appear once each side) */
  stations: string[];
  /** the paid hops, as [from, to] pairs (free hub changes are excluded) */
  edges: [string, string][];
  /** stations travelled; free same-family hub changes (Siam, Bang Sue red↔red) cost 0 */
  hops: number;
}

/**
 * Shortest path inside one family. Same-family hub twins are joined by a 0-cost edge,
 * so BTS Sukhumvit↔Silom via Siam is one continuous trip.
 */
export function findPath(from: string, to: string): PathResult | null {
  if (!stationById.has(from) || !stationById.has(to)) return null;
  const family = familyOf(from);
  if (familyOf(to) !== family) return null;
  if (from === to) return { stations: [from], edges: [], hops: 0 };

  const dist = new Map<string, number>([[from, 0]]);
  const prev = new Map<string, string>();
  const deque: string[] = [from];
  const neighbours = (id: string): [string, number][] => {
    const out: [string, number][] = (lineAdj.get(id) ?? []).map((n) => [n, 1]);
    const hub = hubOf(id);
    if (hub) for (const twin of hub.stationIds) if (twin !== id && familyOf(twin) === family) out.push([twin, 0]);
    return out;
  };
  // 0-1 BFS
  while (deque.length) {
    const cur = deque.shift()!;
    const d = dist.get(cur)!;
    for (const [next, w] of neighbours(cur)) {
      const nd = d + w;
      if (nd < (dist.get(next) ?? Infinity)) {
        dist.set(next, nd);
        prev.set(next, cur);
        if (w === 0) deque.unshift(next);
        else deque.push(next);
      }
    }
  }
  if (!dist.has(to)) return null;
  const stations: string[] = [to];
  while (stations[0] !== from) stations.unshift(prev.get(stations[0])!);
  const edges: [string, string][] = [];
  for (let i = 0; i + 1 < stations.length; i++) {
    const a = stations[i];
    const b = stations[i + 1];
    const free = !!hubOf(a) && hubOf(a) === hubOf(b) && !(lineAdj.get(a) ?? []).includes(b);
    if (!free) edges.push([a, b]);
  }
  return { stations, edges, hops: dist.get(to)! };
}

export interface Connection {
  stationId: string;
  family: FamilyId;
  hub: Interchange;
}

/** Stations on *other* families that can be reached by changing at this station's hub. */
export function connectionsFrom(stationId: string): Connection[] {
  const hub = hubOf(stationId);
  if (!hub) return [];
  const own = familyOf(stationId);
  const seen = new Set<FamilyId>();
  const out: Connection[] = [];
  for (const id of hub.stationIds) {
    const family = familyOf(id);
    if (family === own || seen.has(family)) continue; // Bang Sue lists Dark and Light Red once
    seen.add(family);
    out.push({ stationId: id, family, hub });
  }
  return out;
}
