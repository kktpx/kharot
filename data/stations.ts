import type { Station } from "@/lib/types";

/**
 * Open stations only (checked 2026-12-14). Future stations (Dark Red Thammasat/south,
 * Light Red RW07+, Purple PP17+, Blue BL39+) are deliberately left out.
 * Rows: [code, English, Thai]. Rows are in display order = walking order along the chain.
 * Sources: Wikipedia line articles (Dark/Light Red, Purple, Blue, Pink, Yellow) were parsed.
 * BTS Green, BTS Gold and Airport Rail Link were typed from memory (Wikipedia had no usable
 * table) and NOT cross-checked — re-verify against operator maps before release.
 */
type Row = [string, string, string];

const mk = (lineId: string, rows: Row[]): Station[] =>
  rows.map(([code, en, th]) => ({ id: `${lineId}.${code}`, lineId, code, name: { en, th } }));

const redDark: Row[] = [
  ["RN10", "Rangsit", "รังสิต"],
  ["RN09", "Lak Hok (Rangsit University)", "หลักหก (มหาวิทยาลัยรังสิต)"],
  ["RN08", "Don Mueang", "ดอนเมือง"],
  ["RN07", "Kan Kheha", "การเคหะ"],
  ["RN06", "Lak Si", "หลักสี่"],
  ["RN05", "Thung Song Hong", "ทุ่งสองห้อง"],
  ["RN04", "Bang Khen", "บางเขน"],
  ["RN03", "Wat Samian Nari", "วัดเสมียนนารี"],
  ["RN02", "Chatuchak", "จตุจักร"],
  ["RN01", "Krung Thep Aphiwat", "กรุงเทพอภิวัฒน์"],
];

const redLight: Row[] = [
  ["RW01", "Krung Thep Aphiwat", "กรุงเทพอภิวัฒน์"],
  ["RW02", "Bang Son", "บางซ่อน"],
  ["RW03", "Phra Ram 6", "พระราม 6"],
  ["RW04", "Bang Kruai-EGAT", "บางกรวย-การไฟฟ้านนท์"],
  ["RW05", "Bang Bamru", "บางบำหรุ"],
  ["RW06", "Taling Chan", "ตลิ่งชัน"],
];

const purple: Row[] = [
  ["PP01", "Khlong Bang Phai", "คลองบางไผ่"],
  ["PP02", "Talad Bang Yai", "ตลาดบางใหญ่"],
  ["PP03", "Sam Yaek Bang Yai", "สามแยกบางใหญ่"],
  ["PP04", "Bang Phlu", "บางพลู"],
  ["PP05", "Bang Rak Yai", "บางรักใหญ่"],
  ["PP06", "Bang Rak Noi Tha It", "บางรักน้อย-ท่าอิฐ"],
  ["PP07", "Sai Ma", "ไทรม้า"],
  ["PP08", "Phra Nang Klao Bridge", "สะพานพระนั่งเกล้า"],
  ["PP09", "Yaek Nonthaburi 1", "แยกนนทบุรี 1"],
  ["PP10", "Bang Krasor", "บางกระสอ"],
  ["PP11", "Nonthaburi Civic Center", "ศูนย์ราชการนนทบุรี"],
  ["PP12", "Ministry of Public Health", "กระทรวงสาธารณสุข"],
  ["PP13", "Yaek Tiwanon", "แยกติวานนท์"],
  ["PP14", "Wong Sawang", "วงศ์สว่าง"],
  ["PP15", "Bang Son", "บางซ่อน"],
  ["PP16", "Tao Poon", "เตาปูน"],
];

