"use client";

import { Fragment, type ReactNode } from "react";
import { Copy, MapPin, UserRound } from "lucide-react";

/// Same rule as community.hashtags() in SQL and PostText in apps/community: Latin, digits, _ or Thai, up to 50.
const HASHTAG = /#([A-Za-z0-9_฀-๿]{1,50})/g;

function Caption({ text }: { text: string }) {
  const parts: ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(HASHTAG)) {
    parts.push(
      text.slice(last, match.index),
      <a
        key={match.index}
        href={`#tag-${(match[1] ?? "").toLowerCase()}`}
        className="text-(--em-blue-400) hover:underline"
      >
        {match[0]}
      </a>,
    );
    last = match.index + match[0].length;
  }
  parts.push(text.slice(last));
  return <>{parts}</>;
}

/** The post card from crocwork community: place under the name, alt text on the photo, #tags as links, "with A, B and N more". */
export default function PostCaption({
  caption = "เย็นนี้ที่ริมน้ำ #แม่โจ้ #sunset",
  place = "มหาวิทยาลัยแม่โจ้",
  alt = "ท้องฟ้าสีส้มเหนือแม่น้ำ",
  tagged = 4,
}: {
  caption?: string;
  place?: string;
  alt?: string;
  /** how many people are tagged; two names show, the rest is a count */
  tagged?: number;
}) {
  const names = ["mali", "korn", "fon", "pim", "nat", "beam"].slice(0, tagged);
  const rest = names.length - 2;

  return (
    <div className="grid size-full min-h-96 place-items-center bg-(--em-ink-975) p-6">
      <article className="w-full max-w-80 overflow-hidden rounded-xl border border-(--em-ink-800) bg-(--em-ink-900) text-(--em-ink-100)">
        <header className="flex items-center gap-2.5 p-3">
          <span aria-hidden className="size-8 shrink-0 rounded-full bg-(--em-ink-700)" />
          <span className="grid min-w-0">
            <span className="text-sm font-semibold">crocwork</span>
            {place && (
              <span className="flex min-w-0 items-center gap-1 text-xs text-(--em-ink-400)">
                <MapPin aria-hidden className="size-3 shrink-0" />
                <span className="truncate">{place}</span>
              </span>
            )}
          </span>
        </header>
        <div
          role="img"
          aria-label={alt || "รูปที่ 1 จาก 3"}
          className="relative aspect-square bg-linear-to-b from-(--em-sky-500) via-(--em-blue-500) to-(--em-blue-700)"
        >
          <Copy aria-hidden className="absolute right-2.5 top-2.5 size-4 text-white" />
        </div>
        <div className="grid gap-1.5 p-3 text-sm">
          {names.length > 0 && (
            <p className="flex flex-wrap items-center gap-x-1 text-xs text-(--em-ink-400)">
              <UserRound aria-hidden className="size-3.5" />
              <span>กับ</span>
              {names.slice(0, 2).map((name, index) => (
                <Fragment key={name}>
                  {index > 0 && <span aria-hidden>,</span>}
                  <a
                    href={`#${name}`}
                    className="font-semibold text-(--em-ink-100) hover:underline"
                  >
                    {name}
                  </a>
                </Fragment>
              ))}
              {rest > 0 && <span>และอีก {rest} คน</span>}
            </p>
          )}
          <p className="leading-relaxed">
            <span className="mr-1 font-semibold">crocwork</span>
            <Caption text={caption} />
          </p>
        </div>
      </article>
    </div>
  );
}
