"use client";

import type { ReactNode } from "react";
import { t } from "@/lib/i18n";
import { familyById, familyOf, findPath, stationById } from "@/lib/route";
import type { Lang, Passenger } from "@/lib/types";
import type { LegDraft } from "@/lib/tripMarks";
import PillSelect from "./PillSelect";
import StationField from "./StationField";

interface Props {
  lang: Lang;
  /** the first leg: the form edits this one, further legs live in the leg list */
  leg: LegDraft;
  hasMoreLegs: boolean;
  passenger: Passenger;
  trips: 1 | 2;
  canSwap: boolean;
  canCalculate: boolean;
  onFrom: (id: string) => void;
  onTo: (id: string) => void;
  onFocusField: () => void;
  onSwap: () => void;
  onPassenger: (p: Passenger) => void;
  onTrips: (n: 1 | 2) => void;
  onCalculate: () => void;
  /** extra lines (transfers) shown right under the destination */
  legs?: ReactNode;
  /** the line filter, last in the card */
  footer?: ReactNode;
  /** phones: show a one-line summary instead of the whole form */
  collapsed?: boolean;
  onExpand?: () => void;
  /** extra legs after the first, for the summary */
  extraLegs?: number;
  onClear?: () => void;
}

const PersonIcon = (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
    <circle cx="10" cy="6.5" r="3.5" />
    <path d="M3.5 17c0-3.3 2.9-5.5 6.5-5.5s6.5 2.2 6.5 5.5v.5h-13Z" />
  </svg>
);
const RoundTripIcon = (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 8h11l-3-3M16 12H5l3 3" />
  </svg>
);

export default function TripForm(p: Props) {
  const { lang, leg } = p;
  const fam = leg.from ? familyById.get(familyOf(leg.from)) : undefined;
  const hops = leg.from && leg.to ? findPath(leg.from, leg.to)?.hops : undefined;

  return (
    <div className="rounded-3xl border border-line bg-card/95 p-3 shadow-card backdrop-blur lg:bg-card lg:backdrop-blur-none">
      {p.collapsed && (
        <button
          type="button"
          onClick={p.onExpand}
          className="flex min-h-12 w-full items-center gap-2 text-left lg:hidden"
          aria-label={t(lang, "editTrip")}
        >
          <span aria-hidden className="h-3 w-3 shrink-0 rounded-full" style={{ background: fam?.color }} />
          <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">
            {leg.from ? stationById.get(leg.from)?.name[lang] : ""} → {leg.to ? stationById.get(leg.to)?.name[lang] : ""}
            {p.extraLegs ? <span className="num ml-1 text-[13px] font-normal text-mute">+{p.extraLegs}</span> : null}
          </span>
          <span className="shrink-0 rounded-full bg-soft px-3 py-1.5 text-[13px] font-medium text-accent">{t(lang, "editTrip")}</span>
        </button>
      )}
      <div className={p.collapsed ? "hidden lg:block" : ""}>
      <div className="mb-3 grid grid-cols-2 gap-2.5">
        <PillSelect
          label={t(lang, "passenger")}
          value={p.passenger}
          onChange={(v) => p.onPassenger(v as Passenger)}
          icon={PersonIcon}
          items={[
            ["adult", t(lang, "adult")],
            ["student", t(lang, "student")],
            ["senior", t(lang, "senior")],
          ]}
        />
        <PillSelect
          label={t(lang, "trips")}
          value={String(p.trips)}
          onChange={(v) => p.onTrips(v === "2" ? 2 : 1)}
          icon={RoundTripIcon}
          items={[
            ["1", t(lang, "oneWay")],
            ["2", t(lang, "roundTrip")],
          ]}
        />
      </div>

      <div className="relative rounded-2xl bg-page">
        <StationField
          lang={lang}
          label={t(lang, "from")}
          placeholder={t(lang, "fromPlaceholder")}
          value={leg.from}
          onPick={p.onFrom}
          onFocus={p.onFocusField}
        />
        <div aria-hidden className="mx-4 flex items-center gap-3.5 pr-16">
          <span className="w-5" />
          <span className="h-px flex-1 bg-line" />
        </div>
        <StationField
          lang={lang}
          label={t(lang, "to")}
          placeholder={leg.from ? t(lang, "toPlaceholder") : t(lang, "toNeedsFrom")}
          value={leg.to}
          scope={leg.from ? familyOf(leg.from) : undefined}
          exclude={leg.from}
          disabled={!leg.from}
          hint={fam ? t(lang, "sameLineHint", { line: fam.name[lang] }) : undefined}
          onPick={p.onTo}
          onFocus={p.onFocusField}
        />
        <button
          type="button"
          onClick={p.onSwap}
          disabled={!p.canSwap}
          aria-label={t(lang, "swap")}
          title={t(lang, "swap")}
          className="absolute right-3 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-2xl border border-line bg-card text-accent shadow-card transition-transform hover:bg-soft active:scale-95 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-card"
        >
          <svg aria-hidden width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6.5 16V4M6.5 4 3.5 7M6.5 4l3 3M13.5 4v12M13.5 16l-3-3M13.5 16l3-3" />
          </svg>
        </button>
      </div>

      {fam && (
        <p className="mt-2.5 flex flex-wrap items-center gap-x-2 px-1 text-xs text-mute">
          <span aria-hidden className="h-2 w-2 rounded-full" style={{ background: fam.color }} />
          <span className="font-medium text-ink">{fam.name[lang]}</span>
          {hops !== undefined && (
            <span className="num">
              {hops} {t(lang, "stops")}
            </span>
          )}
          {p.hasMoreLegs && <span>· {t(lang, "firstLegOnly")}</span>}
        </p>
      )}

      {p.legs}

      <button
        type="button"
        onClick={p.onCalculate}
        disabled={!p.canCalculate}
        className="mt-3 flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-accent text-[16px] font-semibold text-page shadow-card transition-transform hover:brightness-110 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-line disabled:text-mute disabled:shadow-none lg:hidden"
      >
        <svg aria-hidden width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <circle cx="9" cy="9" r="6" />
          <path d="m14 14 4 4" />
        </svg>
        {p.canCalculate ? t(lang, "calculate") : t(lang, "calculateWait")}
      </button>
      {leg.from && p.onClear && (
        <button
          type="button"
          onClick={p.onClear}
          className="mt-3 flex h-11 w-full items-center justify-center rounded-xl border border-line text-[14px] font-medium text-mute hover:bg-soft hover:text-ink lg:h-10 lg:text-[13px]"
        >
          {t(lang, "clear")}
        </button>
      )}
      {p.footer}
      </div>
    </div>
  );
}
