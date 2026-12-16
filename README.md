<div align="center">

# 🚇 ค่ารถ Kharot

**เลือกสถานีบนแผนที่ แล้วเทียบค่ารถไฟฟ้ากรุงเทพ 8 สาย 3 แบบในที่เดียว**

[![Next.js](https://img.shields.io/badge/Next.js-15-000?logo=nextdotjs)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=000)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=fff)](https://www.typescriptlang.org)
[![MapLibre](https://img.shields.io/badge/MapLibre_GL-5-396CB2)](https://maplibre.org)
[![Tailwind](https://img.shields.io/badge/Tailwind-3-38bdf8?logo=tailwindcss&logoColor=fff)](https://tailwindcss.com)

</div>

---

## ✨ ทำอะไรได้บ้าง

- 🗺️ **เลือกสถานีบนแผนที่เต็มจอ** แตะสถานีบนแผนที่ หรือค้นหาจากช่องกรอก (ไทย/อังกฤษ)
- 💸 **เทียบราคา 3 แบบ** ราคาปกติ · เหมาจ่ายรายวัน 40 บาท (สายแดง + ม่วง) · ตั๋วร่วม 17–45 บาท (เริ่ม 1 ม.ค. 2027)
- 🔁 **ต่อสายได้หลายช่วง** เพิ่ม leg ได้ไม่จำกัด คำนวณกฎ 30 นาที / 3 ชั่วโมงให้
- 📅 **ประมาณค่าใช้จ่ายรายเดือน** และ **บันทึกเส้นทางโปรด**
- 🔗 **แชร์ลิงก์เส้นทาง** ส่งให้เพื่อนเปิดได้ทันที
- 📍 **หาสถานีใกล้ฉัน** จากตำแหน่งปัจจุบัน
- 🌓 **โหมดมืด** และ **สองภาษา (ไทย / English)**
- 📱 ออกแบบ mobile-first, ใช้ฟรี ไม่ต้องสมัคร

## 🚆 สายที่รองรับ

| ผู้ให้บริการ | สาย |
|---|---|
| BTS | สายสีเขียว (สุขุมวิท, สีลม), สายสีทอง |
| MRT | สายสีน้ำเงิน, สีม่วง, สีชมพู (รวมแยกเมืองทองธานี), สีเหลือง |
| SRT | สายสีแดงเข้ม, สายสีแดงอ่อน, Airport Rail Link |

## 🚀 เริ่มต้นใช้งาน

```bash
git clone https://github.com/kktpx/kharot.git
cd kharot
npm install
npm run dev        # http://localhost:3000
```

| คำสั่ง | ความหมาย |
|---|---|
| `npm run dev` | รันโหมดพัฒนา |
| `npm run build` | build เป็น static site (`out/`) |
| `npm test` | รัน unit test (Vitest) |

### ตัวแปรสภาพแวดล้อม (ไม่บังคับ)

| ตัวแปร | ใช้ทำอะไร |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | URL จริงของเว็บ สำหรับ canonical / sitemap / llms.txt |
| `NEXT_PUBLIC_MAP_STYLE` | URL ของ style.json อื่น (ต้องเป็น schema OpenMapTiles) |

## 🧱 โครงสร้างโปรเจกต์

```
app/          หน้าเว็บ, SEO (sitemap, robots, llms.txt)
components/   UI: แผนที่ (GeoMap), ฟอร์มเดินทาง, เปรียบเทียบราคา ฯลฯ
data/         สาย สถานี พิกัด ค่าโดยสาร และนโยบายราคา (แก้ได้โดยไม่แตะ logic)
lib/          logic คำนวณค่าโดยสาร, หาเส้นทาง, สไตล์แผนที่, แชร์ลิงก์
scripts/      สคริปต์ดึงพิกัดสถานี
tests/        unit tests
```

## 🗺️ แผนที่

ใช้ [MapLibre GL](https://maplibre.org) กับ vector tiles จาก [OpenFreeMap](https://openfreemap.org) (ไม่ต้องใช้ API key) ย้อมสีให้ใกล้เคียง Google Maps โดยเส้นและสถานีรถไฟวาดเป็นเลเยอร์ GPU ในแคนวาสเดียว

## ⚠️ ข้อจำกัดของข้อมูล

- ค่าโดยสารส่วนใหญ่เป็น **ค่าประมาณ** จากแหล่งข้อมูลรอง ยืนยันจากราชกิจจานุเบกษาแล้วเฉพาะ MRT สายสีน้ำเงิน และสายสีทองยังไม่มีแหล่งอ้างอิง
- สูตรตั๋วร่วม 17–45 บาท และกฎ 30 นาที / 3 ชั่วโมง เป็น **ข้อสมมติของแอป** ไม่ใช่ประกาศทางการ
- โปรเจกต์นี้ **ไม่ได้เกี่ยวข้องกับผู้ให้บริการรถไฟฟ้ารายใด** โปรดตรวจสอบราคาจริงกับผู้ให้บริการก่อนเดินทาง

## 🙏 เครดิต

- แผนที่ © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) · [OpenMapTiles](https://openmaptiles.org) · [OpenFreeMap](https://openfreemap.org)
- ไอคอน [Lucide](https://lucide.dev)

## 📄 License

[Apache License 2.0](LICENSE) © 2026 kktpx (ดู [NOTICE](NOTICE) สำหรับเครดิตข้อมูลแผนที่)
