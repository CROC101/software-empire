import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CMS_PAGES } from "@/lib/cms";
import { loadPage } from "../content/load";
import { requireAdmin } from "../guard";
import { LiveEditor } from "./live-editor";

export const metadata: Metadata = {
  title: "แก้บนหน้าจริง",
  robots: { index: false, follow: false },
};

// the hub pages that show a CMS page, so the editor can frame them (same origin only)
const PREVIEW: Record<string, string> = {
  "hub/home": "/",
  "hub/subsystems": "/#subsystems",
  "hub/crocbyte": "/crocbyte",
};

export default async function LivePage({
  searchParams,
}: {
  searchParams: Promise<{ p?: string }>;
}) {
  const supabase = await requireAdmin("/admin/live");
  const { p } = await searchParams;
  const pages = CMS_PAGES.filter((x) => `${x.app}/${x.page}` in PREVIEW);
  const current = pages.find((x) => `${x.app}/${x.page}` === p) ?? pages[0];
  if (!current) notFound();
  const id = `${current.app}/${current.page}`;
  const { pending, releases, cards, published } = await loadPage(supabase, current);
  // text fields typed onto the page: found by their published words, shown with the draft's
  const texts = cards.flatMap((c) =>
    c.fields.flatMap((f) => {
      const key = `${c.section}.${f.name}`;
      const live = f.field.kind === "text" ? published.text(key) : "";
      const draft = String(f.value);
      // lines (lists, the ticker) are edited at the side panel, typing on the page joins them
      return live && !/\n/.test(live + draft) ? [{ key, live, draft }] : [];
    }),
  );

  return (
    <main className="mx-auto grid max-w-[100rem] gap-4 px-4 pb-24 sm:px-6">
      <div>
        <h1 className="pk-depth text-4xl font-black sm:text-5xl">แก้บนหน้าจริง</h1>
        <p className="mt-2 max-w-2xl text-muted-foreground">
          กดเปิดโหมดแก้ แล้วคลิกข้อความที่มีกรอบประบนหน้าเว็บเพื่อพิมพ์ทับ ส่วนต่าง ๆ ซ่อน สลับลำดับ
          และแก้ละเอียดได้ที่แผงขวา ทุกอย่างเป็นร่างจนกว่าจะกดเผยแพร่
        </p>
      </div>
      <nav aria-label="หน้าที่แก้ได้" className="flex flex-wrap gap-2">
        {pages.map((x) => {
          const xid = `${x.app}/${x.page}`;
          return (
            <Link
              key={xid}
              href={`/admin/live?p=${xid}`}
              aria-current={xid === id ? "page" : undefined}
              className="min-h-10 rounded-lg border px-4 py-2 text-sm font-semibold hover:bg-accent aria-[current=page]:bg-accent"
            >
              {x.label}
            </Link>
          );
        })}
      </nav>
      <LiveEditor
        key={id}
        app={current.app}
        page={current.page}
        src={PREVIEW[id] ?? "/"}
        texts={texts}
        cards={cards}
        pending={pending}
        releases={releases}
      />
    </main>
  );
}
