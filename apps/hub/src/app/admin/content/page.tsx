import { resolveCms, type CmsRow } from "@empire/core/cms";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CMS_PAGES } from "@/lib/cms";
import { when } from "../changes";
import { withDraft } from "../draft";
import { SectionCard, type FieldView } from "../editor";
import { requireAdmin } from "../guard";
import { PageMenu } from "../page-menu";
import { ReleasePanel, type Release } from "./release-panel";

export const metadata: Metadata = {
  title: "จัดการเนื้อหา",
  robots: { index: false, follow: false },
};

export default async function ContentPage({
  searchParams,
}: {
  searchParams: Promise<{ p?: string }>;
}) {
  const supabase = await requireAdmin("/admin/content");

  const { p } = await searchParams;
  const current = CMS_PAGES.find((x) => `${x.app}/${x.page}` === p) ?? CMS_PAGES[0];
  if (!current) notFound();
  // the editor shows the page as it will be after publishing: live rows with the draft on top
  const cms = supabase.schema("cms");
  const [live, draft, history] = await Promise.all([
    cms.from("entries").select("key, kind, value").eq("app", current.app).eq("page", current.page),
    cms.from("drafts").select("key, kind, value").eq("app", current.app).eq("page", current.page),
    cms
      .from("releases")
      .select("id, kind, rollback_of, at")
      .eq("app", current.app)
      .eq("page", current.page)
      .order("id", { ascending: false })
      .limit(10),
  ]);
  const drafts = draft.data ?? [];
  const content = resolveCms(current, withDraft(live.data ?? [], drafts) as CmsRow[]);
  const sectionOf = new Map(current.sections.map((s) => [s.key, s]));
  const pending = drafts.map(({ key, kind }) => {
    const [section = "", name = ""] = key.split(".");
    const def = sectionOf.get(section);
    if (kind === "section") return `${def?.label ?? section}: ลำดับหรือการแสดง`;
    return `${def?.label ?? section}: ${def?.fields?.[name]?.label ?? name}`;
  });
  const releases: Release[] = (history.data ?? []).map((r) => ({
    id: r.id,
    kind: r.kind as Release["kind"],
    rollbackOf: r.rollback_of,
    at: when.format(new Date(r.at)),
  }));
  const movable = content.sections().filter((s) => sectionOf.get(s.key)?.movable !== false);
  const fixed = content.sections().filter((s) => sectionOf.get(s.key)?.movable === false);
  const ordered = [...fixed, ...movable];

  const valueOf = (path: string, kind: string) =>
    kind === "text"
      ? content.text(path)
      : kind === "number"
        ? content.number(path)
        : kind === "image"
          ? content.image(path)
          : content.link(path);

  const apps = [...new Set(CMS_PAGES.map((x) => x.app))];

  return (
    <>
      <main className="mx-auto grid max-w-6xl gap-6 px-4 pb-24 sm:px-6 lg:grid-cols-[15rem_1fr]">
        <div className="lg:col-span-2">
          <h1 className="pk-depth text-4xl font-black sm:text-5xl">จัดการเนื้อหา</h1>
          <p className="mt-2 max-w-xl text-muted-foreground">
            ผมแก้ข้อความ ตัวเลข รูป และลิงก์ของแต่ละหน้าได้ที่นี่ ซ่อนหรือสลับลำดับส่วนต่าง ๆ ได้
            ที่บันทึกจะเป็นร่างก่อน กดเผยแพร่แล้วหน้าเว็บจึงเปลี่ยน และย้อนกลับไปฉบับก่อนได้เสมอ
          </p>
        </div>

        <nav
          aria-label="หน้าที่แก้ได้"
          className="cw-glass h-fit rounded-xl p-3 lg:sticky lg:top-6"
        >
          <PageMenu
            current={`${current.app}/${current.page}`}
            apps={apps.map((app) => ({
              app,
              pages: CMS_PAGES.filter((x) => x.app === app).map((x) => ({
                id: `${x.app}/${x.page}`,
                label: x.label,
              })),
            }))}
          />
        </nav>

        <div className="flex min-w-0 flex-col gap-4">
          <p className="text-sm text-muted-foreground">
            {current.app} / <span className="font-semibold text-foreground">{current.label}</span>
          </p>
          <ReleasePanel
            key={`${current.app}/${current.page}`}
            app={current.app}
            page={current.page}
            pending={pending}
            releases={releases}
          />
          {ordered.map((s, i) => {
            const def = sectionOf.get(s.key);
            if (!def) return null;
            const fields: FieldView[] = Object.entries(def.fields ?? {}).map(([name, field]) => ({
              name,
              field,
              value: valueOf(`${s.key}.${name}`, field.kind),
            }));
            const at = i - fixed.length;
            return (
              <SectionCard
                key={s.key}
                app={current.app}
                page={current.page}
                section={s.key}
                label={def.label}
                movable={def.movable !== false}
                visible={s.visible}
                first={at <= 0}
                last={at === movable.length - 1}
                fields={fields}
              />
            );
          })}
        </div>
      </main>
    </>
  );
}
