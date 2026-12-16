import { describe, expect, it } from "vitest";
import { COORDS } from "@/data/coords";
import { INTERCHANGES } from "@/data/interchanges";
import { EXTRA_EDGES, STATIONS, STATIONS_BY_LINE } from "@/data/stations";

const km = (a: [number, number], b: [number, number]) => {
  const r = Math.PI / 180;
  const dLa = (b[0] - a[0]) * r;
  const dLo = (b[1] - a[1]) * r;
  const x = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLo / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(x));
};

describe("station coordinates", () => {
  it("has a position for every station and none for unknown ones", () => {
    const ids = new Set(STATIONS.map((s) => s.id));
    for (const id of ids) expect(COORDS[id], id).toBeDefined();
    for (const id of Object.keys(COORDS)) expect(ids.has(id), `unknown station ${id}`).toBe(true);
  });

  it("lies inside the Bangkok area the lines serve", () => {
    for (const [id, [lat, lng]] of Object.entries(COORDS)) {
      expect(lat, id).toBeGreaterThan(13.4);
      expect(lat, id).toBeLessThan(14.2);
      expect(lng, id).toBeGreaterThan(100.2);
      expect(lng, id).toBeLessThan(101.0);
    }
  });

  it("puts neighbouring stations a believable distance apart", () => {
    // measured spread is 0.4–6.3 km (Airport Rail Link has the long gaps); a wrong match shows up as an outlier
    const pairs: [string, string][] = [...EXTRA_EDGES];
    for (const sts of Object.values(STATIONS_BY_LINE)) for (let i = 0; i + 1 < sts.length; i++) pairs.push([sts[i].id, sts[i + 1].id]);
    for (const [a, b] of pairs) {
      const d = km(COORDS[a], COORDS[b]);
      expect(d, `${a} – ${b}`).toBeGreaterThan(0.25);
      expect(d, `${a} – ${b}`).toBeLessThan(7);
    }
  });

  it("keeps the stations of one interchange close together", () => {
    for (const hub of INTERCHANGES)
      for (const a of hub.stationIds)
        for (const b of hub.stationIds) expect(km(COORDS[a], COORDS[b]), `${hub.id}: ${a} – ${b}`).toBeLessThan(1);
  });
});
