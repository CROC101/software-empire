import { Fragment, type ReactNode } from "react";
import { MapPin, UserRound } from "lucide-react";
import { UserName } from "@/components/base/user-name";
import { Link } from "@/lib/router";

/// same rule as community.hashtags() in SQL: Latin letters, digits, _ or Thai, up to 50
const HASHTAG = /#([A-Za-z0-9_฀-๿]{1,50})/g;

export const tagHref = (tag: string) => `/explore/tags/${encodeURIComponent(tag.toLowerCase())}`;

/// ข้อความโพสต์ที่ #แฮชแท็ก กดไปหน้ารวมโพสต์ของแท็กนั้นได้
export function PostText({ text }: { text: string }) {
  const parts: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(HASHTAG)) {
    const tag = match[1] ?? "";
    parts.push(
      text.slice(last, match.index),
      <Link key={match.index} href={tagHref(tag)} className="text-primary hover:underline">
        #{tag}
      </Link>,
    );
    last = match.index + match[0].length;
  }
  parts.push(text.slice(last));
  return <>{parts}</>;
}

/// ชื่อสถานที่ใต้ชื่อผู้โพสต์ แบบ IG
export function PostPlace({ location }: { location?: string | null }) {
  if (!location) return null;
  return (
    <span className="flex w-full min-w-0 items-center gap-1 text-xs text-muted-foreground">
      <MapPin aria-hidden className="size-3 shrink-0" />
      <span className="truncate">{location}</span>
    </span>
  );
}

/// "กับ ก, ข และอีก 3 คน" ใต้สื่อ — คนที่บล็อกกันถูกตัดออกตั้งแต่ฝั่งฐานข้อมูล
export function TaggedPeople({ ids, shown = 2 }: { ids?: string[]; shown?: number }) {
  if (!ids?.length) return null;
  const rest = ids.length - shown;
  return (
    <p className="mt-1 flex flex-wrap items-center gap-x-1 text-nx-label text-muted-foreground">
      <UserRound aria-hidden className="size-3.5" />
      <span>กับ</span>
      {ids.slice(0, shown).map((id, index) => (
        <Fragment key={id}>
          {index > 0 && <span aria-hidden>,</span>}
          <UserName coreUserId={id} className="text-foreground" />
        </Fragment>
      ))}
      {rest > 0 && <span>และอีก {rest} คน</span>}
    </p>
  );
}