// Blue is a loop with a tail: west tail (Lak Song … Bang Phai) → Tha Phra → loop → back to Tha Phra.
const blue: Row[] = [
  ["BL38", "Lak Song", "หลักสอง"],
  ["BL37", "Bang Khae", "บางแค"],
  ["BL36", "Phasi Charoen", "ภาษีเจริญ"],
  ["BL35", "Phetkasem 48", "เพชรเกษม 48"],
  ["BL34", "Bang Wa", "บางหว้า"],
  ["BL33", "Bang Phai", "บางไผ่"],
  ["BL01", "Tha Phra", "ท่าพระ"],
  ["BL02", "Charan 13", "จรัญฯ 13"],
  ["BL03", "Fai Chai", "ไฟฉาย"],
  ["BL04", "Bang Khun Non", "บางขุนนนท์"],
  ["BL05", "Bang Yi Khan", "บางยี่ขัน"],
  ["BL06", "Sirindhorn", "สิรินธร"],
  ["BL07", "Bang Phlat", "บางพลัด"],
  ["BL08", "Bang O", "บางอ้อ"],
  ["BL09", "Bang Pho", "บางโพ"],
  ["BL10", "Tao Poon", "เตาปูน"],
  ["BL11", "Bang Sue", "บางซื่อ"],
  ["BL12", "Kamphaeng Phet", "กำแพงเพชร"],
  ["BL13", "Chatuchak Park", "สวนจตุจักร"],
  ["BL14", "Phahon Yothin", "พหลโยธิน"],
  ["BL15", "Lat Phrao", "ลาดพร้าว"],
  ["BL16", "Ratchadaphisek", "รัชดาภิเษก"],
  ["BL17", "Sutthisan", "สุทธิสาร"],
  ["BL18", "Huai Khwang", "ห้วยขวาง"],
  ["BL19", "Thailand Cultural Centre", "ศูนย์วัฒนธรรมแห่งประเทศไทย"],
  ["BL20", "Phra Ram 9", "พระราม 9"],
  ["BL21", "Phetchaburi", "เพชรบุรี"],
  ["BL22", "Sukhumvit", "สุขุมวิท"],
  ["BL23", "Queen Sirikit National Convention Centre", "ศูนย์การประชุมแห่งชาติสิริกิติ์"],
  ["BL24", "Khlong Toei", "คลองเตย"],
  ["BL25", "Lumphini", "ลุมพินี"],
  ["BL26", "Si Lom", "สีลม"],
  ["BL27", "Sam Yan", "สามย่าน"],
  ["BL28", "Hua Lamphong", "หัวลำโพง"],
  ["BL29", "Wat Mangkon", "วัดมังกร"],
  ["BL30", "Sam Yot", "สามยอด"],
  ["BL31", "Sanam Chai", "สนามไชย"],
  ["BL32", "Itsaraphap", "อิสรภาพ"],
];

const greenSukhumvit: Row[] = [
  ["N24", "Khu Khot", "คูคต"],
  ["N23", "Yaek Kor Por Aor", "แยก คปอ."],
  ["N22", "Royal Thai Air Force Museum", "พิพิธภัณฑ์กองทัพอากาศ"],
  ["N21", "Bhumibol Adulyadej Hospital", "โรงพยาบาลภูมิพลอดุลยเดช"],
  ["N20", "Saphan Mai", "สะพานใหม่"],
  ["N19", "Sai Yut", "สายหยุด"],
  ["N18", "Phahon Yothin 59", "พหลโยธิน 59"],
  ["N17", "Wat Phra Sri Mahathat", "วัดพระศรีมหาธาตุ"],
  ["N16", "11th Infantry Regiment", "กรมทหารราบที่ 11"],
  ["N15", "Bang Bua", "บางบัว"],
  ["N14", "Royal Forest Department", "กรมป่าไม้"],
  ["N13", "Kasetsart University", "มหาวิทยาลัยเกษตรศาสตร์"],
  ["N12", "Sena Nikhom", "เสนานิคม"],
  ["N11", "Ratchayothin", "รัชโยธิน"],
  ["N10", "Phahon Yothin 24", "พหลโยธิน 24"],
  ["N9", "Ha Yaek Lat Phrao", "ห้าแยกลาดพร้าว"],
  ["N8", "Mo Chit", "หมอชิต"],
  ["N7", "Saphan Khwai", "สะพานควาย"],
  ["N6", "Sena Ruam", "เสนาร่วม"],
  ["N5", "Ari", "อารีย์"],
  ["N4", "Sanam Pao", "สนามเป้า"],
  ["N3", "Victory Monument", "อนุสาวรีย์ชัยสมรภูมิ"],
  ["N2", "Phaya Thai", "พญาไท"],
  ["N1", "Ratchathewi", "ราชเทวี"],
  ["CEN", "Siam", "สยาม"],
  ["E1", "Chit Lom", "ชิดลม"],
  ["E2", "Phloen Chit", "เพลินจิต"],
  ["E3", "Nana", "นานา"],
  ["E4", "Asok", "อโศก"],
  ["E5", "Phrom Phong", "พร้อมพงษ์"],
  ["E6", "Thong Lo", "ทองหล่อ"],
  ["E7", "Ekkamai", "เอกมัย"],
  ["E8", "Phra Khanong", "พระโขนง"],
  ["E9", "On Nut", "อ่อนนุช"],
  ["E10", "Bang Chak", "บางจาก"],
  ["E11", "Punnawithi", "ปุณณวิถี"],
  ["E12", "Udom Suk", "อุดมสุข"],
  ["E13", "Bang Na", "บางนา"],
  ["E14", "Bearing", "แบริ่ง"],
  ["E15", "Samrong", "สำโรง"],
  ["E16", "Pu Chao", "ปู่เจ้า"],
  ["E17", "Chang Erawan", "ช้างเอราวัณ"],
  ["E18", "Royal Thai Naval Academy", "โรงเรียนนายเรือ"],
  ["E19", "Pak Nam", "ปากน้ำ"],
  ["E20", "Srinagarindra", "ศรีนครินทร์"],
  ["E21", "Phraek Sa", "แพรกษา"],
  ["E22", "Sai Luat", "สายลวด"],
  ["E23", "Kheha", "เคหะฯ"],
];

