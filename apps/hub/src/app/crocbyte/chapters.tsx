import { subsystems } from "@empire/core/subsystems";
import type { ReactNode } from "react";
import { appUrl } from "@/lib/apps";
import { ROOMS } from "@/lib/house";
import milestones from "@/lib/milestones.json";
import { EDUCATION } from "@/lib/profile";
import { thaiDate } from "@/lib/thai-date";
import type { StoryChapter } from "./story";

/** Film frame on which each room has landed in the house (ROOMS_IN in scripts/house/story.py + 12). */
const LANDED: Record<string, number> = {
  canva: 140,
  community: 144,
  toolboxes: 152,
  commerce: 164,
  crocbyte: 168,
  tarot: 182,
  stream: 200,
  design: 204,
  hardware: 217,
  versus: 221,
  crocnotes: 225,
};
export const LIGHTS = Object.values(LANDED);

const [juniorHigh, seniorHigh, university] = EDUCATION;

/** The day, or the days, these apps got their first commit. */
function When({ slugs }: { slugs: string[] }) {
  const days = milestones.apps.filter((a) => slugs.includes(a.slug)).map((a) => a.since);
  return [...new Set(days)].sort().map((day, i) => (
    <span key={day}>
      {i > 0 && " และ "}
      <time dateTime={day}>{thaiDate(day)}</time>
    </span>
  ));
}

function Words({ when, title, children }: { when: ReactNode; title: string; children: ReactNode }) {
  return (
    <>
      <p className="story-when">{when}</p>
      <h2 className="story-title">{title}</h2>
      {children}
    </>
  );
}

function Rooms({ title, slugs }: { title: string; slugs: string[] }) {
  return (
    <Words when={<When slugs={slugs} />} title={title}>
      <ul className="story-rooms">
        {slugs.map((slug) => {
          const app = subsystems.find((s) => s.slug === slug);
          if (!app) return null;
          return (
            <li key={slug}>
              <p className="flex flex-wrap items-baseline gap-x-3">
                {appUrl(slug) ? <a href={`/go/${slug}`}>{app.name}</a> : <b>{app.name}</b>}
                <span className="story-quiet">{ROOMS.find((r) => r.slug === slug)?.place}</span>
              </p>
              <p className="story-more">{app.summary.replace(" — ", " ")}</p>
            </li>
          );
        })}
      </ul>
    </Words>
  );
}

export function chapters(intro: {
  status: string;
  place: string;
  headline: string[];
  description: string;
}): StoryChapter[] {
  return [
    {
      id: "desk",
      from: 0,
      still: 0,
      body: (
        <>
          <p className="story-when">Sarawut Phusee · Developer, Designer, AI Engineer</p>
          <h1 className="story-hero">
            <span>จากโต๊ะหนังสือตัวเดียว</span> <span>ถึงบ้าน {subsystems.length} ห้อง</span>
          </h1>
          <p className="story-text">
            {intro.status} · {intro.place}
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2">
            <a href="/crocbyte/resume" className="cw-btn h-12 px-6">
              ประวัติย่อ
            </a>
            <a href="#for-companies" className="story-link">
              ข้ามไปส่วนสำหรับบริษัท
            </a>
          </div>
        </>
      ),
    },
    {
      id: "school",
      from: 24,
      still: 40,
      body: (
        <Words when="มัธยม" title="โต๊ะตัวแรกอยู่ที่โรงเรียน">
          <ul className="story-rooms">
            {[juniorHigh, seniorHigh].map((e) => (
              <li key={e.place}>
                <p>{e.place}</p>
                <p className="story-quiet">{e.level}</p>
              </li>
            ))}
          </ul>
        </Words>
      ),
    },
    {
      id: "university",
      from: 60,
      still: 96,
      body: (
        <Words when="มหาวิทยาลัย" title="โตขึ้น แต่ยังนั่งโต๊ะเดิม">
          <p className="story-text">
            {university.level} {university.place}
          </p>
          <p className="story-text story-quiet">{university.note}</p>
        </Words>
      ),
    },
    {
      id: "first-commit",
      from: 98,
      still: 128,
      paper: true,
      body: (
        <Words
          when={<time dateTime={milestones.first}>{thaiDate(milestones.first)}</time>}
          title="commit แรก คือเสาต้นแรกของบ้าน"
        >
          <p className="story-text">
            crocwork เริ่มจากโครงเปล่า ทุกระบบที่ทำต่อจากนี้อยู่ใน repo เดียวกัน
            และใช้ชุดดีไซน์เดียวกัน
          </p>
        </Words>
      ),
    },
    {
      id: "day-one",
      from: 124,
      still: 150,
      paper: true,
      body: (
        <Rooms title="สามห้องแรก เริ่มวันเดียวกัน" slugs={["canva", "community", "toolboxes"]} />
      ),
    },
    {
      id: "shop",
      from: 152,
      still: 168,
      paper: true,
      body: <Rooms title="เปิดหน้าร้าน กับห้องทำงานของผม" slugs={["commerce", "crocbyte"]} />,
    },
    {
      id: "roof",
      from: 168,
      still: 184,
      paper: true,
      body: <Rooms title="หลังคามาพร้อมโต๊ะไพ่" slugs={["tarot"]} />,
    },
    {
      id: "stream",
      from: 186,
      still: 202,
      paper: true,
      body: <Rooms title="ห้องดูหนัง กับคลังของที่ผมออกแบบ" slugs={["stream", "design"]} />,
    },
    {
      id: "december",
      from: 205,
      still: 224,
      paper: true,
      body: <Rooms title="ปลายปี ต่ออีกสามห้อง" slugs={["hardware", "versus", "crocnotes"]} />,
    },
    {
      id: "home",
      from: 224,
      still: 239,
      body: (
        <>
          <p className="story-when">วันนี้ {subsystems.length} ระบบ ทำคนเดียว</p>
          <h2 className="story-hero">
            {intro.headline.map((line) => (
              <span key={line}>{line} </span>
            ))}
          </h2>
          <p className="story-text">{intro.description}</p>
        </>
      ),
    },
  ];
}
