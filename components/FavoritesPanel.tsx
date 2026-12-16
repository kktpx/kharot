"use client";

import { favoriteLabel } from "@/lib/favorites";
import { t } from "@/lib/i18n";
import type { Lang } from "@/lib/types";

interface Props {
  lang: Lang;
  favorites: string[];
  /** encoded form of the trip on screen, to highlight the matching chip */
  currentKey: string | null;
  onLoad: (key: string) => void;
  onRemove: (key: string) => void;
}

/** Saved trips as chips. Renders nothing until something is saved, so it costs no space. */
export default function FavoritesPanel({ lang, favorites, currentKey, onLoad, onRemove }: Props) {
  const items = favorites.map((key) => ({ key, info: favoriteLabel(key, lang) })).filter((x) => x.info);
  if (items.length === 0) return null;

  return (
    <div>
      <h3 className="mb-2 px-1 text-[13px] lg:text-xs font-medium text-mute">{t(lang, "favTitle")}</h3>
      <ul className="flex flex-wrap gap-2">
        {items.map(({ key, info }) => (
          <li key={key} className={`flex items-center rounded-full border ${key === currentKey ? "border-accent bg-soft" : "border-line bg-card"}`}>
            <button type="button" onClick={() => onLoad(key)} className="min-h-[40px] max-w-[220px] truncate pl-4 pr-2 text-[13px] font-medium">
              {info!.label}
              {info!.trip.legs.length > 1 && <span className="num ml-1.5 text-xs lg:text-[11px] font-normal text-mute">×{info!.trip.legs.length}</span>}
            </button>
            <button
              type="button"
              onClick={() => onRemove(key)}
              aria-label={`${t(lang, "favRemove")}: ${info!.label}`}
              className="grid h-11 w-11 place-items-center lg:h-10 lg:w-9 text-[13px] lg:text-xs text-mute hover:text-ink"
            >
              ✕
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
