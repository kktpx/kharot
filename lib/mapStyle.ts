import type { StyleSpecification } from "maplibre-gl";
import { GLYPHS_URL, STYLE_URL } from "./mapConfig";
import type { Lang } from "./types";

let cached: Promise<StyleSpecification> | null = null;

/** The basemap style, fetched once. Falls back to a blank style (our lines still draw) if it is unreachable. */
export function loadBaseStyle(): Promise<StyleSpecification> {
  cached ??= fetch(STYLE_URL)
    .then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.json() as Promise<StyleSpecification>;
    })
    .catch(() => {
      cached = null;
      throw new Error("style");
    });
  return cached;
}

export const blankStyle = (dark: boolean): StyleSpecification => ({
  version: 8,
  glyphs: GLYPHS_URL,
  sources: {},
  layers: [{ id: "background", type: "background", paint: { "background-color": dark ? "#14171a" : "#e8eaed" } }],
});

// ---- dark mode: recolour every colour in the style (lightness flipped, a little less saturated) ----

type RGBA = [number, number, number, number];

function parseColor(c: string): RGBA | null {
  const s = c.trim().toLowerCase();
  let m = /^#([0-9a-f]{3,8})$/.exec(s);
  if (m) {
    let h = m[1];
    if (h.length === 3 || h.length === 4) h = [...h].map((x) => x + x).join("");
    if (h.length !== 6 && h.length !== 8) return null;
    const n = (i: number) => parseInt(h.slice(i, i + 2), 16);
    return [n(0), n(2), n(4), h.length === 8 ? n(6) / 255 : 1];
  }
  m = /^rgba?\(([^)]+)\)$/.exec(s);
  if (m) {
    const p = m[1].split(/[\s,/]+/).filter(Boolean).map(parseFloat);
    if (p.length < 3 || p.some(Number.isNaN)) return null;
    return [p[0], p[1], p[2], p[3] ?? 1];
  }
  m = /^hsla?\(([^)]+)\)$/.exec(s);
  if (m) {
    const p = m[1].split(/[\s,/]+/).filter(Boolean).map(parseFloat);
    if (p.length < 3 || p.some(Number.isNaN)) return null;
    const [h, sat, l] = [p[0], p[1] / 100, p[2] / 100];
    const [r, g, b] = hslToRgb(h, sat, l);
    return [r, g, b, p[3] ?? 1];
  }
  return null;
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0) * 255, f(8) * 255, f(4) * 255];
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h *= 60;
  if (h < 0) h += 360;
  return [h, s, l];
}

function darkenColor(c: string): string {
  const p = parseColor(c);
  if (!p) return c;
  const [h, s, l] = rgbToHsl(p[0], p[1], p[2]);
  const [r, g, b] = hslToRgb(h, s * 0.3, 0.07 + 0.8 * (1 - l));
  return `rgba(${Math.round(r)},${Math.round(g)},${Math.round(b)},${p[3]})`;
}

function mapColors(v: unknown): unknown {
  if (typeof v === "string") return parseColor(v) ? darkenColor(v) : v;
  if (Array.isArray(v)) return v.map(mapColors);
  return v;
}

const LABEL_FIELD = (lang: Lang) =>
  lang === "th" ? ["coalesce", ["get", "name:th"], ["get", "name"]] : ["coalesce", ["get", "name:en"], ["get", "name:latin"], ["get", "name"]];

/** Recolour the OpenMapTiles style to look like the default Google Maps palette. */
function googleLook(l: { type: string; id: string; layout?: Record<string, unknown>; paint?: Record<string, unknown>; [k: string]: unknown }) {
  const sl = l["source-layer"] as string | undefined;
  const paint = (l.paint ??= {});
  const hide = () => (l.layout = { ...(l.layout ?? {}), visibility: "none" });
  const id = l.id;
  if (l.type === "background") paint["background-color"] = "#f1f3f4";
  else if (l.type === "raster") {
    paint["raster-saturation"] = -0.8;
    paint["raster-opacity"] = 0.35;
  } else if (l.type === "fill-extrusion") hide();
  else if (l.type === "fill") {
    const set = (c: string) => {
      paint["fill-color"] = c;
      delete paint["fill-pattern"];
    };
    if (sl === "water") set("#aadaff");
    else if (sl === "park" || /wood|grass|wetland|pitch|track|cemetery/.test(id)) set("#c8e6c0");
    else if (id === "landuse_residential") set("#eceff1");
    else if (id === "landuse_hospital") set("#fbe3e0");
    else if (id === "landuse_school") set("#ece9f6");
    else if (sl === "aeroway") set("#e1e4e8");
    else if (sl === "building") set("#e4e6e8");
  } else if (l.type === "line") {
    if (sl === "waterway") paint["line-color"] = "#aadaff";
    else if (sl === "park") paint["line-color"] = "#c8e6c0";
    else if (sl === "boundary") paint["line-color"] = "#a8a8b8";
    else if (sl === "transportation") {
      const road = /motorway|trunk_primary|secondary_tertiary|link/.test(id) ? "#e4e6e9" : /rail/.test(id) ? "#d5d8dc" : "#f0f1f3";
      if (/casing/.test(id)) paint["line-color"] = "#d4d7db";
      else if (/pedestrian|path/.test(id)) paint["line-color"] = "#f0f1f3";
      else paint["line-color"] = road;
    }
  } else if (l.type === "symbol") {
    if (sl === "housenumber") hide();
    else if (sl === "poi") l.minzoom = Math.max((l.minzoom as number) ?? 0, 15);
    const sp = (l.paint ??= {});
    if (sl === "water_name" || sl === "waterway") sp["text-color"] = "#4a7fa8";
    else sp["text-color"] = "#3c4043";
    sp["text-halo-color"] = "#ffffff";
    sp["text-halo-width"] = 1.5;
  }
}

/** Base style → the style for this theme and language. Never mutates the cached original. */
export function themedStyle(base: StyleSpecification, dark: boolean, lang: Lang): StyleSpecification {
  const style = structuredClone(base) as StyleSpecification;
  for (const layer of style.layers) {
    const l = layer as unknown as { type: string; id: string; layout?: Record<string, unknown>; paint?: Record<string, unknown> };
    if (l.type === "symbol" && l.layout && JSON.stringify(l.layout["text-field"] ?? "").includes('"name')) {
      l.layout["text-field"] = LABEL_FIELD(lang);
    }
    googleLook(l as never);
    if (dark) {
      if (l.type === "raster") {
        l.layout = { ...(l.layout ?? {}), visibility: "none" }; // the shaded-relief picture is light only
        continue;
      }
      for (const k of Object.keys(l.paint ?? {})) if (k.endsWith("color")) l.paint![k] = mapColors(l.paint![k]);
    }
  }
  return style;
}
