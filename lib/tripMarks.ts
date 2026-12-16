import { findPath } from "./route";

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
