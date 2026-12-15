import { POLICIES } from "@/data/policies";
import { priceLeg } from "./fare";
import { stationById } from "./route";
import type { Lang, Leg, Passenger } from "./types";

/** Everything needed to rebuild a trip from a link or a saved favourite. */
export interface TripShare {
  legs: Leg[];
  gaps: number[];
  passenger: Passenger;
  trips: 1 | 2;
  /** travel days per month, for the monthly estimate */
  days: number;
  lang: Lang;
}

export const DEFAULT_DAYS = 22;
export const MAX_LEGS = 6;
const MAX_GAP = 120; // matches the +/- stepper in the leg list

const PASSENGERS: Passenger[] = ["adult", "student", "senior"];

/** Query string (no leading "?"). Values equal to the defaults are left out to keep links short. */
export function encodeTrip(s: Partial<TripShare> & { legs: Leg[] }): string {
  const parts: string[] = [];
  const legs = s.legs.slice(0, MAX_LEGS);
  if (legs.length) {
    parts.push(`r=${legs.map((l) => `${l.from}~${l.to}`).join(",")}`);
    const gaps = legs.slice(1).map((_, i) => s.gaps?.[i] ?? POLICIES.defaultTransferMin);
    if (gaps.some((g) => g !== POLICIES.defaultTransferMin)) parts.push(`g=${gaps.join(",")}`);
  }
  if (s.passenger && s.passenger !== "adult") parts.push(`p=${s.passenger}`);
  if (s.trips === 2) parts.push("n=2");
  if (s.days && s.days !== DEFAULT_DAYS) parts.push(`d=${s.days}`);
  if (s.lang === "en") parts.push("l=en");
  return parts.join("&");
}

/**
 * Parse a query string defensively: links come from outside, so every id, number and enum is
 * checked. Unknown stations or unreachable pairs cut the trip at that leg instead of throwing.
 */
export function decodeTrip(search: string): TripShare {
  const q = new URLSearchParams(search);

  const legs: Leg[] = [];
  for (const chunk of (q.get("r") ?? "").split(",").slice(0, MAX_LEGS)) {
    const [from, to, extra] = chunk.split("~");
    if (!from || !to || extra !== undefined) break;
    if (!stationById.has(from) || !stationById.has(to)) break;
    if (!priceLeg({ from, to })) break;
    legs.push({ from, to });
  }

  const rawGaps = (q.get("g") ?? "").split(",");
  const gaps = legs.slice(1).map((_, i) => {
    const raw = rawGaps[i];
    const n = raw !== undefined && /^\d{1,3}$/.test(raw) ? Number(raw) : NaN;
    return Number.isFinite(n) && n <= MAX_GAP ? n : POLICIES.defaultTransferMin;
  });

  const p = q.get("p") as Passenger | null;
  const d = q.get("d") ?? "";
  const days = /^\d{1,2}$/.test(d) && Number(d) >= 1 && Number(d) <= 31 ? Number(d) : DEFAULT_DAYS;

  return {
    legs,
    gaps,
    passenger: p && PASSENGERS.includes(p) ? p : "adult",
    trips: q.get("n") === "2" ? 2 : 1,
    days,
    lang: q.get("l") === "en" ? "en" : "th",
  };
}

/** Reverse a whole trip: last leg first, each leg turned around, transfer gaps reversed. */
export function reverseTrip(legs: Leg[], gaps: number[]): { legs: Leg[]; gaps: number[] } {
  return {
    legs: legs.map((l) => ({ from: l.to, to: l.from })).reverse(),
    gaps: [...gaps].reverse(),
  };
}

/** Monthly cost of a daily total over the days travelled. */
export const monthly = (dayTotal: number, days: number) => dayTotal * days;
