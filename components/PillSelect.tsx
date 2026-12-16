"use client";

/** A compact native <select> dressed as a pill: the OS picker on phones, full keyboard support. */
export default function PillSelect({
  label,
  value,
  onChange,
  items,
  icon,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  items: [string, string][];
  icon: React.ReactNode;
}) {
  return (
    <label className="relative flex h-14 items-center gap-2.5 rounded-2xl border border-line bg-card pl-3.5 pr-9 shadow-sm focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--accent)]">
      <span aria-hidden className="text-accent">
        {icon}
      </span>
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-full w-full cursor-pointer appearance-none bg-transparent text-[15px] font-medium outline-none"
      >
        {items.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
      <svg aria-hidden width="14" height="14" viewBox="0 0 20 20" fill="none" className="pointer-events-none absolute right-3.5 text-mute">
        <path d="m5 8 5 5 5-5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </label>
  );
}
