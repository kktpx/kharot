#!/usr/bin/env node
/**
 * One-off: build data/coords.ts (station latitude/longitude) from OpenStreetMap.
 *
 *   node scripts/fetch-coords.mjs                 query Overpass, write data/coords.ts + report
 *   node scripts/fetch-coords.mjs --input f.json  reuse a saved Overpass response (no network)
 *
 * Matching: OSM nodes carry the operator's station code in `ref` (BL10, N8, A1 ...), which equals
 * our station code (leading zeros ignored, several refs per node allowed). Several nodes share one ref (platforms, stop positions), so the nodes within
 * 400 m of the biggest cluster are averaged. Stations with no ref match fall back to an exact
 * Thai-name match. Our Thai name is then compared with OSM's as a cross-check; anything that does
 * not agree is printed for a human to look at, never silently accepted.
 * Hand fixes go in scripts/coords.overrides.json ({ "stationId": [lat, lng] }).
 *
 * Data © OpenStreetMap contributors, ODbL (https://www.openstreetmap.org/copyright).
 * Run with Node 22.18+ (imports the .ts station list directly).
 */
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { STATIONS } from "../data/stations.ts";

const BBOX = "13.4,100.2,14.2,101.0"; // Bangkok and the surrounding provinces served by the 8 lines
const QUERY = `[out:json][timeout:90];(node["railway"~"^(station|halt|stop)$"](${BBOX}););out body;`;
const inputIdx = process.argv.indexOf("--input");

const raw =
  inputIdx > 0
    ? JSON.parse(readFileSync(process.argv[inputIdx + 1], "utf8"))
    : await (
        await fetch("https://overpass-api.de/api/interpreter", {
          method: "POST",
          headers: { "User-Agent": "kharot-coords-script (one-off data extraction)", "Content-Type": "application/x-www-form-urlencoded" },
          body: "data=" + encodeURIComponent(QUERY),
        })
      ).json();

const nodes = raw.elements.filter((e) => e.type === "node" && e.tags);
const thName = (n) => (n.tags["name:th"] ?? n.tags.name ?? "").trim();
const norm = (s) => s.replace(/\s+/g, "").replace(/^สถานี/, "");

const km = (a, b) => {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLon = ((b.lon - a.lon) * Math.PI) / 180;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
};

/** The biggest group of nodes lying within 400 m of each other, averaged. */
function centre(group) {
  let best = [];
  for (const n of group) {
    const near = group.filter((m) => km(n, m) < 0.4);
    if (near.length > best.length) best = near;
  }
  return {
    lat: best.reduce((s, n) => s + n.lat, 0) / best.length,
    lon: best.reduce((s, n) => s + n.lon, 0) / best.length,
    count: best.length,
    spread: group.length - best.length,
  };
}

/** "PP06" and "PP6" are the same code; OSM is inconsistent about the padding. */
const normRef = (r) => r.trim().toUpperCase().replace(/^([A-Z]+)0+(\d)/, "$1$2");

const byRef = new Map();
for (const n of nodes) {
  // a node can list several refs, e.g. "ตช.;RW06"
  for (const raw of (n.tags.ref ?? "").split(";")) {
    const ref = normRef(raw);
    if (ref) (byRef.get(ref) ?? byRef.set(ref, []).get(ref)).push(n);
  }
}
const byName = new Map();
for (const n of nodes) {
  const k = norm(thName(n));
  if (k) (byName.get(k) ?? byName.set(k, []).get(k)).push(n);
}

const overrides = existsSync(new URL("./coords.overrides.json", import.meta.url))
  ? JSON.parse(readFileSync(new URL("./coords.overrides.json", import.meta.url), "utf8"))
  : {};

const out = {};
const report = { byRef: 0, byName: 0, override: 0, unmatched: [], nameMismatch: [], farApart: [] };

for (const st of STATIONS) {
  if (overrides[st.id]) {
    out[st.id] = overrides[st.id];
    report.override++;
    continue;
  }
  let group = byRef.get(normRef(st.code)) ?? [];
  let how = "ref";
  // a code can be reused by an unrelated stop (old SRT Thai refs etc.): keep nodes whose Thai name agrees
  const sameName = group.filter((n) => norm(thName(n)) === norm(st.name.th));
  if (sameName.length) group = sameName;
  if (!group.length) {
    group = (byName.get(norm(st.name.th)) ?? []).filter((n) => n.tags.station === "subway" || n.tags.station === "light_rail" || n.tags.network || n.tags.operator);
    how = "name";
  }
  if (!group.length) {
    report.unmatched.push(`${st.id}  ${st.name.th} / ${st.name.en}`);
    continue;
  }
  const c = centre(group);
  out[st.id] = [Number(c.lat.toFixed(5)), Number(c.lon.toFixed(5))];
  report[how === "ref" ? "byRef" : "byName"]++;
  if (how === "ref" && !group.some((n) => norm(thName(n)) === norm(st.name.th)))
    report.nameMismatch.push(`${st.id}  ours="${st.name.th}"  osm="${[...new Set(group.map(thName))].join("|")}"`);
  if (c.spread > 0 && how === "ref") report.farApart.push(`${st.id}  ${c.spread} node(s) with the same ref are >400 m away (kept the biggest cluster)`);
}

const lines = Object.entries(out).map(([id, [lat, lng]]) => `  "${id}": [${lat}, ${lng}],`);
writeFileSync(
  new URL("../data/coords.ts", import.meta.url),
  `// @generated by scripts/fetch-coords.mjs — do not edit by hand; put fixes in scripts/coords.overrides.json
// Station positions © OpenStreetMap contributors, ODbL (https://www.openstreetmap.org/copyright).
// [latitude, longitude] in degrees (WGS84), averaged over the platform nodes OSM lists for each station.

export const COORDS: Record<string, [number, number]> = {
${lines.join("\n")}
};
`,
);

console.log(`stations ${STATIONS.length}: matched by ref ${report.byRef}, by name ${report.byName}, overrides ${report.override}, unmatched ${report.unmatched.length}`);
for (const [k, v] of Object.entries(report)) if (Array.isArray(v) && v.length) console.log(`\n== ${k} (${v.length})\n` + v.join("\n"));
