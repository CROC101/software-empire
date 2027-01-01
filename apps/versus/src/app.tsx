import { subsystems } from "@empire/core/subsystems";
import { Button, HubSwitcher } from "@empire/ui";
import { useState } from "react";
import { Diff } from "@/components/diff";
import { Flock } from "@/components/flock";
import { Jobs } from "@/components/jobs";
import { MyPc, OtherPc } from "@/components/pcs";
import { Power } from "@/components/power";
import { env } from "@/lib/env";
import { SAMPLE_A, SAMPLE_B } from "@/lib/sample";
import type { Kind, Pc } from "@/lib/scan";
import { useSession } from "@/lib/session";
import { useShared } from "@/lib/shared";

export function App() {
  const { user } = useSession();
  const shared = useShared(user?.id);
  const [opened, setOpened] = useState<Pc | null>(null);
  const [other, setOther] = useState<Pc>(SAMPLE_B);
  const [kind, setKind] = useState<Kind>("plugins");
  const myRow = shared.rows.find((r) => r.mine);
  // a file opened now wins over what this user shared earlier
  const mine = opened ?? myRow ?? SAMPLE_A;
  const others = shared.rows.filter((r) => !r.mine);

  return (
    <div className="flex min-h-dvh flex-col text-[var(--foreground)]">
      <header className="vt-top sticky top-0 z-30 border-b border-[color-mix(in_oklab,var(--foreground)_8%,transparent)] bg-[color-mix(in_oklab,var(--background)_97%,transparent)]">
        <div className="mx-auto flex w-full max-w-[77rem] items-center gap-2 px-4 py-2">
          <HubSwitcher
            hubUrl={env.hubUrl}
            apps={subsystems}
            current="versus"
            cookieDomain={import.meta.env.VITE_COOKIE_DOMAIN}
            iconOnly
            className="size-11 justify-center rounded-md text-[var(--foreground)] hover:bg-[color-mix(in_oklab,var(--foreground)_10%,transparent)]"
          />
          <span className="font-heading text-lg font-black">versus</span>
        </div>
      </header>
      <main id="content" className="flex-1">
        {location.pathname !== "/" && (
          <p role="status" className="p-6">
            ไม่พบหน้าที่เปิด จึงแสดงหน้านี้แทน{" "}
            <a href="/" className="underline underline-offset-4">
              กลับหน้าแรก
            </a>
          </p>
        )}
        <div className="vs-hero">
          <Flock />
          <div className="vs-head">
            <h1>
              <span>Claude Code สองเครื่อง</span> <span>ต่างกันตรงไหน</span>
            </h1>
            <p>
              วาง <mark>PC1 เครื่องเรา</mark> ข้าง <mark className="g">PC2 คนที่ออนไลน์</mark>{" "}
              แล้วดูปลั๊กอิน MCP และสกิลที่ขาด
            </p>
            <Button asChild size="lg">
              <a href="#pcs">เลือกสองเครื่อง</a>
            </Button>
          </div>
        </div>
        <div id="pcs" className="vs-part vs-tray vs-even">
          <MyPc
            pc={mine}
            shared={myRow}
            onChange={setOpened}
            onShared={shared.refresh}
            onPick={setKind}
          />
          <OtherPc
            pc={other}
            rows={others}
            ready={shared.ready}
            failed={shared.failed}
            refresh={shared.refresh}
            onChange={setOther}
            onPick={setKind}
          />
        </div>
        <Diff a={mine} b={other} kind={kind} onKind={setKind} />
        <Power a={mine} b={other} others={others} />
        <Jobs a={mine} b={other} />
      </main>
      <footer className="vs-part vs-foot">
        <p>
          คะแนนนับว่ามีเครื่องมือพร้อมใช้กี่เรื่องจาก 5 เรื่องต่อสายงาน ซึ่งหน้านี้เลือกเอง ปลั๊กอิน
          MCP และสกิลไม่ได้เปลี่ยนตัวโมเดล ระดับเทียบค่ายอื่นจึงมาจากคะแนนสอบของโมเดลที่ใช้
          ไม่ใช่จากจำนวนปลั๊กอิน
        </p>
        <p>คะแนนโมเดลอ่านเมื่อ 23 ธ.ค. 2026</p>
      </footer>
    </div>
  );
}
