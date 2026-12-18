"use client";

import dynamic from "next/dynamic";
import Logo from "./Logo";
import { useEffect, useMemo, useState } from "react";
import { LINES } from "@/data/lines";
import { POLICIES } from "@/data/policies";
import { calcOptions, cheapest } from "@/lib/fare";
import { t } from "@/lib/i18n";
import { familyById, familyOf } from "@/lib/route";
import { favoriteKey, loadFavorites, MAX_FAVORITES, saveFavorites } from "@/lib/favorites";
import { DEFAULT_DAYS, decodeTrip, encodeTrip, reverseTrip } from "@/lib/share";
import type { Lang, Leg, Passenger } from "@/lib/types";
import ComparePanel from "./ComparePanel";
import FavoritesPanel from "./FavoritesPanel";
import ThemeToggle from "./ThemeToggle";
import LegList from "./LegList";
import type { LegDraft } from "@/lib/tripMarks";
import TripForm from "./TripForm";

// Leaflet touches `window`, so it loads in the browser only (the page is statically exported)
const GeoMap = dynamic(() => import("./GeoMap"), {
  ssr: false,
  loading: () => <div className="absolute inset-0 animate-pulse bg-[var(--map)]" />,
});

export default function Calculator() {
  const [lang, setLang] = useState<Lang>("th");
  const [legs, setLegs] = useState<LegDraft[]>([{}]);
  const [gaps, setGaps] = useState<number[]>([]);
  const [active, setActive] = useState(0);
  const [passenger, setPassenger] = useState<Passenger>("adult");
  const [trips, setTrips] = useState<1 | 2>(1);
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set()); // line ids switched off by the chips
  const [editing, setEditing] = useState(false); // phones: the full form is open instead of the one-line summary
  const [layersOpen, setLayersOpen] = useState(false); // phones: the line filter panel
  const [sheet, setSheet] = useState(false); // phones: is the results sheet pulled up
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
    }
    setGaps([]);
  }

  /** Origin field: starts the trip over on the chosen station (keeps the destination if it is on the same line). */
  function setFrom(id: string) {
    const to = legs[0]?.to;
    const keep = to && to !== id && familyOf(to) === familyOf(id) ? to : undefined;
    setLegs([{ from: id, to: keep }]);
    setGaps([]);
    setActive(0);
    setToast(null);
    flyTo(id);
  }

  /** Destination field for leg `i`: same line as its origin only; truncates any downstream legs that depended on the old hub. */
  function setLegTo(i: number, id: string) {
    const from = legs[i]?.from;
    if (!from || id === from || familyOf(id) !== familyOf(from)) return;
    setLegs([...legs.slice(0, i), { from, to: id }]);
    setGaps(gaps.slice(0, i));
    setActive(i);
    setToast(null);
    flyTo(from, id);
  }

  function goToPrices() {
    setSheet(true);
    document.getElementById("compare")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function addLeg(stationId: string) {
    setLegs([...legs, { from: stationId }]);
    setGaps([...gaps, POLICIES.defaultTransferMin]);
    setActive(legs.length);
    setEditing(true);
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
      flyTo(...[leg.from, leg.to].filter((x): x is string => !!x));
    }
  }

  function clearAll() {
    setLegs([{}]);
    setGaps([]);
    setActive(0);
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
  // phones: once every leg in the trip is complete, fold the form into a summary line so the map stays visible
  useEffect(() => {
    if (done.length && done.length === legs.length) setEditing(false);
  }, [done, legs.length]);
  const collapsed = done.length > 0 && !editing;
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
    setToast(null);
    flyTo(...f.legs.flatMap((l) => [l.from, l.to]));
  }

  const bestId = options ? cheapest(options) : null;
  const bestKey = (bestId ?? "regular") as "regular" | "day40" | "joint45";
  const bestTotal = options?.find((o) => o.id === bestId)?.total ?? 0;
  const activeLeg = legs[active] ?? {};
  const prompt = !activeLeg.from ? t(lang, "tapOrigin") : !activeLeg.to ? t(lang, "tapDest") : t(lang, "mapHelp");

  const hasSheet = !!options || favorites.length > 0;

  const toggleLine = (id: string) =>
    setHidden((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  const groups = ["BTS", "MRT", "SRT"].map((key) => ({
    key,
    lines: LINES.filter((l) => {
      const op = familyById.get(l.family)!.operator;
      return (op === "MRTA" ? "MRT" : op) === key;
    }),
  }));
  const [filterOpen, setFilterOpen] = useState(false);
  const shownLines = LINES.length - hidden.size;
  const filterBody = (
    <div className="space-y-2.5 pb-1">
      <button
        type="button"
        onClick={() => setHidden(hidden.size === 0 ? new Set(LINES.map((l) => l.id)) : new Set())}
        className="h-9 text-[13px] font-medium text-accent lg:h-auto lg:text-xs"
      >
        {hidden.size === 0 ? t(lang, "mapHideAll") : t(lang, "mapShowAll")}
      </button>
      {groups.map((g) => (
        <div key={g.key}>
          <p className="num mb-1 text-xs font-semibold text-mute lg:text-[11px]">{g.key}</p>
          <div className="flex flex-wrap gap-1.5">
            {g.lines.map((l) => {
              const off = hidden.has(l.id);
              return (
                <button
                  key={l.id}
                  type="button"
                  aria-pressed={!off}
                  onClick={() => toggleLine(l.id)}
                  className={`flex h-11 items-center gap-1.5 rounded-full border border-line px-3 text-[14px] font-medium hover:bg-soft lg:h-9 lg:text-[13px] ${off ? "bg-transparent text-mute line-through opacity-70" : "bg-card"}`}
                >
                  <span aria-hidden className="h-2.5 w-2.5 rounded-full" style={{ background: off ? "transparent" : l.color, boxShadow: `inset 0 0 0 2px ${l.color}` }} />
                  {l.name[lang]}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
  const lineFilter = (
    <div className="mt-3 hidden border-t border-line pt-2 lg:block">
      <button
        type="button"
        aria-expanded={filterOpen}
        onClick={() => setFilterOpen((v) => !v)}
        className="flex h-10 w-full items-center justify-between rounded-xl px-1 text-[13px] font-medium hover:bg-soft"
      >
        <span className="flex items-center gap-2">
          <span aria-hidden className="flex -space-x-1">
            {["#2E9E4F", "#1E50A0", "#B3202A"].map((c) => (
              <span key={c} className="h-3 w-3 rounded-full ring-2 ring-[var(--card)]" style={{ background: c }} />
            ))}
          </span>
          {t(lang, "mapLines")}
          <span className="num text-mute">
            {shownLines}/{LINES.length}
          </span>
        </span>
        <span aria-hidden className={`text-mute transition-transform ${filterOpen ? "rotate-180" : ""}`}>
          ▾
        </span>
      </button>
      {filterOpen && <div className="mt-1">{filterBody}</div>}
    </div>
  );

  const toggles = (
    <div className="flex shrink-0 items-center gap-1.5">
      <ThemeToggle lang={lang} />
      <div role="group" aria-label="language" className="flex rounded-xl border border-line bg-page p-0.5 text-sm">
        {(["th", "en"] as Lang[]).map((l) => (
          <button
            key={l}
            type="button"
            onClick={() => setLang(l)}
            aria-pressed={lang === l}
            className={`num h-8 w-10 rounded-lg text-[13px] font-medium ${lang === l ? "bg-card text-accent shadow-sm" : "text-mute"}`}
          >
            {l === "th" ? "ไทย" : "EN"}
          </button>
        ))}
      </div>
    </div>
  );

  return (
    <div className="relative">
      <div
        className={`relative h-[100dvh] min-h-[520px] overflow-hidden lg:[--sheet-h:0px] ${hasSheet ? "[--sheet-h:4.5rem]" : "[--sheet-h:0px]"}`}
      >
        <GeoMap lang={lang} legs={legs} active={active} hiddenLines={hidden} flyTo={fly} onPick={pick} />

        {/* phones: the line filter lives behind a layers button next to the zoom controls */}
        <button
          type="button"
          aria-label={t(lang, "mapLines")}
          aria-expanded={layersOpen}
          onClick={() => setLayersOpen((v) => !v)}
          style={{ bottom: "calc(14.75rem + var(--sheet-h, 0px))" }}
          className="absolute right-3 z-[500] grid h-11 w-11 place-items-center rounded-full border border-line bg-card shadow-card hover:bg-soft lg:hidden"
        >
          <svg aria-hidden width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">
            <path d="m10 3 7 3.5-7 3.5-7-3.5ZM3 10l7 3.5 7-3.5M3 13.5 10 17l7-3.5" />
          </svg>
        </button>
        {layersOpen && (
          <div
            role="dialog"
            aria-label={t(lang, "mapLines")}
            style={{ bottom: "calc(14.75rem + var(--sheet-h, 0px))" }}
            className="absolute inset-x-3 z-[620] max-h-[55dvh] overflow-y-auto rounded-2xl border border-line bg-card p-3 pr-16 shadow-card lg:hidden"
          >
            <div className="mb-1 flex items-center justify-between">
              <span className="text-[15px] font-semibold">{t(lang, "mapLines")}</span>
              <button type="button" aria-label={t(lang, "close")} onClick={() => setLayersOpen(false)} className="grid h-11 w-11 place-items-center text-xl text-mute">
                ×
              </button>
            </div>
            {filterBody}
          </div>
        )}

        {/* Google-Maps style: on desktop the form and the results float on the left, the line chips run along the top and the toggles sit top right;
            on phones the form and chips float on top and the results are a bottom sheet. */}
        <div className="absolute right-4 top-4 z-[600] hidden rounded-2xl border border-line bg-card p-1 shadow-card lg:block">{toggles}</div>

        <div className="contents lg:no-scrollbar lg:pointer-events-none lg:absolute lg:bottom-4 lg:left-4 lg:top-4 lg:z-[600] lg:flex lg:w-[440px] lg:flex-col lg:gap-3 lg:overflow-y-auto lg:overscroll-contain">
          <div id="topstack" className="no-scrollbar absolute inset-x-3 top-3 z-[600] max-h-[calc(100dvh-6rem)] space-y-2 overflow-y-auto lg:pointer-events-auto lg:static lg:inset-auto lg:max-h-none lg:overflow-visible">
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-line bg-card/95 py-1.5 pl-2.5 pr-1.5 shadow-card backdrop-blur lg:justify-start lg:rounded-full lg:py-2 lg:pr-4">
              <div className="flex min-w-0 items-center gap-2.5">
                <Logo size={30} />
                <h1 className="truncate text-[16px] font-semibold leading-tight">{t(lang, "title")}</h1>
              </div>
              <div className="lg:hidden">{toggles}</div>
            </div>

            <TripForm
              lang={lang}
              leg={legs[0] ?? {}}
              hasMoreLegs={legs.length > 1}
              passenger={passenger}
              trips={trips}
              canSwap={done.length > 0}
              canCalculate={done.length > 0}
              onFrom={setFrom}
              onTo={(id) => setLegTo(0, id)}
              onFocusField={() => setActive(0)}
              onSwap={swapTrip}
              onPassenger={setPassenger}
              onTrips={setTrips}
              onCalculate={goToPrices}
              legs={
                legs[0]?.to ? (
                  <LegList
                      lang={lang}
                      legs={legs}
                      gaps={gaps}
                      active={active}
                      startAt={1}
                      compact
                      onActivate={activate}
                      onFocusLeg={setActive}
                      onTo={setLegTo}
                      onRemove={removeLeg}
                      onGap={(i, m) => setGaps(gaps.map((g, k) => (k === i ? m : g)))}
                      onAddLeg={addLeg}
                    />
                ) : null
              }
              footer={lineFilter}
              collapsed={collapsed}
              onExpand={() => setEditing(true)}
              extraLegs={legs.length - 1}
              onClear={clearAll}
            />
            <p className={`${collapsed && !toast ? "hidden lg:block " : ""}rounded-xl bg-card/90 px-3 py-1.5 text-[13px] text-mute lg:text-xs shadow-card backdrop-blur lg:bg-card lg:shadow-card`} aria-live="polite">
              {toast ?? prompt}
            </p>
          </div>

          <section
            aria-label={t(lang, "compare")}
            className={`fixed inset-x-0 bottom-0 z-[650] rounded-t-3xl border-t border-line bg-card shadow-card lg:pointer-events-auto lg:static lg:z-auto lg:rounded-3xl lg:border lg:p-3 ${hasSheet ? "" : "hidden lg:block"}`}
          >
            <button
              type="button"
              aria-expanded={sheet}
              onClick={() => setSheet((v) => !v)}
              className="flex h-[4.5rem] w-full flex-col items-center justify-center gap-1 px-4 pb-[env(safe-area-inset-bottom)] lg:hidden"
            >
              <span aria-hidden className="h-1 w-10 rounded-full bg-line" />
              {options ? (
                <span className="flex w-full items-center justify-between">
                  <span className="text-left text-sm">
                    <span className="block text-xs text-mute">{t(lang, "best")}</span>
                    {t(lang, bestKey)}
                  </span>
                  <span className="num text-3xl font-semibold">
                    {bestTotal} <span className="text-xs font-normal text-mute">{t(lang, "baht")}</span>
                  </span>
                </span>
              ) : (
                <span className="text-sm font-medium">{t(lang, "favTitle")}</span>
              )}
            </button>

            <div className={`${sheet ? "flex" : "hidden"} max-h-[80dvh] flex-col gap-4 overflow-y-auto overscroll-contain px-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] lg:block lg:max-h-none lg:space-y-5 lg:overflow-visible lg:px-0 lg:pb-0`}>
              <div className="order-2 flex flex-wrap items-center gap-2 px-1 text-[13px] lg:order-none lg:text-xs">
                <button
                  type="button"
                  onClick={saveFavorite}
                  disabled={!currentKey || (currentKey !== null && favorites.includes(currentKey)) || favorites.length >= MAX_FAVORITES}
                  title={favorites.length >= MAX_FAVORITES ? t(lang, "favFull") : undefined}
                  className="flex h-11 items-center gap-1.5 rounded-xl border lg:h-9 border-line bg-card px-3 font-medium hover:bg-soft disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-card"
                >
                  <span aria-hidden>{currentKey && favorites.includes(currentKey) ? "★" : "☆"}</span>
                  {currentKey && favorites.includes(currentKey) ? t(lang, "favSaved") : t(lang, "favSave")}
                </button>
                <button
                  type="button"
                  onClick={shareLink}
                  disabled={!done.length}
                  className="h-11 rounded-xl border border-line bg-card px-3 font-medium lg:h-9 hover:bg-soft disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-card"
                >
                  {t(lang, "share")}
                </button>
                <p role="status" aria-live="polite" className="w-full text-xs text-good empty:hidden">
                  {shareNote}
                </p>
              </div>

              <div className="order-3 lg:order-none"><FavoritesPanel
                lang={lang}
                favorites={favorites}
                currentKey={currentKey}
                onLoad={loadFavorite}
                onRemove={(k) => updateFavorites(favorites.filter((f) => f !== k))}
              /></div>

              <div id="compare" className="order-1 scroll-mt-4 lg:order-none">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-1">
                  <h2 className="text-[15px] font-semibold">{t(lang, "compare")}</h2>
                  <div className="flex items-center gap-1.5 text-xs text-mute">
                    <span>{t(lang, "daysPerMonth")}</span>
                    <button
                      type="button"
                      aria-label={t(lang, "daysLess")}
                      onClick={() => setDays((d) => Math.max(1, d - 1))}
                      disabled={days <= 1}
                      className="num grid h-11 w-11 place-items-center rounded-xl border lg:h-9 lg:w-9 border-line bg-card text-base text-ink hover:bg-soft disabled:opacity-40"
                    >
                      −
                    </button>
                    <span className="num w-12 text-center text-sm font-medium text-ink" aria-live="polite">
                      {days} {t(lang, "days")}
                    </span>
                    <button
                      type="button"
                      aria-label={t(lang, "daysMore")}
                      onClick={() => setDays((d) => Math.min(31, d + 1))}
                      disabled={days >= 31}
                      className="num grid h-11 w-11 place-items-center rounded-xl border lg:h-9 lg:w-9 border-line bg-card text-base text-ink hover:bg-soft disabled:opacity-40"
                    >
                      +
                    </button>
                  </div>
                </div>
                <ComparePanel lang={lang} options={options} trips={trips} passenger={passenger} days={days} />
              </div>

              <details className="order-4 rounded-3xl border border-line bg-card p-4 text-xs leading-relaxed text-mute">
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
              <a href="#faq-title" className="order-5 block px-1 py-2 text-center text-[13px] text-mute underline underline-offset-4 lg:hidden">
                {t(lang, "faqLink")} ↓
              </a>
            </div>
          </section>
        </div>
      </div>

      {/* The map takes the wheel, so the FAQ below is reached with this link. */}
      <a
        href="#faq-title"
        className="absolute bottom-3 left-1/2 z-[700] hidden -translate-x-1/2 rounded-full border border-line bg-card/95 px-3 py-1 text-xs text-mute shadow-card backdrop-blur hover:text-ink lg:block"
      >
        {t(lang, "faqLink")} ↓
      </a>
    </div>
  );
}
