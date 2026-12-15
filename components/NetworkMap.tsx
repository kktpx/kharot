"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { INTERCHANGES } from "@/data/interchanges";
import { STATIONS } from "@/data/stations";
import { LAYOUT } from "@/lib/layout";
import { findPath, hubOf, lineById, stationById } from "@/lib/route";
import type { FamilyId, Lang } from "@/lib/types";

export interface LegDraft {
  from?: string;
  to?: string;
}

interface Props {
  lang: Lang;
  legs: LegDraft[];
  active: number;
  focusFamily: FamilyId | null;
  /** change the value to ask the map to centre on a station */
  flyTo: { ids: string[]; n: number } | null;
  onPick: (stationId: string) => void;
}

const PAD = 90;
const { minX, minY, maxX, maxY } = LAYOUT.bounds;
const VB = { x: minX - PAD, y: minY - PAD, w: maxX - minX + PAD * 2, h: maxY - minY + PAD * 2 };

export default function NetworkMap({ lang, legs, active, focusFamily, flyTo, onPick }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const [view, setView] = useState({ k: 1, tx: 0, ty: 0 });
  const [unit, setUnit] = useState(2); // viewBox units per screen pixel at k=1
  const [hover, setHover] = useState<string | null>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ moved: boolean; startDist: number; startK: number; sx: number; sy: number } | null>(null);
  const suppressClick = useRef(false);

  // measure: how many viewBox units one screen pixel is worth
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) setUnit(Math.max(VB.w / r.width, VB.h / r.height));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const toVB = useCallback((clientX: number, clientY: number) => {
    const r = svg.current!.getBoundingClientRect();
    const s = Math.max(VB.w / r.width, VB.h / r.height);
    // preserveAspectRatio meet centres the drawing
    const offX = (r.width - VB.w / s) / 2;
    const offY = (r.height - VB.h / s) / 2;
    return { x: VB.x + (clientX - r.left - offX) * s, y: VB.y + (clientY - r.top - offY) * s };
  }, []);

  const zoomAt = useCallback((factor: number, p: { x: number; y: number }) => {
    setView((v) => {
      const k = Math.min(9, Math.max(0.9, v.k * factor));
      const f = k / v.k;
      return { k, tx: p.x - (p.x - v.tx) * f, ty: p.y - (p.y - v.ty) * f };
    });
  }, []);

  const center = { x: VB.x + VB.w / 2, y: VB.y + VB.h / 2 };

  // wheel zoom (non-passive so the page does not scroll)
  useEffect(() => {
    const el = svg.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      zoomAt(Math.exp(-e.deltaY * 0.0015), toVB(e.clientX, e.clientY));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [toVB, zoomAt]);

  // fit the view to the requested stations (one station = close-up)
  useEffect(() => {
    if (!flyTo || !wrap.current) return;
    const pts = flyTo.ids.map((id) => LAYOUT.pos.get(id)).filter(Boolean) as { x: number; y: number }[];
    if (!pts.length) return;
    const r = wrap.current.getBoundingClientRect();
    const visW = r.width * unit;
    const visH = r.height * unit;
    const x0 = Math.min(...pts.map((p) => p.x));
    const x1 = Math.max(...pts.map((p) => p.x));
    const y0 = Math.min(...pts.map((p) => p.y));
    const y1 = Math.max(...pts.map((p) => p.y));
    const fit = Math.min(visW / Math.max(x1 - x0 + 260, 1), visH / Math.max(y1 - y0 + 260, 1));
    const k = Math.min(3.2, Math.max(1, fit));
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    setView({ k, tx: center.x - cx * k, ty: center.y - cy * k });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flyTo]);

  const onPointerDown = (e: React.PointerEvent) => {
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    gesture.current = { moved: false, startDist: pinchDist(pointers.current), startK: view.k, sx: e.clientX, sy: e.clientY };
    suppressClick.current = false;
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const cur = { x: e.clientX, y: e.clientY };
    pointers.current.set(e.pointerId, cur);
    const g = gesture.current!;
    if (pointers.current.size >= 2) {
      const d = pinchDist(pointers.current);
      if (g.startDist > 0) {
        const mid = midpoint(pointers.current);
        const target = (g.startK * d) / g.startDist;
        zoomAt(target / view.k, toVB(mid.x, mid.y));
      }
      g.moved = true;
      suppressClick.current = true;
      return;
    }
    const dx = cur.x - prev.x;
    const dy = cur.y - prev.y;
    if (!g.moved && Math.hypot(cur.x - g.sx, cur.y - g.sy) < 5) return; // still a tap
    g.moved = true;
    suppressClick.current = true;
    setView((v) => ({ ...v, tx: v.tx + dx * unit, ty: v.ty + dy * unit }));
  };
  const onPointerUp = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size === 0) gesture.current = null;
    // let the click handler see suppressClick before it resets
    setTimeout(() => (suppressClick.current = false), 0);
  };

  // marks and paths
  const { markers, pathSets, pathPolys } = useMemo(() => {
    const markers = new Map<string, string[]>();
    const pathSets = new Map<string, "active" | "other">();
    const pathPolys: { pts: { x: number; y: number }[]; active: boolean }[] = [];
    legs.forEach((leg, i) => {
      if (leg.from) markers.set(leg.from, [...(markers.get(leg.from) ?? []), `${i + 1}A`]);
      if (leg.to) markers.set(leg.to, [...(markers.get(leg.to) ?? []), `${i + 1}B`]);
      if (leg.from && leg.to) {
        const p = findPath(leg.from, leg.to);
        if (!p) return;
        p.stations.forEach((s) => pathSets.set(s, i === active ? "active" : "other"));
        pathPolys.push({ pts: p.stations.map((s) => LAYOUT.pos.get(s)!), active: i === active });
      }
    });
    return { markers, pathSets, pathPolys };
  }, [legs, active]);

  const k = view.k;
  const u = unit / k; // viewBox units per screen pixel right now
  const dim = (family: FamilyId) => (focusFamily && focusFamily !== family ? 0.16 : 1);

  const labels = (() => {
    type L = { key: string; x: number; y: number; text: string; dy: number; weight: number; anchor: "start" | "middle" | "end" };
    const out: L[] = [];
    const boxes: { x0: number; x1: number; y0: number; y1: number }[] = [];
    const width = (text: string) => text.length * 6.6 * u;
    const tryAdd = (l: L, force = false) => {
      const w = width(l.text);
      const x0 = l.anchor === "middle" ? l.x - w / 2 : l.anchor === "start" ? l.x : l.x - w;
      const y = l.y + l.dy * u;
      const box = { x0, x1: x0 + w, y0: y - 8 * u, y1: y + 8 * u };
      if (!force && boxes.some((b) => box.x0 < b.x1 && box.x1 > b.x0 && box.y0 < b.y1 && box.y1 > b.y0)) return;
      boxes.push(box);
      out.push(l);
    };
    // 1 · selected stations (badge reserves room above; label sits to the side)
    for (const [id, tags] of markers) {
      const p = LAYOUT.pos.get(id)!;
      const left = tags[0].endsWith("B");
      boxes.push({ x0: p.x - 14 * u, x1: p.x + 14 * u, y0: p.y - 36 * u, y1: p.y - 12 * u });
      tryAdd({ key: `m-${id}`, x: p.x + (left ? -10 : 10) * u, y: p.y, text: stationById.get(id)!.name[lang], dy: 4, weight: 600, anchor: left ? "end" : "start" }, true);
    }
    // 2 · hovered station
    if (hover && !markers.has(hover)) {
      const p = LAYOUT.pos.get(hover)!;
      tryAdd({ key: "hover", x: p.x, y: p.y, text: stationById.get(hover)!.name[lang], dy: -13, weight: 600, anchor: "middle" }, true);
    }
    // 3 · stations on the chosen route when zoomed in
    if (k >= 1.6) {
      for (const [id] of pathSets) {
        if (markers.has(id) || hover === id) continue;
        const p = LAYOUT.pos.get(id)!;
        tryAdd({ key: `p-${id}`, x: p.x, y: p.y, text: stationById.get(id)!.name[lang], dy: -11, weight: 500, anchor: "middle" });
      }
    }
    // 4 · interchange names
    if (k >= 1.25) {
      const seen = new Set<string>();
      for (const st of STATIONS) {
        const h = hubOf(st.id);
        if (!h || seen.has(h.id) || markers.has(st.id) || hover === st.id) continue;
        seen.add(h.id);
        const p = LAYOUT.pos.get(st.id)!;
        tryAdd({ key: `h-${h.id}`, x: p.x, y: p.y, text: h.name[lang].split(" / ")[0], dy: -12, weight: 600, anchor: "middle" });
      }
    }
    // 5 · every station of the focused line (or everything) when far zoomed in
    if (k >= 3.2) {
      for (const st of STATIONS) {
        const fam = lineById.get(st.lineId)!.family;
        if (focusFamily && focusFamily !== fam) continue;
        if (markers.has(st.id) || hover === st.id) continue;
        const p = LAYOUT.pos.get(st.id)!;
        tryAdd({ key: `s-${st.id}`, x: p.x, y: p.y, text: st.name[lang], dy: -11, weight: 500, anchor: "middle" });
      }
    }
    return out;
  })();

  return (
    <div ref={wrap} className="relative h-full w-full select-none overflow-hidden rounded-2xl bg-[var(--map)]">
      <svg
        ref={svg}
        viewBox={`${VB.x} ${VB.y} ${VB.w} ${VB.h}`}
        className="h-full w-full touch-none cursor-grab active:cursor-grabbing"
        role="application"
        aria-label={lang === "th" ? "แผนที่รถไฟฟ้า แตะสถานีเพื่อเลือก" : "Rail map, tap a station to select"}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        <g transform={`translate(${view.tx} ${view.ty}) scale(${view.k})`}>
          {/* selected route glow */}
          {pathPolys.map((p, i) => (
            <polyline
              key={i}
              points={p.pts.map((q) => `${q.x},${q.y}`).join(" ")}
              fill="none"
              style={{ stroke: "var(--accent)" }}
              strokeOpacity={p.active ? 0.38 : 0.2}
              strokeWidth={16}
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          ))}

          {/* interchange connectors */}
          {INTERCHANGES.map((h) => {
            const pts = h.stationIds.map((id) => LAYOUT.pos.get(id)!);
            return pts.slice(1).map((q, i) => (
              <line
                key={`${h.id}-${i}`}
                x1={pts[0].x}
                y1={pts[0].y}
                x2={q.x}
                y2={q.y}
                stroke="#94A3B8"
                strokeWidth={3}
                strokeDasharray="2 4"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
              />
            ));
          })}

          {/* lines */}
          {[...LAYOUT.lines.entries()].map(([key, pts]) => {
            const lineId = key.split("#")[0];
            const line = lineById.get(lineId)!;
            return (
              <polyline
                key={key}
                points={pts.map((q) => `${q.x},${q.y}`).join(" ")}
                fill="none"
                stroke={line.color}
                strokeOpacity={dim(line.family)}
                strokeWidth={6}
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
            );
          })}

          {/* stations */}
          {STATIONS.map((st) => {
            const p = LAYOUT.pos.get(st.id)!;
            const line = lineById.get(st.lineId)!;
            const hub = !!hubOf(st.id);
            const onPath = pathSets.has(st.id);
            const r = (hub ? 7.5 : 5) * u;
            const faded = dim(line.family);
            return (
              <circle
                key={st.id}
                cx={p.x}
                cy={p.y}
                r={r}
                fill={onPath ? line.color : undefined}
                style={onPath ? undefined : { fill: "var(--card)" }}
                stroke={line.color}
                strokeWidth={2.4 * u}
                opacity={faded}
              />
            );
          })}

          {/* labels, highest priority first; later ones are skipped when they would overlap */}
          {labels.map((l) => (
            <Label key={l.key} x={l.x} y={l.y} u={u} text={l.text} dy={l.dy} weight={l.weight} anchor={l.anchor} />
          ))}

          {/* A/B markers */}
          {[...markers.entries()].map(([id, tags]) => {
            const p = LAYOUT.pos.get(id)!;
            const w = 26 * u;
            const h = 20 * u;
            return (
              <g key={`m-${id}`} pointerEvents="none">
                <rect x={p.x - w / 2} y={p.y - 34 * u} width={w} height={h} rx={5 * u} style={{ fill: "var(--ink)" }} />
                <path d={`M ${p.x - 4 * u} ${p.y - 14 * u} L ${p.x} ${p.y - 8 * u} L ${p.x + 4 * u} ${p.y - 14 * u} Z`} style={{ fill: "var(--ink)" }} />
                <text
                  x={p.x}
                  y={p.y - 34 * u + h / 2}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={11 * u}
                  fontWeight={600}
                  style={{ fontFamily: "var(--font-num)", fill: "var(--page)" }}
                >
                  {tags[0]}
                </text>
              </g>
            );
          })}

          {/* hit targets last so they receive taps */}
          {STATIONS.map((st) => {
            const p = LAYOUT.pos.get(st.id)!;
            const line = lineById.get(st.lineId)!;
            if (focusFamily && focusFamily !== line.family && !onPathOrMarked(st.id, markers, pathSets)) return null;
            return (
              <circle
                key={`hit-${st.id}`}
                cx={p.x}
                cy={p.y}
                r={13 * u}
                fill="transparent"
                style={{ cursor: "pointer" }}
                onPointerEnter={() => setHover(st.id)}
                onPointerLeave={() => setHover((h) => (h === st.id ? null : h))}
                onClick={() => {
                  if (suppressClick.current) return;
                  onPick(st.id);
                }}
              >
                <title>{`${st.name[lang]} · ${st.code}`}</title>
              </circle>
            );
          })}
        </g>
      </svg>

      <div className="absolute bottom-3 right-3 flex flex-col overflow-hidden rounded-xl border border-[var(--line)] bg-card shadow-sm">
        <button type="button" aria-label="zoom in" className="num h-11 w-11 text-xl hover:bg-soft" onClick={() => zoomAt(1.5, center)}>
          +
        </button>
        <button type="button" aria-label="zoom out" className="num h-11 w-11 border-t border-[var(--line)] text-xl hover:bg-soft" onClick={() => zoomAt(1 / 1.5, center)}>
          −
        </button>
        <button
          type="button"
          aria-label="reset"
          className="h-11 w-11 border-t border-[var(--line)] text-xs hover:bg-soft"
          onClick={() => setView({ k: 1, tx: 0, ty: 0 })}
        >
          ⤢
        </button>
      </div>
    </div>
  );
}

function onPathOrMarked(id: string, markers: Map<string, string[]>, paths: Map<string, string>) {
  return markers.has(id) || paths.has(id);
}

function Label({
  x,
  y,
  u,
  text,
  dy,
  weight = 500,
  anchor = "middle",
}: {
  x: number;
  y: number;
  u: number;
  text: string;
  dy: number;
  weight?: number;
  anchor?: "start" | "middle" | "end";
}) {
  return (
    <text
      x={x}
      y={y + dy * u}
      textAnchor={anchor}
      fontSize={11.5 * u}
      fontWeight={weight}
      strokeWidth={4 * u}
      paintOrder="stroke"
      strokeLinejoin="round"
      pointerEvents="none"
      style={{ fontFamily: "var(--font-ui)", fill: "var(--ink)", stroke: "var(--map)" }}
    >
      {text}
    </text>
  );
}

function pinchDist(m: Map<number, { x: number; y: number }>) {
  const pts = [...m.values()];
  return pts.length < 2 ? 0 : Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
}
function midpoint(m: Map<number, { x: number; y: number }>) {
  const pts = [...m.values()];
  return { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
}
