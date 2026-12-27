"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";

// one camera, one room, one day: the pictures lie exactly on top of each other
const SCENES = [
  { file: "dawn-plan", time: "เช้ามืด", alt: "จระเข้ยืนถือแก้วกาแฟในห้องทำงานตอนเช้ามืด" },
  { file: "day-crocbyte", time: "กลางวัน", alt: "จระเข้นั่งทำงานกับโน้ตบุ๊กตอนกลางวัน" },
  { file: "dusk-deliver", time: "เย็น", alt: "จระเข้ยื่นกล่องพัสดุให้ตอนเย็น" },
  { file: "night-answer", time: "กลางคืน", alt: "จระเข้โบกมือและถือโทรศัพท์ตอนกลางคืน" },
] as const;

/** `steps[n]` is told while the room shows scene n; `children` open the day. */
export function Workday({
  children,
  steps,
}: {
  children: ReactNode;
  steps: readonly (readonly { title: string; text: string }[])[];
}) {
  const words = useRef<HTMLDivElement>(null);
  const [scene, setScene] = useState(0);

  useEffect(() => {
    // a thin line across the screen, low enough to lie under the picture on a phone
    const seen = new IntersectionObserver(
      (entries) => {
        for (const e of entries)
          if (e.isIntersecting) setScene(Number((e.target as HTMLElement).dataset.scene));
      },
      { rootMargin: "-60% 0px -39% 0px" },
    );
    for (const part of words.current?.querySelectorAll("[data-scene]") ?? []) seen.observe(part);
    return () => {
      seen.disconnect();
    };
  }, []);

  return (
    <section aria-label="หนึ่งวันในห้องทำงาน" className="workday">
      <div className="workday-stage">
        <div className="workday-room">
          {SCENES.map(({ file, alt }, i) => (
            <Image
              key={file}
              src={`/house/${file}.webp`}
              alt={alt}
              aria-hidden={i !== scene}
              fill
              priority={i === 0}
              sizes="(min-width: 64rem) 62vw, 100vw"
              // a later hour fades in over the earlier one, so the room never goes dark between two
              data-on={i <= scene || undefined}
            />
          ))}
        </div>
        <nav aria-label="ช่วงของวัน" className="workday-hours">
          <span
            aria-hidden
            className="workday-now"
            style={{ transform: `translateX(${String(scene * 100)}%)` }}
          />
          {SCENES.map(({ time }, i) => (
            <a
              key={time}
              href={`#day-${String(i)}`}
              aria-current={i === scene ? "step" : undefined}
            >
              {time}
            </a>
          ))}
        </nav>
      </div>
      <div ref={words} className="workday-words">
        <div data-scene={0} className="workday-open">
          {children}
        </div>
        {steps.map((parts, i) => (
          <div
            key={SCENES[i]?.file}
            id={`day-${String(i)}`}
            data-scene={i}
            className="workday-step"
          >
            {parts.map(({ title, text }) => (
              <div key={title}>
                <h2>{title}</h2>
                <p>{text}</p>
              </div>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
