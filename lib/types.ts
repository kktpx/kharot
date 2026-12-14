export type Lang = "th" | "en";
export type Bi = { th: string; en: string };

export type FamilyId =
  | "red"
  | "purple"
  | "blue"
  | "green"
  | "gold"
  | "pink"
  | "yellow"
  | "arl";

/** One drawable line. A family (e.g. BTS Green) can hold several lines (Sukhumvit, Silom). */
export interface Line {
  id: string;
  family: FamilyId;
  name: Bi;
  color: string;
}

export interface Family {
  id: FamilyId;
  name: Bi;
  operator: string;
  color: string;
}

export interface Station {
  id: string; // `${lineId}.${code}`
  lineId: string;
  code: string;
  name: Bi;
}

/** Physical hub where a rider can change between stations (cross-line or cross-platform). */
export interface Interchange {
  id: string;
  name: Bi;
  stationIds: string[];
  walkMin: number;
}

export interface FareSource {
  source: string;
  asOf: string;
  /** true when only a min–max range was found and the middle values are interpolated */
  estimate: boolean;
}

export type LeafFareRule = FareSource &
  (
    | { kind: "table"; byHops: number[] } // index 0 = 1 hop; longer trips use the last value
    | { kind: "range"; min: number; max: number; maxHops: number }
    | { kind: "step"; first: number; step: number; max: number }
    | { kind: "flat"; amount: number }
  );

/** A family priced in zones (BTS Green: core + extensions, summed, with a whole-trip cap). */
export type FareRule =
  | LeafFareRule
  | (FareSource & {
      kind: "zoned";
      core: LeafFareRule;
      ext: LeafFareRule;
      cap: number;
      /** station ids that belong to the extension zone */
      extStations: string[];
    });

export interface Leg {
  from: string; // station id
  to: string;
}

export type Passenger = "adult" | "student" | "senior";
export type OptionId = "regular" | "day40" | "joint45";
