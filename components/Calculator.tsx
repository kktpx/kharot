"use client";

import Logo from "./Logo";
import { useEffect, useMemo, useState } from "react";
import { FAMILIES } from "@/data/lines";
import { POLICIES } from "@/data/policies";
import { calcOptions, cheapest } from "@/lib/fare";
import { t } from "@/lib/i18n";
import { familyOf } from "@/lib/route";
import { favoriteKey, loadFavorites, MAX_FAVORITES, saveFavorites } from "@/lib/favorites";
import { DEFAULT_DAYS, decodeTrip, encodeTrip, reverseTrip } from "@/lib/share";
import type { FamilyId, Lang, Leg, Passenger } from "@/lib/types";
import ComparePanel from "./ComparePanel";
import FavoritesPanel from "./FavoritesPanel";
import ThemeToggle from "./ThemeToggle";
import LegList from "./LegList";
import NetworkMap, { type LegDraft } from "./NetworkMap";
import StationSearch from "./StationSearch";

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
  const [days, setDays] = useState(DEFAULT_DAYS);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [shareNote, setShareNote] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  // Read a shared link and saved favourites once, after hydration, so server and client HTML match.
  useEffect(() => {
    const s = decodeTrip(window.location.search);
    if (s.legs.length) {
      setLegs(s.legs);
      setGaps(s.gaps);
      flyTo(...s.legs.flatMap((l) => [l.from, l.to]));
    }
    setPassenger(s.passenger);
    setTrips(s.trips);
    setDays(s.days);
    setLang(s.lang);
    setFavorites(loadFavorites());
    setReady(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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

  /** the leading legs that have both ends set; the rest is still being picked */
  const done = useMemo(() => {
    const out: Leg[] = [];
    for (const l of legs) {
      if (l.from && l.to) out.push({ from: l.from, to: l.to });
      else break;
    }
    return out;
  }, [legs]);
  const doneGaps = useMemo(() => done.slice(1).map((_, i) => gaps[i] ?? POLICIES.defaultTransferMin), [done, gaps]);

  const options = useMemo(
    () => (done.length ? calcOptions({ legs: done, gaps: doneGaps, passenger, trips }) : null),
    [done, doneGaps, passenger, trips],
  );

  const shareQuery = useMemo(
    () => encodeTrip({ legs: done, gaps: doneGaps, passenger, trips, days, lang }),
    [done, doneGaps, passenger, trips, days, lang],
  );
  const currentKey = done.length ? favoriteKey({ legs: done, gaps: doneGaps, passenger, trips }) : null;

  // keep the address bar in step with the trip so "copy the URL" always shares what you see
  useEffect(() => {
    if (!ready) return;
    const { pathname, hash } = window.location;
    window.history.replaceState(null, "", `${pathname}${shareQuery ? `?${shareQuery}` : ""}${hash}`);
  }, [ready, shareQuery]);

  function swapTrip() {
    if (!done.length) return;
    const r = reverseTrip(done, doneGaps);
    setLegs(r.legs);
    setGaps(r.gaps);
    setActive(0);
    setToast(null);
    setFocus(null);
    flyTo(...r.legs.flatMap((l) => [l.from, l.to]));
  }

  async function shareLink() {
    const url = `${window.location.origin}${window.location.pathname}${shareQuery ? `?${shareQuery}` : ""}`;
    try {
      if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
        await navigator.share({ url, title: t(lang, "title") });
        return;
      }
      await navigator.clipboard.writeText(url);
      setShareNote(t(lang, "shareCopied"));
    } catch (e) {
      if ((e as DOMException)?.name === "AbortError") return; // user closed the share sheet
      setShareNote(t(lang, "shareFailed"));
    }
    setTimeout(() => setShareNote(null), 2500);
  }

  function updateFavorites(next: string[]) {
    setFavorites(next);
    saveFavorites(next);
  }
  function saveFavorite() {
    if (!currentKey || favorites.includes(currentKey) || favorites.length >= MAX_FAVORITES) return;
    updateFavorites([currentKey, ...favorites]);
  }
  function loadFavorite(key: string) {
    const f = decodeTrip(key);
    if (!f.legs.length) return;
    setLegs(f.legs);
    setGaps(f.gaps);
    setPassenger(f.passenger);
    setTrips(f.trips);
    setActive(0);
    setFocus(null);
    setToast(null);
    flyTo(...f.legs.flatMap((l) => [l.from, l.to]));
  }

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
          <div className="flex items-center gap-2">
            <ThemeToggle lang={lang} />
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
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[15px] font-semibold">{t(lang, "yourTrip")}</h2>
              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={swapTrip}
                  disabled={!done.length}
                  aria-label={t(lang, "swap")}
                  title={t(lang, "swap")}
                  className="flex h-9 items-center gap-1 rounded-lg border border-line px-2.5 font-medium text-ink hover:bg-soft disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent"
                >
                  <span aria-hidden className="num text-sm leading-none">⇅</span>
                  {t(lang, "swapShort")}
                </button>
                <button
                  type="button"
                  onClick={shareLink}
                  disabled={!done.length}
                  className="h-9 rounded-lg border border-line px-2.5 font-medium text-ink hover:bg-soft disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent"
                >
                  {t(lang, "share")}
                </button>
                <button type="button" onClick={clearAll} className="px-1 text-mute underline decoration-line underline-offset-4 hover:text-ink">
                  {t(lang, "clear")}
                </button>
              </div>
              <p role="status" aria-live="polite" className="w-full text-right text-xs text-good empty:hidden">
                {shareNote}
              </p>
            </div>

            <FavoritesPanel
              lang={lang}
              favorites={favorites}
              currentKey={currentKey}
              onSave={saveFavorite}
              onLoad={loadFavorite}
              onRemove={(k) => updateFavorites(favorites.filter((f) => f !== k))}
            />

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
              <fieldset className="col-span-2 flex items-center justify-between gap-3">
                <legend className="sr-only">{t(lang, "daysPerMonth")}</legend>
                <span className="text-xs text-mute">{t(lang, "daysPerMonth")}</span>
                <span className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label={t(lang, "daysLess")}
                    onClick={() => setDays((d) => Math.max(1, d - 1))}
                    disabled={days <= 1}
                    className="num grid h-10 w-10 place-items-center rounded-lg border border-line bg-card text-lg hover:bg-soft disabled:opacity-40"
                  >
                    −
                  </button>
                  <span className="num w-16 text-center text-[15px] font-medium" aria-live="polite">
                    {days} {t(lang, "days")}
                  </span>
                  <button
                    type="button"
                    aria-label={t(lang, "daysMore")}
                    onClick={() => setDays((d) => Math.min(31, d + 1))}
                    disabled={days >= 31}
                    className="num grid h-10 w-10 place-items-center rounded-lg border border-line bg-card text-lg hover:bg-soft disabled:opacity-40"
                  >
                    +
                  </button>
                </span>
              </fieldset>
            </div>
          </div>

          <div id="compare" className="scroll-mt-4">
            <h2 className="mb-2 px-1 text-[15px] font-semibold">{t(lang, "compare")}</h2>
            <ComparePanel lang={lang} options={options} trips={trips} passenger={passenger} days={days} />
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
          className="fixed inset-x-3 bottom-3 z-30 flex items-center justify-between rounded-2xl bg-ink px-4 py-3 text-page shadow-card lg:hidden"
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
        on ? "border-ink bg-ink text-page" : "border-line bg-card text-ink hover:bg-soft"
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
