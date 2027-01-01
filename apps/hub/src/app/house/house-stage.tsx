"use client";

import { useSectionSpy } from "@empire/ui";
import { ArrowLeft, ArrowRight, Check, ChevronsDown, Maximize2, Undo2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from "react";
import { at, FLOORS, ROOMS, type Box, type Room } from "@/lib/house";
import type { StageSystem } from "../laptop-stage";
import { HouseEyes } from "./house-eyes";
import { HouseLife } from "./house-life";
import { HouseSky } from "./house-sky";
import { LineHouse } from "./line-house";
import "./house.css";

export interface HouseSystem extends StageSystem {
  /** who it is for */
  fits: string;
  /** it has a case study at /work/<slug> */
  study: boolean;
}

interface Action {
  label: string;
  href: string;
}

/** One stop per step of the page: in front of the house, every room, and out again. */
const STEPS = ["top", ...ROOMS.map((r) => `room-${r.slug}`), "house-out"];

/** The whole picture as the background of a box, so that the box shows the piece under itself. */
const sizeOf = ([, , width, height]: Box) => `${String(1e4 / width)}% ${String(1e4 / height)}%`;
const placeOf = ([left, top, width, height]: Box) =>
  `${String((100 * left) / (100 - width))}% ${String((100 * top) / (100 - height))}%`;

/** A room's own picture, over the same piece of the big one for as long as it loads. */
const closeUp = ({ slug, view }: Room) =>
  ({
    ...at(view),
    "--night": `url("/house/night-${slug}.webp")`,
    "--day": `url("/house/day-${slug}.webp")`,
    backgroundSize: `100% 100%, ${sizeOf(view)}`,
    backgroundPosition: `0 0, ${placeOf(view)}`,
  }) as CSSProperties;

/** One lit room over the dark house: in the opening film they go on one after the other. */
const lamp = ({ opening }: Room, i: number) =>
  ({
    ...at(opening),
    "--i": i,
    backgroundSize: sizeOf(opening),
    backgroundPosition: placeOf(opening),
  }) as CSSProperties;

/**
 * The page behind the stage only gives the scroll its length, so a jump there shows no movement. Where
 * the scroll drives the camera (house.css) it would jump as well, so it flies there from where it was.
 */
const jump = (step: string) => {
  const cam = document.querySelector(".house-cam");
  const { animationName, transform } = getComputedStyle(cam ?? document.body);
  document.getElementById(step)?.scrollIntoView({ behavior: "instant" });
  if (animationName === "none") return;
  // in the next frame, when the camera knows the new scroll; the open end follows a finger meanwhile
  requestAnimationFrame(() => {
    cam?.animate([{ transform }, {}], { duration: 700, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
  });
};

/**
 * The first screens: the house from outside, then one room after the other. The stage stands still
 * while empty steps scroll past it; the step in the middle of the screen says where the camera is.
 */
export function HouseStage({
  lines,
  promise,
  primary,
  secondary,
  systems,
}: {
  lines: readonly [string, string];
  promise: string;
  primary: Action;
  secondary: Action;
  systems: readonly HouseSystem[];
}) {
  const [step, setStep] = useState("top");
  const [over, setOver] = useState(true);
  const [big, setBig] = useState(false);
  const [warm, setWarm] = useState(false);
  const [calm, setCalm] = useState(false);
  const timed = useRef(false);
  const house = useRef<HTMLElement>(null);

  const enter = useCallback((id: string) => {
    setStep(id);
    setBig(false);
  }, []);
  useSectionSpy(STEPS, "-50% 0px -50% 0px", enter);

  const here = STEPS.indexOf(step) - 1;
  const room = ROOMS[here];
  const names: Partial<Record<string, string>> = Object.fromEntries(
    systems.map((s) => [s.slug, s.name]),
  );
  const nameOf = (r: Room) => names[r.slug] ?? r.place;
  const next = ROOMS[here + 1];
  const open = `เปิดใช้แล้ว ${String(systems.filter((s) => s.live).length)} จาก ${String(systems.length)} ระบบในพอร์ตนี้`;

  // the header takes the colour of the sky for as long as the house stands behind it
  useEffect(() => {
    const io = new IntersectionObserver(
      ([e]) => {
        setOver(e?.isIntersecting ?? true);
      },
      { rootMargin: "-65px 0px 0px" },
    );
    if (house.current) io.observe(house.current);
    return () => {
      io.disconnect();
    };
  }, []);

  // the rooms' own pictures wait until the first screen is done or somebody starts to walk
  useEffect(() => {
    const go = () => {
      setWarm(true);
    };
    // a reload in the middle of the house comes back already scrolled, with no scroll event
    const timer = setTimeout(go, scrollY > 0 ? 0 : 3000);
    window.addEventListener("scroll", go, { once: true, passive: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener("scroll", go);
    };
  }, []);

  // the first flight is the test: a computer that cannot draw it gets cuts from then on
  useEffect(() => {
    if (!room || timed.current) return;
    let frames = 0;
    let raf = 0;
    const start = performance.now();
    const count = (now: number) => {
      frames += 1;
      if (now - start < 800) raf = requestAnimationFrame(count);
      else {
        timed.current = true;
        setCalm(frames < 24);
      }
    };
    raf = requestAnimationFrame(count);
    return () => {
      cancelAnimationFrame(raf);
    };
  }, [room]);

  useEffect(() => {
    if (!room) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (e.target instanceof Element && e.target.closest("input, textarea, select, [role=dialog]"))
        return;
      if (e.key === "Escape") setBig(false);
      const to = e.key === "ArrowRight" ? here + 2 : e.key === "ArrowLeft" ? here : -1;
      const id = STEPS[to];
      if (!id) return;
      e.preventDefault();
      jump(id);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, [room, here]);

  const onClick = (e: MouseEvent) => {
    const link = e.target instanceof Element ? e.target.closest('a[href^="#"]') : null;
    const id = link?.getAttribute("href")?.slice(1);
    if (!id || !STEPS.includes(id) || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    jump(id);
    // the bar under the frame stays; a link in a panel fades with it, so the reader goes along
    if (!link?.closest("nav"))
      document.getElementById(`${id}-panel`)?.focus({ preventScroll: true });
  };

  const panel = (id: string, children: ReactNode) => (
    <div
      key={id}
      id={`${id}-panel`}
      className="house-panel"
      data-on={id === step || undefined}
      tabIndex={-1}
      // Tab reaches every room: the camera follows the focus
      onFocus={() => {
        if (id !== step) jump(id);
      }}
    >
      {children}
    </div>
  );

  const [left, top, width, height] = room?.view ?? [0, 0, 100, 100];

  return (
    <section
      ref={house}
      className="house"
      aria-labelledby="house-title"
      data-over={over || undefined}
      data-indoors={room ? "" : undefined}
      data-warm={warm || undefined}
      data-calm={calm || undefined}
      onClick={onClick}
      style={
        {
          "--bl": left / 100,
          "--bt": top / 100,
          "--bw": width / 100,
          "--bh": height / 100,
        } as CSSProperties
      }
    >
      <div className="house-stage">
        <HouseSky />
        <div className="house-cam">
          <span
            className="house-lit"
            role="img"
            aria-label="บ้านรูปจระเข้ริมคลอง เปิดผนังให้เห็นห้องข้างใน แต่ละห้องคือหนึ่งระบบ"
          />
          <span className="house-off" />
          {ROOMS.map((r, i) => (
            <span key={r.slug} className="house-lamp" style={lamp(r, i)} />
          ))}
          <HouseEyes awake={over && !room} />
          <span className="house-veil" />
          {warm &&
            ROOMS.map(
              (r, i) =>
                Math.abs(i - here) < 2 && (
                  <span
                    key={r.slug}
                    className="house-close"
                    data-on={i === here || undefined}
                    style={closeUp(r)}
                  />
                ),
            )}
          {/* the windows open the rooms too; keyboard and screen reader have the same links below */}
          {ROOMS.map((r) => (
            <a
              key={r.slug}
              href={`#room-${r.slug}`}
              className="house-spot"
              style={at(r.opening)}
              tabIndex={-1}
              aria-hidden
            >
              <span>{nameOf(r)}</span>
            </a>
          ))}
        </div>
        {warm && !calm && <HouseLife awake={over && !room} />}
        <span className="house-water" />
        <span className="house-frame" />

        <div className="house-panels">
          {panel(
            "top",
            <>
              <h1 id="house-title" className="house-title">
                {lines[0]}
                <br />
                {lines[1]}
              </h1>
              <p className="house-lead">{promise}</p>
              <div className="house-actions">
                <a href={primary.href} className="cw-btn h-12 px-6">
                  {primary.label}
                </a>
                <Link href={secondary.href} className="house-quiet">
                  {secondary.label}
                </Link>
              </div>
              <p className="house-place house-open">{open}</p>
            </>,
          )}
          {ROOMS.map((r, i) => {
            const place = `${r.place} ${FLOORS[r.floor]}`;
            const s = systems.find((x) => x.slug === r.slug);
            if (!s)
              return panel(
                "room-hall",
                <>
                  <h2 className="house-name">
                    กุญแจดอกเดียว
                    <br />
                    เข้าได้ทุกห้อง
                  </h2>
                  <p className="house-place">{place}</p>
                  <p className="house-lead">
                    ล็อกอินที่หน้าแรกครั้งเดียว ใช้ได้ทุกแอป ไม่ต้องสมัครใหม่ในแต่ละแอป
                  </p>
                  <ul className="house-does">
                    <li>
                      <Check aria-hidden />
                      ใช้อีเมลหรือบัญชี Google
                    </li>
                    <li>
                      <Check aria-hidden />
                      {open}
                    </li>
                  </ul>
                  <div className="house-actions">
                    <Link href={secondary.href} className="cw-btn h-12 px-6">
                      ลองเล่นดู
                    </Link>
                    <a href="#subsystems" className="house-quiet">
                      ดูผลงาน
                    </a>
                  </div>
                </>,
              );
            return panel(
              `room-${s.slug}`,
              <>
                <h3 className="house-name">{s.name}</h3>
                <p className="house-place">{place}</p>
                <p className="house-lead">{s.summary}</p>
                <ul className="house-does">
                  {s.does.map((what) => (
                    <li key={what}>
                      <Check aria-hidden />
                      {what}
                    </li>
                  ))}
                </ul>
                <p className="house-fits">เหมาะกับ{s.fits}</p>
                <div className="house-actions">
                  {s.live ? (
                    <a href={`/go/${s.slug}`} className="cw-btn h-12 px-6">
                      เปิด {s.name}
                    </a>
                  ) : (
                    <p className="house-fits">ระบบนี้กำลังสร้างอยู่</p>
                  )}
                  {s.study && (
                    <Link href={`/work/${s.slug}`} className="house-quiet">
                      อ่านเบื้องหลัง
                    </Link>
                  )}
                </div>
                {Math.abs(i - here) < 2 && (
                  <>
                    <button
                      type="button"
                      className="house-shot"
                      aria-pressed={big && i === here}
                      aria-label={`ขยายหน้าจอจริงของ ${s.name}`}
                      onClick={() => {
                        setBig((x) => !x);
                      }}
                    >
                      <Image
                        src={`/previews/home-${s.slug}.webp`}
                        alt=""
                        width={1600}
                        height={1000}
                        // it is mounted one room ahead, and a lazy one never starts under the lens
                        loading="eager"
                        sizes="(max-aspect-ratio: 1/1) 92vw, 61vw"
                      />
                    </button>
                    <span className="house-shot-tag" aria-hidden data-big={big || undefined}>
                      {big ? <Undo2 /> : <Maximize2 />}
                      {big ? "กลับไปดูห้อง" : "หน้าจอจริง"}
                    </span>
                  </>
                )}
              </>,
            );
          })}
          {panel(
            "house-out",
            <>
              <h2 className="house-title">ครบทุกห้องแล้ว</h2>
              <p className="house-lead">อยากได้ระบบแบบไหนไว้ใช้เอง เล่าให้ผมฟังได้เลย</p>
              <div className="house-actions">
                <a href="#contact" className="cw-btn h-12 px-6">
                  คุยงานกัน
                </a>
                <Link href={secondary.href} className="house-quiet">
                  {secondary.label}
                </Link>
              </div>
            </>,
          )}
        </div>

        <nav className="house-walk" aria-label="ห้องในบ้าน" inert={!room}>
          <LineHouse
            lit={room?.slug}
            rooms={Object.fromEntries(
              ROOMS.map((r) => [r.slug, { name: nameOf(r), href: `#room-${r.slug}` }]),
            )}
          />
          <a href="#desk" className="house-quiet house-skip">
            <ChevronsDown aria-hidden />
            <span>ข้ามไปดูอย่างอื่น</span>
          </a>
          <a href={`#${STEPS[here] ?? "top"}`} className="house-back" aria-label="ย้อนกลับ">
            <ArrowLeft aria-hidden />
          </a>
          <a href={`#${STEPS[here + 2] ?? "house-out"}`} className="house-next">
            <span>
              <small>{next ? "ห้องถัดไป" : "เดินครบแล้ว"}</small>
              {next ? nameOf(next) : "ออกมาหน้าบ้าน"}
            </span>
            <ArrowRight aria-hidden />
          </a>
        </nav>
      </div>
      <div className="house-steps">
        {STEPS.map((id) => (
          <div key={id} id={id} />
        ))}
      </div>
    </section>
  );
}
