import { subsystems } from "@empire/core/subsystems";
import { AppLauncher, SubsystemLogo } from "@empire/ui";
import {
  Archive,
  Bell,
  Bookmark,
  CalendarDays,
  Camera,
  Clapperboard,
  Compass,
  Hash,
  History,
  House,
  Search,
  Send,
  Settings,
  SquarePen,
  SquarePlay,
  User,
  Users,
} from "lucide-react";
import { useMe } from "@/lib/backend/session";
import { env } from "@/lib/env";
import { useRouter } from "@/lib/router";

// the hub's origin (same value as app-rail's CORE_HOME; computed here so the two files do not import each other)
const HUB = (() => {
  try {
    return new URL(env.hubUrl).origin;
  } catch {
    return null;
  }
})();

/// Ctrl K / "/" from anywhere: every page of the community, the create shortcuts and the other
/// apps. The search learns what this person opens after typing what (@empire/core/suggest,
/// on the device only), the same engine as the hub's launcher.
export function CommunityLauncher({ className }: { className?: string }) {
  const me = useMe();
  const router = useRouter();

  return (
    <AppLauncher
      className={className}
      label="ทางลัด"
      soonLabel="เร็ว ๆ นี้"
      memoryKey="em-suggest-community"
      navigate={router.push}
      labels={{
        search: "ค้นหาหน้า ระบบ หรือสิ่งที่จะสร้าง…",
        sections: "ไปที่",
        apps: "ระบบอื่นของ crocwork",
        links: "สร้างใหม่",
        empty: "ไม่เจอที่ค้นหา",
        often: "ใช้บ่อย",
      }}
      sections={[
        { href: "/feed", label: "หน้าหลัก", icon: <House />, keywords: "feed home ฟีด" },
        { href: "/explore", label: "สำรวจ", icon: <Compass />, keywords: "explore" },
        { href: "/reels", label: "Reels", icon: <SquarePlay />, keywords: "คลิป วิดีโอ video" },
        { href: "/search", label: "ค้นหาคน", icon: <Search />, keywords: "search หาเพื่อน" },
        { href: "/messages", label: "ข้อความ", icon: <Send />, keywords: "dm chat แชท" },
        { href: "/chat", label: "ห้อง", icon: <Hash />, keywords: "room group กลุ่ม" },
        {
          href: "/notifications",
          label: "การแจ้งเตือน",
          icon: <Bell />,
          keywords: "notifications",
        },
        { href: "/meetings", label: "นัดประชุม", icon: <CalendarDays />, keywords: "meeting" },
        {
          href: `/profile/${encodeURIComponent(me.id)}`,
          label: "โปรไฟล์ของฉัน",
          icon: <User />,
          keywords: "profile",
        },
        { href: "/saved", label: "บันทึกไว้", icon: <Bookmark />, keywords: "saved bookmark" },
        { href: "/archive", label: "คลังเก็บ", icon: <Archive />, keywords: "archive" },
        { href: "/activity", label: "กิจกรรมของคุณ", icon: <History />, keywords: "activity" },
        { href: "/settings", label: "การตั้งค่า", icon: <Settings />, keywords: "settings" },
      ]}
      links={[
        { href: "/feed?create=post", label: "โพสต์", icon: <SquarePen />, keywords: "post" },
        { href: "/feed?create=camera", label: "ถ่ายรูป", icon: <Camera />, keywords: "camera" },
        { href: "/reels?create=1", label: "คลิปสั้น", icon: <Clapperboard />, keywords: "reel" },
        { href: "/chat?create=1", label: "ห้องใหม่", icon: <Users />, keywords: "room" },
      ]}
      apps={
        HUB
          ? subsystems
              .filter((s) => s.slug !== "community")
              .map((s) => ({
                slug: s.slug,
                name: s.name,
                href: `${HUB}/go/${s.slug}`,
                icon: <SubsystemLogo base={`${HUB}/logos/${s.slug}`} />,
                accent: s.accent,
              }))
          : []
      }
    />
  );
}
