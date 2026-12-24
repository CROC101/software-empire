import { tr } from "../lib/lang";
import { env } from "@/lib/env";
import { CopyButton } from "./controls";

const url = new URL("/mcp", env.siteUrl).href;
const json = (value: unknown) => JSON.stringify(value, null, 2);

const CLIENTS = [
  {
    name: "Claude Code",
    how: tr(
      "วางคำสั่งนี้ในเทอร์มินัล ใช้ได้ทุกโปรเจกต์",
      "Paste this command in a terminal. It works in every project",
    ),
    code: `claude mcp add --transport http --scope user crocnotes ${url}`,
  },
  {
    name: tr("Claude Desktop และ claude.ai", "Claude Desktop and claude.ai"),
    how: tr(
      "เปิดหน้า Connectors กด Add แล้วเลือก Add custom connector วางที่อยู่นี้ กด Continue แล้วกด Add ตอนแชทให้เปิดใช้จากปุ่มบวก แผนฟรีใส่ได้หนึ่งตัว",
      "Open Connectors, press Add, choose Add custom connector, paste this address, press Continue, then Add. In a chat, turn it on from the plus button. The free plan allows one",
    ),
    code: url,
    link: {
      href: "https://claude.ai/customize/connectors",
      label: tr("เปิดหน้า Connectors", "Open Connectors"),
    },
  },
  {
    name: "Cursor",
    how: tr(
      "ใส่ในไฟล์ ~/.cursor/mcp.json ถ้ามี mcpServers อยู่แล้ว ให้เพิ่มเฉพาะส่วน crocnotes",
      "Put this in ~/.cursor/mcp.json. If mcpServers already exists, add only the crocnotes part",
    ),
    code: json({ mcpServers: { crocnotes: { url } } }),
  },
  {
    name: "VS Code",
    how: tr(
      "ใส่ในไฟล์ ~/.copilot/mcp-config.json ถ้ามี mcpServers อยู่แล้ว ให้เพิ่มเฉพาะส่วน crocnotes",
      "Put this in ~/.copilot/mcp-config.json. If mcpServers already exists, add only the crocnotes part",
    ),
    code: json({ mcpServers: { crocnotes: { type: "http", url, tools: ["*"] } } }),
  },
  {
    name: "Gemini CLI",
    how: tr(
      "วางคำสั่งนี้ในเทอร์มินัล ใช้ได้ทุกโปรเจกต์",
      "Paste this command in a terminal. It works in every project",
    ),
    code: `gemini mcp add --transport http --scope user crocnotes ${url}`,
  },
];

export function Connect() {
  return (
    <div className="gn-connect">
      <div className="gn-lead">
        <h1>{tr("ให้ AI เขียนลายมือให้", "Let AI write in handwriting")}</h1>
        <p>
          {tr(
            "เชื่อมครั้งเดียว แล้วพิมพ์บอก AI ได้เลย เช่น “สรุปเรื่องการสังเคราะห์แสงเป็นโน้ตลายมือ กระดาษตาราง” AI จะส่งลิงก์กลับมา เปิดแล้วแก้ต่อหรือพิมพ์ออกมาได้ที่นี่",
            "Connect once, then just ask your AI, for example “Summarise photosynthesis as handwritten notes on grid paper”. It sends back a link you can open here to edit or print",
          )}
        </p>
        <p className="gn-note">
          {tr(
            "AI เขียนด้วยลายมือเริ่มต้น เมื่อเปิดลิงก์ในเครื่องที่มีลายมือของคุณ หน้ากระดาษจะเปลี่ยนเป็นลายมือคุณเอง เซิร์ฟเวอร์ไม่เก็บข้อความ",
            "AI writes in the default handwriting. Open the link on a device that has yours and the page switches to it. The server does not store your text",
          )}
        </p>
      </div>
      <ol>
        {CLIENTS.map(({ name, how, code, link }) => (
          <li key={name}>
            <h2>{name}</h2>
            <p>{how}</p>
            <pre tabIndex={0} aria-label={tr(`ค่าสำหรับ ${name}`, `Settings for ${name}`)}>
              {code}
            </pre>
            <div className="gn-row">
              <CopyButton text={() => code}>{tr("คัดลอก", "Copy")}</CopyButton>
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
