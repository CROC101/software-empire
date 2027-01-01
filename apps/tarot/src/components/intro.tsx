import { Button } from "@empire/ui";
import { BookOpen } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Coin } from "./coin";
import { CardIcon, FanIcon } from "./icons";
import { Owl } from "./owl";
import { Sheet } from "./sheet";

const ARRIVED = "tt-splash"; // per tab session: the camera comes down once a visit
const INTRO_SEEN = "tt-intro"; // per device: the tour of the app shows once

/** Storage can be blocked: then the visitor counts as someone who was here before. */
function read(store: () => Storage, key: string) {
  try {
    return store().getItem(key) !== null;
  } catch {
    return true;
  }
}
function write(store: () => Storage, key: string) {
  try {
    store().setItem(key, "1");
  } catch {
    // nothing to remember it in; the next visit simply sees it again
  }
}

/** The first page of a visit opens with the eye coming down from the sky to the table. */
export const arriving = !read(() => sessionStorage, ARRIVED);
write(() => sessionStorage, ARRIVED);

const FEATURES = [
  {
    icon: <CardIcon className="size-[18px]" />,
    title: "ไพ่ประจำวัน",
    text: "วันละหนึ่งใบ เปิดดูได้ทุกเช้า",
  },
  {
    icon: <FanIcon className="size-[18px]" />,
    title: "อ่านไพ่หลายแบบ",
    text: "ใบเดียว สามใบ ใช่หรือไม่ ความรัก ไปจนถึงเซลติกครอส",
  },
  {
    icon: <Coin className="size-[18px]" />,
    title: "เช็กอินรับเหรียญ",
    text: "เข้าสู่ระบบแล้วแวะมาทุกวันรับเหรียญ ใช้เปิดกระดานไพ่พิเศษ",
  },
  {
    icon: <BookOpen className="size-[18px]" strokeWidth={1.5} aria-hidden />,
    title: "เก็บประวัติ",
    text: "เข้าสู่ระบบแล้ว ทุกครั้งที่เปิดไพ่ย้อนกลับมาอ่านได้",
  },
];

/** The first visit's tour. `onDone` also runs at once for someone who has seen it. */
export function IntroSheet({ onDone }: { onDone: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [needed] = useState(() => !read(() => localStorage, INTRO_SEEN));
  useEffect(() => {
    if (!needed) {
      onDone();
      return;
    }
    const wait = window.setTimeout(
      () => {
        if (!ref.current?.open) ref.current?.showModal();
      },
      arriving ? 1200 : 0,
    );
    return () => {
      window.clearTimeout(wait);
    };
  }, [needed, onDone]);

  if (!needed) return null;
  return (
    <Sheet
      ref={ref}
      title="นกฮูกพร้อมเปิดไพ่ให้แล้ว"
      onClose={() => {
        write(() => localStorage, INTRO_SEEN);
        onDone();
      }}
    >
      <div className="flex items-end gap-5">
        <div className="flex-1">
          <p className="mb-4 text-muted-foreground">ทำอะไรได้บ้างในแอปนี้</p>
          <ul className="space-y-4">
            {FEATURES.map(({ icon, title, text }) => (
              <li key={title} className="flex gap-3">
                <span className="mt-0.5">{icon}</span>
                <span>
                  <span className="block font-semibold">{title}</span>
                  <span className="block text-sm text-muted-foreground">{text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <Owl className="-mb-1 w-24 shrink-0 max-[22rem]:hidden" />
      </div>
      <form method="dialog" className="mt-6">
        <Button className="tt-ink h-11 w-full">เริ่มเลย</Button>
      </form>
    </Sheet>
  );
}
