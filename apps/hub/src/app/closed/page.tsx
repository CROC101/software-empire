import { subsystems } from "@empire/core/subsystems";
import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { getApps } from "@/lib/site";
import { DarkHouse } from "../house/dark-house";
import { WindowMark } from "../house/window-mark";

export const metadata: Metadata = { title: "ปิดชั่วคราว", robots: { index: false } };

/** Where the gate sends people when the admins put an app into maintenance or switch it off. */
export default async function ClosedPage({
  searchParams,
}: {
  searchParams: Promise<{ app?: string }>;
}) {
  const { app = "" } = await searchParams;
  const row = (await getApps()).find((a) => a.slug === app);
  const name =
    app === "hub" ? "crocwork.studio" : (subsystems.find((s) => s.slug === app)?.name ?? "แอปนี้");
  const maintenance = row?.status === "maintenance";
  return (
    <DarkHouse lit={maintenance ? app : undefined}>
      <p className="dark-state">
        <WindowMark lit={maintenance} />
        {maintenance ? "maintenance" : "closed"}
      </p>
      <h1>
        {name}
        <br />
        {maintenance ? "กำลังปรับปรุง" : "ปิดชั่วคราว"}
      </h1>
      <p className="whitespace-pre-line">
        {row?.message || "ขอโทษที่ไม่สะดวก กลับมาใหม่อีกครั้งเร็ว ๆ นี้"}
      </p>
      {app !== "hub" && (
        <Link href="/" className="cw-btn">
          กลับหน้าหลัก
          <ArrowRight aria-hidden strokeWidth={1.5} className="size-4" />
        </Link>
      )}
    </DarkHouse>
  );
}
