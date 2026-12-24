import { env } from "@/lib/env";
import { CopyButton } from "./controls";

const url = new URL("/mcp", env.siteUrl).href;
const json = (value: unknown) => JSON.stringify(value, null, 2);

const CLIENTS = [
  {
    name: "Claude Code",
    how: "วางคำสั่งนี้ในเทอร์มินัล ใช้ได้ทุกโปรเจกต์",
    code: `claude mcp add --transport http --scope user crocnotes ${url}`,
  },
  {
    name: "Claude Desktop และ claude.ai",
    how: "เปิดหน้า Connectors กด Add แล้วเลือก Add custom connector วางที่อยู่นี้ กด Continue แล้วกด Add ตอนแชทให้เปิดใช้จากปุ่มบวก แผนฟรีใส่ได้หนึ่งตัว",
    code: url,
    link: { href: "https://claude.ai/customize/connectors", label: "เปิดหน้า Connectors" },
  },
  {
    name: "Cursor",
    how: "ใส่ในไฟล์ ~/.cursor/mcp.json ถ้ามี mcpServers อยู่แล้ว ให้เพิ่มเฉพาะส่วน crocnotes",
    code: json({ mcpServers: { crocnotes: { url } } }),
  },
  {
    name: "VS Code",
    how: "ใส่ในไฟล์ ~/.copilot/mcp-config.json ถ้ามี mcpServers อยู่แล้ว ให้เพิ่มเฉพาะส่วน crocnotes",
    code: json({ mcpServers: { crocnotes: { type: "http", url, tools: ["*"] } } }),
  },
  {
    name: "Gemini CLI",
    how: "วางคำสั่งนี้ในเทอร์มินัล ใช้ได้ทุกโปรเจกต์",
    code: `gemini mcp add --transport http --scope user crocnotes ${url}`,
  },
];

export function Connect() {
  return (
    <div className="gn-connect">
      <div className="gn-lead">
        <h1>ให้ AI เขียนลายมือให้</h1>
        <p>
          เชื่อมครั้งเดียว แล้วพิมพ์บอก AI ได้เลย เช่น “สรุปเรื่องการสังเคราะห์แสงเป็นโน้ตลายมือ
          กระดาษตาราง” AI จะส่งลิงก์กลับมา เปิดแล้วแก้ต่อหรือพิมพ์ออกมาได้ที่นี่
        </p>
        <p className="gn-note">
          AI เขียนด้วยลายมือเริ่มต้น เมื่อเปิดลิงก์ในเครื่องที่มีลายมือของคุณ
          หน้ากระดาษจะเปลี่ยนเป็นลายมือคุณเอง เซิร์ฟเวอร์ไม่เก็บข้อความ
        </p>
      </div>
      <ol>
        {CLIENTS.map(({ name, how, code, link }) => (
          <li key={name}>
            <h2>{name}</h2>
            <p>{how}</p>
            <pre tabIndex={0} aria-label={`ค่าสำหรับ ${name}`}>
              {code}
            </pre>
            <div className="gn-row">
              <CopyButton text={() => code}>คัดลอก</CopyButton>
              {link && (
                <a href={link.href} target="_blank" rel="noreferrer">
                  {link.label}
                </a>
              )}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
