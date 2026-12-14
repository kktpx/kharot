import type { FamilyId } from "@/lib/types";

/**
 * Policy rules, kept as data so they can be edited without touching logic.
 * The app presents both as "what if I join" add-ons, never as the official fare.
 */
export const POLICIES = {
  /** Per-day cap on SRT Red + MRT Purple. Already running; extended to the end of 2027. */
  dayCap: {
    families: ["red", "purple"] as FamilyId[],
    adult: 40,
    student: 30,
    validFrom: "2025-12-01",
    validTo: "2027-12-31",
    source: "Thairath / Thaiger, Dec 2026",
  },

  /**
   * 17–45 THB per journey across all 8 lines, from 1 Jan 2027, EMV card, register in Paotang.
   * Rule used by this app (our interpretation, not an official formula):
   *   journey fare = min(45, sum of leg fares − entry fee of every leg after the first)
   * where legs that change lines within `transferWindowMin` minutes count as one journey, and a
   * journey that would run past `maxJourneyMin` starts a new journey.
   */
  joint: {
    start: "2027-01-01",
    max: 45,
    entryMax: 17,
    /** Rules supplied by the user (2026-12-14): the next tap-in must be within 30 minutes of the
     *  previous tap-out to stay one journey, and one journey lasts at most 3 hours in total. */
    transferWindowMin: 30,
    maxJourneyMin: 180,
    /** Ride time per station is OUR estimate (no timetable data); used only for the 3-hour limit. */
    rideMinPerHop: 2.5,
    emvOnly: true,
    registerVia: "Paotang",
    registrationOpens: "2026-12-15",
    source: "Cabinet 3 Nov 2026 (Thairath, Nation, Jiji)",
  },

  defaultTransferMin: 10,

} as const;
