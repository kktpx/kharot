import type { Lang } from "./types";

const dict = {
  title: { th: "ค่ารถ Kharot", en: "Kharot" },
  tagline: { th: "เทียบค่ารถไฟฟ้ากรุงเทพ ปี 2570", en: "Bangkok rail fares 2027, compared" },
  subtitle: {
    th: "แตะสถานีบนแผนที่เพื่อตั้งต้นทางและปลายทาง ต่อได้กี่สายก็ได้ แล้วดูว่าจ่ายเท่าไรในแต่ละแบบ",
    en: "Tap stations on the map to set your trip, change lines as often as you need, and compare what each plan costs.",
  },
  search: { th: "ค้นหาสถานี", en: "Search a station" },
  searchHint: { th: "พิมพ์ชื่อสถานี เช่น สยาม, Asok", en: "Type a name, e.g. Siam, Asok" },
  noResult: { th: "ไม่พบสถานี", en: "No station found" },
  allLines: { th: "ทุกสาย", en: "All lines" },
  mapHelp: {
    th: "ลากเพื่อเลื่อน เลื่อนล้อหรือบีบนิ้วเพื่อซูม แตะสถานีเพื่อเลือก",
    en: "Drag to pan, scroll or pinch to zoom, tap a station to pick it.",
  },
  tapOrigin: { th: "แตะสถานีต้นทาง", en: "Tap your origin" },
  tapDest: { th: "แตะสถานีปลายทาง", en: "Tap your destination" },
  yourTrip: { th: "เส้นทางของคุณ", en: "Your trip" },
  leg: { th: "เลก", en: "Leg" },
  stops: { th: "สถานี", en: "stops" },
  remove: { th: "ลบ", en: "Remove" },
  clear: { th: "ล้างทั้งหมด", en: "Clear all" },
  changeTo: { th: "ต่อสาย", en: "Change to" },
  atHub: { th: "ที่", en: "at" },
  needDest: { th: "เลือกปลายทางของเลกนี้ก่อนจึงจะต่อสายได้", en: "Pick this leg's destination to add a connection." },
  noConnection: { th: "สถานีนี้ไม่มีจุดเปลี่ยนสายอื่น", en: "No other line at this station." },
  lockedFrom: { th: "เลกนี้เริ่มที่จุดเปลี่ยนสาย แตะปลายทางบนสายเดียวกัน", en: "This leg starts at the interchange. Tap a destination on the same line." },
  transfer: { th: "เปลี่ยนสาย", en: "Transfer" },
  walk: { th: "เดินประมาณ", en: "walk about" },
  gapLabel: { th: "ใช้เวลา", en: "Takes" },
  min: { th: "นาที", en: "min" },
  longGap: { th: "เกินเวลาเปลี่ยนสาย 30 นาที นับเป็นคนละเที่ยว", en: "Over 30 min, counted as a separate journey" },
  passenger: { th: "ผู้โดยสาร", en: "Rider" },
  adult: { th: "ผู้ใหญ่", en: "Adult" },
  student: { th: "นักเรียน", en: "Student" },
  senior: { th: "ผู้สูงอายุ", en: "Senior" },
  trips: { th: "วันนี้เดินทาง", en: "Today" },
  oneWay: { th: "เที่ยวเดียว", en: "One way" },
  roundTrip: { th: "ไป-กลับ", en: "Round trip" },
  tripsWhy: {
    th: "เพดานรายวันจะคุ้มขึ้นเมื่อขึ้นหลายเที่ยว จึงต้องรู้ว่าไป-กลับหรือไม่",
    en: "A daily cap pays off with more trips, so it matters whether you ride back.",
  },
  compare: { th: "เปรียบเทียบ 3 แบบ", en: "Compare three ways to pay" },
  empty: { th: "เลือกต้นทางและปลายทางบนแผนที่เพื่อดูราคา", en: "Pick an origin and destination on the map to see prices." },
  baht: { th: "บาท", en: "THB" },
  best: { th: "ถูกที่สุด", en: "Cheapest" },
  regular: { th: "ไม่ลงทะเบียน", en: "Not registered" },
  regularNote: { th: "จ่ายราคาปกติทุกเลก", en: "Normal fare on every leg" },
  day40: { th: "เหมาจ่ายรายวัน 40 บาท", en: "40 THB daily pass" },
  day40Note: { th: "ใช้กับสายแดงและม่วงเท่านั้น", en: "Red and Purple lines only" },
  joint45: { th: "ตั๋วร่วม 17–45 บาท", en: "Joint ticket 17–45 THB" },
  joint45Note: { th: "ทุก 8 สาย เริ่ม 1 ม.ค. 2570 ต้องลงทะเบียนในเป๋าตัง ใช้บัตร EMV", en: "All 8 lines from 1 Jan 2027. Register in Paotang, EMV card" },
  normalFare: { th: "ราคาปกติ", en: "Normal fare" },
  discount: { th: "ส่วนลด", en: "Discount" },
  total: { th: "รวม", en: "Total" },
  roundTripX2: { th: "ไป-กลับ ×2", en: "Round trip ×2" },
  dayCapExplain: {
    th: "สายแดงกับม่วงรวมกันจ่ายไม่เกิน {limit} บาทต่อวัน ส่วนสายอื่นจ่ายตามปกติ",
    en: "Red and Purple together cost at most {limit} THB a day. Other lines pay as usual.",
  },
  jointExplain: {
    th: "{sum} − ค่าแรกเข้าที่ไม่ต้องจ่ายซ้ำ {waived} = {net} แต่ไม่เกิน {max} บาทต่อเที่ยว",
    en: "{sum} − entry fees not charged again {waived} = {net}, capped at {max} THB per journey",
  },
  jointExplainSolo: { th: "{sum} บาท ไม่เกิน {max} บาทต่อเที่ยว", en: "{sum} THB, capped at {max} THB per journey" },
  needCard: {
    th: "ต้องใช้บัตร EMV (บัตรเครดิต/เดบิตแบบแตะ หรือแมงมุม EMV) และลงทะเบียนในเป๋าตัง บัตร Rabbit เดิมใช้ไม่ได้",
    en: "Needs an EMV card (contactless credit/debit or Mangmoom EMV) registered in Paotang. The old Rabbit card does not qualify.",
  },
  payHowTitle: { th: "จ่ายจริงเป็นอย่างไร", en: "How you are actually charged" },
  payHowSteps: {
    th: "1) แตะผ่านประตูแต่ละเลก ระบบตัดตามราคาปกติ รวม {charged} บาท\n2) ส่วนที่เกินเพดานคืนเข้า G-Wallet {refund} บาท ภายใน 3 วันทำการ\n3) ค่าโดยสารสุดท้ายของคุณ {total} บาท",
    en: "1) You tap at each gate and are charged the normal fare, {charged} THB in all.\n2) The part above the cap, {refund} THB, is refunded to your G-Wallet within 3 working days.\n3) Your final fare is {total} THB.",
  },
  payHowNoRefund: {
    th: "เส้นทางนี้ไม่ถึงเพดาน จึงไม่มีเงินคืน จ่าย {total} บาท",
    en: "This trip stays under the cap, so there is no refund. You pay {total} THB.",
  },
  payHowSource: { th: "ตามข่าวการลงทะเบียนตั๋วร่วม ยังไม่ได้เริ่มใช้จริง", en: "Per registration reports; not live yet." },
  noConcessionTag: { th: "ราคาผู้ใหญ่", en: "adult fare" },
  noConcessionNote: {
    th: "บางสายไม่มีข้อมูลราคา{who} จึงคิดเป็นราคาผู้ใหญ่ (ติดป้าย \"ราคาผู้ใหญ่\" ไว้ที่เลกนั้น)",
    en: "No {who} price was found for some lines, so those legs use the adult fare (tagged \"adult fare\").",
  },
  whoStudent: { th: "นักเรียน", en: "student" },
  whoSenior: { th: "ผู้สูงอายุ", en: "senior" },
  concessionCard: { th: "ส่วนลดต้องใช้บัตร: {card}", en: "The discount needs: {card}" },
  capUnconfirmed: {
    th: "ยังไม่ยืนยันว่าบัตรนี้ได้เพดานเท่านี้ คิดตามเพดานของผู้ใหญ่",
    en: "Not confirmed for this rider type; the adult cap is used.",
  },
  capStudentNote: { th: "เพดานนักเรียน 30 บาท/วัน", en: "Student cap 30 THB/day" },
  jointRiderNote: {
    th: "ยังไม่พบประกาศว่าบัตรนักเรียน/ผู้สูงอายุได้เพดาน 45 บาทเท่ากัน",
    en: "No notice found on whether student or senior cards get the same 45 THB cap.",
  },
  journeys: { th: "นับเป็น {n} เที่ยว", en: "{n} journey(s)" },
  nothingSaved: { th: "ไม่มีส่วนลดสำหรับเส้นทางนี้", en: "No saving on this trip" },
  asIf: {
    th: "สองแบบหลังแสดงว่าถ้าสมัครแล้วจะจ่ายเท่าไร ไม่ใช่ราคาปกติของตั๋วเที่ยว",
    en: "The last two show what you would pay if you sign up. They are not the normal per-trip fare.",
  },
  estimateTag: { th: "ประมาณ", en: "est." },
  notes: { th: "ที่มาของราคาและข้อสมมติ", en: "Where the numbers come from" },
  estimateNote: {
    th: "ราคาที่ติดป้ายประมาณมาจากตารางของเว็บรวบรวมข้อมูลหรือคำนวณจากช่วงราคา ยังไม่ใช่ตารางทางการ มีเฉพาะสายน้ำเงินที่อ้างประกาศราชกิจจาฯ",
    en: "Fares tagged est. come from third-party tables or are interpolated from a range, not official tables. Only Blue cites the Royal Gazette.",
  },
  assumption1: {
    th: "ตั๋วร่วม: เปลี่ยนสายต้องแตะเข้าภายใน 30 นาทีจึงนับเป็นเที่ยวเดียวกัน และรวมเที่ยวไม่เกิน 3 ชั่วโมง ระบบอั้นที่ 45 บาท (เงื่อนไขที่ผู้ใช้แจ้ง ผมยังไม่พบแหล่งประกาศ)",
    en: "Joint ticket: you must tap in within 30 minutes of the change to stay one journey, and one journey lasts at most 3 hours, capped at 45 THB (rules given by the user; no published notice found).",
  },
  assumption4: {
    th: "เวลานั่งต่อสถานีที่ใช้นับ 3 ชั่วโมงเป็นค่าประมาณของแอป (สถานีละ 2.5 นาที) ไม่ใช่ตารางเดินรถจริง",
    en: "Ride time used for the 3-hour limit is this app's estimate (2.5 min per station), not a timetable.",
  },
  journeyTime: { th: "ใช้เวลารวมประมาณ {n} นาที (ไม่เกิน {max})", en: "About {n} min in total (limit {max})" },
  splitDuration: {
    th: "เลกถัดไปทำให้เกิน 3 ชั่วโมง จึงเริ่มนับเป็นเที่ยวใหม่",
    en: "The next leg would pass 3 hours, so it starts a new journey.",
  },
  assumption2: {
    th: "สูตรตั๋วร่วมเป็นการตีความของแอปนี้ ผลรวมค่าโดยสารลบค่าแรกเข้าของเลกที่ 2 เป็นต้นไป ไม่เกิน 45 บาท",
    en: "The joint ticket formula is this app's reading: sum of legs minus the entry fee of leg 2 onward, capped at 45.",
  },
  assumption3: {
    th: "ส่วนลดนักเรียน/ผู้สูงอายุมีเฉพาะสายที่พบข้อมูล สายอื่นใช้ราคาผู้ใหญ่ ไม่ได้คิดการยกเว้นค่าแรกเข้าแดง↔น้ำเงิน/ม่วงที่มีอยู่เดิม",
    en: "Student and senior discounts exist only for lines where a source was found; other lines use the adult fare. The existing Red↔Blue/Purple entry waiver is not modelled.",
  },

  swap: { th: "สลับต้นทาง/ปลายทาง", en: "Swap origin and destination" },
  swapShort: { th: "สลับ", en: "Swap" },
  share: { th: "แชร์ลิงก์", en: "Share link" },
  shareCopied: { th: "คัดลอกลิงก์แล้ว", en: "Link copied" },
  shareFailed: { th: "คัดลอกไม่สำเร็จ คัดลอกจากแถบที่อยู่ได้เลย", en: "Could not copy. Copy it from the address bar." },
  favTitle: { th: "เส้นทางโปรด", en: "Saved trips" },
  favSave: { th: "บันทึกเส้นทางนี้", en: "Save this trip" },
  favSaved: { th: "บันทึกแล้ว", en: "Saved" },
  favEmpty: { th: "ยังไม่มีเส้นทางโปรด ตั้งเส้นทางแล้วกดบันทึกไว้ใช้ครั้งหน้า", en: "Nothing saved yet. Set up a trip, then save it for next time." },
  favRemove: { th: "ลบเส้นทางโปรด", en: "Remove saved trip" },
  favFull: { th: "เต็มแล้ว ลบอันเก่าก่อนจึงจะบันทึกเพิ่มได้", en: "Full. Remove one to save another." },
  themeDark: { th: "เปลี่ยนเป็นโหมดมืด", en: "Switch to dark mode" },
  themeLight: { th: "เปลี่ยนเป็นโหมดสว่าง", en: "Switch to light mode" },
  daysPerMonth: { th: "วันเดินทางต่อเดือน", en: "Travel days per month" },
  days: { th: "วัน", en: "days" },
  daysLess: { th: "ลด 1 วัน", en: "One day fewer" },
  daysMore: { th: "เพิ่ม 1 วัน", en: "One day more" },
  perMonth: { th: "บาท/เดือน", en: "THB/month" },

  checkSource: { th: "ตรวจกับประกาศของผู้ให้บริการก่อนเดินทางจริง", en: "Check the operators' notices before you travel." },
} as const;

export type Key = keyof typeof dict;

export function t(lang: Lang, key: Key, vars?: Record<string, string | number>): string {
  let s: string = dict[key][lang];
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, String(v));
  return s;
}
