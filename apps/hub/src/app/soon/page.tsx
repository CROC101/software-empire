import { DominoLettering, dominoCount } from "@empire/ui";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getSettings, passed, thaiDate } from "@/lib/site";
import { DarkHouse } from "../house/dark-house";
import { Countdown } from "./countdown";

export const metadata: Metadata = {
  title: "เร็ว ๆ นี้",
  description: "crocwork.studio กำลังจะเปิดตัว",
  robots: { index: false },
};

const LINE_1 = "เปิดตัว";

export default async function SoonPage() {
  // the admins set the date and the message at /admin/system, so read them on every request
  await connection();
  const { launch_at, soon_message } = await getSettings();
  const target = Date.parse(launch_at);
  if (passed(launch_at)) redirect("/");
  const LINE_2 = thaiDate(launch_at);
  return (
    // admins whose session ended land here too: one tap back in
    <DarkHouse link={<a href="/login">เข้าสู่ระบบแอดมิน</a>}>
      <h1>
        <DominoLettering text={LINE_1} />
        <br />
        <DominoLettering text={LINE_2} offset={dominoCount(LINE_1)} />
      </h1>
      <p className="whitespace-pre-line">
        {soon_message ||
          "Portfolio และระบบย่อยทั้งหมดของ crocwork กำลังเตรียมพร้อม กลับมาเจอกันวันเปิดตัว"}
      </p>
      <Countdown target={target} />
    </DarkHouse>
  );
}
