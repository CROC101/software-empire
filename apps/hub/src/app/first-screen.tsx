import { WindowSeason } from "@empire/ui/components/ambience";
import { RoomLife } from "@empire/ui/components/orbit-intro";
import Image from "next/image";
import "./first-screen.css";

interface Action {
  label: string;
  href: string;
}

/**
 * The room at night: where the opening film lands, and the same picture for everyone who comes without it. After that
 * the window turns to the hour and the season of the place the visitor is in. Size and place of the picture depend on
 * the viewport only, so nothing moves when film and page change places.
 */
export function FirstScreen({
  lines,
  promise,
  primary,
  secondary,
}: {
  lines: readonly [string, string];
  promise: string;
  primary: Action;
  secondary: Action;
}) {
  return (
    <section id="top" aria-labelledby="room-title" className="room">
      <div className="room-picture">
        <Image
          src="/scenes/hero.webp"
          alt="จระเข้นั่งทำงานที่โต๊ะใต้โคมไฟ นอกหน้าต่างเป็นเมืองริมน้ำ"
          width={1920}
          height={1080}
          priority
          unoptimized
        />
        <div aria-hidden className="room-window">
          <WindowSeason />
        </div>
        <RoomLife />
      </div>
      <div className="room-copy">
        <h1 id="room-title" className="room-title">
          {lines[0]}
          <span>{lines[1]}</span>
        </h1>
        <p className="mt-4 text-base text-[var(--em-ink-200)] sm:text-lg">{promise}</p>
        <p className="mt-6 flex flex-wrap gap-3 sm:mt-8">
          <a
            href={primary.href}
            className="cw-btn-blue inline-flex h-12 items-center px-6 font-semibold"
          >
            {primary.label}
          </a>
          <a href={secondary.href} className="room-second">
            {secondary.label}
          </a>
        </p>
      </div>
    </section>
  );
}
