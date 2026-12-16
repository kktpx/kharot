import { describe, expect, it } from "vitest";
import { COORDS } from "@/data/coords";
import { distanceKm, nearestStation } from "@/lib/geo";

describe("geo", () => {
  it("measures distance", () => {
    expect(distanceKm([13.75, 100.5], [13.75, 100.5])).toBe(0);
    // one degree of latitude is about 111 km
    expect(distanceKm([13, 100], [14, 100])).toBeGreaterThan(110);
    expect(distanceKm([13, 100], [14, 100])).toBeLessThan(112);
  });

  it("finds the nearest station", () => {
    const id = "blue.BL15";
    const [lat, lng] = COORDS[id];
    const hit = nearestStation([lat + 0.0005, lng]);
    expect(COORDS[hit.id]).toBeDefined();
    expect(hit.meters).toBeLessThan(60);
  });
});
