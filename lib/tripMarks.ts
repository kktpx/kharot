import { LINES } from "@/data/lines";
import { connectionsFrom, familyOf, findPath } from "./route";
import type { FamilyId } from "./types";

/** A leg while it is still being picked: either end may be missing. */
export interface LegDraft {
  from?: string;
  to?: string;
}

export interface TripMarks {
  /** station id → badge tags such as "1A" (leg 1 origin) or "2B" (leg 2 destination) */
  markers: Map<string, string[]>;
  /** stations lying on a completed leg, marked for the active leg or another one */
  pathSets: Map<string, "active" | "other">;
  /** ordered station ids of each completed leg's path */
  paths: { stations: string[]; active: boolean }[];
}

/** What both maps draw for the trip: A/B badges and the highlighted route. */
export function tripMarks(legs: LegDraft[], active: number): TripMarks {
  const markers = new Map<string, string[]>();
  const pathSets = new Map<string, "active" | "other">();
  const paths: TripMarks["paths"] = [];
  legs.forEach((leg, i) => {
    if (leg.from) markers.set(leg.from, [...(markers.get(leg.from) ?? []), `${i + 1}A`]);
    if (leg.to) markers.set(leg.to, [...(markers.get(leg.to) ?? []), `${i + 1}B`]);
    if (leg.from && leg.to) {
      const p = findPath(leg.from, leg.to);
      if (!p) return;
      p.stations.forEach((s) => pathSets.set(s, i === active ? "active" : "other"));
      paths.push({ stations: p.stations, active: i === active });
    }
  });
  return { markers, pathSets, paths };
}

/**
 * Which line ids stay bright (`lit`) and which transfer lines are emphasized (`link`).
 * Selecting any station highlights its own line immediately; transfer lines are only
 * emphasized once a destination station with a transfer connection is chosen.
 */
export function lineHighlight(legs: LegDraft[]): { lit: string[]; link: string[] } {
  const fams = new Set<FamilyId>();
  for (const leg of legs) {
    if (leg.from) fams.add(familyOf(leg.from));
    if (leg.to) fams.add(familyOf(leg.to));
  }
  if (!fams.size) return { lit: [], link: [] };
  const lit = LINES.filter((l) => fams.has(l.family)).map((l) => l.id);
  const lastTo = legs[legs.length - 1]?.to;
  const near = new Set<FamilyId>();
  if (lastTo) {
    for (const c of connectionsFrom(lastTo)) {
      if (!fams.has(c.family)) near.add(c.family);
    }
  }
  const link = LINES.filter((l) => near.has(l.family)).map((l) => l.id);
  return { lit, link };
}
