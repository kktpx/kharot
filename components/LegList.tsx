"use client";

import { POLICIES } from "@/data/policies";
import { connectionsFrom, familyById, familyOf, findPath, hubOf, stationById } from "@/lib/route";
import { t } from "@/lib/i18n";
import type { Lang } from "@/lib/types";
import type { LegDraft } from "@/lib/tripMarks";

interface Props {
  lang: Lang;
  legs: LegDraft[];
  gaps: number[];
  active: number;
  onActivate: (i: number) => void;
  onRemove: (i: number) => void;
  onGap: (i: number, minutes: number) => void;
  onAddLeg: (stationId: string) => void;
  /** rows before this index are shown elsewhere (the trip form), so they are not drawn here */
  startAt?: number;
  /** inside the trip card: lighter, and silent when there is nothing to add */
  compact?: boolean;
}

export default function LegList({ lang, legs, gaps, active, onActivate, onRemove, onGap, onAddLeg, startAt = 0, compact = false }: Props) {
  const last = legs[legs.length - 1];
  const conns = last?.to ? connectionsFrom(last.to) : [];
  if (compact && !last?.to) return null;
  if (compact && conns.length === 0 && legs.length <= startAt) return null;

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
                  className={`flex min-h-[64px] flex-1 items-stretch rounded-xl border ${
                    isActive ? "border-accent bg-soft/60" : "border-line bg-card"
                  }`}
                >
                  <button type="button" onClick={() => onActivate(i)} aria-current={isActive} className="flex-1 px-3 py-2.5 text-left">
                    <span className="flex flex-wrap items-center gap-x-2 text-[13px] lg:text-xs text-mute">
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
                    </span>
                    <span className="mt-0.5 block text-[15px] leading-snug">
                      <span className={leg.from ? "font-medium" : "text-mute"}>
                        {leg.from ? stationById.get(leg.from)!.name[lang] : t(lang, "tapOrigin")}
                      </span>
                      <span className="px-1.5 text-mute">→</span>
                      <span className={leg.to ? "font-medium" : "text-mute"}>
                        {leg.to ? stationById.get(leg.to)!.name[lang] : leg.from ? t(lang, "tapDest") : "…"}
                      </span>
                    </span>
                    {isActive && i > 0 && !leg.to && (
                      <span className="mt-1 block text-[13px] lg:text-xs text-mute">{t(lang, "lockedFrom")}</span>
                    )}
                  </button>
                  {i > 0 && (
                    <button
                      type="button"
                      onClick={() => onRemove(i)}
                      aria-label={t(lang, "remove")}
                      className="w-11 text-mute hover:text-ink"
                    >
                      ✕
                    </button>
                  )}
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
