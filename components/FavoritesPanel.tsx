"use client";

import { MAX_FAVORITES, favoriteLabel } from "@/lib/favorites";
import { t } from "@/lib/i18n";
import type { Lang } from "@/lib/types";

interface Props {
  lang: Lang;
  favorites: string[];
  /** encoded form of the trip on screen, or null when no leg is complete */
  currentKey: string | null;
  onSave: () => void;
  onLoad: (key: string) => void;
  onRemove: (key: string) => void;
}

export default function FavoritesPanel({ lang, favorites, currentKey, onSave, onLoad, onRemove }: Props) {
  const items = favorites.map((key) => ({ key, info: favoriteLabel(key, lang) })).filter((x) => x.info);
  const saved = currentKey !== null && favorites.includes(currentKey);
  const full = items.length >= MAX_FAVORITES;

  return (
    <div className="mb-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h3 className="text-xs font-medium text-mute">{t(lang, "favTitle")}</h3>
        <button
          type="button"
          onClick={onSave}
          disabled={currentKey === null || saved || full}
          title={full && !saved ? t(lang, "favFull") : undefined}
          className="flex h-8 items-center gap-1 rounded-lg border border-line px-2.5 text-xs font-medium text-ink hover:bg-soft disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent"
        >
          <span aria-hidden>{saved ? "★" : "☆"}</span>
          {saved ? t(lang, "favSaved") : t(lang, "favSave")}
        </button>
      </div>
      {items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line px-3 py-2.5 text-xs text-mute">{t(lang, "favEmpty")}</p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {items.map(({ key, info }) => (
            <li key={key} className={`flex items-center rounded-full border ${key === currentKey ? "border-accent bg-soft" : "border-line bg-card"}`}>
              <button type="button" onClick={() => onLoad(key)} className="min-h-[36px] max-w-[220px] truncate pl-3.5 pr-2 text-[13px] font-medium">
                {info!.label}
                {info!.trip.legs.length > 1 && <span className="num ml-1.5 text-[11px] font-normal text-mute">×{info!.trip.legs.length}</span>}
              </button>
              <button
                type="button"
                onClick={() => onRemove(key)}
                aria-label={`${t(lang, "favRemove")}: ${info!.label}`}
                className="grid h-9 w-8 place-items-center text-xs text-mute hover:text-ink"
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