const greenSilom: Row[] = [
  ["W1", "National Stadium", "สนามกีฬาแห่งชาติ"],
  ["CEN", "Siam", "สยาม"],
  ["S1", "Ratchadamri", "ราชดำริ"],
  ["S2", "Sala Daeng", "ศาลาแดง"],
  ["S3", "Chong Nonsi", "ช่องนนทรี"],
  ["S4", "Saint Louis", "เซนต์หลุยส์"],
  ["S5", "Surasak", "สุรศักดิ์"],
  ["S6", "Saphan Taksin", "สะพานตากสิน"],
  ["S7", "Krung Thon Buri", "กรุงธนบุรี"],
  ["S8", "Wongwian Yai", "วงเวียนใหญ่"],
  ["S9", "Pho Nimit", "โพธิ์นิมิตร"],
  ["S10", "Talat Phlu", "ตลาดพลู"],
  ["S11", "Wutthakat", "วุฒากาศ"],
  ["S12", "Bang Wa", "บางหว้า"],
];

const gold: Row[] = [
  ["G1", "Krung Thon Buri", "กรุงธนบุรี"],
  ["G2", "Charoen Nakhon", "เจริญนคร"],
  ["G3", "Khlong San", "คลองสาน"],
];

const pink: Row[] = [
  ["PK01", "Nonthaburi Civic Center", "ศูนย์ราชการนนทบุรี"],
  ["PK02", "Khae Rai", "แคราย"],
  ["PK03", "Sanambin Nam", "สนามบินน้ำ"],
  ["PK04", "Samakkhi", "สามัคคี"],
  ["PK05", "Royal Irrigation Department", "กรมชลประทาน"],
  ["PK06", "Yaek Pak Kret", "แยกปากเกร็ด"],
  ["PK07", "Pak Kret Bypass", "เลี่ยงเมืองปากเกร็ด"],
  ["PK08", "Chaeng Watthana - Pak Kret 28", "แจ้งวัฒนะ-ปากเกร็ด 28"],
  ["PK09", "Si Rat", "ศรีรัช"],
  ["PK10", "Muang Thong Thani", "เมืองทองธานี"],
  ["PK11", "Chaeng Watthana 14", "แจ้งวัฒนะ 14"],
  ["PK12", "Government Complex", "ศูนย์ราชการเฉลิมพระเกียรติ"],
  ["PK13", "National Telecom", "โทรคมนาคมแห่งชาติ"],
  ["PK14", "Lak Si", "หลักสี่"],
  ["PK15", "Rajabhat Phranakhon", "ราชภัฏพระนคร"],
  ["PK16", "Wat Phra Sri Mahathat", "วัดพระศรีมหาธาตุ"],
  ["PK17", "Ram Inthra 3", "รามอินทรา 3"],
  ["PK18", "Lat Pla Khao", "ลาดปลาเค้า"],
  ["PK19", "Ram Inthra Kor Mor 4", "รามอินทรา กม.4"],
  ["PK20", "Maiyalap", "มัยลาภ"],
  ["PK21", "Vacharaphol", "วัชรพล"],
  ["PK22", "Ram Inthra Kor Mor 6", "รามอินทรา กม.6"],
  ["PK23", "Khu Bon", "คู้บอน"],
  ["PK24", "Ram Inthra Kor Mor 9", "รามอินทรา กม.9"],
  ["PK25", "Outer Ring Road - Ram Inthra", "วงแหวนรามอินทรา"],
  ["PK26", "Nopparat", "นพรัตน์"],
  ["PK27", "Bang Chan", "บางชัน"],
  ["PK28", "Setthabutbamphen", "เศรษฐบุตรบำเพ็ญ"],
  ["PK29", "Min Buri Market", "ตลาดมีนบุรี"],
  ["PK30", "Min Buri", "มีนบุรี"],
];

