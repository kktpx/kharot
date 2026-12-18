"use client";

import { useId, useMemo, useRef, useState } from "react";
import { STATIONS } from "@/data/stations";
import { familyById, familyOf, lineById, stationById } from "@/lib/route";
import { t } from "@/lib/i18n";
import type { FamilyId, Lang } from "@/lib/types";

interface Props {
  lang: Lang;
  label: string;
  placeholder: string;
  value?: string;
  /** only offer stations of this family (a leg cannot change lines) */
  scope?: FamilyId;
  /** a station that must not be offered, e.g. the origin when picking the destination */
  exclude?: string;
  disabled?: boolean;
  /** shows the station at full contrast as non-editable (used for transfer origins) */
  locked?: boolean;
  hint?: string;
  onPick: (stationId: string) => void;
  onFocus?: () => void;
}

/** Type-ahead station picker: shows the chosen station, opens a list while you type. */
export default function StationField({ lang, label, placeholder, value, scope, exclude, disabled, locked, hint, onPick, onFocus }: Props) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [idx, setIdx] = useState(0);
  const inputId = useId();
  const listId = useId();
  const input = useRef<HTMLInputElement>(null);

  const station = value ? stationById.get(value) : undefined;
  const line = station ? lineById.get(station.lineId) : undefined;

  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    const pool = STATIONS.filter((st) => st.id !== exclude && (!scope || familyOf(st.id) === scope));
    if (!s) return scope ? pool : [];
    return pool
      .filter((st) => st.name.th.toLowerCase().includes(s) || st.name.en.toLowerCase().includes(s) || st.code.toLowerCase() === s)
      .slice(0, 8);
  }, [q, scope, exclude]);

  function choose(id: string) {
    onPick(id);
    setQ("");
    setOpen(false);
    input.current?.blur();
  }

  function onKey(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setIdx((i) => Math.min(results.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setIdx((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter" && open && results[idx]) {
      e.preventDefault();
      choose(results[idx].id);
    } else if (e.key === "Escape") {
      setOpen(false);
      input.current?.blur();
    }
  }

  return (
    <div className="relative">
      <div className={`flex items-center gap-3.5 px-4 py-3 ${disabled ? "opacity-60" : ""}`}>
        <span
          aria-hidden
          className="h-5 w-5 shrink-0 rounded-full border-[3px] bg-card"
          style={{ borderColor: line?.color ?? "var(--mute)" }}
        />
        <div className="min-w-0 flex-1">
          <label htmlFor={inputId} className="block text-xs text-mute">
            {label}
          </label>
          <input
            ref={input}
            id={inputId}
            role="combobox"
            aria-expanded={open}
            aria-controls={listId}
            aria-autocomplete="list"
            autoComplete="off"
            disabled={disabled}
            readOnly={locked}
            value={!locked && open ? q : (station?.name[lang] ?? "")}
            placeholder={!locked && open && station ? station.name[lang] : placeholder}
            onChange={(e) => {
              if (locked) return;
              setQ(e.target.value);
              setIdx(0);
              setOpen(true);
            }}
            onFocus={() => {
              onFocus?.();
              if (locked) return;
              setQ("");
              setIdx(0);
              setOpen(true);
            }}
            onBlur={() => setTimeout(() => setOpen(false), 120)}
            onKeyDown={(e) => {
              if (!locked) onKey(e);
            }}
            // 17px keeps iOS Safari from zooming the page when the field is focused
            className="block w-full truncate bg-transparent text-[17px] font-semibold leading-snug outline-none placeholder:font-normal placeholder:text-mute/70"
          />
        </div>
      </div>

      {open && !disabled && !locked && (results.length > 0 || q.trim()) && (
        <ul
          id={listId}
          role="listbox"
          className="absolute inset-x-0 top-full z-30 mt-1 max-h-72 overflow-auto rounded-2xl border border-line bg-card py-1 shadow-card"
        >
          {hint && !q.trim() && <li className="px-4 py-2 text-xs text-mute">{hint}</li>}
          {results.length === 0 && <li className="px-4 py-3 text-sm text-mute">{t(lang, "noResult")}</li>}
          {results.map((st, i) => {
            const ln = lineById.get(st.lineId)!;
            return (
              <li key={st.id} role="option" aria-selected={i === idx}>
                <button
                  type="button"
                  className={`flex min-h-[48px] w-full items-center gap-3 px-4 text-left text-[15px] hover:bg-soft ${i === idx ? "bg-soft" : ""}`}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => choose(st.id)}
                >
                  <span aria-hidden className="h-3 w-3 shrink-0 rounded-full" style={{ background: ln.color }} />
                  <span className="font-medium">{st.name[lang]}</span>
                  <span className="num text-xs text-mute">{st.code}</span>
                  {!scope && <span className="ml-auto text-xs text-mute">{familyById.get(ln.family)!.name[lang]}</span>}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
