/** Kharot mark: a bold K whose arms branch off the stem like a rail line splitting at an
 *  interchange (the small ring). */
export default function Logo({ size = 36 }: { size?: number }) {
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 32 32">
      <rect width="32" height="32" rx="8" className="fill-accent" />
      <g fill="none" stroke="#fff" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round"><path d="M10 6.5v19"/><path d="M10.5 17 22 6.5M14.5 14.2 22.5 25.5"/></g><circle cx="10" cy="16.5" r="2.5" className="fill-accent" stroke="#fff" strokeWidth="1.9"/>
    </svg>
  );
}
