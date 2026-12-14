import { CLOSING_SEGMENTS, ROUTES, type RoutePoint } from "@/data/map";
import { STATIONS_BY_LINE } from "@/data/stations";

export interface XY {
  x: number;
  y: number;
}

const dist = (a: XY, b: XY) => Math.hypot(a.x - b.x, a.y - b.y);

/** Point at distance `d` along a polyline. */
function along(poly: XY[], d: number): XY {
  let left = d;
  for (let i = 0; i + 1 < poly.length; i++) {
    const seg = dist(poly[i], poly[i + 1]);
    if (left <= seg || i === poly.length - 2) {
      const t = seg === 0 ? 0 : Math.min(1, left / seg);
      return { x: poly[i].x + (poly[i + 1].x - poly[i].x) * t, y: poly[i].y + (poly[i + 1].y - poly[i].y) * t };
    }
    left -= seg;
  }
  return poly[poly.length - 1];
}

export interface Layout {
  pos: Map<string, XY>;
  /** drawn polyline per line (anchors + bends in order) */
  lines: Map<string, XY[]>;
  bounds: { minX: number; minY: number; maxX: number; maxY: number };
}

export function buildLayout(): Layout {
  const pos = new Map<string, XY>();
  const lines = new Map<string, XY[]>();

  for (const [lineId, route] of Object.entries(ROUTES)) {
    const stations = STATIONS_BY_LINE[lineId];
    const indexOf = new Map(stations.map((s, i) => [s.code, i]));

    // walk the route, collecting the polyline between consecutive anchors
    let prev: { idx: number; pt: XY } | null = null;
    let bends: XY[] = [];
    const drawn: XY[] = [];
    const place = (p: RoutePoint): { code?: string; x: number; y: number } =>
      p.length === 3 ? { code: p[0], x: p[1], y: p[2] } : { x: p[0], y: p[1] };

    for (const entry of route) {
      const p = place(entry);
      const pt = { x: p.x, y: p.y };
      drawn.push(pt);
      if (p.code === undefined) {
        bends.push(pt);
        continue;
      }
      const idx = indexOf.get(p.code);
      if (idx === undefined) throw new Error(`Route for ${lineId}: unknown station ${p.code}`);
      pos.set(`${lineId}.${p.code}`, pt);
      if (prev) {
        if (idx <= prev.idx) throw new Error(`Route for ${lineId}: ${p.code} is out of order`);
        const poly = [prev.pt, ...bends, pt];
        const total = poly.reduce((s, q, i) => (i ? s + dist(poly[i - 1], q) : 0), 0);
        const n = idx - prev.idx;
        for (let k = 1; k < n; k++) pos.set(stations[prev.idx + k].id, along(poly, (total * k) / n));
      }
      prev = { idx, pt };
      bends = [];
    }
    lines.set(lineId, drawn);
    for (const s of stations) {
      if (!pos.has(s.id)) throw new Error(`No position for ${s.id}; anchor both ends of ${lineId}`);
    }
  }

  // closing segments are drawn as extra two-point lines under a synthetic key
  for (const [lineId, segs] of Object.entries(CLOSING_SEGMENTS)) {
    segs.forEach(([a, b], i) => {
      lines.set(`${lineId}#close${i}`, [pos.get(`${lineId}.${a}`)!, pos.get(`${lineId}.${b}`)!]);
    });
  }

  const all = [...pos.values()];
  const bounds = {
    minX: Math.min(...all.map((p) => p.x)),
    minY: Math.min(...all.map((p) => p.y)),
    maxX: Math.max(...all.map((p) => p.x)),
    maxY: Math.max(...all.map((p) => p.y)),
  };
  return { pos, lines, bounds };
}

export const LAYOUT = buildLayout();
