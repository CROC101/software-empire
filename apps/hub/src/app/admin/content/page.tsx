import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CMS_PAGES } from "@/lib/cms";
import { cardKey } from "../card-key";
import { SectionCard } from "../editor";
import { requireAdmin } from "../guard";
import { PageMenu } from "../page-menu";
import { loadPage } from "./load";
import { ReleasePanel } from "./release-panel";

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
  const { pending, releases, cards } = await loadPage(supabase, current);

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
          {cards.map((c) => (
            <SectionCard key={cardKey(c)} {...c} />
          ))}
        </div>
      </main>
    </>
  );
}
