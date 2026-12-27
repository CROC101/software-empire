import Image from "next/image";
import type { ReactNode } from "react";
import { at, EYES, ROOMS } from "@/lib/house";
import { Wordmark } from "../wordmark";
import "./house.css";
import "./dark-house.css";

/** For /closed and /soon, dark by day too: he is asleep, and one lamp in the house is on. */
export function DarkHouse({
  lit,
  link,
  children,
}: {
  /** the room with the lamp; without one, or without such a room, the owner's own */
  lit?: string;
  link?: ReactNode;
  children: ReactNode;
}) {
  const find = (slug = "crocbyte") => ROOMS.find((room) => room.slug === slug);
  const room = find(lit) ?? find();
  return (
    <main className="dark-house bg-[var(--em-ink-975)] text-[var(--em-ink-50)]">
      <header className="dark-bar">
        <Wordmark />
        {link}
      </header>
      <div className="dark-words">{children}</div>
      <div className="dark-picture" aria-hidden>
        <Image
          src="/house/off.webp"
          alt=""
          fill
          priority
          sizes="(orientation: portrait) 132vw, 65vw"
        />
        {room && (
          <span className="dark-lamp" style={{ ...at(room.view), clipPath: windowOf(room) }}>
            <Image
              src={`/house/night-${room.slug}.webp`}
              alt=""
              fill
              sizes="(orientation: portrait) 26vw, 14vw"
            />
          </span>
        )}
        <span className="house-eyes" data-shut>
          {EYES.map((box) => (
            <span key={box[0]} className="house-eye" style={at(box)}>
              <span className="house-lid" />
              <span className="house-lid" />
            </span>
          ))}
        </span>
      </div>
    </main>
  );
}

/** The close-up shows a little wall around the room; only the room itself is lit. */
function windowOf({ view, opening, floor }: (typeof ROOMS)[number]) {
  const [left, top, width, height] = view;
  const [x, y, w, h] = opening;
  const sides = [
    (y - top) / height,
    (left + width - x - w) / width,
    (top + height - y - h) / height,
    (x - left) / width,
  ].map((part) => `${(part * 100).toFixed(2)}%`);
  return `inset(${sides.join(" ")}${floor === 3 ? " round 50% 50% 0 0" : ""})`;
}
