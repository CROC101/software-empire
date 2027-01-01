/** The portfolio: every app in the hub. Shared so each app can link to the others. */
// shortcut: static list; move to table hub.subsystems when the registry gets health checks (Phase 2)
// accent = a palette token from @empire/ui, so every tile stays inside the Aurora theme
// every app has tile artwork in hub public/logos/<slug>-light.webp + -dark.webp (SubsystemLogo)
// signIn = the hub sends a guest to the login page (login = true in migration hub_every_app)
export const subsystems = [
  {
    slug: "community",
    name: "Community",
    summary: "โซเชียลเต็มรูปแบบ: ฟีด รีลส์ สตอรี่ และแชตเรียลไทม์",
    accent: "var(--em-violet-600)",
  },
  {
    slug: "commerce",
    name: "Commerce",
    summary: "ตลาดงานฟรีแลนซ์ โอนตรงให้ผู้ขาย",
    accent: "var(--em-gold-500)",
  },
  {
    slug: "toolboxes",
    name: "Toolboxes",
    summary: "เครื่องมือนักพัฒนาและ MCP Inspector ในเบราว์เซอร์",
    accent: "var(--em-teal-600)",
  },
  {
    slug: "tarot",
    name: "crocwork tarot",
    summary: "ไพ่ประจำวัน อ่านไพ่ 1 หรือ 3 ใบ เช็กอินรับเหรียญ",
    accent: "var(--em-fuchsia-500)",
  },
  {
    slug: "design",
    name: "Design Registry",
    summary: "คลัง component และ prompt พร้อมโค้ด",
    accent: "var(--em-sky-500)",
  },
  {
    slug: "canva",
    name: "Empire Canvas",
    summary: "โปรแกรมกราฟิกหลายเลเยอร์บนเว็บ",
    accent: "var(--em-coral-500)",
  },
  {
    slug: "crocbyte",
    name: "CrocByte",
    summary: "พอร์ตโฟลิโอของผมเอง แนะนำตัว ผลงาน และทุกช่องทางติดต่อ",
    accent: "var(--em-teal-600)",
  },
  {
    slug: "stream",
    name: "Stream",
    summary: "หนัง เพลง คลิปสั้น จาก YouTube ทางการ พับจอฟังต่อได้ ดูพร้อมเพื่อนได้",
    accent: "var(--em-violet-800)",
  },
  {
    slug: "versus",
    name: "Versus",
    summary: "เทียบ Claude Code สองเครื่อง ปลั๊กอิน MCP และสกิลต่างกันตรงไหน",
    accent: "var(--em-blue-600)",
    signIn: true,
  },
  {
    slug: "crocnotes",
    name: "CrocNotes",
    summary: "พิมพ์แล้วได้เป็นลายมือ ใช้ลายมือของตัวเองได้ และให้ AI เขียนให้ผ่าน MCP",
    accent: "var(--em-coral-400)",
  },
  {
    slug: "hardware",
    name: "Hardware",
    summary: "ประกอบคอมแบบ 3 มิติ เช็คว่าใส่กันได้ และเทียบสเป็กโน้ตบุ๊ก พีซี กับชิ้นส่วน",
    accent: "var(--em-teal-400)",
    signIn: true,
  },
] as const;

/** The owner's public contact channels, shown in every app (HubSwitcher panel, hub footer). `icon` = a BrandIcon name in @empire/ui. */
export const contactEmail = "skizzkat@gmail.com";
export const contacts = [
  { label: "Facebook", href: "https://www.facebook.com/sarawut.phusee", icon: "facebook" },
  { label: "Instagram", href: "https://www.instagram.com/sxrx_wut.18/", icon: "instagram" },
  { label: "Discord", href: "https://discord.gg/sNYsVbh3v", icon: "discord" },
  { label: "GitHub", href: "https://github.com/CROC101", icon: "github" },
  { label: "Fastwork", href: "https://fastwork.co/user/sxwut_48", icon: "fastwork" },
  { label: "อีเมล", href: `mailto:${contactEmail}`, icon: "gmail" },
] as const;
