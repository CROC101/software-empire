import { Link2 } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { HARDWARE_HOME } from "@empire/core/cms-pages";
import { subsystems } from "@empire/core/subsystems";
import { cn, HubSwitcher, SunMoonThemeToggle } from "@empire/ui";
import { Ads } from "@/components/ads";
import { Builder } from "@/components/builder";
import { Compare } from "@/components/compare";
import type { Build } from "@/lib/build";
import { useCmsContent } from "@/lib/cms";
import { env } from "@/lib/env";
import { buildHash, fromPicks, parse, save, saved } from "@/lib/route";

const watch = (tell: () => void) => {
  addEventListener("hashchange", tell);
  return () => removeEventListener("hashchange", tell);
};

export function App() {
  const hash = useSyncExternalStore(watch, () => location.hash);
  const route = parse(hash);
  const [past, setPast] = useState<Build[]>(() => [saved()]);
  const [note, setNote] = useState("");
  const cms = useCmsContent(HARDWARE_HOME);
  const build = past.at(-1) ?? {};

  function change(next: Build) {
    setPast([...past, next].slice(-30));
    save(next);
    // a shared address would bring the old parts back on reload
    if (route.view === "build") history.replaceState(null, "", "#v=build");
  }

  useEffect(() => {
    const asked = parse(hash);
    if (asked.view !== "build" || !asked.picks) return;
    let gone = false;
    const count = Object.keys(asked.picks).length;
    fromPicks(asked.picks).then(
      (shared) => {
        if (gone) return;
        const lost = count - Object.keys(shared).length;
        // not saved until it is edited, so opening a link keeps the visitor's own build
        setPast((all) => [...all, shared]);
        setNote(lost ? `ลิงก์นี้มี ${lost} ชิ้นที่ไม่มีในรายการแล้ว` : "");
      },
      () => !gone && setNote("โหลดชุดจากลิงก์ไม่สำเร็จ ลองเปิดลิงก์อีกครั้ง"),
    );
    return () => {
      gone = true;
    };
  }, [hash]);

  async function share() {
    if (route.view === "build") history.replaceState(null, "", buildHash(build));
    try {
      await navigator.clipboard.writeText(location.href);
      setNote("คัดลอกลิงก์แล้ว");
    } catch {
      setNote("คัดลอกเองได้จากช่องที่อยู่เว็บ");
    }
  }

  return (
    <div className="flex min-h-dvh flex-col text-[var(--foreground)]">
      <header className="sticky top-0 z-30 flex h-15 items-center gap-1 border-b border-[color-mix(in_oklab,var(--foreground)_8%,transparent)] bg-[var(--background)] px-2 sm:gap-2 sm:px-4">
        <HubSwitcher
          hubUrl={env.hubUrl}
          apps={subsystems}
          current="hardware"
          cookieDomain={import.meta.env.VITE_COOKIE_DOMAIN}
          iconOnly
          className="size-11 justify-center rounded-md text-[var(--foreground)] hover:bg-[color-mix(in_oklab,var(--foreground)_10%,transparent)]"
        />
        <span className="font-heading text-lg font-semibold max-sm:sr-only">Hardware</span>
        <nav aria-label="หน้า" className="flex gap-1 sm:ml-4">
          {[
            { view: "build", href: "#v=build", label: "ประกอบคอม" },
            { view: "compare", href: "#v=compare&kind=gpu", label: "เทียบสเป็ก" },
          ].map((tab) => (
            <a
              key={tab.view}
              href={tab.href}
              aria-current={route.view === tab.view ? "page" : undefined}
              className={cn(
                "flex h-9 items-center rounded-lg px-3 text-sm transition-colors hover:bg-[var(--muted)]",
                route.view === tab.view && "bg-[var(--muted)] font-semibold",
              )}
            >
              {tab.label}
            </a>
          ))}
        </nav>
        <p
          role="status"
          className="ml-auto min-w-0 truncate text-sm text-[var(--muted-foreground)] max-sm:sr-only"
        >
          {note}
        </p>
        <button
          type="button"
          onClick={() => void share()}
          className="ml-auto flex h-9 min-w-9 items-center justify-center gap-2 rounded-lg px-2 text-sm transition-colors hover:bg-[var(--muted)] sm:ml-0"
        >
          <Link2 size={18} strokeWidth={1.5} aria-hidden />
          <span className="max-sm:sr-only">คัดลอกลิงก์</span>
        </button>
        <SunMoonThemeToggle cookieDomain={import.meta.env.VITE_COOKIE_DOMAIN} />
      </header>
      <main id="content" className="flex flex-1 flex-col">
        {location.pathname !== "/" && (
          <p role="status" className="p-6">
            ไม่พบหน้าที่เปิด จึงแสดงหน้านี้แทน{" "}
            <a href="/" className="underline underline-offset-4">
              กลับหน้าแรก
            </a>
          </p>
        )}
        {route.view === "build" ? (
          <Builder
            build={build}
            onChange={change}
            onUndo={
              past.length > 1
                ? () => {
                    const back = past.slice(0, -1);
                    setPast(back);
                    save(back.at(-1) ?? {});
                  }
                : undefined
            }
          />
        ) : (
          <Compare
            kind={route.kind}
            ids={route.ids}
            cms={cms}
            onUse={(slot, part) => {
              change({ ...build, [slot]: part });
              location.hash = "#v=build";
            }}
          />
        )}
      </main>
      <Ads cms={cms} />
      <footer className="border-t border-[color-mix(in_oklab,var(--foreground)_8%,transparent)] px-4 py-4 text-xs text-[var(--muted-foreground)] lg:px-8">
        ที่มาของข้อมูล{" "}
        <a
          className="underline underline-offset-4"
          href="https://github.com/buildcores/buildcores-open-db"
        >
          BuildCores OpenDB
        </a>{" "}
        (ODC-By 1.0) และ{" "}
        <a className="underline underline-offset-4" href="https://github.com/linuxhw/DMI">
          Linux Hardware Project
        </a>{" "}
        (CC BY 4.0) จัดรูปใหม่โดย crocwork
      </footer>
    </div>
  );
}
