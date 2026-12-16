/**
 * Absolute site URL for canonical links, the sitemap and llms.txt.
 * Priority: explicit NEXT_PUBLIC_SITE_URL, then the Vercel production domain exposed at build
 * time, then localhost for local development.
 */
const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? (vercelHost ? `https://${vercelHost}` : "http://localhost:3000")
).replace(/\/$/, "");

export const SITE_NAME = "ค่ารถ Kharot";
export const SITE_TITLE = "ค่ารถ Kharot เทียบค่ารถไฟฟ้ากรุงเทพ ตั๋วร่วม 17–45 บาท เหมาจ่าย 40 บาท";
export const SITE_DESCRIPTION =
  "เลือกสถานีบนแผนที่แล้วเทียบค่ารถไฟฟ้ากรุงเทพ 8 สาย 3 แบบ ราคาปกติ เหมาจ่ายรายวัน 40 บาท และตั๋วร่วม 17–45 บาท ต่อสายได้ไม่จำกัด ใช้ฟรี";
