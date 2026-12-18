"use client";

import maplibregl, { type GeoJSONSource, type LngLatBoundsLike, type Map as MLMap, type Marker } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useMemo, useRef, useState } from "react";
import { COORDS } from "@/data/coords";
import { INTERCHANGES } from "@/data/interchanges";
import { EXTRA_EDGES, STATIONS, STATIONS_BY_LINE } from "@/data/stations";
import { distanceKm, nearestStation } from "@/lib/geo";
import { t } from "@/lib/i18n";
import { MAX_BOUNDS, MIN_ZOOM, THAILAND_BOUNDS } from "@/lib/mapConfig";
import { blankStyle, loadBaseStyle, themedStyle } from "@/lib/mapStyle";
import { LINES } from "@/data/lines";
import { familyOf, lineById, stationById } from "@/lib/route";
import { tripMarks, type LegDraft } from "@/lib/tripMarks";
import type { Lang } from "@/lib/types";

interface Props {
  lang: Lang;
  legs: LegDraft[];
  active: number;
  /** line ids switched off by the chips */
  hiddenLines: ReadonlySet<string>;
  /** change the value to ask the map to fit these stations */
  flyTo: { ids: string[]; n: number } | null;
  onPick: (stationId: string) => void;
}

type LngLat = [number, number];
const ll = (id: string): LngLat => [COORDS[id][1], COORDS[id][0]]; // our data is [lat, lng]

const NETWORK_BOUNDS = Object.keys(COORDS).reduce(
  (b, id) => b.extend(ll(id)),
  new maplibregl.LngLatBounds(ll(STATIONS[0].id), ll(STATIONS[0].id)),
);

const hubIds = new Set(INTERCHANGES.flatMap((h) => h.stationIds));

