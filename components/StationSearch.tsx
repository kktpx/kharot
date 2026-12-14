"use client";

import { useMemo, useState } from "react";
import { STATIONS } from "@/data/stations";
import { familyById, lineById } from "@/lib/route";
import { t } from "@/lib/i18n";
import type { Lang } from "@/lib/types";

export default function StationSearch({ lang, onPick }: { lang: Lang; onPick: (id: string) => void }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);

  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return [];
    return STATIONS.filter(
      (st) => st.name.th.toLowerCase().includes(s) || st.name.en.toLowerCase().includes(s) || st.code.toLowerCase() === s,
    ).slice(0, 8);
  }, [q]);

  return (
    <div className="relative">
      <label className="sr-only" htmlFor="station-search">
        {t(lang, "search")}
      </label>
      <div className="flex items-center gap-2 rounded-xl border border-line bg-card px-3">
        <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden className="text-mute">
          <circle cx="9" cy="9" r="6" stroke="currentColor" strokeWidth="2" />
          <path d="m14 14 4 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <input
          id="station-search"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          placeholder={t(lang, "searchHint")}
          autoComplete="off"
          className="h-11 w-full bg-transparent text-[15px] outline-none placeholder:text-mute/70"
        />
      </div>
      {open && q.trim() && (
        <ul className="absolute z-20 mt-1 max-h-72 w-full overflow-auto rounded-xl border border-line bg-card py-1 shadow-card">
          {results.length === 0 && <li className="px-3 py-2 text-sm text-mute">{t(lang, "noResult")}</li>}
          {results.map((st) => {
            const line = lineById.get(st.lineId)!;
            return (
              <li key={st.id}>
                <button
                  type="button"
                  className="flex min-h-[44px] w-full items-center gap-3 px-3 text-left text-sm hover:bg-soft"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    onPick(st.id);
                    setQ("");
                    setOpen(false);
                  }}
                >
                  <span aria-hidden className="h-3 w-3 shrink-0 rounded-full" style={{ background: line.color }} />
                  <span className="font-medium">{st.name[lang]}</span>
                  <span className="num text-xs text-mute">{st.code}</span>
                  <span className="ml-auto text-xs text-mute">{familyById.get(line.family)!.name[lang]}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
