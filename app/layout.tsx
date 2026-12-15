import type { Metadata, Viewport } from "next";
import { Anuphan, Inter } from "next/font/google";
import "./globals.css";

const ui = Anuphan({
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600"],
  variable: "--font-ui",
  display: "swap",
});
const num = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-num",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ค่ารถ Kharot · Bangkok rail fares 2027",
  description: "Compare Bangkok rail fares: normal, 40 THB/day and the 17–45 THB joint ticket.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

// Runs before first paint so a dark-mode visitor never sees a white flash.
const THEME_SCRIPT = `try{var m=localStorage.getItem("kharot.theme");if(m!=="light"&&m!=="dark")m=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=m}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="th" className={`${ui.variable} ${num.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-page font-sans text-ink">{children}</body>
    </html>
  );
}
