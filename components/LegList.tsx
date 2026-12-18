"use client";

import { POLICIES } from "@/data/policies";
import { connectionsFrom, familyById, familyOf, findPath, hubOf, stationById } from "@/lib/route";
import { t } from "@/lib/i18n";
import type { Lang } from "@/lib/types";
import type { LegDraft } from "@/lib/tripMarks";
import StationField from "./StationField";

interface Props {
  lang: Lang;
  legs: LegDraft[];
  gaps: number[];
  active: number;
  onActivate: (i: number) => void;
  onFocusLeg?: (i: number) => void;
  onTo: (i: number, stationId: string) => void;
  onRemove: (i: number) => void;
  onGap: (i: number, minutes: number) => void;
  onAddLeg: (stationId: string) => void;
  /** rows before this index are shown elsewhere (the trip form), so they are not drawn here */
  startAt?: number;
  /** inside the trip card: lighter, and silent when there is nothing to add */
  compact?: boolean;
}

export default function LegList({ lang, legs, gaps, active, onActivate, onFocusLeg, onTo, onRemove, onGap, onAddLeg, startAt = 0, compact = false }: Props) {
  const last = legs[legs.length - 1];
  const conns = last?.to ? connectionsFrom(last.to) : [];
  if (compact && legs.length <= startAt && conns.length === 0) return null;

  return (
    <div className={compact ? "mt-3 rounded-2xl bg-page p-3" : undefined}>
      {compact && <h2 className="mb-2 text-[13px] font-semibold">{t(lang, "legsTitle")}</h2>}
      <ol>
        {legs.map((leg, i) => {
          if (i < startAt) return null;
          const fam = leg.from ? familyById.get(familyOf(leg.from))! : null;
          const hops = leg.from && leg.to ? findPath(leg.from, leg.to)?.hops : undefined;
          const isActive = i === active;
          const gap = gaps[i - 1] ?? POLICIES.defaultTransferMin;
          const hub = leg.from ? hubOf(leg.from) : undefined;

          return (
            <li key={i}>
              {i > 0 && (
                <div className="ml-[15px] flex items-center gap-3 border-l-2 border-dashed border-line py-2 pl-6">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] lg:text-xs text-mute">
                    <span className="font-medium text-ink">{t(lang, "transfer")}</span>
                    {hub && (
                      <span>
                        {t(lang, "walk")} {hub.walkMin} {t(lang, "min")}
                      </span>
                    )}
                    <span className="flex items-center gap-1.5">
                      {t(lang, "gapLabel")}
                      <button
                        type="button"
                        aria-label="−5 min"
                        className="num grid h-11 w-11 place-items-center rounded-lg lg:h-8 lg:w-8 border border-line bg-card text-base text-ink hover:bg-soft"
                        onClick={() => onGap(i - 1, Math.max(0, gap - 5))}
                      >
                        −
                      </button>
                      <span className="num w-12 text-center text-sm font-medium text-ink">
                        {gap} {t(lang, "min")}
                      </span>
                      <button
                        type="button"
                        aria-label="+5 min"
                        className="num grid h-11 w-11 place-items-center rounded-lg lg:h-8 lg:w-8 border border-line bg-card text-base text-ink hover:bg-soft"
                        onClick={() => onGap(i - 1, Math.min(120, gap + 5))}
                      >
                        +
                      </button>
                    </span>
                    {gap > POLICIES.joint.transferWindowMin && (
                      <span className="text-warn-ink">{t(lang, "longGap")}</span>
                    )}
                  </div>
                </div>
              )}

              <div className="flex items-stretch gap-3">
                <span
                  className="num mt-3 grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-semibold text-white"
                  style={{ background: fam?.color ?? "#94a3b8" }}
                >
                  {i + 1}
                </span>
                <div
                  className={`min-w-0 flex-1 rounded-2xl border bg-card ${
                    isActive ? "border-accent" : "border-line"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 border-b border-line/60 px-3 py-1.5">
                    <button type="button" onClick={() => onActivate(i)} aria-current={isActive} className="flex flex-1 flex-wrap items-center gap-x-2 text-left text-[13px] text-mute lg:text-xs">
                      {fam && (
                        <span className="font-medium" style={{ color: fam.color }}>
                          {fam.name[lang]}
                        </span>
                      )}
                      {hops !== undefined && (
                        <span className="num">
                          {hops} {t(lang, "stops")}
                        </span>
                      )}
                    </button>
                    {i > 0 && (
                      <button
                        type="button"
                        onClick={() => onRemove(i)}
                        aria-label={t(lang, "remove")}
                        className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-mute hover:bg-soft hover:text-ink"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                  <StationField
                    lang={lang}
                    label={t(lang, "from")}
                    placeholder={t(lang, "fromPlaceholder")}
                    value={leg.from}
                    locked
                    onPick={() => {}}
                    onFocus={() => onFocusLeg?.(i)}
                  />
                  <div aria-hidden className="mx-4 flex items-center gap-3.5">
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
                    onPick={(id) => onTo(i, id)}
                    onFocus={() => onFocusLeg?.(i)}
                  />
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      <div className={`mt-3 ${legs.length > startAt ? "pl-11" : ""}`}>
        {!last?.to ? (
          <p className="text-[13px] lg:text-xs text-mute">{t(lang, "needDest")}</p>
        ) : conns.length === 0 ? (
          compact ? null : <p className="text-[13px] lg:text-xs text-mute">{t(lang, "noConnection")}</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {conns.map((c) => (
              <button
                key={c.stationId}
                type="button"
                onClick={() => onAddLeg(c.stationId)}
                className="flex min-h-[40px] items-center gap-2 rounded-full border border-line bg-card px-3.5 text-sm font-medium hover:border-accent hover:bg-soft"
              >
                <span aria-hidden className="h-2.5 w-2.5 rounded-full" style={{ background: familyById.get(c.family)!.color }} />
                <span>
                  + {t(lang, "changeTo")}
                  {lang === "en" ? " " : ""}
                  {familyById.get(c.family)!.name[lang]}
                </span>
                <span className="text-[13px] lg:text-xs font-normal text-mute">
                  {t(lang, "atHub")} {stationById.get(c.stationId)!.name[lang]}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
