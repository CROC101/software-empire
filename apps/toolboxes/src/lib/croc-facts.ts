// What the croc assistant knows in Toolboxes: the same names and descriptions the cards show,
// so it only points people to tools that exist. Tags hold the words the search already matches.
import type { CrocFact } from "@empire/ui";
import { contactEmail } from "@empire/core/subsystems";
import apps from "@/lib/apps.json";
import { CRAFT_APPS } from "@/lib/craft-apps";
import { env } from "@/lib/env";
import { CATEGORIES } from "@/lib/tools/categories";
import { toolHref, TOOLS, toolsIn } from "@/lib/tools/registry";

export const CROC_FACTS: readonly CrocFact[] = [
  {
    q: "มีเครื่องมืออะไรบ้าง",
    a: `มี ${String(TOOLS.length)} เครื่องมือ ${CATEGORIES.map((c) => `${c.label} ${String(toolsIn(c.key).length)}`).join(" · ")} และแอปอีก ${String(apps.length)} ตัว`,
    href: "/tools",
    tags: "ทั้งหมด หมวด รายการ เครื่องมือ tools list",
  },
  {
    q: "ลบพื้นหลังรูปยังไง",
    a: TOOLS.find((t) => t.slug === "background-remover")?.description ?? "",
    href: "/tools/background-remover",
    tags: "ลบพื้นหลัง ตัดพื้นหลัง remove bg background",
  },
  {
    q: "ติดต่อเจ้าของยังไง",
    a: `ส่งอีเมลมาที่ ${contactEmail}`,
    href: `${env.hubUrl}/#contact`,
    tags: "ติดต่อ อีเมล แจ้งปัญหา บั๊ก contact email bug",
  },
  ...CATEGORIES.map((c) => ({
    q: `เครื่องมือหมวด${c.label}`,
    a: `${c.description} (${String(toolsIn(c.key).length)} เครื่องมือ)`,
    href: `/category/${c.key}`,
    tags: c.key,
  })),
  ...TOOLS.map((t) => ({
    q: t.name,
    a: t.description,
    href: toolHref(t),
    tags: [t.slug, t.description, ...(t.keywords ?? [])].join(" "),
  })),
  ...CRAFT_APPS.map((a) => ({
    q: `crocwork ${a.word}`,
    a: a.description.th,
    href: a.web ?? `/#app-${a.slug}`,
    tags: `${a.slug} ${a.kind.th} ${a.kind.en}`,
  })),
  ...apps.map((a) => ({
    q: `แอป${a.name.th}`,
    a: a.description.th,
    href: `/apps/${a.slug}/`,
    tags: `${a.slug} ${a.name.en} ${a.description.en}`,
  })),
];
