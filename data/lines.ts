import type { Family, Line } from "@/lib/types";

export const FAMILIES: Family[] = [
  { id: "red", name: { th: "สายสีแดง", en: "SRT Red" }, operator: "SRT", color: "#B3202A" },
  { id: "purple", name: { th: "สายสีม่วง", en: "MRT Purple" }, operator: "MRTA", color: "#6B3FA0" },
  { id: "blue", name: { th: "สายสีน้ำเงิน", en: "MRT Blue" }, operator: "MRTA", color: "#1E50A0" },
  { id: "green", name: { th: "สายสีเขียว", en: "BTS Green" }, operator: "BTS", color: "#2E9E4F" },
  { id: "gold", name: { th: "สายสีทอง", en: "BTS Gold" }, operator: "BTS", color: "#B8932B" },
  { id: "pink", name: { th: "สายสีชมพู", en: "MRT Pink" }, operator: "MRTA", color: "#E0589B" },
  { id: "yellow", name: { th: "สายสีเหลือง", en: "MRT Yellow" }, operator: "MRTA", color: "#D9A800" },
  { id: "arl", name: { th: "แอร์พอร์ต เรล ลิงก์", en: "Airport Rail Link" }, operator: "SRT", color: "#7A1F3D" },
];

export const LINES: Line[] = [
  { id: "red-dark", family: "red", name: { th: "สายสีแดงเข้ม (รังสิต)", en: "Dark Red (Rangsit)" }, color: "#B3202A" },
  { id: "red-light", family: "red", name: { th: "สายสีแดงอ่อน (ตลิ่งชัน)", en: "Light Red (Taling Chan)" }, color: "#E8734A" },
  { id: "purple", family: "purple", name: { th: "สายสีม่วง", en: "Purple" }, color: "#6B3FA0" },
  { id: "blue", family: "blue", name: { th: "สายสีน้ำเงิน", en: "Blue" }, color: "#1E50A0" },
  { id: "green-sukhumvit", family: "green", name: { th: "สายสีเขียว (สุขุมวิท)", en: "Green (Sukhumvit)" }, color: "#2E9E4F" },
  { id: "green-silom", family: "green", name: { th: "สายสีเขียว (สีลม)", en: "Green (Silom)" }, color: "#1F7A3F" },
  { id: "gold", family: "gold", name: { th: "สายสีทอง", en: "Gold" }, color: "#B8932B" },
  { id: "pink", family: "pink", name: { th: "สายสีชมพู", en: "Pink" }, color: "#E0589B" },
  { id: "pink-mt", family: "pink", name: { th: "สายสีชมพู (แยกเมืองทองธานี)", en: "Pink (Muang Thong Thani branch)" }, color: "#EE8FBD" },
  { id: "yellow", family: "yellow", name: { th: "สายสีเหลือง", en: "Yellow" }, color: "#D9A800" },
  { id: "arl", family: "arl", name: { th: "แอร์พอร์ต เรล ลิงก์", en: "Airport Rail Link" }, color: "#7A1F3D" },
];
