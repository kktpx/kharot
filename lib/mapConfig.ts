/**
 * Everything provider- or place-specific about the map, in one file.
 *
 * Basemap: OpenFreeMap "liberty" (free, no account or API key; vector tiles of OpenStreetMap data,
 * drawn in the browser so the language and the dark mode are ours to control). The attribution it
 * ships with ("OpenFreeMap © OpenMapTiles Data from OpenStreetMap") must stay visible.
 * To use another OpenMapTiles-schema style, set NEXT_PUBLIC_MAP_STYLE to its style.json URL.
 */
export const STYLE_URL = process.env.NEXT_PUBLIC_MAP_STYLE ?? "https://tiles.openfreemap.org/styles/liberty";
export const GLYPHS_URL = "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf";

/** The whole country, shown first. [[west, south], [east, north]] (lng, lat order for MapLibre) */
export const THAILAND_BOUNDS: [[number, number], [number, number]] = [
  [97.3, 5.6],
  [105.7, 20.5],
];
/** Panning stops a little beyond Thailand so people cannot get lost. */
export const MAX_BOUNDS: [[number, number], [number, number]] = [
  [93.5, 2.5],
  [109.5, 23.5],
];
export const MIN_ZOOM = 4;
