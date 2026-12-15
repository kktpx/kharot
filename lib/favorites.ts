import { decodeTrip, encodeTrip, type TripShare } from "./share";
import { stationById } from "./route";
import type { Lang } from "./types";

const KEY = "kharot.favorites.v1";
export const MAX_FAVORITES = 8;

/** A favourite is just the encoded trip, so it shares one format with links. */
export function loadFavorites(): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    if (!Array.isArray(raw)) return [];
    return raw.filter((x): x is string => typeof x === "string").slice(0, MAX_FAVORITES);
  } catch {
    return [];
  }
}

export function saveFavorites(list: string[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX_FAVORITES)));
  } catch {
    /* storage full or blocked: favourites are a convenience, not required */
  }
}

/** The part of a trip a favourite remembers (not the language or monthly days). */
export const favoriteKey = (s: Pick<TripShare, "legs" | "gaps" | "passenger" | "trips">) => encodeTrip(s);

/** Readable name like "Rangsit → Sutthisan", or null if the saved trip no longer exists. */
export function favoriteLabel(key: string, lang: Lang): { trip: TripShare; label: string } | null {
  const trip = decodeTrip(key);
  if (!trip.legs.length) return null;
  const a = stationById.get(trip.legs[0].from)!.name[lang];
  const b = stationById.get(trip.legs[trip.legs.length - 1].to)!.name[lang];
  return { trip, label: `${a} → ${b}` };
}
