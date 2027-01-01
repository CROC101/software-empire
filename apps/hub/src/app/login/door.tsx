import { subsystems } from "@empire/core/subsystems";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { LineHouse } from "../house/line-house";
import { RoomView } from "../house/room-view";
import { Wordmark } from "../wordmark";
import "../house/house.css";
import "./door.css";

/** The front door, for /login and /mfa: he stands in the hall with the key, the form beside him. */
export function Door({ children }: { children: ReactNode }) {
  return (
    <main className="door">
      <header className="door-head">
        <Wordmark />
        <Link href="/">
          <ChevronLeft aria-hidden strokeWidth={1.5} className="size-4" />
          หน้าแรก
        </Link>
      </header>
      <div className="door-view">
        <div>
          {/* scenery: everything this page has to say stands in the form */}
          <RoomView room="hall" alt="" sizes="(orientation: landscape) 160vh, 100vw" />
        </div>
      </div>
      <div className="door-form">{children}</div>
      <blockquote className="door-foot">
        <LineHouse lit />
        <div>
          <p>บัญชีเดียว เปิดได้ทุกระบบ</p>
          <p>{subsystems.map((s) => s.name).join(" · ")}</p>
          <footer>crocwork.studio</footer>
        </div>
      </blockquote>
    </main>
  );
}