const pinkMt: Row[] = [
  ["PK10", "Muang Thong Thani", "เมืองทองธานี"],
  ["MT01", "Impact Muang Thong Thani", "อิมแพ็คเมืองทองธานี"],
  ["MT02", "Lake Muang Thong Thani", "ทะเลสาบเมืองทองธานี"],
];

const yellow: Row[] = [
  ["YL01", "Lat Phrao", "ลาดพร้าว"],
  ["YL02", "Phawana", "ภาวนา"],
  ["YL03", "Chok Chai 4", "โชคชัย 4"],
  ["YL04", "Lat Phrao 71", "ลาดพร้าว 71"],
  ["YL05", "Lat Phrao 83", "ลาดพร้าว 83"],
  ["YL06", "Mahat Thai", "มหาดไทย"],
  ["YL07", "Lat Phrao 101", "ลาดพร้าว 101"],
  ["YL08", "Bang Kapi", "บางกะปิ"],
  ["YL09", "Yaek Lam Sali", "แยกลำสาลี"],
  ["YL10", "Si Kritha", "ศรีกรีฑา"],
  ["YL11", "Hua Mak", "หัวหมาก"],
  ["YL12", "Kalantan", "กลันตัน"],
  ["YL13", "Si Nut", "ศรีนุช"],
  ["YL14", "Srinagarindra 38", "ศรีนครินทร์ 38"],
  ["YL15", "Suan Luang Rama IX", "สวนหลวง ร.9"],
  ["YL16", "Si Udom", "ศรีอุดม"],
  ["YL17", "Si Iam", "ศรีเอี่ยม"],
  ["YL18", "Si La Salle", "ศรีลาซาล"],
  ["YL19", "Si Bearing", "ศรีแบริ่ง"],
  ["YL20", "Si Dan", "ศรีด่าน"],
  ["YL21", "Si Thepha", "ศรีเทพา"],
  ["YL22", "Thipphawan", "ทิพวัล"],
  ["YL23", "Samrong", "สำโรง"],
];

const arl: Row[] = [
  ["A8", "Phaya Thai", "พญาไท"],
  ["A7", "Ratchaprarop", "ราชปรารภ"],
  ["A6", "Makkasan", "มักกะสัน"],
  ["A5", "Ramkhamhaeng", "รามคำแหง"],
  ["A4", "Hua Mak", "หัวหมาก"],
  ["A3", "Ban Thap Chang", "บ้านทับช้าง"],
  ["A2", "Lat Krabang", "ลาดกระบัง"],
  ["A1", "Suvarnabhumi", "สุวรรณภูมิ"],
];

export const STATIONS_BY_LINE: Record<string, Station[]> = {
  "red-dark": mk("red-dark", redDark),
  "red-light": mk("red-light", redLight),
  purple: mk("purple", purple),
  blue: mk("blue", blue),
  "green-sukhumvit": mk("green-sukhumvit", greenSukhumvit),
  "green-silom": mk("green-silom", greenSilom),
  gold: mk("gold", gold),
  pink: mk("pink", pink),
  "pink-mt": mk("pink-mt", pinkMt),
  yellow: mk("yellow", yellow),
  arl: mk("arl", arl),
};

export const STATIONS: Station[] = Object.values(STATIONS_BY_LINE).flat();

/** Extra adjacency beyond consecutive stations in display order. */
export const EXTRA_EDGES: [string, string][] = [
  // Blue loop closes: Itsaraphap ↔ Tha Phra
  ["blue.BL32", "blue.BL01"],
];

/**
 * Blue's display order is tail → Tha Phra → loop, so Bang Phai (BL33) → Tha Phra (BL01) is a real
 * neighbour pair, and BL01 → BL02 is too. No other line needs special handling.
 */
