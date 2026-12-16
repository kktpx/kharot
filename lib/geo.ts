import { COORDS } from "@/data/coords";

/** Great-circle distance in kilometres. */
export function distanceKm(a: [number, number], b: [number, number]): number {
  const r = Math.PI / 180;
  const dLa = (b[0] - a[0]) * r;
  const dLo = (b[1] - a[1]) * r;
  const x = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLo / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(x));
}

/** The station closest to a point, computed on the device (the position is never sent anywhere). */
export function nearestStation(point: [number, number]): { id: string; meters: number } {
  let best = { id: "", meters: Infinity };
  for (const [id, c] of Object.entries(COORDS)) {
    const m = distanceKm(point, c) * 1000;
    if (m < best.meters) best = { id, meters: m };
  }
  return best;
}
