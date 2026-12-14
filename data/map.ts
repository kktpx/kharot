/**
 * Hand-drawn schematic of the network (north = up, units are arbitrary).
 * Not survey-accurate: positions are approximate so lines cross where riders change.
 *
 * route entries, in the same order as the stations on the line (see stations.ts):
 *   ["CODE", x, y]  anchor: this station sits exactly here
 *   [x, y]          bend: the line turns here, no station
 * Stations between two anchors are spaced evenly along the drawn path.
 */
export type RoutePoint = [string, number, number] | [number, number];

export const ROUTES: Record<string, RoutePoint[]> = {
  "red-dark": [["RN10", 1200, -30], ["RN08", 1140, 100], ["RN06", 1060, 220], ["RN01", 880, 390]],
  "red-light": [["RW01", 880, 390], ["RW02", 760, 380], ["RW06", 500, 700]],
  purple: [["PP01", 150, 100], ["PP11", 600, 220], ["PP15", 760, 380], ["PP16", 830, 430]],
  blue: [
    ["BL38", 150, 1700],
    ["BL34", 640, 1470],
    ["BL01", 800, 1400],
    ["BL10", 830, 430],
    ["BL11", 910, 420],
    ["BL13", 1140, 610],
    ["BL14", 1190, 545],
    ["BL15", 1400, 540],
    ["BL17", 1560, 660],
    [1620, 760],
    [1620, 900],
    ["BL21", 1530, 950],
    ["BL22", 1340, 1000],
    [1400, 1100],
    ["BL26", 1210, 1110],
    ["BL28", 1080, 1200],
    [960, 1250],
    ["BL32", 850, 1350],
  ],
  "green-sukhumvit": [
    ["N24", 1520, 80],
    ["N17", 1250, 280],
    ["N9", 1200, 540],
    ["N8", 1160, 600],
    ["N2", 1100, 870],
    ["CEN", 1100, 1000],
    ["E4", 1340, 1000],
    [1600, 1180],
    ["E15", 1900, 1480],
    ["E23", 2200, 1850],
  ],
  "green-silom": [
    ["W1", 1000, 1000],
    ["CEN", 1100, 1000],
    ["S2", 1200, 1100],
    ["S6", 1150, 1330],
    ["S7", 1030, 1420],
    ["S8", 950, 1470],
    ["S12", 640, 1470],
  ],
  gold: [["G1", 1040, 1430], ["G3", 1190, 1500]],
  pink: [
    ["PK01", 600, 220],
    ["PK10", 900, 110],
    ["PK14", 1060, 220],
    ["PK16", 1250, 280],
    [1600, 300],
    ["PK30", 2200, 620],
  ],
  "pink-mt": [["PK10", 900, 110], ["MT01", 840, 40], ["MT02", 780, 0]],
  yellow: [
    ["YL01", 1415, 530],
    [1800, 530],
    [1980, 700],
    ["YL11", 1990, 900],
    ["YL23", 1900, 1480],
  ],
  arl: [
    ["A8", 1100, 870],
    ["A7", 1290, 900],
    ["A6", 1500, 960],
    ["A5", 1760, 940],
    ["A4", 1980, 900],
    ["A3", 2150, 1100],
    ["A1", 2350, 1320],
  ],
};

/** Extra drawn segments that are not consecutive stations (Blue loop closing). */
export const CLOSING_SEGMENTS: Record<string, [string, string][]> = {
  blue: [["BL32", "BL01"]],
};
