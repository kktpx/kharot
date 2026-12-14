import type { FamilyId, FareRule } from "@/lib/types";

/**
 * Normal (adult) distance fares per family, priced by stations travelled ("hops").
 *
 * IMPORTANT — source quality. None of these come from an official fare table we could open.
 *  - MRT Blue: Royal Gazette schedule effective 3 Jul 2026 as reported by Pattaya Mail/Thairath.
 *  - BTS Green extension: table in bangkoktransit.com citing BTS 1 Nov 2568 (third party).
 *  - MRT Pink / Yellow / Purple: per-station tables from udomsukliving.com (May 2025 post, third
 *    party, internally inconsistent in places) — treated as estimates.
 *  - ARL: train36.com list from the airport (15/20/25/30/35/45), Ratchaprarop (40) inferred.
 *  - SRT Red: 12 THB entry + 1.50 THB/km, 12–42 THB (Matichon, PPTV); station km not available,
 *    so stops are interpolated.
 *  - BTS Green core 17–47 THB range only; BTS Gold 16 THB is unsourced.
 * estimate: true means "check before relying on it"; the UI tags it.
 */

// Green extension zone: Ha Yaek Lat Phrao→Khu Khot, Bang Chak→Kheha, Pho Nimit→Bang Wa
const greenExt = [
  ...["N9", "N10", "N11", "N12", "N13", "N14", "N15", "N16", "N17", "N18", "N19", "N20", "N21", "N22", "N23", "N24"].map(
    (c) => `green-sukhumvit.${c}`,
  ),
  ...["E10", "E11", "E12", "E13", "E14", "E15", "E16", "E17", "E18", "E19", "E20", "E21", "E22", "E23"].map(
    (c) => `green-sukhumvit.${c}`,
  ),
  ...["S9", "S10", "S11", "S12"].map((c) => `green-silom.${c}`),
];

/**
 * Light Red (Krung Thep Aphiwat–Taling Chan) climbs faster per stop than Dark Red:
 * SRTET lists Krung Thep Aphiwat–Taling Chan (5 stops) at 35 THB. Stops in between are
 * interpolated from the 12 THB entry fare, so they are estimates. Used only when every edge of
 * the path is on the Light Red line.
 */
export const RED_LIGHT_FARE: FareRule = {
  kind: "range",
  min: 12,
  max: 35,
  maxHops: 5,
  source: "SRTET fare page (via search snippet): Krung Thep Aphiwat–Taling Chan 35. Stops in between interpolated",
  asOf: "2026-12",
  estimate: true,
};

export const FARES: Record<FamilyId, FareRule> = {
  red: {
    kind: "range",
    min: 12,
    max: 42,
    maxHops: 9,
    source: "SRTET fare page (via search snippet): Krung Thep Aphiwat–Rangsit 42; 12 THB entry. Per-stop values interpolated",
    asOf: "2026-12",
    estimate: true,
  },
  purple: {
    kind: "table",
    byHops: [14, 17, 20, 21, 25, 27, 30, 32, 35, 36, 38],
    source: "udomsukliving.com per-station table (third party, May 2025); Wikipedia says 14–42 before the 2023–25 20-baht cap",
    asOf: "2025-05",
    estimate: true,
  },
  blue: {
    kind: "table",
    byHops: [17, 20, 22, 25, 27, 29, 32, 34, 37, 39, 42, 44],
    source: "Royal Gazette schedule 3 Jul 2026 – 2 Jul 2028 (Pattaya Mail, Thairath)",
    asOf: "2026-07",
    estimate: false,
  },
  green: {
    kind: "zoned",
    cap: 65,
    extStations: greenExt,
    source: "BTS since 1 Nov 2568: core 17–47, extensions stepped 17–45, crossing zones sums to at most 65 THB",
    asOf: "2025-11",
    estimate: true,
    core: {
      kind: "range",
      min: 17,
      max: 47,
      maxHops: 8,
      source: "Only the 17–47 range is published; steps in between are interpolated",
      asOf: "2025-11",
      estimate: true,
    },
    ext: {
      kind: "table",
      byHops: [17, 19, 22, 24, 27, 29, 32, 34, 37, 39, 42, 44, 45],
      source: "bangkoktransit.com extension table citing BTS 1 Nov 2568 (third party)",
      asOf: "2025-11",
      estimate: true,
    },
  },
  gold: {
    kind: "flat",
    amount: 16,
    source: "UNSOURCED: 16 THB flat recalled from memory, no citation found",
    asOf: "2026-12",
    estimate: true,
  },
  pink: {
    kind: "table",
    byHops: [15, 18, 23, 28, 30, 34, 37, 41, 44, 45],
    source: "udomsukliving.com per-station table (third party, May 2025); Trip.com gives only approximate bands",
    asOf: "2025-05",
    estimate: true,
  },
  yellow: {
    kind: "table",
    byHops: [15, 19, 23, 27, 30, 33, 36, 39, 42, 45],
    source: "udomsukliving.com per-station table (third party, May 2025)",
    asOf: "2025-05",
    estimate: true,
  },
  arl: {
    kind: "step",
    first: 15,
    step: 5,
    max: 45,
    source: "train36.com fares from the airport 15/20/25/30/35/45 (third party); Ratchaprarop inferred",
    asOf: "2026-12",
    estimate: true,
  },
};

/**
 * Concessions by rider type. A family missing from a list means no price was found for that
 * rider, so the app shows the adult fare and says so.
 *  - student: MRT (BEM) 10% off, age 15–23, Mangmoom EMV "Student" card. Rounded to nearest THB,
 *    half up (this reproduces the old Blue and Purple student tables exactly).
 *  - Red (SRT): student 10% and senior 50%, rounded half down (SRTET lists 35 → 31 and 17; 42 → 38 and 21).
 *  - senior: MRT 50% off, age 60+, Mangmoom EMV "Senior" card; BTS 50% on a registered senior
 *    Rabbit card. Rounded up.
 * Sources: BEM Mangmoom EMV page (screenshot supplied by the user), BEM ticket page, Thaiger,
 * Thairath. BTS senior is from press coverage only.
 */
export type Concession = { percentOff: 10 | 50; round: "nearest" | "nearestHalfDown" | "up"; card: { th: string; en: string } };

export const CONCESSIONS: Record<"student" | "senior", Partial<Record<FamilyId, Concession>>> = {
  student: {
    red: { percentOff: 10, round: "nearestHalfDown", card: { th: "บัตรนักเรียน/นักศึกษา (ตามเกณฑ์ รฟท.)", en: "Student fare (SRT rules)" } },
    blue: { percentOff: 10, round: "nearest", card: { th: "บัตรแมงมุม EMV ชนิด Student", en: "Mangmoom EMV Student card" } },
    purple: { percentOff: 10, round: "nearest", card: { th: "บัตรแมงมุม EMV ชนิด Student", en: "Mangmoom EMV Student card" } },
  },
  senior: {
    red: { percentOff: 50, round: "nearestHalfDown", card: { th: "สิทธิผู้สูงอายุ (ตามเกณฑ์ รฟท.)", en: "Senior fare (SRT rules)" } },
    blue: { percentOff: 50, round: "up", card: { th: "บัตรแมงมุม EMV ชนิด Senior", en: "Mangmoom EMV Senior card" } },
    purple: { percentOff: 50, round: "up", card: { th: "บัตรแมงมุม EMV ชนิด Senior", en: "Mangmoom EMV Senior card" } },
    green: { percentOff: 50, round: "up", card: { th: "บัตร Rabbit ผู้สูงอายุที่ลงทะเบียน", en: "Registered senior Rabbit card" } },
  },
};
