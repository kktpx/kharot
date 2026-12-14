import type { Interchange } from "@/lib/types";

const h = (
  id: string,
  th: string,
  en: string,
  walkMin: number,
  stationIds: string[],
): Interchange => ({ id, name: { th, en }, stationIds, walkMin });

/** walkMin = typical walking time between platforms/stations (rounded, indicative). */
export const INTERCHANGES: Interchange[] = [
  h("bang-sue", "กรุงเทพอภิวัฒน์ / บางซื่อ", "Krung Thep Aphiwat / Bang Sue", 5, [
    "red-dark.RN01",
    "red-light.RW01",
    "blue.BL11",
  ]),
  h("bang-son", "บางซ่อน", "Bang Son", 3, ["red-light.RW02", "purple.PP15"]),
  h("tao-poon", "เตาปูน", "Tao Poon", 3, ["purple.PP16", "blue.BL10"]),
  h("mo-chit", "หมอชิต / สวนจตุจักร", "Mo Chit / Chatuchak Park", 5, [
    "blue.BL13",
    "green-sukhumvit.N8",
  ]),
  h("ha-yaek-lat-phrao", "ห้าแยกลาดพร้าว / พหลโยธิน", "Ha Yaek Lat Phrao / Phahon Yothin", 5, [
    "blue.BL14",
    "green-sukhumvit.N9",
  ]),
  h("lat-phrao", "ลาดพร้าว", "Lat Phrao", 5, ["blue.BL15", "yellow.YL01"]),
  h("asok", "อโศก / สุขุมวิท", "Asok / Sukhumvit", 5, ["blue.BL22", "green-sukhumvit.E4"]),
  h("sala-daeng", "ศาลาแดง / สีลม", "Sala Daeng / Si Lom", 6, ["blue.BL26", "green-silom.S2"]),
  h("bang-wa", "บางหว้า", "Bang Wa", 5, ["blue.BL34", "green-silom.S12"]),
  h("makkasan", "มักกะสัน / เพชรบุรี", "Makkasan / Phetchaburi", 8, ["blue.BL21", "arl.A6"]),
  h("nonthaburi-civic", "ศูนย์ราชการนนทบุรี", "Nonthaburi Civic Center", 3, [
    "purple.PP11",
    "pink.PK01",
  ]),
  h("lak-si", "หลักสี่", "Lak Si", 5, ["red-dark.RN06", "pink.PK14"]),
  h("wat-phra-sri", "วัดพระศรีมหาธาตุ", "Wat Phra Sri Mahathat", 5, [
    "pink.PK16",
    "green-sukhumvit.N17",
  ]),
  h("samrong", "สำโรง", "Samrong", 5, ["yellow.YL23", "green-sukhumvit.E15"]),
  h("hua-mak", "หัวหมาก", "Hua Mak", 5, ["yellow.YL11", "arl.A4"]),
  h("phaya-thai", "พญาไท", "Phaya Thai", 5, ["arl.A8", "green-sukhumvit.N2"]),
  h("krung-thon-buri", "กรุงธนบุรี", "Krung Thon Buri", 5, ["gold.G1", "green-silom.S7"]),
  // same-operator hubs inside a family (free, no new fare)
  h("siam", "สยาม", "Siam", 2, ["green-sukhumvit.CEN", "green-silom.CEN"]),
  h("muang-thong-thani", "เมืองทองธานี", "Muang Thong Thani", 0, ["pink.PK10", "pink-mt.PK10"]),
];
