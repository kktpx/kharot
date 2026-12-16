"use client";

import { POLICIES } from "@/data/policies";
import { cheapest, type OptionResult } from "@/lib/fare";
import { familyById, stationById } from "@/lib/route";
import { monthly } from "@/lib/share";
import { t, type Key } from "@/lib/i18n";
import { CONCESSIONS } from "@/data/fares";
import type { Lang, OptionId, Passenger } from "@/lib/types";

const META: Record<OptionId, { name: Key; note: Key }> = {
  regular: { name: "regular", note: "regularNote" },
  day40: { name: "day40", note: "day40Note" },
  joint45: { name: "joint45", note: "joint45Note" },
};

export default function ComparePanel({
  lang,
  options,
  trips,
  passenger,
  days,
}: {
  lang: Lang;
  options: OptionResult[] | null;
  trips: 1 | 2;
  passenger: Passenger;
  days: number;
}) {
  if (!options) {
    return (
      <p className="rounded-xl border border-dashed border-line bg-card p-6 text-center text-sm text-mute">
        {t(lang, "empty")}
      </p>
    );
  }
  const best = cheapest(options);
  const regularTotal = options[0].total;
  const anyEstimate = options[0].perLeg.some((p) => p.unit.estimate);
  const units = options[0].perLeg.map((p) => p.unit);
  const someNoConcession = passenger !== "adult" && units.some((u) => u.noConcession);
  const cards = new Set(
    passenger === "adult"
      ? []
      : units
          .filter((u) => u.discounted)
          .map((u) => CONCESSIONS[passenger][u.family]!.card[lang]),
  );

  return (
    <div>
      {passenger !== "adult" && (someNoConcession || cards.size > 0) && (
        <div className="mb-3 space-y-1 rounded-xl border border-warn-line bg-warn-bg px-3 py-2 text-[13px] lg:text-xs leading-relaxed text-warn-ink">
          {[...cards].map((c) => (
            <p key={c}>{t(lang, "concessionCard", { card: c })}</p>
          ))}
          {someNoConcession && (
            <p>{t(lang, "noConcessionNote", { who: t(lang, passenger === "student" ? "whoStudent" : "whoSenior") })}</p>
          )}
        </div>
      )}
      <ul className="grid gap-3">
        {options.map((o) => {
          const isBest = o.id === best;
          const saved = regularTotal - o.total;
          return (
            <li
              key={o.id}
              className={`rounded-3xl border bg-card p-4 shadow-card ${isBest ? "border-good ring-1 ring-good" : "border-line"}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="flex flex-wrap items-center gap-2 text-[15px] font-semibold">
                    {t(lang, META[o.id].name)}
                    {isBest && (
                      <span className="rounded-full bg-goodsoft px-2 py-0.5 text-xs lg:text-[11px] font-semibold text-good">
                        {t(lang, "best")}
                      </span>
                    )}
                  </h3>
                  <p className="mt-0.5 text-[13px] lg:text-xs leading-snug text-mute">{t(lang, META[o.id].note)}</p>
                </div>
                <div className="shrink-0 text-right">
                  <div className="num text-3xl font-semibold leading-none tracking-tight">{o.total}</div>
                  <div className="mt-1 text-[13px] lg:text-xs text-mute">{t(lang, "baht")}</div>
                  <div className="num mt-1.5 text-[13px] lg:text-xs font-medium text-ink">
                    ≈ {monthly(o.total, days).toLocaleString("en-US")} <span className="font-normal text-mute">{t(lang, "perMonth")}</span>
                  </div>
                </div>
              </div>

              <dl className="mt-3 space-y-1 border-t border-line pt-3 text-[13px]">
                {o.perLeg.map((p, i) => (
                  <div key={i} className="flex items-baseline justify-between gap-3">
                    <dt className="flex min-w-0 items-center gap-1.5 text-mute">
                      <span aria-hidden className="h-2 w-2 shrink-0 rounded-full" style={{ background: familyById.get(p.unit.family)!.color }} />
                      <span className="truncate">
                        {stationById.get(p.unit.from)!.name[lang]} → {stationById.get(p.unit.to)!.name[lang]}
                      </span>
                    </dt>
                    <dd className="num whitespace-nowrap">
                      {p.unit.fare}
                      {p.unit.estimate && <sup className="ml-0.5 text-[9px] text-mute">{t(lang, "estimateTag")}</sup>}
                    </dd>
                  </div>
                ))}
                {trips === 2 && (
                  <div className="flex justify-between text-mute">
                    <dt>{t(lang, "roundTripX2")}</dt>
                    <dd className="num">{o.perLeg.reduce((s, p) => s + p.unit.fare, 0) * 2}</dd>
                  </div>
                )}
                {o.id !== "regular" && (
                  <div className="flex justify-between pt-1 font-medium text-good">
                    <dt>{t(lang, "discount")}</dt>
                    <dd className="num">{saved > 0 ? `−${saved}` : "0"}</dd>
                  </div>
                )}
              </dl>

              {o.id === "day40" && o.cap && (
                <p className="mt-2 rounded-lg bg-page px-3 py-2 text-[13px] lg:text-xs leading-relaxed text-mute">
                  {t(lang, "dayCapExplain", { limit: o.cap.limit })}
                </p>
              )}
              {passenger !== "adult" && o.id === "day40" && (
                <p className="mt-2 text-[13px] lg:text-xs text-mute">{passenger === "student" ? t(lang, "capStudentNote") : t(lang, "capUnconfirmed")}</p>
              )}
              {passenger !== "adult" && o.id === "joint45" && <p className="mt-2 text-[13px] lg:text-xs text-mute">{t(lang, "jointRiderNote")}</p>}
              {(o.id === "joint45" || o.id === "day40") && (
                <p className="mt-2 rounded-lg bg-soft px-3 py-2 text-[13px] lg:text-xs leading-relaxed text-accent">{t(lang, "needCard")}</p>
              )}
              {o.id === "joint45" && (
                <div className="mt-2 rounded-lg border border-line px-3 py-2 text-[13px] lg:text-xs leading-relaxed">
                  <p className="mb-1 font-semibold text-ink">{t(lang, "payHowTitle")}</p>
                  {saved > 0 ? (
                    t(lang, "payHowSteps", { charged: regularTotal, refund: saved, total: o.total })
                      .split("\n")
                      .map((line, i) => (
                        <p key={i} className="num text-mute">
                          {line}
                        </p>
                      ))
                  ) : (
                    <p className="num text-mute">{t(lang, "payHowNoRefund", { total: o.total })}</p>
                  )}
                  <p className="mt-1 text-xs lg:text-[11px] text-mute/80">{t(lang, "payHowSource")}</p>
                </div>
              )}
              {o.id === "joint45" && o.groups && (
                <div className="mt-2 space-y-1 rounded-lg bg-page px-3 py-2 text-[13px] lg:text-xs leading-relaxed text-mute">
                  {o.groups.map((g, i) => (
                    <div key={i}>
                    <p className="num">
                      {g.waived > 0
                        ? t(lang, "jointExplain", { sum: g.sum, waived: g.waived, net: g.sum - g.waived, max: POLICIES.joint.max })
                        : t(lang, "jointExplainSolo", { sum: g.sum, max: POLICIES.joint.max })}
                    </p>
                    {o.groups!.length > 1 || g.minutes > 0 ? (
                      <p className="num text-xs lg:text-[11px] text-mute/80">
                        {t(lang, "journeyTime", { n: g.minutes, max: POLICIES.joint.maxJourneyMin })}
                        {o.groups![i + 1]?.splitBy === "duration" && <> · {t(lang, "splitDuration")}</>}
                      </p>
                    ) : null}
                    </div>
                  ))}
                  {(o.journeys ?? 0) > 1 && <p>{t(lang, "journeys", { n: o.journeys! })}</p>}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-[13px] lg:text-xs leading-relaxed text-mute">{t(lang, "asIf")}</p>
      {anyEstimate && <p className="mt-1 text-[13px] lg:text-xs leading-relaxed text-mute">{t(lang, "estimateNote")}</p>}
    </div>
  );
}
