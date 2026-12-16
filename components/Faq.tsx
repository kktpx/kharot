import { FAMILIES } from "@/data/lines";
import { FARES } from "@/data/fares";
import { DATA_AS_OF, FAQ } from "@/data/faq";

/** How far a line's fare data can be trusted, derived from the fare table itself. */
function status(family: (typeof FAMILIES)[number]["id"]) {
  const rule = FARES[family];
  if (rule.source.startsWith("UNSOURCED")) return "ยังไม่มีแหล่งอ้างอิง";
  return rule.estimate ? "ราคาประมาณจากแหล่งรอง" : "ยืนยันจากราชกิจจานุเบกษา";
}

/** Server component: plain, visible text that search and answer engines can read. */
export default function Faq() {
  return (
    <section aria-labelledby="faq-title" className="mx-auto max-w-[1400px] px-4 pb-16 sm:px-6">
      <div className="rounded-2xl border border-line bg-card p-5 shadow-card sm:p-7">
        <h2 id="faq-title" className="text-lg font-semibold">
          คำถามที่พบบ่อยเรื่องค่ารถไฟฟ้า
        </h2>
        <p className="mt-1 text-xs text-mute">ข้อมูลตรวจล่าสุด {DATA_AS_OF}</p>

        <dl className="mt-5 grid gap-x-10 gap-y-5 lg:grid-cols-2">
          {FAQ.map((f) => (
            <div key={f.q}>
              <dt className="text-[15px] font-semibold">{f.q}</dt>
              <dd className="mt-1 text-sm leading-relaxed text-mute">{f.a}</dd>
            </div>
          ))}
        </dl>

        <h3 className="mt-8 text-[15px] font-semibold">ความน่าเชื่อถือของข้อมูลราคาแต่ละสาย</h3>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[420px] text-left text-sm">
            <caption className="sr-only">สถานะแหล่งที่มาของข้อมูลค่าโดยสารแต่ละสาย</caption>
            <thead className="text-xs text-mute">
              <tr className="border-b border-line">
                <th scope="col" className="py-2 pr-4 font-medium">สาย</th>
                <th scope="col" className="py-2 pr-4 font-medium">ผู้ให้บริการ</th>
                <th scope="col" className="py-2 font-medium">สถานะข้อมูลราคา</th>
              </tr>
            </thead>
            <tbody>
              {FAMILIES.map((f) => (
                <tr key={f.id} className="border-b border-line last:border-0">
                  <th scope="row" className="py-2 pr-4 font-medium">
                    <span aria-hidden className="mr-2 inline-block h-2.5 w-2.5 rounded-full" style={{ background: f.color }} />
                    {f.name.th} <span className="font-normal text-mute">({f.name.en})</span>
                  </th>
                  <td className="py-2 pr-4 text-mute">{f.operator}</td>
                  <td className="py-2">{status(f.id)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-mute">
          Kharot เป็นเครื่องมือเปรียบเทียบอิสระ ไม่ใช่ของผู้ให้บริการรถไฟฟ้า ตัวเลขเป็นการประมาณเพื่อประกอบการตัดสินใจ
        </p>
      </div>
    </section>
  );
}