// ---- static map data: built once, never rebuilt ----
const LINE_FEATURES = [
  ...Object.entries(STATIONS_BY_LINE).map(([lineId, sts]) => ({
    type: "Feature" as const,
    properties: { lineId, color: lineById.get(lineId)!.color },
    geometry: { type: "LineString" as const, coordinates: sts.map((s) => ll(s.id)) },
  })),
  ...EXTRA_EDGES.map(([a, b]) => {
    const lineId = stationById.get(a)!.lineId;
    return {
      type: "Feature" as const,
      properties: { lineId, color: lineById.get(lineId)!.color },
      geometry: { type: "LineString" as const, coordinates: [ll(a), ll(b)] },
    };
  }),
];
const STATION_FEATURES = STATIONS.map((st) => ({
  type: "Feature" as const,
  properties: { id: st.id, lineId: st.lineId, color: lineById.get(st.lineId)!.color, name_th: st.name.th, name_en: st.name.en, hub: hubIds.has(st.id) },
  geometry: { type: "Point" as const, coordinates: ll(st.id) },
}));

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const cssVar = (name: string, fallback: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
const isDark = () => document.documentElement.dataset.theme === "dark";

/** Space covered by floating UI, so fitted views land in the visible part of the full-screen map. */
function padding(el: HTMLElement) {
  const { width: w, height: h } = el.getBoundingClientRect();
  const wide = window.innerWidth >= 1024;
  const p = wide ? { left: 470, top: 90, right: 72, bottom: 56 } : { left: 24, top: Math.round((document.getElementById("topstack")?.getBoundingClientRect().bottom ?? 380) + 16), right: 72, bottom: 150 };
  // never ask for more padding than the map has room for
  const fit = (a: number, b: number, total: number) => (a + b > total * 0.8 ? [(a * total * 0.8) / (a + b), (b * total * 0.8) / (a + b)] : [a, b]);
  const [left, right] = fit(p.left, p.right, w);
  const [top, bottom] = fit(p.top, p.bottom, h);
  return { left, right, top, bottom };
}

const notHidden = (hidden: string[]) => ["!", ["in", ["get", "lineId"], ["literal", hidden]]];

// Interchange stations of different lines that sit on top of each other (e.g. Tao Poon): draw one dot
// and one label, but keep every station tappable through an invisible layer.
const STACKED = new Set<string>(
  INTERCHANGES.flatMap((h) => {
    const [first, ...rest] = h.stationIds.filter((id) => COORDS[id]);
    return rest.filter((id) => distanceKm(COORDS[first], COORDS[id]) < 0.06);
  }),
);
const notStacked = ["!", ["in", ["get", "id"], ["literal", [...STACKED]]]];

/**
 * The map. Stations, lines and labels are GPU layers in one WebGL canvas (no DOM node per station),
 * and only change through setData / setFilter. The only DOM markers are the A/B badges.
 */
export default function GeoMap({ lang, legs, active, hiddenLines, flyTo, onPick }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<MLMap | null>(null);
  const [failed, setFailed] = useState<"style" | "webgl" | null>(null);
  const [themeTick, setThemeTick] = useState(0);
  const [here, setHere] = useState<{ id: string; meters: number } | "busy" | "failed" | null>(null);
  const badges = useRef<Marker[]>([]);
  const meMarker = useRef<Marker | null>(null);
  const touched = useRef(false); // the user moved the map or a trip took over: no intro animation

  const marks = useMemo(() => tripMarks(legs, active), [legs, active]);

  // everything the overlay layers need, readable from event handlers created once
  const latest = useRef({ lang, onPick, marks, hidden: hiddenLines });
  latest.current = { lang, onPick, marks, hidden: hiddenLines };

  /** push the current trip / filter state into the overlay layers (cheap: no layer is rebuilt) */
  const applyData = () => {
    const m = map.current;
    if (!m || !m.getSource("trip")) return;
    const { marks: mk, hidden } = latest.current;
    const hiddenArr = [...hidden];
    const visible = notHidden(hiddenArr);
    const drawn = ["all", visible, notStacked];
    (m.getSource("trip") as GeoJSONSource).setData({
      type: "FeatureCollection",
      features: mk.paths.map((p) => ({
        type: "Feature",
        properties: { active: p.active },
        geometry: { type: "LineString", coordinates: p.stations.map(ll) },
      })),
    });
    for (const id of ["lines-casing", "lines"]) m.setFilter(id, visible as never);
    for (const id of ["stations", "station-labels"]) m.setFilter(id, drawn as never);
    m.setFilter("stations-hit", visible as never);
    const on = [...new Set([...mk.pathSets.keys(), ...mk.markers.keys()])];
    // once a trip is picked, the other lines fade back so the chosen line stands out
    const tripIds = [...new Set([...mk.pathSets.keys(), ...mk.markers.keys()])];
    const fams = new Set(tripIds.map((id) => familyOf(id)));
    const lit = LINES.filter((l) => fams.has(l.family)).map((l) => l.id);
    // lines you can change to at an interchange on the trip's line stay visible, a little softer
    const near = new Set<string>();
    for (const h of INTERCHANGES) {
      const hf = h.stationIds.map((id) => familyOf(id));
      if (hf.some((f) => fams.has(f))) hf.forEach((f) => !fams.has(f) && near.add(f));
    }
    const link = LINES.filter((l) => near.has(l.family)).map((l) => l.id);
    const fade = (on: number, mid: number, off: number) =>
      (lit.length
        ? ["case", ["in", ["get", "lineId"], ["literal", lit]], on, ["in", ["get", "lineId"], ["literal", link]], mid, off]
        : on) as never;
    m.setPaintProperty("lines", "line-opacity", fade(1, 0.75, 0.2));
    m.setPaintProperty("lines-casing", "line-opacity", fade(0.95, 0.7, 0.15));
    m.setPaintProperty("stations", "circle-opacity", fade(1, 0.85, 0.25));
    m.setPaintProperty("stations", "circle-stroke-opacity", fade(1, 0.85, 0.25));
    m.setPaintProperty("station-labels", "text-opacity", fade(1, 0.85, 0.25));
    m.setPaintProperty("station-labels", "text-halo-width", 2);
    m.setFilter("stations-on", ["all", visible, ["in", ["get", "id"], ["literal", on]]] as never);
  };

  /** our layers on top of whichever base style is loaded */
  const addOverlay = (m: MLMap) => {
    if (m.getSource("lines")) return;
    const dark = isDark();
    const accent = cssVar("--accent", "#0f766e");
    const surface = dark ? "#1c1f23" : "#ffffff";
    const ink = dark ? "#f1f3f4" : "#202124";
    const firstLabel = m.getStyle().layers.find((l) => l.type === "symbol")?.id;

    m.addSource("lines", { type: "geojson", data: { type: "FeatureCollection", features: LINE_FEATURES } });
    m.addSource("stations", { type: "geojson", data: { type: "FeatureCollection", features: STATION_FEATURES } });
    m.addSource("trip", { type: "geojson", data: { type: "FeatureCollection", features: [] } });

    const width = (stops: number[]) => ["interpolate", ["linear"], ["zoom"], ...stops] as never;
    m.addLayer(
      {
        id: "trip-glow",
        type: "line",
        source: "trip",
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": accent, "line-width": width([6, 8, 12, 16, 15, 28]), "line-opacity": ["case", ["get", "active"], 0.4, 0.22] as never },
      },
      firstLabel,
    );
    m.addLayer(
      { id: "lines-casing", type: "line", source: "lines", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": surface, "line-width": width([5, 4.5, 9, 6.5, 12, 8.5, 15, 12]), "line-opacity": 0.95 } },
      firstLabel,
    );
    m.addLayer(
      { id: "lines", type: "line", source: "lines", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": ["get", "color"] as never, "line-width": width([5, 2.4, 9, 4, 12, 6, 15, 9]) } },
      firstLabel,
    );
    m.addLayer({
      id: "stations",
      type: "circle",
      source: "stations",
      paint: {
        "circle-radius": width([5, 2.2, 8, 3.4, 10, 4.6, 12, 6.2, 14, 8.5, 16, 11]),
        "circle-color": surface,
        "circle-stroke-color": ["get", "color"] as never,
        "circle-stroke-width": width([8, 1.5, 12, 2.5, 15, 3.5]),
      },
    });
    m.addLayer({
      id: "stations-hit",
      type: "circle",
      source: "stations",
      paint: { "circle-radius": 8, "circle-opacity": 0 },
    });
    m.addLayer({
      id: "stations-on",
      type: "circle",
      source: "stations",
      paint: {
        "circle-radius": width([5, 3, 8, 4.2, 10, 5.4, 12, 7, 14, 9.5, 16, 12]),
        "circle-color": ["get", "color"] as never,
        "circle-stroke-color": surface,
        "circle-stroke-width": 2,
      },
    });
    m.addLayer({
      id: "station-labels",
      type: "symbol",
      source: "stations",
      // interchanges earlier, everything else once zoomed into the city
      minzoom: window.innerWidth < 1024 ? 11 : 9.5,
      layout: {
        "text-field": ["get", latest.current.lang === "th" ? "name_th" : "name_en"] as never,
        "text-font": ["Noto Sans Bold"],
        "text-size": width([9.5, 12, 15, 15]),
        "text-anchor": "top",
        "text-offset": [0, 0.9],
        "text-optional": true,
        "symbol-sort-key": ["case", ["get", "hub"], 0, 1] as never,
      },
      paint: { "text-color": ink, "text-halo-color": surface, "text-halo-width": 2 },
    });
    applyData();
  };

  // ---- build the map once ----
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let m: MLMap;
    try {
      m = new maplibregl.Map({
        container: el,
        style: blankStyle(isDark()),
        bounds: THAILAND_BOUNDS as LngLatBoundsLike,
        maxBounds: MAX_BOUNDS as LngLatBoundsLike,
        minZoom: MIN_ZOOM,
        maxZoom: 18.5,
        attributionControl: { compact: true },
        dragRotate: false,
        pitchWithRotate: false,
        touchPitch: false,
        fadeDuration: 0,
        canvasContextAttributes: { antialias: false },
      });
    } catch {
      setFailed("webgl");
      return;
    }
    map.current = m;
    m.touchZoomRotate.disableRotation();
    m.keyboard.disableRotation();

    m.on("style.load", () => addOverlay(m));
    m.on("error", (e) => {
      // a tile or glyph that did not load is not fatal; the basemap simply stays blank there
      if ((e as { sourceId?: string }).sourceId === "openmaptiles" && !m.isStyleLoaded()) setFailed("style");
    });

    // tap a station: pick the closest one within a finger's width
    const hit = (point: { x: number; y: number }) => {
      const r = window.matchMedia("(pointer: coarse)").matches ? 24 : 10;
      const fs = m.getLayer("stations-hit")
        ? m.queryRenderedFeatures([[point.x - r, point.y - r], [point.x + r, point.y + r]], { layers: ["stations-hit"] })
        : [];
      let best: { id: string; d: number } | null = null;
      for (const f of fs) {
        const id = f.properties.id as string;
        const p = m.project(ll(id));
        const d = Math.hypot(p.x - point.x, p.y - point.y);
        if (!best || d < best.d) best = { id, d };
      }
      return best?.id ?? null;
    };
    m.on("click", (e) => {
      const id = hit(e.point);
      if (!id) return;
      touched.current = true;
      latest.current.onPick(id);
    });
    const tip = new maplibregl.Popup({ closeButton: false, closeOnClick: false, offset: 12, className: "kharot-tip" });
    m.on("mousemove", (e) => {
      const id = hit(e.point);
      m.getCanvas().style.cursor = id ? "pointer" : "";
      if (id) tip.setLngLat(ll(id)).setText(stationById.get(id)!.name[latest.current.lang]).addTo(m);
      else tip.remove();
    });
    m.on("mouseout", () => tip.remove());

    // any hands-on use cancels the intro animation
    const stop = () => (touched.current = true);
    el.addEventListener("pointerdown", stop, { passive: true });
    el.addEventListener("wheel", stop, { passive: true });

    // Thailand first, then settle on the network unless a shared trip or the user got there first
    const intro = window.setTimeout(() => {
      if (touched.current) return;
      m.fitBounds(NETWORK_BOUNDS, { padding: padding(el), duration: reducedMotion() ? 0 : 2200, maxZoom: 12.5 });
    }, 1100);

    const ro = new ResizeObserver(() => m.resize());
    ro.observe(el);
    // the dark-mode toggle flips data-theme: restyle the basemap and our layers
    const mo = new MutationObserver(() => setThemeTick((n) => n + 1));
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    return () => {
      window.clearTimeout(intro);
      el.removeEventListener("pointerdown", stop);
      el.removeEventListener("wheel", stop);
      ro.disconnect();
      mo.disconnect();
      badges.current.forEach((b) => b.remove());
      badges.current = [];
      m.remove();
      map.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---- basemap follows theme and language ----
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    let stale = false;
    const dark = isDark();
    loadBaseStyle()
      .then((base) => {
        if (stale) return;
        setFailed((f) => (f === "style" ? null : f));
        m.setStyle(themedStyle(base, dark, lang), { diff: false });
      })
      .catch(() => {
        if (stale) return;
        setFailed("style");
        m.setStyle(blankStyle(dark), { diff: false });
      });
    return () => {
      stale = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [themeTick, lang]);

  // ---- trip + line filter ----
  useEffect(() => {
    applyData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [marks, hiddenLines]);

  // ---- A/B badges (a handful of DOM markers) ----
  useEffect(() => {
    const m = map.current;
    if (!m) return;
    badges.current.forEach((b) => b.remove());
    badges.current = [...marks.markers].map(([id, tags]) => {
      const el = document.createElement("div");
      el.className = "kharot-badge";
      const b = document.createElement("b");
      b.textContent = tags[0];
      const name = document.createElement("span");
      name.textContent = stationById.get(id)!.name[lang];
      el.append(b, name);
      return new maplibregl.Marker({ element: el, anchor: "bottom-left", offset: [-14, -12] }).setLngLat(ll(id)).addTo(m);
    });
  }, [marks, lang]);

  // ---- fit the requested stations ----
  useEffect(() => {
    const m = map.current;
    const el = box.current;
    if (!m || !el || !flyTo) return;
    const pts = flyTo.ids.filter((id) => COORDS[id]).map(ll);
    if (!pts.length) return;
    touched.current = true;
    const bounds = pts.reduce((b, p) => b.extend(p), new maplibregl.LngLatBounds(pts[0], pts[0]));
    m.fitBounds(bounds, { padding: padding(el), maxZoom: 15, duration: reducedMotion() ? 0 : 900 });
  }, [flyTo]);

  const locate = () => {
    if (!navigator.geolocation) return setHere("failed");
    setHere("busy");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const p: [number, number] = [pos.coords.latitude, pos.coords.longitude];
        const near = nearestStation(p);
        setHere(near);
        const m = map.current;
        const el = box.current;
        if (!m || !el) return;
        touched.current = true;
        meMarker.current?.remove();
        const dot = document.createElement("div");
        dot.className = "kharot-me";
        meMarker.current = new maplibregl.Marker({ element: dot }).setLngLat([p[1], p[0]]).addTo(m);
        const target = ll(near.id);
        const close = distanceKm(p, COORDS[near.id]) < 5;
        const pts: LngLat[] = close ? [[p[1], p[0]], target] : [target];
        const bounds = pts.reduce((b, q) => b.extend(q), new maplibregl.LngLatBounds(pts[0], pts[0]));
        m.fitBounds(bounds, { padding: padding(el), maxZoom: close ? 16 : 14, duration: reducedMotion() ? 0 : 900 });
      },
      () => setHere("failed"),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 },
    );
  };

  const resetMap = () => {
    const m = map.current;
    const el = box.current;
    if (!m || !el) return;
    touched.current = true;
    m.fitBounds(NETWORK_BOUNDS, { padding: padding(el), duration: reducedMotion() ? 0 : 900, maxZoom: 12.5 });
  };

  return (
    <div className="absolute inset-0 overflow-hidden bg-[var(--map)]">
      <div ref={box} className="kharot-geo h-full w-full" role="application" aria-label={t(lang, "mapGeoLabel")} />

      {/* Google-style controls: reset & locate on their own, zoom as a pair */}
      <div className="absolute right-3 z-[500] flex flex-col items-end gap-2" style={{ bottom: "calc(2.5rem + var(--sheet-h, 0px))" }}>
        <button
          type="button"
          aria-label={t(lang, "mapReset")}
          title={t(lang, "mapReset")}
          onClick={resetMap}
          className="grid h-11 w-11 place-items-center rounded-full border border-[var(--line)] bg-card text-ink shadow-card hover:bg-soft"
        >
          <svg aria-hidden width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
            <path d="M3 3v5h5" />
          </svg>
        </button>
        <button
          type="button"
          aria-label={t(lang, "mapLocate")}
          title={t(lang, here === "busy" ? "mapLocating" : "mapLocate")}
          disabled={here === "busy"}
          onClick={locate}
          className="grid h-11 w-11 place-items-center rounded-full border border-[var(--line)] bg-card text-xl text-[#1a73e8] shadow-card hover:bg-soft disabled:opacity-50"
        >
          ⌖
        </button>
        <div className="flex flex-col overflow-hidden rounded-2xl border border-[var(--line)] bg-card shadow-card">
          <button type="button" aria-label={t(lang, "mapZoomIn")} className="num h-11 w-11 text-xl hover:bg-soft" onClick={() => map.current?.zoomIn()}>
            +
          </button>
          <button type="button" aria-label={t(lang, "mapZoomOut")} className="num h-11 w-11 border-t border-[var(--line)] text-xl hover:bg-soft" onClick={() => map.current?.zoomOut()}>
            −
          </button>
        </div>
      </div>

      {here && here !== "busy" && here !== "failed" && (
        <div
          style={{ bottom: "calc(2rem + var(--sheet-h, 0px))" }}
          className="absolute inset-x-3 z-[500] flex items-center gap-3 rounded-2xl border border-[var(--line)] bg-card p-3 pr-16 text-sm shadow-lg sm:right-auto sm:w-[26rem] lg:left-[470px]"
        >
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#1a73e8] text-white" aria-hidden>
            ⌖
          </span>
          <div className="min-w-0 flex-1">
            <p className="whitespace-nowrap text-xs text-mute">
              {t(lang, "nearestStation")} ·{" "}
              <span className="num">
                {here.meters < 1000 ? `${Math.round(here.meters)} ${lang === "th" ? "ม." : "m"}` : `${(here.meters / 1000).toFixed(1)} ${lang === "th" ? "กม." : "km"}`}
              </span>
            </p>
            <p className="truncate font-semibold">{stationById.get(here.id)!.name[lang]}</p>
          </div>
          <button
            type="button"
            className="h-9 shrink-0 rounded-xl bg-accent px-3 text-xs font-semibold text-white"
            onClick={() => {
              touched.current = true;
              onPick(here.id);
            }}
          >
            {t(lang, "useStation")}
          </button>
          <button type="button" aria-label={t(lang, "close")} className="h-9 w-7 shrink-0 text-mute" onClick={() => setHere(null)}>
            ×
          </button>
        </div>
      )}

      {here === "failed" && (
        <p
          role="status"
          style={{ bottom: "calc(2rem + var(--sheet-h, 0px))" }}
          className="absolute inset-x-3 z-[500] rounded-xl border border-warn-line bg-warn-bg px-3 py-2 text-xs text-warn-ink lg:left-[470px]"
          onClick={() => setHere(null)}
        >
          {t(lang, "mapLocateFailed")}
        </p>
      )}

      {failed && (
        <p
          role="status"
          style={{ bottom: "calc(3.5rem + var(--sheet-h, 0px))" }}
          className="absolute inset-x-3 z-[500] rounded-xl border border-warn-line bg-warn-bg px-3 py-2 text-xs text-warn-ink lg:left-[470px] lg:right-20"
        >
          {t(lang, failed === "webgl" ? "mapNoWebgl" : "mapTilesFailed")}
        </p>
      )}
    </div>
  );
}
