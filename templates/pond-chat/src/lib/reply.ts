/** A synchronous, deterministic stand-in for a model. No network or code execution. */
export type ReplyInput = {
  tool?: '' | 'code' | 'canvas' | 'web' | 'research'
  text: string
  files: { name: string; content?: string }[]
  style: string
  model: string
  project?: string
  instructions?: string
  search: boolean
  thinking: boolean
  history: string[]
}

export type Artifact = {
  title: string
  type: 'code' | 'document'
  content: string
  language?: string
}

export type Reply = { text: string; artifact?: Artifact }

// Only interpolate plain, short labels into Markdown or static HTML.
function label(value: string, limit = 90) {
  const line = value
    .replace(/[<>*#_~\[\]`]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  return line.length > limit ? line.slice(0, limit - 1) + '…' : line
}

function calculate(text: string, thai: boolean) {
  const match = text.match(
    /^(?:(?:what is|calculate|compute|คำนวณ|ช่วยคำนวณ)\s*)?(-?\d{1,10}(?:\.\d{1,8})?)\s*([+\-*/×÷x])\s*(-?\d{1,10}(?:\.\d{1,8})?)\s*(?:=|เท่ากับเท่าไหร่|ได้เท่าไหร่)?[?？]?$/i,
  )
  if (!match) return
  const [, left, sign, right] = match
  const a = Number(left)
  const b = Number(right)
  if ((sign === '/' || sign === '÷') && b === 0) {
    return thai
      ? 'หารด้วยศูนย์ไม่ได้ ลองเปลี่ยนตัวหารเป็นจำนวนอื่น'
      : 'Division by zero is undefined. Try another divisor.'
  }
  const answer = sign === '+' ? a + b : sign === '-' ? a - b : /[x*×]/i.test(sign) ? a * b : a / b
  const shown = Number(answer.toPrecision(14))
  return `${left} ${sign} ${right} ${answer === shown ? '=' : '≈'} **${shown}**`
}

function excerpt(source: string, count: number) {
  // Extract the first distinct sentences rather than inventing a summary.
  const lines = source.slice(0, 24000).split(/\r?\n|(?<=[.!?。！？])\s+/)
  return [...new Set(lines.map((line) => label(line, 190)).filter(Boolean))].slice(0, count)
}

function codeSample(prompt: string, thai: boolean, topic: string): Artifact {
  if (/\b(python|py)\b|ไพธอน/i.test(prompt)) {
    return {
      title: 'word_count.py',
      type: 'code',
      language: 'python',
      content: `from collections import Counter

def top_words(text, limit=3):
    words = text.casefold().split()
    return Counter(words).most_common(limit)

print(top_words("rain wind rain sun wind rain"))
`,
    }
  }
  if (!/html|landing|web|หน้าเว็บ|เว็บไซต์/i.test(prompt)) {
    const ts = /\b(typescript|ts)\b/i.test(prompt)
    return {
      title: ts ? 'groupByDay.ts' : 'groupByDay.js',
      type: 'code',
      language: ts ? 'typescript' : 'javascript',
      content: `function groupByDay(events${ts ? ': { day: string; title: string }[]' : ''}) {
  const days = new Map${ts ? '<string, string[]>' : ''}()
  for (const { day, title } of events) {
    const list = days.get(day) ?? []
    list.push(title)
    days.set(day, list)
  }
  return days
}

console.log(groupByDay([
  { day: 'Mon', title: 'Design' },
  { day: 'Mon', title: 'Review' },
  { day: 'Tue', title: 'Publish' },
]))
`,
    }
  }
  const title = topic.replaceAll('&', '&amp;')
  return {
    title: 'index.html',
    type: 'code',
    language: 'html',
    content: `<!doctype html>
<html lang="${thai ? 'th' : 'en'}">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<style>
  body { margin: 0; padding: 8vw; background: #f9f4ea; color: #25241d; font: 18px/1.6 system-ui; }
  main { max-width: 42rem; margin: auto; border-top: 3px solid; }
  h1 { font: 600 clamp(2rem, 9vw, 6rem)/1.2 Georgia, serif; overflow-wrap: anywhere; }
  small { display: block; margin-top: 1rem; color: #9c4227; letter-spacing: .15em; }
  summary { cursor: pointer; font-weight: 600; }
</style>
<main>
  <small>FIELD NOTES / 01</small>
  <h1>${title}</h1>
  <p>${
    thai
      ? 'สมุดบันทึกสำหรับคนที่อยากเริ่มทำสิ่งใหม่ สัปดาห์ละหนึ่งเรื่อง'
      : 'A weekly notebook for people starting something new.'
  }</p>
  <details>
    <summary>${thai ? 'เปิดบันทึกแรก' : 'Open the first note'}</summary>
    <p>${
      thai
        ? 'ตั้งเวลา 15 นาที ลองทำชิ้นแรก แล้วจดสิ่งที่อยากเปลี่ยนหนึ่งข้อ'
        : 'Set a timer for 15 minutes, make one draft, then jot down one change.'
    }</p>
  </details>
</main>
</html>`,
  }
}

export function reply(input: ReplyInput): Reply {
  const text = input.text.trim()
  const thai = /[ก-๛]/.test(text || input.files[0]?.name || '')
  const say = (th: string, en: string) => (thai ? th : en)
  const brief = input.style === 'Concise' || /สั้น ๆ|สั้นๆ|\bbriefly\b/i.test(input.instructions || '')
  const previous = [...input.history].reverse().find((s) => s.trim() && s.trim() !== text) || ''
  const topic =
    label(
      text
        .split(/\r?\n/)[0]
        .replace(
          /^(?:please\s+)?(?:write|draft|create|build|design|plan|brainstorm|make)\s+(?:an?\s+)?/i,
          '',
        )
        .replace(/^(?:ช่วย|ลอง|ขอ)?(?:เขียน|ร่าง|สร้าง|ออกแบบ|คิด|วางแผน)\s*/, '')
        .replace(
          /^(?:บทความ|เอกสาร|รายงาน|แผนงาน|ไอเดีย|หน้าเว็บ|เว็บไซต์)(?:เกี่ยวกับ|เรื่อง|สำหรับ)?\s*/,
          '',
        )
        .replace(
          /^(?:website|landing page|article|project brief|ideas|plan)\s+(?:about|for|on)\s+/i,
          '',
        ),
      64,
    ) ||
    label(input.project || '') ||
    say('โปรเจกต์แรก', 'First project')

  const answer = (body: string, artifact?: Artifact, question?: string): Reply => {
    const parts = [body]
    if (question && !brief) {
      if (input.style === 'Learning') parts.push(question)
      else if (input.style === 'Explanatory' || input.thinking) {
        parts.push(say('**ลองตรวจงาน**', '**Review prompt**') + ' ' + question)
      }
    }
    if (input.search)
      parts.push(say('โหมดตัวอย่างไม่ได้ค้นเว็บจริง', 'Web search is simulated in this template.'))
    const result = { text: parts.join('\n\n') }
    return artifact ? { ...result, artifact } : result
  }

  if (input.tool === 'research') {
    return answer(
      say('สร้างโครงค้นคว้าไว้ให้แก้ในแคนวาสแล้ว', 'I created an editable research outline.'),
      {
        title: topic,
        type: 'document',
        content:
          '# ' +
          topic +
          say(
            '\n\n## คำถามหลัก\n- ต้องตัดสินใจอะไรจากข้อมูลนี้\n- จะเปรียบเทียบทางเลือกด้วยเกณฑ์ใด\n\n## แหล่งข้อมูลที่ควรหา\n- เอกสารจากผู้จัดทำโดยตรง\n- งานวิจัยที่อธิบายวิธีเก็บข้อมูล\n\n## ตรวจข้อสรุป\n- ตรวจวันที่และเปรียบเทียบกับแหล่งอิสระก่อนสรุป',
            '\n\n## Main questions\n- What decision should this inform?\n- What criteria matter?\n\n## Evidence to collect\n- Primary sources and data\n- Studies with a clear methodology\n\n## Review\n- Verify dates and compare independent sources.',
          ),
      },
    )
  }
  if (/Roblox Studio/i.test(text) && /เว็บ|website/i.test(text) && !input.files.length) {
    const title = say('ผลทดสอบตัวอย่าง', 'Example test results')
    const rows = [
      ['01', 'Lobby UI', 'PASS'],
      ['02', 'Inventory', 'PASS'],
      ['03', 'Mobile layout', 'REVIEW'],
    ]
    return answer(
      say(
        'ลองเปิดแต่ละแถวเพื่อดูรายละเอียดได้เลย ข้อมูลทั้งสามรายการเป็นตัวอย่างในเครื่อง',
        'Open each row to inspect its details. The three results are local samples.',
      ),
      {
        type: 'code',
        language: 'html',
        title: 'studio-report.html',
        content:
          '<style>body{margin:0;background:#f5f8fc;color:#16263e;font:16px system-ui}main{max-width:650px;margin:12% auto;padding:6%}small{letter-spacing:2px;color:#1462bd}h1{letter-spacing:-1px;font-size:clamp(26px,6vw,46px)}details{margin:10px 0;padding:20px;border:1px solid #dae1ea;background:white;border-radius:14px}summary{cursor:pointer}b{float:right;color:#167852;font-size:12px}details:last-child b{color:#95530d}p{color:#5c6675}</style><main><small>STUDIO / SAMPLE DATA</small><h1>' +
          title +
          '</h1>' +
          rows
            .map(
              ([n, label, status], i) =>
                '<details' +
                (i === 0 ? ' open' : '') +
                '><summary><b>' +
                status +
                '</b>' +
                n +
                ' &nbsp; ' +
                label +
                '</summary><p>' +
                [
                  say('หน้าต้อนรับแสดงครบทั้งสามปุ่ม', 'All three welcome buttons appear.'),
                  say('ทดลองเพิ่มและลบไอเท็มแล้ว', 'Add and remove actions completed.'),
                  say(
                    'ตรวจระยะขอบของแถบเมนูที่ความกว้าง 360 พิกเซล',
                    'Check the navigation margin at 360px.',
                  ),
                ][i] +
                '</p></details>',
            )
            .join('') +
          '</main>',
      },
    )
  }
  if (/GitHub/i.test(text) && /หน้าจ่ายเงินค้าง|checkout freeze/i.test(text) && !input.files.length)
    return answer(
      say(
        'จากรายการตัวอย่าง ผมจะจัดลำดับแบบนี้\n\n1. **แก้หน้าจ่ายเงินค้าง** เพราะผู้ซื้อทำรายการต่อไม่ได้ ลองทดสอบตั้งแต่ตะกร้าถึงใบยืนยันอีกครั้ง\n2. **เพิ่มปุ่มค้นหา** เพื่อให้หาสินค้าได้เร็วขึ้น เริ่มจากทดสอบกับชื่อสินค้าจริง\n3. **อัปเดตคู่มือ** หลังหน้าจอค้นหาเสร็จ เพื่อให้ภาพในคู่มือตรงกับเว็บ',
        'Based on the sample list only\n\n1. **Fix the checkout freeze.** It blocks orders. Verify the path from cart through confirmation.\n2. **Add search.** Test it with real product names.\n3. **Update the docs.** Capture screenshots after search is in place.',
      ),
    )
  if (/ร่างอีเมลนัดคุยงานในสไตล์|Draft an email in my writing style/i.test(text) && !input.files.length)
    return answer(
      say(
        '**เรื่อง นัดดูงานรอบแรก**\n\nสวัสดีครับ มีงานรอบแรกมาให้ลองดูแล้ว พุธนี้ช่วงบ่ายพอมีเวลาสัก 15 นาทีไหมครับ อยากชวนดูสองจุดที่ยังเลือกอยู่ด้วยกัน\n\nถ้าเวลาอื่นสะดวกกว่า ส่งมาได้เลยครับ',
        '**Subject · Quick review of the first draft**\n\nHi there, the first draft is ready. Do you have 15 minutes on Wednesday afternoon to take a look? There are two decisions I’d love to make together.\n\nHappy to find another time that works for you.',
      ),
    )
  const number = calculate(text, thai)
  if (number && !input.tool) return answer(number)

  const summarize =
    /สรุป|วิเคราะห์|ย่อความ|สั้นลง|\b(summari[sz]e|summary|analy[sz]e|shorten|tl;dr)\b/i.test(text)
  if (input.files.length || (!input.tool && summarize)) {
    const files = input.files.filter((f) => f.content?.trim())
    const inline = text
      .split(/[:：\n]/)
      .slice(1)
      .join('\n')
      .trim()
    const source = files.length
      ? files.map((f) => f.content!.slice(0, 12000)).join('\n')
      : inline || (input.files.length ? '' : previous)
    const points = excerpt(source, brief ? 1 : 4)
    if (!points.length)
      return answer(
        say(
          'วางข้อความต่อจากคำว่า “สรุป” ในบรรทัดใหม่ หรือแนบไฟล์ข้อความเพื่อทดลองสรุป ตัวอย่างนี้อ่านภาพและไฟล์ไบนารีไม่ได้',
          'Paste text on a new line after “Summarize” or attach a text file. This demo cannot read images or binary files.',
        ),
      )
    const title = files.length
      ? files.map((f) => label(f.name, 36)).join(', ')
      : say('ข้อความที่ให้มา', 'Provided text')
    const skipped =
      files.length < input.files.length
        ? say('\n\nข้ามไฟล์ที่ไม่มีข้อความให้อ่าน', '\n\nFiles without readable text were skipped.')
        : ''
    return answer(
      `**${title}**\n\n${say('ประโยคที่คัดจากต้นฉบับ', 'Extracted sentences')}\n\n${points
        .map((p) => '- ' + p)
        .join('\n')}${skipped}`,
    )
  }

  if (
    input.tool === 'code' ||
    /เว็บไซต์|หน้าเว็บ|เขียนเว็บ|โค้ด|เขียนโปรแกรม|ไพธอน|\b(code|coding|html|website|web page|web app|landing page|python|javascript|typescript)\b/i.test(
      text,
    )
  ) {
    const sample = codeSample(text, thai, topic)
    const tip =
      sample.language === 'html'
        ? say(
            'ลองเปลี่ยนชื่อหน้าและเปิดบันทึกแรกได้ในตัวอย่าง',
            'Try changing the heading or expanding the first note.',
          )
        : sample.language === 'python'
          ? say(
              'ฟังก์ชันนี้นับคำจากข้อความที่คั่นด้วยช่องว่าง',
              'This function counts words separated by spaces.',
            )
          : say(
              'ตัวอย่างนี้จัดกิจกรรมตามวันและเก็บลำดับเดิมไว้',
              'This example groups events by day and preserves their order.',
            )
    return answer(
      say('สร้างไฟล์ตัวอย่าง **', 'Here is a starter file **') +
        sample.title +
        '**' +
        (brief ? '' : '\n\n' + tip),
      sample,
      say('จะลองทดสอบด้วยข้อมูลอะไรเป็นอย่างแรก?', 'What would you test first?'),
    )
  }

  if (
    input.tool === 'canvas' ||
    /บทความ|รายงาน|เอกสาร|คู่มือ|\b(article|document|project brief|guide|essay|report|blog post)\b/i.test(
      text,
    )
  ) {
    const content = say(
      `# ${topic}\n\n## เป้าหมาย\n\nเลือกหนึ่งคำถามเกี่ยวกับ${topic}ที่ผู้อ่านอยากได้คำตอบ จดสิ่งที่รู้แล้วกับสิ่งที่ต้องตรวจสอบแยกกัน\n\n## ตัวอย่างจากชีวิตจริง\n\nลองเขียนว่าใครกำลังทำอะไร ติดขัดตรงไหน และอยากเห็นผลแบบใด แล้วให้ผู้อ่านลองทำตามจากตัวอย่างนั้น\n\n## ตรวจร่างแรก\n\n- ลดคำเฉพาะทาง\n- ตรวจแหล่งที่มาของตัวเลข\n- ขอให้ผู้อ่านสรุปใจความด้วยประโยคเดียว`,
      `# ${topic}\n\n## Purpose\n\nChoose one question about ${topic} that a reader would like answered. Separate what you already know from what needs checking.\n\n## A concrete example\n\nDescribe one person, the obstacle in their way and the outcome they want. Walk the reader through one attempt.\n\n## First draft checklist\n\n- Explain unfamiliar terms\n- Verify the source of each number\n- Ask one reader to retell the point in a sentence`,
    )
    return answer(
      say(
        'เตรียมโครงเอกสารตัวอย่างไว้ให้แก้ต่อแล้ว',
        'I prepared a sample document outline you can adapt.',
      ),
      { title: topic, type: 'document', content },
    )
  }

  if (/วางแผน|ตาราง|\b(plan|schedule|itinerary|roadmap)\b/i.test(text)) {
    const steps = say(
      '1. วันแรก เลือกผลลัพธ์ที่วัดได้หนึ่งอย่างและเวลาที่มี\n2. วันที่ 2–4 ทำฉบับแรกให้จบ วันละ 30 นาที\n3. วันที่ 5 ให้คนหนึ่งคนลองและจดจุดที่ติดขัด\n4. วันสุดสัปดาห์ แก้จุดที่สำคัญที่สุดแล้วทบทวนผล',
      '1. Day 1: Pick one measurable outcome and a time budget.\n2. Days 2–4: Spend 30 minutes a day on a first attempt.\n3. Day 5: Ask one person to try it and record where they hesitate.\n4. Weekend: Fix the biggest issue and review the outcome.',
    )
    return answer(
      `**${topic}**\n\n${brief ? steps.split('\n').slice(0, 2).join('\n') : steps}`,
      undefined,
      say('จะรู้ได้อย่างไรว่าทำสำเร็จ?', 'What would count as a successful outcome?'),
    )
  }

  if (/ไอเดีย|ระดม|คิดชื่อ|\b(brainstorm|ideas?|inspiration)\b/i.test(text)) {
    return answer(
      say(
        `**สามมุมเกี่ยวกับ${topic}**\n\n- ก่อนเริ่มกับหลังลองจริง ใช้ภาพคู่เล่าความเปลี่ยนแปลง\n- ทดลองด้วยงบศูนย์บาท แล้วเล่าว่าอะไรยากที่สุด\n- ชวนมือใหม่กับคนมีประสบการณ์ตอบคำถามเดียวกัน`,
        `**Three angles for ${topic}**\n\n- A before-and-after photo pair that shows one change.\n- A zero-budget experiment with a short account of what proved hardest.\n- The same question answered by a beginner and a veteran.`,
      ),
      undefined,
      say('มุมไหนเหมาะกับกลุ่มคนที่จะอ่านมากที่สุด?', 'Which angle suits your audience best?'),
    )
  }

  if (/เขียน|ร่าง|อีเมล|\b(write|draft|email|message|letter)\b/i.test(text)) {
    const formal = input.style === 'Formal'
    return answer(
      say(
        `**${topic}**\n\n${
          formal ? 'เรียนทีมงานทุกท่าน' : 'สวัสดีครับทุกคน'
        }\n\nขอส่งร่างแรกให้ช่วยตรวจ โดยเฉพาะส่วนที่ยังไม่ชัดเจน รบกวนส่งข้อเสนอแนะกลับมาภายในวันศุกร์ เพื่อให้มีเวลาปรับก่อนสรุปฉบับจริง\n\n${
          formal ? 'ขอแสดงความนับถือ' : 'ขอบคุณมากครับ'
        }`,
        `**${topic}**\n\n${
          formal ? 'Dear colleagues,' : 'Hi team,'
        }\n\nCould you review the first draft and flag anything unclear by Friday? That will leave time to incorporate your suggestions before we finalize it.\n\n${
          formal ? 'Kind regards,' : 'Thanks!'
        }`,
      ),
    )
  }

  if (previous && /^(ต่อ|ต่อเลย|ขยายความ|continue|go on|more)[.!?]?$/i.test(text)) {
    return answer(
      say(
        `จาก “${label(
          previous,
          58,
        )}” ลองเลือกหนึ่งประเด็น ทำร่างแรกใน 15 นาที แล้วจดสิ่งที่ยังสงสัยไว้หนึ่งข้อ`,
        `Following “${label(
          previous,
          58,
        )}”, pick one point, spend 15 minutes on a first draft and note one open question.`,
      ),
    )
  }

  const intro = say('นี่คือแชตตัวอย่างที่ทำงานในเครื่อง', 'This is a local chat demo.')
  const project = input.project ? ' · ' + label(input.project) : ''
  const prompts = say(
    'ลองพิมพ์คำขอเหล่านี้ได้เลย\n\n- สร้างหน้าเว็บสำหรับสมุดเดินทาง\n- เขียนคู่มือปลูกต้นไม้\n- วางแผนโปรเจกต์หนึ่งสัปดาห์',
    'Try one of these prompts\n\n- Build a landing page for a travel journal\n- Write a project brief for a garden\n- Plan a one-week project',
  )
  return answer(
    intro +
      project +
      '\n\n' +
      (brief ? say('ลองพิมพ์ “สร้างหน้าเว็บ”', 'Try “Build a landing page”.') : prompts),
  )
}
