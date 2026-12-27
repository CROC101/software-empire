import Link from "next/link";
import type { Chapter } from "@/lib/chapters";
import { LineHouse } from "./house/line-house";
import { RoomView } from "./house/room-view";
import "./chapter.css";

/**
 * How a chapter opens: a wide band with the place on one side and a few words on calm ground on the
 * other. Every band is built a little differently, so the page does not read as a list of cards.
 */
export function Band({ chapter: { id, title, line, room, links } }: { chapter: Chapter }) {
  const words = (
    <div className="band-words" data-tide>
      <h2 id={`${id}-title`}>{title}</h2>
      <p>{line}</p>
      <ul>
        {links.map(({ href, label }) => {
          const Tag = href.startsWith("#") ? "a" : Link;
          return (
            <li key={href}>
              <Tag href={href}>{label}</Tag>
            </li>
          );
        })}
      </ul>
      {id === "deep" ? null : <LineHouse lit={room} />}
    </div>
  );
  if (id === "deep")
    return (
      // the house stands on the bank; what is under the line is water, and the house again in it
      <div className="band band-deep">
        <LineHouse lit={room} />
        <div className="deep deep-water">
          {words}
          <LineHouse lit={room} />
        </div>
      </div>
    );
  return (
    <div className={`band band-${id}`}>
      {words}
      {id === "canal" ? (
        // the bottom of the picture the tour has already loaded
        <div
          role="img"
          aria-label="ชั้นล่างของบ้านกับคลองข้างหน้า มีท่าน้ำ เรือ และเป็ดสองตัว"
          className="band-strip"
        />
      ) : (
        <div className="band-view">
          <RoomView
            room={room}
            alt={
              id === "desk"
                ? "จระเข้นั่งทำงานกับโน้ตบุ๊กที่โต๊ะในห้องของเจ้าของบ้าน"
                : "จระเข้อุ้มพัสดุยืนรับงานหน้าเคาน์เตอร์ร้าน"
            }
            sizes="(orientation: portrait) 100vw, 62vw"
          />
        </div>
      )}
    </div>
  );
}
