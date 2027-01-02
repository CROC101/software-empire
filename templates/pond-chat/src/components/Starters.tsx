import { FlaskConical, ListChecks, PenTool } from 'lucide-react'
import type { Controller } from './useWorkspace'

export function Starters({ w }: { w: Controller }) {
  const { tr } = w
  const cards = [
    {
      icon: <FlaskConical />,
      title: tr('สร้างเว็บทดสอบ Roblox Studio', 'Build a Roblox Studio dashboard'),
      desc: tr(
        'จำลองหน้าทดสอบและตรวจสอบผลลัพธ์บนเว็บแบบโต้ตอบ',
        'Preview sample results and check your UI in a browser.',
      ),
      prompt: tr(
        'สร้างหน้าเว็บสำหรับแสดงผลทดสอบใน Roblox Studio ใช้ข้อมูลตัวอย่าง 3 รายการ',
        'Build a website to display 3 sample Roblox Studio test results',
      ),
    },
    {
      icon: <ListChecks />,
      title: tr('สรุปงานค้างจาก GitHub', 'Summarize GitHub issues'),
      desc: tr(
        'จัดลำดับ Issue ที่ควรแก้ก่อน พร้อมเหตุผลและขั้นตอนถัดไป',
        'Prioritize issues and propose next steps.',
      ),
      prompt: tr(
        'จัดลำดับงาน GitHub จากรายการตัวอย่าง\n- แก้หน้าจ่ายเงินค้าง\n- เพิ่มปุ่มค้นหา\n- อัปเดตคู่มือ',
        'Prioritize these sample GitHub issues\n- Fix checkout freeze\n- Add a search button\n- Update the docs',
      ),
    },
    {
      icon: <PenTool />,
      title: tr('เรียนรู้สไตล์การเขียนของฉัน', 'Learn my writing style'),
      desc: tr('ได้ข้อความฉบับร่างในสไตล์ของคุณ', 'Get a draft that sounds like you.'),
      prompt: tr(
        'ช่วยร่างอีเมลนัดคุยงานในสไตล์ของฉัน ใช้ภาษากันเองและกระชับ',
        'Draft an email in my writing style to schedule a meeting. Keep it short and friendly.',
      ),
    },
  ]
  return (
    <section className="starterShelf" aria-label={tr('ไอเดียเริ่มต้น', 'Suggestions')}>
      <h2>
        <span aria-hidden="true">💡</span>
        {tr('ดูว่า Pond ทำอะไรได้บ้าง', 'See what Pond can do')}
      </h2>
      <div className="starterCards">
        {cards.map(({ icon, title, desc, prompt }) => (
          <button
            key={title}
            onClick={() => {
              w.setDraft(prompt)
              w.focus()
            }}
          >
            <span className="starterHead">
              {icon}
              <span>{tr('ลองใช้', 'Try it')}</span>
            </span>
            <strong>{title}</strong>
            <span className="starterDesc">{desc}</span>
          </button>
        ))}
      </div>
    </section>
  )
}
