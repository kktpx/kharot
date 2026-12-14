"use client";

import Logo from "./Logo";
import { useEffect, useMemo, useState } from "react";
import { FAMILIES } from "@/data/lines";
import { POLICIES } from "@/data/policies";
import { calcOptions, cheapest } from "@/lib/fare";
import { t } from "@/lib/i18n";
import { familyOf } from "@/lib/route";
import type { FamilyId, Lang, Leg, Passenger } from "@/lib/types";
import ComparePanel from "./ComparePanel";
import LegList from "./LegList";
import NetworkMap, { type LegDraft } from "./NetworkMap";
import StationSearch from "./StationSearch";

const PRESET: LegDraft[] = [
  { from: "red-dark.RN10", to: "red-dark.RN01" },
  { from: "blue.BL11", to: "blue.BL17" },
];

export default function Calculator() {
  const [lang, setLang] = useState<Lang>("th");
  const [legs, setLegs] = useState<LegDraft[]>([{}]);
  const [gaps, setGaps] = useState<number[]>([]);
  const [active, setActive] = useState(0);
  const [passenger, setPassenger] = useState<Passenger>("adult");
  const [trips, setTrips] = useState<1 | 2>(1);
  const [focus, setFocus] = useState<FamilyId | null>(null);
  const [fly, setFly] = useState<{ ids: string[]; n: number } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const flyTo = (...ids: string[]) => setFly((f) => ({ ids, n: (f?.n ?? 0) + 1 }));

  function pick(id: string) {
    const fam = familyOf(id);
    const leg = legs[active] ?? {};
    setToast(null);
    if (active > 0) {
      // this leg starts at the interchange; only the destination is free
      if (!leg.from || familyOf(leg.from) !== fam) {
        setToast(t(lang, "lockedFrom"));
        return;
      }
      if (id === leg.from) return;
      setLegs([...legs.slice(0, active), { from: leg.from, to: id }]);
      setGaps(gaps.slice(0, active));
      return;
    }
    const sameFamily = leg.from && familyOf(leg.from) === fam;
    if (leg.from && !leg.to && sameFamily) {
      if (id === leg.from) return;
      setLegs([{ from: leg.from, to: id }]);
    } else {
      setLegs([{ from: id }]); // first tap, a tap on another family, or a restart
      setFocus(fam);
    }
    setGaps([]);
  }

  function addLeg(stationId: string) {
    setLegs([...legs, { from: stationId }]);
    setGaps([...gaps, POLICIES.defaultTransferMin]);
    setActive(legs.length);
    setFocus(familyOf(stationId));
    flyTo(stationId);
  }

  function removeLeg(i: number) {
    setLegs(legs.slice(0, i));
    setGaps(gaps.slice(0, Math.max(0, i - 1)));
    setActive(Math.max(0, i - 1));
  }

  function activate(i: number) {
    setActive(i);
    const leg = legs[i];
    const target = leg.to ?? leg.from;
    if (target) {
      setFocus(familyOf(target));
      flyTo(...[leg.from, leg.to].filter((x): x is string => !!x));
    }
  }

  function clearAll() {
    setLegs([{}]);
    setGaps([]);
    setActive(0);
    setFocus(null);
    setToast(null);
  }

  function loadPreset() {
    setLegs(PRESET);
    setGaps([POLICIES.defaultTransferMin]);
    setActive(0);
    setFocus(null);
    flyTo(...PRESET.flatMap((l) => [l.from!, l.to!]));
  }

  const options = useMemo(() => {
    const done: Leg[] = [];
    for (const l of legs) {
      if (l.from && l.to) done.push({ from: l.from, to: l.to });
      else break;
    }
    if (!done.length) return null;
    return calcOptions({ legs: done, gaps: gaps.slice(0, done.length - 1), passenger, trips });
  }, [legs, gaps, passenger, trips]);

  const bestId = options ? cheapest(options) : null;
  const bestKey = (bestId ?? "regular") as "regular" | "day40" | "joint45";
  const bestTotal = options?.find((o) => o.id === bestId)?.total ?? 0;
  const activeLeg = legs[active] ?? {};
  const prompt = !activeLeg.from ? t(lang, "tapOrigin") : !activeLeg.to ? t(lang, "tapDest") : t(lang, "mapHelp");

  return (
    <div className="min-h-screen">
      <header className="border-b border-line bg-card">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Logo size={36} />
            <div>
              <h1 className="text-[17px] font-semibold leading-tight">
                {t(lang, "title")}
              </h1>
              <p className="hidden text-xs text-mute sm:block">{t(lang, "subtitle")}</p>
            </div>
          </div>
          <div role="group" aria-label="language" className="flex rounded-xl border border-line bg-page p-1 text-sm">
            {(["th", "en"] as Lang[]).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setLang(l)}
                aria-pressed={lang === l}
                className={`num h-9 w-12 rounded-lg font-medium ${lang === l ? "bg-card text-accent shadow-sm" : "text-mute"}`}
              >
                {l === "th" ? "ไทย" : "EN"}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-[1400px] gap-5 px-4 pb-28 pt-5 sm:px-6 lg:grid-cols-[minmax(0,1fr)_440px] lg:pb-8">
        <section aria-label="map" className="min-w-0">
          <div className="rounded-2xl border border-line bg-card p-3 shadow-card sm:p-4">
            <div className="grid gap-3 xl:grid-cols-[minmax(0,320px)_1fr] xl:items-center">
              <StationSearch
                lang={lang}
                onPick={(id) => {
                  pick(id);
                  flyTo(id);
                }}
              />
              <div className="flex flex-wrap gap-1.5">
                <Chip on={focus === null} onClick={() => setFocus(null)}>
                  {t(lang, "allLines")}
                </Chip>
                {FAMILIES.map((f) => (
                  <Chip key={f.id} on={focus === f.id} onClick={() => setFocus(focus === f.id ? null : f.id)} color={f.color}>
                    {f.name[lang]}
                  </Chip>
                ))}
              </div>
            </div>

            <div className="mt-3 h-[min(68vh,640px)] min-h-[380px]">
              <NetworkMap lang={lang} legs={legs} active={active} focusFamily={focus} flyTo={fly} onPick={pick} />
            </div>
            <p className="mt-2 text-xs text-mute" aria-live="polite">
              {toast ?? prompt}
            </p>
          </div>
        </section>

        <section className="min-w-0 space-y-5 lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:self-start lg:overflow-y-auto lg:pr-1">
          <div className="rounded-2xl border border-line bg-card p-4 shadow-card">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-[15px] font-semibold">{t(lang, "yourTrip")}</h2>
              <div className="flex items-center gap-3 text-xs">
                <button type="button" onClick={clearAll} className="text-mute underline decoration-line underline-offset-4 hover:text-ink">
                  {t(lang, "clear")}
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={loadPreset}
              className="mb-4 flex min-h-[48px] w-full items-center justify-between rounded-xl border border-accent/30 bg-soft px-3.5 text-left hover:border-accent"
            >
              <span>
                <span className="block text-[11px] font-medium text-accent">{t(lang, "presetLabel")}</span>
                <span className="text-[15px] font-semibold">{t(lang, "presetName")}</span>
              </span>
              <span className="text-xs text-mute">{t(lang, "presetNote")}</span>
            </button>

            <LegList
              lang={lang}
              legs={legs}
              gaps={gaps}
              active={active}
              onActivate={activate}
              onRemove={removeLeg}
              onGap={(i, m) => setGaps(gaps.map((g, k) => (k === i ? m : g)))}
              onAddLeg={addLeg}
            />

            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-4 text-sm">
              <fieldset>
                <legend className="mb-1.5 text-xs text-mute">{t(lang, "passenger")}</legend>
                <Segmented
                  value={passenger}
                  onChange={(v) => setPassenger(v as Passenger)}
                  items={[
                    ["adult", t(lang, "adult")],
                    ["student", t(lang, "student")],
                    ["senior", t(lang, "senior")],
                  ]}
                />
              </fieldset>
              <fieldset>
                <legend className="mb-1.5 text-xs text-mute">{t(lang, "trips")}</legend>
                <Segmented
                  value={String(trips)}
                  onChange={(v) => setTrips(v === "2" ? 2 : 1)}
                  items={[
                    ["1", t(lang, "oneWay")],
                    ["2", t(lang, "roundTrip")],
                  ]}
                />
              </fieldset>
              <p className="col-span-2 text-xs text-mute">{t(lang, "tripsWhy")}</p>
            </div>
          </div>

          <div id="compare" className="scroll-mt-4">
            <h2 className="mb-2 px-1 text-[15px] font-semibold">{t(lang, "compare")}</h2>
            <ComparePanel lang={lang} options={options} trips={trips} passenger={passenger} />
          </div>

          <details className="rounded-2xl border border-line bg-card p-4 text-xs leading-relaxed text-mute">
            <summary className="cursor-pointer text-[13px] font-semibold text-ink">{t(lang, "notes")}</summary>
            <ul className="mt-2 list-disc space-y-1.5 pl-4">
              <li>{t(lang, "estimateNote")}</li>
              <li>{t(lang, "assumption1")}</li>
              <li>{t(lang, "assumption2")}</li>
              <li>{t(lang, "assumption3")}</li>
              <li>{t(lang, "assumption4")}</li>
            </ul>
            <p className="mt-2">{t(lang, "checkSource")}</p>
          </details>
        </section>
      </main>

      {options && (
        <a
          href="#compare"
          className="fixed inset-x-3 bottom-3 z-30 flex items-center justify-between rounded-2xl bg-ink px-4 py-3 text-white shadow-card lg:hidden"
        >
          <span className="text-sm">
            <span className="block text-[11px] opacity-70">{t(lang, "best")}</span>
            {t(lang, bestKey)}
          </span>
          <span className="num text-2xl font-semibold">
            {bestTotal} <span className="text-xs font-normal opacity-70">{t(lang, "baht")}</span>
          </span>
        </a>
      )}
    </div>
  );
}

function Chip({
  on,
  onClick,
  color,
  children,
}: {
  on: boolean;
  onClick: () => void;
  color?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={`flex h-9 items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium transition-colors ${
        on ? "border-ink bg-ink text-white" : "border-line bg-card text-ink hover:bg-soft"
      }`}
    >
      {color && <span aria-hidden className="h-2.5 w-2.5 rounded-full" style={{ background: color }} />}
      {children}
    </button>
  );
}

function Segmented({
  value,
  onChange,
  items,
}: {
  value: string;
  onChange: (v: string) => void;
  items: [string, string][];
}) {
  return (
    <div className="flex rounded-xl bg-page p-1">
      {items.map(([v, label]) => (
        <button
          key={v}
          type="button"
          aria-pressed={value === v}
          onClick={() => onChange(v)}
          className={`min-h-[40px] flex-1 rounded-lg px-2 text-[13px] font-medium ${
            value === v ? "bg-card text-accent shadow-sm" : "text-mute"
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
