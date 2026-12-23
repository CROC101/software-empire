import "@fontsource/caveat/500.css";
import {
  BlueprintButton,
  LanyardBadge,
  ScrollAssemble,
  GlowCard,
  PhoneFrame,
  BrandIcon,
  StackLogo,
  RollingCounter,
  ScrollFloat,
  SubsystemLogo,
} from "@empire/ui";
import {
  GlassBucket,
  Haggle,
  LaptopPreview,
  PerspectiveTunnel,
  PolaroidLineCarousel,
  PrintedScreen,
  StringTieFooter,
  WaterRippleCarousel,
} from "./lazy";
import {
  Braces,
  Cat,
  Code2,
  MonitorSmartphone,
  LayoutGrid,
  MessagesSquare,
  Palette,
  ShieldCheck,
  Sparkles,
  Workflow,
  Wrench,
} from "lucide-react";
import Image from "next/image";
import type { ReactNode } from "react";
import { appUrl } from "@/lib/apps";
import { FAQ } from "@/lib/faq";
import { WORK } from "@/lib/work";
import { contactEmail, contacts } from "@empire/core/subsystems";
import { subsystems } from "@/lib/subsystems";
import { ContactForm } from "./contact-form";
import { SkyTerm } from "./sky-term";

/*
 * Portfolio page sections, top to bottom. Layout rhythm: light → dark → light → dark,
 * each change cut with a torn-paper edge. Every number and status here is real: app status
 * comes from APP_URL_<SLUG>, counts from the repo.
 */

export { PGTAP_TESTS } from "@/lib/facts";
import { PGTAP_TESTS } from "@/lib/facts";

// last commits, as I would say them out loud (update when shipping)
const WORK_LOG = [
  ["24 ต.ค.", "ปิดช่องโหว่ Next.js"],
  ["24 ต.ค.", "เมนู Community แบบ Instagram"],
  ["15 ต.ค.", "Community รอบ 7/7 เสร็จ"],
  ["15 ต.ค.", "แก้บั๊กหน้าขาว"],
] as const;

const DARK = "bg-[var(--em-ink-975)] text-[var(--em-ink-0)]";
const BLUE = "bg-[var(--em-blue-600)] text-[var(--em-ink-0)]";
const EYEBROW = "font-mono text-xs uppercase tracking-[0.2em]";

/* ── torn paper ─────────────────────────────────────────────── */

// deterministic jagged line, so server and client draw the same tear
const TEAR = (() => {
  const points: string[] = [];
  for (let i = 0; i <= 60; i++) {
    const y = 6 + (((i * 37) % 11) - 5) * 0.9 + (i % 3 === 0 ? 2.5 : 0);
    points.push(`${String((i / 60) * 1200)},${y.toFixed(1)}`);
  }
  return points.join(" ");
})();

/** Edge where one band meets the next; `color` is the band it belongs to. */
export function TornEdge({ color, flip = false }: { color: string; flip?: boolean }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 1200 16"
      preserveAspectRatio="none"
      className={`relative z-[1] block h-4 w-full ${flip ? "-mt-px rotate-180" : "-mb-px"}`}
      style={{ color }}
    >
      <polygon points={`0,16 ${TEAR} 1200,16`} fill="currentColor" />
    </svg>
  );
}

/* ── torn panel: a sheet of paper ripped on all four sides, a grey sheet showing behind ── */

/** Rough rectangle as a clip-path; deterministic so server and client agree. */
function tornPolygon(seed: number) {
  const pts: string[] = [];
  const j = (i: number, k: number) => ((((i + seed) * k) % 17) / 17) * 1.6; // 0–1.6 %
  for (let i = 0; i <= 40; i++) pts.push(`${String(i * 2.5)}% ${j(i, 7).toFixed(2)}%`);
  for (let i = 1; i <= 14; i++)
    pts.push(`${(100 - j(i, 11)).toFixed(2)}% ${String((i * 100) / 14)}%`);
  for (let i = 39; i >= 0; i--) pts.push(`${String(i * 2.5)}% ${(100 - j(i, 13)).toFixed(2)}%`);
  for (let i = 13; i >= 1; i--) pts.push(`${j(i, 5).toFixed(2)}% ${String((i * 100) / 14)}%`);
  return `polygon(${pts.join(", ")})`;
}

export function TornPanel({
  tone,
  seed = 1,
  grid = false,
  className = "",
  children,
}: {
  tone: "blue" | "dark";
  seed?: number;
  grid?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const clipPath = tornPolygon(seed);
  return (
    <div className={`relative ${className}`}>
      {/* the sheet underneath: same tear, nudged down-right, slate grey */}
      <div
        aria-hidden
        className="absolute inset-0 translate-x-2.5 translate-y-3 bg-[oklch(0.52_0.02_260/0.45)]"
        style={{ clipPath: tornPolygon(seed + 5) }}
      />
      <div
        className={`relative ${tone === "blue" ? BLUE : DARK}`}
        style={{
          clipPath,
          backgroundImage: grid
            ? "linear-gradient(to right, oklch(1 0 0 / 0.07) 1px, transparent 1px), linear-gradient(to bottom, oklch(1 0 0 / 0.07) 1px, transparent 1px)"
            : undefined,
          backgroundSize: grid ? "72px 72px" : undefined,
        }}
      >
        {children}
      </div>
    </div>
  );
}

/**
 * Paper-cut night landscape torn out as a backdrop for the phones: a deep sky with a moon cut
 * from stacked rings, a few stars and paper clouds, then five ridges stepping from haze to ink.
 * Every sheet has a lit top edge and a shadow, with a faint paper grain over all. Pure vector,
 * so it stays sharp at any size; the hue picks each app's colour, the seed varies the hills.
 */
function PaperArt({ hue, seed }: { hue: number; seed: number }) {
  const c = (l: number, ch: number, dh = 0) =>
    `oklch(${String(l)} ${String(ch)} ${String(hue + dh)})`;
  const rnd = (k: number) => (((seed * 9301 + k * 49297) % 233280) / 233280) * 2 - 1; // -1…1
  // out by the left edge: the back phone stands lower there, so the moon peeks past it
  const moon = { x: 44, y: 70 };
  // back to front: a ridge line, its sheet colour
  const ridges = [0, 1, 2, 3, 4].map((n) => {
    const base = 150 + n * 30;
    const a = base - 26 + rnd(n) * 14;
    const b = base + 8 + rnd(n + 5) * 12;
    const m = base - 18 + rnd(n + 9) * 16;
    const line = `M-10 ${String(a + 10)} C 60 ${String(a - 24)}, 120 ${String(b + 18)}, 200 ${String(m)} S 330 ${String(b - 28)}, 410 ${String(a)}`;
    return { line, fill: c(0.74 - n * 0.1, 0.1 + n * 0.012, n * 6) };
  });
  const id = `pa${String(seed)}`;
  return (
    <div
      aria-hidden
      // wider than the phones (inside the page gutter) so the scene shows around them
      className="absolute -inset-x-3 bottom-2 top-8 overflow-hidden sm:-inset-x-12"
      style={{ clipPath: tornPolygon(seed) }}
    >
      <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" className="size-full">
        <defs>
          <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={c(0.3, 0.13, -10)} />
            <stop offset="0.65" stopColor={c(0.55, 0.15)} />
            <stop offset="1" stopColor={c(0.78, 0.09, 12)} />
          </linearGradient>
          <filter id={`${id}-sheet`} x="-5%" y="-20%" width="110%" height="140%">
            <feDropShadow dx="0" dy="-3" stdDeviation="3" floodColor="#000" floodOpacity="0.28" />
          </filter>
          <filter id={`${id}-grain`}>
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={seed} />
            <feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.5 0" />
            <feComposite in2="SourceGraphic" operator="in" />
          </filter>
        </defs>

        <rect width="400" height="300" fill={`url(#${id}-sky)`} />
        {[...Array<number>(14).keys()].map((i) => (
          <circle
            key={i}
            cx={(i * 67 + seed * 31) % 400}
            cy={(i * 29 + seed * 13) % 120}
            r={i % 4 === 0 ? 1.4 : 0.8}
            fill="oklch(0.98 0.02 90)"
            opacity={0.55 + (i % 3) * 0.15}
          />
        ))}
        {/* moon: rings of paper, largest and faintest first */}
        {[46, 35, 26].map((r, i) => (
          <circle
            key={r}
            cx={moon.x}
            cy={moon.y}
            r={r}
            fill={i === 2 ? "oklch(0.97 0.035 92)" : c(0.86 - i * 0.04, 0.05, 20)}
            opacity={i === 2 ? 1 : 0.28 + i * 0.18}
            filter={i === 2 ? `url(#${id}-sheet)` : undefined}
          />
        ))}
        {/* two paper clouds drifting across the moon */}
        {[
          [moon.x - 46, moon.y + 22, 1],
          [moon.x + 30, moon.y + 44, 0.8],
        ].map(([x = 0, y = 0, k = 1], i) => (
          <path
            key={i}
            d={`M${String(x)} ${String(y)} q ${String(10 * k)} ${String(-14 * k)} ${String(24 * k)} ${String(-6 * k)} q ${String(12 * k)} ${String(-12 * k)} ${String(26 * k)} 0 q ${String(14 * k)} 0 ${String(14 * k)} ${String(8 * k)} z`}
            fill="oklch(0.96 0.02 250)"
            opacity="0.92"
            filter={`url(#${id}-sheet)`}
          />
        ))}
        {ridges.map((r, n) => (
          <g key={n} filter={`url(#${id}-sheet)`}>
            <path d={`${r.line} V310 H-10 Z`} fill={r.fill} />
            {/* the cut edge catches the light */}
            <path
              d={r.line}
              fill="none"
              stroke="oklch(1 0 0 / 0.45)"
              strokeWidth={n < 2 ? 1 : 1.4}
            />
          </g>
        ))}
        <rect
          width="400"
          height="300"
          filter={`url(#${id}-grain)`}
          opacity="0.07"
          style={{ mixBlendMode: "overlay" }}
        />
      </svg>
    </div>
  );
}

/* ── status: the terminal ───────────────────────────────────── */

export function StatusSection({
  title1,
  title2,
  intro,
  rounds,
}: {
  title1: string;
  title2: string;
  intro: string;
  rounds: number;
}) {
  const live = subsystems.filter((s) => appUrl(s.slug));
  const building = subsystems.filter((s) => !appUrl(s.slug));
  return (
    <>
      <TornEdge color="var(--em-ink-975)" />
      <section id="status" className={`${DARK} relative scroll-mt-16 overflow-hidden`}>
        <div
          data-tide
          className="mx-auto grid max-w-6xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:items-center"
        >
          <div className="flex flex-col gap-6">
            <h2 className="text-4xl leading-tight font-semibold tracking-tight text-balance sm:text-5xl">
              {title1}
              <br />
              {title2}
            </h2>
            <p className="max-w-md text-[var(--em-ink-300)]">{intro}</p>
            <dl className="mt-4 grid grid-cols-3 gap-3 sm:gap-4">
              {(
                [
                  [live.length, "", "ระบบที่เปิดให้ใช้แล้ว"],
                  [PGTAP_TESTS, "", "เทสต์ความปลอดภัยที่ผ่าน"],
                  [rounds, " รอบ", "ที่ใช้ทำ Community จนจบ"],
                ] as const
              ).map(([value, unit, label]) => (
                <div key={label} className="st-card flex flex-col-reverse">
                  <dt className="mt-1 text-xs leading-snug text-[var(--em-ink-400)]">{label}</dt>
                  {/* the numbers roll in, and roll again when I change one at /admin */}
                  <dd className="st-num text-3xl font-semibold tabular-nums sm:text-4xl">
                    <RollingCounter value={value} suffix={unit || undefined} />
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="st-term font-mono text-[0.8rem]">
            <div className="flex items-center gap-2 border-b border-white/10 px-4 py-2.5 text-xs text-[var(--em-ink-400)]">
              <span className="size-3 rounded-full bg-[var(--em-coral-500)]" />
              <span className="size-3 rounded-full bg-[var(--em-gold-300)]" />
              <span className="size-3 rounded-full bg-[var(--em-success)]" />
              <span className="mx-auto pr-12">crocwork@studio — zsh</span>
            </div>
            <div className="flex flex-col gap-1 p-5">
              <p>$ crocwork status</p>
              <p className="text-[var(--em-ink-400)]">กำลังเช็กระบบที่ผมดูแล…</p>
              {subsystems.map((s) => {
                const on = Boolean(appUrl(s.slug));
                return (
                  <p key={s.slug} className="grid grid-cols-[9rem_1fr] items-center gap-2">
                    <span>{s.slug}</span>
                    <span className={`st-pill ${on ? "st-pill--on" : "st-pill--wip"}`}>
                      {on ? "เปิดใช้แล้ว" : "กำลังทำ"}
                    </span>
                  </p>
                );
              })}
              <p className="mt-4">$ crocwork quote --mvp</p>
              <p>ส่วนใหญ่ 4–8 สัปดาห์ ส่งให้ลองทุกรอบ</p>
              <p>ราคาเหมาตามขอบเขต ไม่คิดรายชั่วโมง</p>
              <p>โค้ดอยู่ใน repo ของคุณตั้งแต่วันแรก</p>
              <SkyTerm />
              <p className="mt-4">$ git log --short</p>
              {WORK_LOG.map(([date, note]) => (
                <p key={note} className="grid grid-cols-[4.5rem_1fr] gap-2">
                  <span className="text-[var(--em-ink-400)]">{date}</span>
                  <span>{note}</span>
                </p>
              ))}
              <p className="mt-4 text-[var(--em-ink-400)]">
                # {building.length} ระบบยังไม่เสร็จ บอกตรง ๆ ไม่ซ่อน
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

/* ── work: one row per app ──────────────────────────────────── */

/**
 * Two (or one) phones over torn paper-cut art. Hovering the row fans them apart: the back
 * phone leans further out, the front one lifts. Transform-only transitions.
 */
export function Phones({
  shots,
  flip,
  hue,
  seed,
}: {
  shots: readonly string[];
  flip: boolean;
  hue: number;
  seed: number;
}) {
  const [first, second] = shots;
  const ease =
    "transition-transform duration-700 [transition-timing-function:cubic-bezier(0.16,1,0.3,1)]";
  return (
    <div
      aria-hidden
      className={`vt-live relative mx-auto h-[28rem] w-full max-w-md sm:h-[32rem] ${flip ? "lg:order-2" : ""}`}
    >
      <PaperArt hue={hue} seed={seed} />
      {second ? (
        <>
          <PhoneFrame
            className={`absolute left-[6%] top-10 w-[44%] -rotate-[7deg] sm:w-[44%] md:w-[44%] ${ease} group-hover:-translate-x-4 group-hover:-rotate-[11deg]`}
          >
            <Image
              src={first ?? ""}
              alt=""
              fill
              sizes="220px"
              className="object-cover object-top"
            />
          </PhoneFrame>
          <PhoneFrame
            className={`absolute right-[6%] top-2 w-[47%] rotate-[4deg] sm:w-[47%] md:w-[47%] ${ease} group-hover:-translate-y-3 group-hover:translate-x-3 group-hover:rotate-[6deg]`}
          >
            <Image src={second} alt="" fill sizes="240px" className="object-cover object-top" />
          </PhoneFrame>
        </>
      ) : (
        <PhoneFrame
          className={`absolute left-1/2 top-2 w-[52%] -translate-x-1/2 rotate-[3deg] sm:w-[52%] md:w-[52%] ${ease} group-hover:-translate-y-3 group-hover:rotate-0`}
        >
          <Image src={first ?? ""} alt="" fill sizes="260px" className="object-cover object-top" />
        </PhoneFrame>
      )}
    </div>
  );
}

/* ── work reel: a pinned scroll interlude before the case studies ── */

export function WorkReel() {
  const live = subsystems.filter((s) => appUrl(s.slug)).length;
  return (
    <ScrollAssemble
      title="selected work"
      titleClassName="pk-depth"
      eyebrow={
        <p className={`${EYEBROW} cw-blue`}>
          portfolio · {subsystems.length} ระบบ · เปิดแล้ว {live}
        </p>
      }
      backdrop={
        <>
          {/* horizon glow, then a grid floor running away from us */}
          <div className="sw-horizon" />
          <div className="sw-floor" />
        </>
      }
      items={subsystems.map((s) => {
        const open = Boolean(appUrl(s.slug));
        const tile = (
          <>
            <span className="sw-tile" style={{ ["--a" as string]: s.accent }}>
              <SubsystemLogo base={`/logos/${s.slug}`} className="size-full rounded-[inherit]" />
              <span
                aria-hidden
                className={`sw-dot ${open ? "bg-success" : "bg-[var(--em-gold-300)]"}`}
              />
            </span>
            <span className="text-xs font-semibold">{s.name}</span>
          </>
        );
        return open ? (
          <a key={s.slug} href={`/go/${s.slug}`} className="sw-app" aria-label={`เปิด ${s.name}`}>
            {tile}
          </a>
        ) : (
          <span key={s.slug} className="sw-app" title="กำลังทำ">
            {tile}
          </span>
        );
      })}
      caption={
        <p className="max-w-md text-muted-foreground">
          ล็อกอินครั้งเดียว ใช้ได้ทุกระบบ กดไอคอนเพื่อเปิด หรือเลื่อนลงไปดูทีละตัว
        </p>
      }
    />
  );
}

/** A real screenshot running off a dark plate, with the phone version standing in front of it. */
function WorkShot({ slug, title, phone }: { slug: string; title: string; phone: string }) {
  return (
    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-[var(--em-ink-975)] sm:aspect-[16/11]">
      <div className="absolute left-[16%] top-[10%] aspect-[16/10] w-[110%] overflow-hidden rounded-lg">
        <Image
          src={`/previews/home-${slug}.webp`}
          alt={`หน้าจอคอมของ ${title}`}
          fill
          sizes="(min-width: 64rem) 50rem, 110vw"
          className="object-cover object-top"
        />
      </div>
      <PhoneFrame className="absolute left-[6%] top-[24%] w-[26%] sm:w-[26%] md:w-[26%]">
        <Image
          src={phone}
          alt={`หน้าจอมือถือของ ${title}`}
          fill
          sizes="12rem"
          className="object-cover object-top"
        />
      </PhoneFrame>
    </div>
  );
}

export function WorkSection({ summaries }: { summaries: Record<string, string> }) {
  const others = subsystems.filter((s) => !WORK.some((w) => w.slug === s.slug));
  const live = subsystems.filter((s) => appUrl(s.slug)).length;
  return (
    <section id="subsystems" className="mx-auto max-w-6xl scroll-mt-16 px-4 py-24 sm:px-6">
      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr] lg:items-end">
        <h2 className="text-4xl font-semibold leading-[1.1] tracking-tight sm:text-6xl">
          ระบบของผมเอง {subsystems.length} ตัว
          <br />
          <span className="cw-blue">เปิดให้ลองแล้ว {live} ตัว</span>
        </h2>
        <p className="text-muted-foreground">
          ตัวข้างล่างคือตัวที่ผมภูมิใจที่สุด ทุกภาพคือหน้าจอจริง ไม่ใช่ภาพตัวอย่าง
          ที่เหลืออยู่ท้ายส่วนนี้ สถานะตรงกับที่ระบบรายงาน
        </p>
      </div>

      <div className="flex flex-col gap-20 pt-16">
        {WORK.map((w, i) => {
          const url = appUrl(w.slug);
          return (
            <article key={w.slug} className="grid items-center gap-8 lg:grid-cols-12">
              <div className={`lg:col-span-8 ${i % 2 === 1 ? "lg:order-2" : ""}`}>
                <WorkShot slug={w.slug} title={w.title} phone={w.shots[0] ?? ""} />
              </div>
              <div className="flex flex-col gap-4 lg:col-span-4">
                <h3 className="text-3xl font-semibold tracking-tight">{w.title}</h3>
                <p className="text-lg">{w.pitch}</p>
                <p className="text-sm text-muted-foreground">{w.detail}</p>
                <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 border-t pt-4 text-sm">
                  <dt className="text-muted-foreground">จุดเด่น</dt>
                  <dd>{w.label}</dd>
                  <dt className="text-muted-foreground">สถานะ</dt>
                  <dd className={url ? "text-success" : "text-warning"}>
                    {url ? "เปิดใช้แล้ว" : "กำลังทำ"}
                  </dd>
                </dl>
                <p className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium">
                  <a href={`/work/${w.slug}`} className="cw-blue hover:underline">
                    อ่านเบื้องหลัง {w.title}
                  </a>
                  {url && (
                    <a href={`/go/${w.slug}`} className="text-muted-foreground hover:underline">
                      เปิด {w.title}
                    </a>
                  )}
                </p>
              </div>
            </article>
          );
        })}
      </div>

      <ul className="mt-24 border-t">
        {others.map((s) => (
          <li
            key={s.slug}
            className="grid gap-x-6 gap-y-1 border-b py-5 sm:grid-cols-[12rem_1fr_auto] sm:items-baseline"
          >
            <p className="font-semibold">{s.name}</p>
            <p className="text-sm text-muted-foreground">{summaries[s.slug] ?? s.summary}</p>
            {appUrl(s.slug) ? (
              <a href={`/go/${s.slug}`} className="text-sm font-medium cw-blue hover:underline">
                เปิด {s.name}
              </a>
            ) : (
              <p className="text-sm text-warning">กำลังทำ</p>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ── screens: real screenshots pegged to a string ─────────── */

// desktop screens ripple in large; phone screens hang on the string below
const DESKTOP_SHOTS = [
  ["/previews/community.webp", "community"],
  ["/previews/canva.webp", "canva"],
  ["/previews/toolboxes.webp", "toolboxes"],
  ["/previews/tarot.webp", "tarot"],
  ["/previews/design.webp", "design"],
] as const;

const SHOTS = [
  ["/previews/m-community.webp", "Community", "ฟีด · มือถือ"],
  ["/previews/m-messages.webp", "Community", "แชตเรียลไทม์ · มือถือ"],
  ["/previews/m-canva.webp", "Empire Canvas", "มือถือ"],
  ["/previews/m-toolboxes.webp", "Toolboxes", "มือถือ"],
  ["/previews/m-tools.webp", "Toolboxes", "เครื่องมือ · มือถือ"],
  ["/previews/m-commerce.webp", "Commerce", "มือถือ"],
  ["/previews/m-tarot.webp", "crocwork tarot", "ไพ่ประจำวัน · มือถือ"],
  ["/previews/m-design.webp", "Design Registry", "มือถือ"],
  ["/previews/m-stream.webp", "Stream", "มือถือ"],
] as const;

// every real screen, desktop and phone, interleaved so the flight alternates shapes
const TUNNEL = [
  ["/previews/community.webp", "Community", "เดสก์ท็อป", "community"],
  ["/previews/m-messages.webp", "Community", "แชตเรียลไทม์", "community"],
  ["/previews/canva.webp", "Empire Canvas", "เดสก์ท็อป", "canva"],
  ["/previews/m-toolboxes.webp", "Toolboxes", "มือถือ", "toolboxes"],
  ["/previews/toolboxes.webp", "Toolboxes", "เดสก์ท็อป", "toolboxes"],
  ["/previews/m-community.webp", "Community", "ฟีด", "community"],
  ["/previews/m-canva.webp", "Empire Canvas", "มือถือ", "canva"],
  ["/previews/m-tools.webp", "Toolboxes", "เครื่องมือ", "toolboxes"],
  ["/previews/m-commerce.webp", "Commerce", "มือถือ", "commerce"],
  ["/previews/m-tarot.webp", "crocwork tarot", "ไพ่ประจำวัน", "tarot"],
  ["/previews/tarot.webp", "crocwork tarot", "เดสก์ท็อป", "tarot"],
  ["/previews/m-design.webp", "Design Registry", "มือถือ", "design"],
  ["/previews/design.webp", "Design Registry", "เดสก์ท็อป", "design"],
  ["/previews/m-stream.webp", "Stream", "มือถือ", "stream"],
] as const;

export function WorkTunnel() {
  return (
    <PerspectiveTunnel
      id="fly"
      eyebrow={<p className={`${EYEBROW} cw-blue mb-4`}>fly-through · {TUNNEL.length} หน้าจอ</p>}
      title={
        <>
          บินเข้าไป
          <br />
          <span className="cw-blue">ในงานจริง</span>
        </>
      }
      body="ทุกใบคือหน้าจอจริงจากระบบที่เปิดใช้อยู่ กดใบไหนก็เข้าไปลองได้เลย"
      prompt="เลื่อนลงเพื่อบินเข้าไป"
      items={TUNNEL.map(([src, title, caption, slug]) => ({
        src,
        title,
        caption,
        href: `/go/${slug}`,
      }))}
    />
  );
}

// the same four screens as they look on a notebook, lid opening as you scroll in
const LAPTOP = [
  {
    src: "/previews/hub.webp",
    title: "Hub",
    description: "หน้าแรกของทุกระบบ ล็อกอินที่นี่ครั้งเดียว ใช้ได้ทุกแอป",
    label: "crocwork.studio",
    icon: <LayoutGrid aria-hidden />,
    color: "var(--em-blue-500)",
  },
  {
    src: "/previews/community.webp",
    title: "Community",
    description: "โซเชียลเต็มรูปแบบ ฟีด รีลส์ สตอรี่ และแชตเรียลไทม์",
    label: "Community",
    icon: <MessagesSquare aria-hidden />,
    color: "var(--em-violet-500)",
    href: "/go/community",
    cta: "เปิดดู",
  },
  {
    src: "/previews/canva.webp",
    title: "Empire Canvas",
    description: "โปรแกรมกราฟิกหลายเลเยอร์บนเว็บ",
    label: "Canvas",
    icon: <Palette aria-hidden />,
    color: "var(--em-sky-500)",
    href: "/go/canva",
    cta: "เปิดดู",
  },
  {
    src: "/previews/toolboxes.webp",
    title: "Toolboxes",
    description: "เครื่องมือนักพัฒนาและ MCP Inspector ในเบราว์เซอร์",
    label: "Toolboxes",
    icon: <Wrench aria-hidden />,
    color: "var(--em-blue-700)",
    href: "/go/toolboxes",
    cta: "เปิดดู",
  },
];

export function LaptopSection() {
  return (
    <LaptopPreview
      id="laptop"
      eyebrow={<p className={`${EYEBROW} cw-blue mb-3`}>on a notebook</p>}
      title={
        <>
          เปิดบนโน้ตบุ๊ก <span className="cw-blue">หน้าตาแบบนี้</span>
        </>
      }
      subtitle="เลื่อนลงเพื่อเปิดฝา แล้วกดเลือกระบบที่อยากดู"
      logo={
        <Image
          src="/crocwork-logo-sm.webp"
          alt=""
          width={42}
          height={48}
          style={{ width: "auto" }}
        />
      }
      steps={LAPTOP}
      pickLabel="เลือกหน้าจอ"
    />
  );
}

export function ShotsSection({ summaries }: { summaries: Record<string, string> }) {
  return (
    <section data-tide id="screens" className="mx-auto max-w-6xl scroll-mt-16 px-4 pb-24 sm:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-t pt-12">
        <div>
          <p className={`${EYEBROW} cw-blue`}>screens</p>
          <h2 className="mt-3 text-3xl font-black tracking-tight sm:text-5xl">
            <ScrollFloat>
              หน้าจอจริง <span className="cw-blue">ไม่ใช่ภาพตัวอย่าง</span>
            </ScrollFloat>
          </h2>
        </div>
        <p className="text-sm text-muted-foreground">
          ขยับเมาส์บนภาพพิมพ์เพื่อดูของจริง · แตะภาพเพื่อเปลี่ยน
        </p>
      </div>
      <PrintedScreen />
      <WaterRippleCarousel
        className="mb-16"
        height="min(68svh, 640px)"
        autoplay={7000}
        ariaLabel="ภาพหน้าจอเดสก์ท็อปของระบบ"
        labels={{
          prev: "ภาพก่อนหน้า",
          next: "ภาพถัดไป",
          slide: "ภาพที่ {n} จาก {total}",
        }}
        style={{
          ["--wr-title-font" as string]: "900 clamp(32px, 5vw, 68px)/1 var(--font-heading)",
        }}
        slides={DESKTOP_SHOTS.map(([image, slug]) => {
          const app = subsystems.find((x) => x.slug === slug);
          return {
            image,
            title: app?.name ?? slug,
            caption: summaries[slug] ?? app?.summary,
            alt: `ภาพหน้าจอ ${app?.name ?? slug} บนเดสก์ท็อป`,
          };
        })}
      />
      <PolaroidLineCarousel
        height="560px"
        cardWidth={240}
        autoplay={5000}
        string="var(--em-ink-400)"
        ariaLabel="ภาพหน้าจอมือถือจริงของระบบ"
        labels={{ prev: "รูปก่อนหน้า", next: "รูปถัดไป", print: "รูปที่ {n} จาก {total}" }}
        style={{
          ["--pl-focus" as string]: "50% 0%",
          ["--pl-note-font" as string]: "500 22px/1 Caveat, cursive",
          ["--pl-title-font" as string]: "900 clamp(18px, 2.2vw, 26px)/1.15 var(--font-heading)",
        }}
        slides={SHOTS.map(([image, title, caption]) => ({
          image,
          title,
          caption,
          alt: `ภาพหน้าจอ ${title} ${caption}`,
        }))}
      />
    </section>
  );
}

/* ── about: who, what, and the road so far ─────────────────── */

const FOCUS = ["Product & UX", "Frontend", "Backend & Security", "AI ในเบราว์เซอร์"] as const;

const ROAD = [
  ["15 ต.ค. 2569", "วางฐาน Hub + SSO", "ล็อกอินครั้งเดียว ใช้ได้ทุกระบบ"],
  ["15 ต.ค. 2569", "Community ครบ 7 รอบ", "ฟีด แชต รีลส์ โทร หน้าผู้ดูแล"],
  ["24 ต.ค. 2569", "ธีมกลาง + พอร์ตนี้", "สลับธีมที่ไหน ทุกระบบเปลี่ยนตาม"],
  ["ต่อไป", "Commerce · AI Tarot", "กำลังทำ"],
] as const;

/** The studio's ID card on a strap (lives on /crocbyte, beside the ways to reach me). */
export function StudioBadge({ className }: { className?: string }) {
  const live = subsystems.filter((s) => appUrl(s.slug)).length;
  return (
    <LanyardBadge
      className={className}
      strapText="crocwork.studio"
      flipLabel="ดูด้านหลัง"
      frontLabel="ดูด้านหน้า"
      cardLabel="บัตรของ crocwork.studio กดเพื่อพลิก ลากเพื่อเหวี่ยง"
      front={
        <div className="flex h-full flex-col p-6 pt-10">
          <Image
            src="/crocwork-logo-sm.webp"
            alt=""
            width={49}
            height={56}
            // a flex column would stretch it to the card's width
            className="h-14 w-auto self-start"
            style={{ width: "auto" }}
          />
          <p className="mt-6 text-xs text-muted-foreground">สตูดิโอคนเดียว ตั้งแต่ปี 2569</p>
          <p className="mt-2 text-2xl leading-none font-semibold">
            crocwork<span className="cw-blue">.studio</span>
          </p>
          <p className="mt-3 text-sm text-muted-foreground">
            ทำคนเดียวทุกตำแหน่ง ตั้งแต่คุยโจทย์จนดูแลระบบ
          </p>
          <p className="mt-auto border-t pt-4 text-xs text-muted-foreground">
            เปิดใช้แล้ว {live} จาก {subsystems.length} ระบบ
          </p>
        </div>
      }
      back={
        <div className="flex h-full flex-col p-6 pt-10">
          <p className="text-sm text-muted-foreground">สิ่งที่ทำ</p>
          <ol className="mt-4 flex flex-col gap-3">
            {FOCUS.map((f, n) => (
              <li key={f} className="flex gap-3 border-b pb-3">
                <span className="text-sm tabular-nums text-muted-foreground">{n + 1}</span>
                <span className="font-semibold">{f}</span>
              </li>
            ))}
          </ol>
          <p className="mt-auto text-xs text-muted-foreground">github.com/CROC101</p>
        </div>
      }
    />
  );
}

export function AboutSection() {
  const live = subsystems.filter((s) => appUrl(s.slug)).length;
  return (
    <section data-tide id="about" className="mx-auto max-w-6xl scroll-mt-16 px-4 py-24 sm:px-6">
      <div>
        <div>
          <h2 className="text-4xl font-semibold leading-[1.1] tracking-tight sm:text-6xl">
            ออกแบบเป็น เขียนโค้ดได้
            <br />
            <span className="cw-blue">แล้วส่งงานจนมีคนใช้</span>
          </h2>
          <div className="mt-8 flex max-w-xl flex-col gap-4 text-muted-foreground">
            <p>
              ผมทำ crocwork.studio คนเดียวทุกตำแหน่ง ตั้งแต่คุยโจทย์ วาดหน้าจอ เขียนโค้ด
              ออกแบบฐานข้อมูล ไปจนถึงขึ้นระบบจริงและดูแลต่อ ไม่มีคนกลาง ไม่มีส่งต่อทีม
            </p>
            <p>
              ชอบงานที่ต้องคิดเรื่องสิทธิ์ให้ถูกตั้งแต่ฐานข้อมูล และหน้าจอที่ใช้ง่ายจนไม่ต้องอธิบาย
            </p>
          </div>
        </div>
      </div>

      <div className="mt-14 grid gap-12 lg:grid-cols-[1.1fr_1fr]">
        <TornPanel tone="dark" seed={3}>
          <dl className="px-8 py-6">
            {[
              ["สตูดิโอ", "crocwork.studio"],
              ["ทำงานแบบ", "คนเดียว ทุกตำแหน่ง"],
              ["ระบบในพอร์ต", `${String(subsystems.length)} ระบบ · เปิดแล้ว ${String(live)}`],
              ["เทสต์ความปลอดภัย", `${String(PGTAP_TESTS)} ข้อ ผ่านทุกข้อ`],
              ["สแตกหลัก", "Next.js · Vite · Supabase"],
              ["สถานะ", "เปิดรับงาน"],
            ].map(([k, v]) => (
              <div
                key={k}
                className="flex items-center justify-between gap-4 border-b border-[var(--em-ink-800)] py-3.5 last:border-0"
              >
                <dt className="text-sm text-[var(--em-ink-400)]">{k}</dt>
                <dd className="text-right font-medium">{v}</dd>
              </div>
            ))}
          </dl>
        </TornPanel>
        <div>
          <h3 className="text-xl font-semibold">เส้นทาง</h3>
          <ol className="mt-6 border-l-2 border-[var(--em-blue-500)]/30 pl-7">
            {ROAD.map(([when, what, note]) => (
              <li key={what} className="relative pb-8 last:pb-0">
                <span className="absolute -left-[2.2rem] top-1 size-3 bg-[var(--em-blue-600)] ring-4 ring-background" />
                <p className="text-sm tabular-nums text-muted-foreground">{when}</p>
                <p className="mt-1 text-lg font-semibold">{what}</p>
                <p className="text-sm text-muted-foreground">{note}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

/* ── skills: chips by area ──────────────────────────────────── */

const SKILLS = [
  ["design", ["UX/UI", "Design Tokens", "Motion", "Accessibility"]],
  ["frontend", ["React", "Next.js", "TypeScript", "Tailwind CSS", "Vite"]],
  ["backend / database", ["Supabase", "PostgreSQL", "Row Level Security", "pgTAP", "Realtime"]],
  ["tools", ["Git / GitHub", "Turborepo", "pnpm", "Vitest", "Web Workers"]],
] as const;

const WAYS = [
  "คุยตรง ไม่อ้อม",
  "แก้ที่ต้นเหตุ",
  "เขียนเทสต์ก่อนส่ง",
  "อธิบายเรื่องเทคนิคให้ง่าย",
  "ใส่ใจรายละเอียด",
  "รับ feedback",
] as const;

// what every job ships with: only things the repo really enforces
const IN_EVERY_JOB = [
  { icon: <Braces />, title: "TypeScript แบบ strict", description: "ตรวจชนิดข้อมูลทุกบรรทัด" },
  {
    icon: <Workflow />,
    title: "ตรวจทุกครั้งที่ push",
    description: "lint · typecheck · test · build",
  },
  {
    icon: <ShieldCheck />,
    title: "สิทธิ์คุมที่ฐานข้อมูล",
    description: `RLS ทุกตาราง · ${String(PGTAP_TESTS)} เทสต์`,
  },
  { icon: <MonitorSmartphone />, title: "ใช้ได้ทุกจอ", description: "ทดสอบทั้งมือถือและเดสก์ท็อป" },
];

export function SkillsSection() {
  return (
    <section data-tide id="skills" className="mx-auto max-w-6xl scroll-mt-16 px-4 pb-24 sm:px-6">
      <p className={`${EYEBROW} cw-blue`}>skills</p>
      <h2 className="mt-3 text-4xl font-black tracking-tight sm:text-6xl">
        <ScrollFloat>
          ของที่ใช้ <span className="cw-blue">ทุกวัน</span>
        </ScrollFloat>
      </h2>
      <ul className="mt-10 grid border-l border-t sm:grid-cols-2 lg:grid-cols-4">
        {SKILLS.map(([area, chips]) => (
          <li key={area} className="border-b border-r p-6">
            <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
              {area}
            </p>
            <p className="mt-5 flex flex-wrap gap-2">
              {chips.map((c) => (
                <span
                  key={c}
                  className="inline-flex items-center gap-1.5 border px-2.5 py-1 text-sm"
                >
                  <StackLogo name={c} />
                  {c}
                </span>
              ))}
            </p>
          </li>
        ))}
      </ul>
      <div className="mt-8 flex flex-wrap items-center gap-2.5">
        <span className={`${EYEBROW} mr-2 text-muted-foreground`}>ways of working</span>
        {WAYS.map((w) => (
          <span key={w} className="cw-btn-blue px-3.5 py-1.5 text-sm font-bold">
            {w}
          </span>
        ))}
      </div>
      <div className="mt-16 grid items-center gap-10 lg:grid-cols-[1fr_1.3fr]">
        <div>
          <p className={`${EYEBROW} cw-blue`}>in every job</p>
          <h3 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">
            ทุกงานที่ส่ง <span className="cw-blue">มีของพวกนี้ติดไปด้วย</span>
          </h3>
          <p className="mt-4 max-w-md text-muted-foreground">
            ไม่ใช่ของเสริมที่ต้องจ่ายเพิ่ม เป็นมาตรฐานที่ผมใช้กับระบบของตัวเองทั้ง 8 ตัวอยู่แล้ว
          </p>
        </div>
        <GlassBucket chips={IN_EVERY_JOB} className="mx-auto" />
      </div>
    </section>
  );
}

/* ── services ───────────────────────────────────────────────── */

const SERVICES = [
  [
    "เว็บแอปและ MVP",
    "ตัวแรกของโปรดักต์ที่เอาไปให้ลูกค้าลองได้ พร้อมหน้าผู้ดูแลไว้ดูข้อมูล",
    ["4–8 สัปดาห์", "ราคาเหมา"],
    ["หน้าจอที่ใช้งานได้จริง", "หน้าผู้ดูแลดูข้อมูล", "ลิงก์ให้ลองทุกรอบ"],
  ],
  [
    "AI ที่รันในเครื่อง",
    "ให้โมเดลทำงานในเบราว์เซอร์ผู้ใช้เลย ไม่ต้องจ่ายค่า GPU รายเดือน",
    ["ราคาเหมา"],
    ["โมเดลรันในเบราว์เซอร์", "ไม่ส่งข้อมูลออกนอกเครื่อง", "ไม่มีค่า GPU รายเดือน"],
  ],
  [
    "ระบบหลังบ้านและสิทธิ์",
    "ฐานข้อมูล ล็อกอินครั้งเดียวหลายระบบ กฎว่าใครเห็นอะไรพร้อมเทสต์",
    ["ราคาเหมา"],
    ["ฐานข้อมูลพร้อมกฎสิทธิ์", "ล็อกอินครั้งเดียวทุกระบบ", "เทสต์สิทธิ์ทุกตาราง"],
  ],
  [
    "ดูแลต่อหลังเปิดใช้",
    "แก้บั๊ก อัปเดตความปลอดภัย เพิ่มของเล็ก ๆ ทุกเดือน",
    ["รายเดือน"],
    ["แก้บั๊ก", "อัปเดตความปลอดภัย", "ของเล็ก ๆ ทุกเดือน"],
  ],
] as const;

export function ServicesSection() {
  return (
    <section data-tide id="services" className="mx-auto max-w-6xl scroll-mt-16 px-4 pb-24 sm:px-6">
      <h2 className="text-4xl leading-tight font-semibold sm:text-5xl">
        รับทำ {SERVICES.length} อย่าง
      </h2>
      <p className="mt-4 max-w-xl text-muted-foreground">
        งานส่วนใหญ่คิดเป็นก้อนตามขอบเขตที่ตกลงกัน ไม่คิดรายชั่วโมง
        ส่วนงานดูแลหลังเปิดใช้จ่ายรายเดือน
      </p>

      <ul className="mt-12 border-t">
        {SERVICES.map(([title, body, terms, files]) => (
          <li key={title} className="grid gap-x-10 gap-y-4 border-b py-8 md:grid-cols-[5fr_4fr]">
            <div>
              <h3 className="text-2xl font-semibold">{title}</h3>
              <p className="mt-2 max-w-md text-muted-foreground">{body}</p>
            </div>
            <div>
              <p className="font-semibold">{terms.join(", ")}</p>
              <ul className="mt-2 grid gap-1 text-muted-foreground">
                {files.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ul>

      <TornPanel tone="dark" seed={7} className="mt-10 max-w-2xl">
        <div className="px-9 py-9">
          <h3 className="text-xl font-semibold">เหมาะกับคนที่</h3>
          <ul className="mt-4 divide-y divide-[var(--em-ink-800)]">
            {[
              "มีไอเดียแล้ว อยากได้ตัวแรกไปลองกับลูกค้าก่อนลงเงินก้อนใหญ่",
              "ระบบเดิมช้า คนเขียนไว้ลาออกไปแล้ว ไม่มีใครกล้าแตะ",
              "อยากได้ AI ช่วยงานแต่ไม่อยากส่งข้อมูลลูกค้าออกไปข้างนอก",
            ].map((line) => (
              <li key={line} className="py-3 last:pb-0">
                {line}
              </li>
            ))}
          </ul>
        </div>
      </TornPanel>
    </section>
  );
}

/* ── how: dark band with the steps, then the promise ───────── */

const STEPS = [
  [
    "สัปดาห์แรก",
    "ถามจนชัด",
    "front-right",
    "ใครจะใช้ ใช้ตอนไหน วัดยังไงว่าสำเร็จ ได้คำตอบก่อนแล้วค่อยตีราคา",
  ],
  [
    "ก่อนเขียนโค้ด",
    "วาดให้เห็นภาพ",
    "point",
    "หน้าจอหลัก ข้อมูลที่ต้องเก็บ อะไรทำก่อนทำหลัง คุณดูแผนเดียวกับผม",
  ],
  ["ทุกสัปดาห์", "ทำทีละรอบ", "type", "จบแต่ละรอบ ส่งลิงก์ให้กดลองเอง ไม่ชอบตรงไหนก็บอก"],
  [
    "วันเปิดตัว",
    "เปิดใช้",
    "umbrella",
    "ขึ้นเซิร์ฟเวอร์จริง ตั้งระบบแจ้งเตือน ไล่เช็กลิสต์วันเปิดทีละข้อ",
  ],
  [
    "รายเดือน",
    "ดูแลต่อ",
    "front",
    "อ่านคอมเมนต์คนใช้ แก้บั๊ก ทำให้เร็วขึ้น ของใหม่ค่อยเพิ่มทีหลัง",
  ],
] as const;

export function HowSection() {
  return (
    <>
      <TornEdge color="var(--em-ink-975)" />
      <section id="how" className={`${DARK} relative scroll-mt-16 overflow-hidden`}>
        <div data-tide className="mx-auto max-w-6xl px-4 py-24 sm:px-6">
          <div className="grid gap-6 lg:grid-cols-2 lg:items-end">
            <h2 className="text-4xl font-semibold leading-[1.1] tracking-tight sm:text-6xl">
              ผมถือว่างานจบ
              <br />
              <span className="text-[var(--em-blue-500)]">ตอนที่มีคนเปิดใช้</span>
            </h2>
            <p className="text-[var(--em-ink-300)]">
              ทำเป็นรอบสั้น ๆ ถ้าเดินผิดทาง จะรู้ตั้งแต่รอบแรก ๆ ตอนที่เลี้ยวกลับยังง่าย
            </p>
          </div>
          <ol className="mt-12 flex flex-col">
            {STEPS.map(([label, title, pose, body]) => (
              <li
                key={title}
                className="grid grid-cols-[5rem_1fr] items-center gap-x-6 gap-y-1 border-t border-[var(--em-ink-800)] py-4 sm:grid-cols-[7rem_9rem_14rem_1fr]"
              >
                <Croc pose={pose} className="size-20 max-sm:row-span-3 sm:size-28" />
                <span className="text-sm text-[var(--em-ink-400)]">{label}</span>
                <span className="text-2xl font-semibold">{title}</span>
                <span className="text-sm text-[var(--em-ink-300)]">{body}</span>
              </li>
            ))}
          </ol>
          {/* the plan, drawn: its frame draws itself on hover / focus */}
          <BlueprintButton href="#contact" className="mt-8">
            เริ่มวางแผนกัน
          </BlueprintButton>

          <TornPanel tone="blue" seed={11} grid className="mt-20">
            <div className="relative grid gap-8 px-8 py-12 sm:px-12 lg:grid-cols-[1.3fr_1fr] lg:items-center">
              <div>
                <p className="text-3xl font-semibold leading-tight sm:text-5xl">
                  ถ้าราคาที่ตกลงไว้ไม่พอกับงาน ผมบอกตั้งแต่วันที่รู้
                </p>
                <p className="mt-8 border-t border-[var(--em-ink-0)]/25 pt-5 opacity-90">
                  งานงอกกลางทาง ผมบอกก่อนว่าเพิ่มเงินหรือเวลาเท่าไร
                  แล้วให้คุณเลือกว่าจะเอาหรือเก็บไว้รอบหน้า
                </p>
                <p className="mt-5 border-t border-[var(--em-ink-0)]/25 pt-5 opacity-90">
                  โค้ด ฐานข้อมูล และเอกสาร เป็นของคุณตั้งแต่วันแรก ทีมคุณดูแลต่อเองได้
                </p>
              </div>
              <Croc pose="point" className="mx-auto h-56 w-full -scale-x-100 lg:h-72" />
            </div>
          </TornPanel>
        </div>
      </section>
      <TornEdge color="var(--em-ink-975)" flip />
    </>
  );
}

/* ── team: one person and the robots ────────────────────────── */

// hue: each card glows in its own shade of the cool family (blue, violet, sky, indigo)
const TEAM: {
  icon: typeof Code2;
  role: string;
  name: string;
  body: string;
  hue: number;
  tone: string;
}[] = [
  {
    icon: Code2,
    role: "founder · ทุกตำแหน่ง",
    name: "ผม",
    hue: 250,
    tone: "var(--em-blue-500)",
    body: "PM, ออกแบบหน้าจอ, เขียนโค้ด, ฐานข้อมูล, ทดสอบ, ขึ้นระบบ คุยงานกับผม คือคุยกับคนที่ลงมือทำ",
  },
  {
    icon: Sparkles,
    role: "ผู้ช่วย",
    name: "AI ในทีม",
    hue: 290,
    tone: "var(--em-violet-500)",
    body: "ช่วยร่างโค้ดกับเทสต์ ผมอ่านและตัดสินใจทุกบรรทัดเอง งานไหนใช้ AI ผมบอกตรง ๆ",
  },
  {
    icon: ShieldCheck,
    role: "ยาม",
    name: `${String(PGTAP_TESTS)} เทสต์`,
    hue: 225,
    tone: "var(--em-sky-500)",
    body: "ยามหน้าประตูฐานข้อมูล ถ้ากฎสิทธิ์ข้อไหนพัง ระบบไม่ยอมให้ขึ้นจริง",
  },
  {
    icon: Cat,
    role: "มาสคอต",
    name: "แมว Community",
    hue: 265,
    tone: "var(--em-blue-700)",
    body: "ไม่ได้ช่วยอะไรเลย แต่หน้าตาน่ารักเลยได้เป็นโลโก้",
  },
];

export function TeamSection() {
  return (
    <section data-tide id="team" className="mx-auto max-w-6xl scroll-mt-16 px-4 py-24 sm:px-6">
      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-end">
        <div>
          <p className={`${EYEBROW} cw-blue`}>team</p>
          <h2 className="mt-3 text-4xl font-black tracking-tight sm:text-6xl">
            <ScrollFloat>
              คนเดียว <span className="cw-blue">กับแมวหนึ่งตัว</span>
            </ScrollFloat>
          </h2>
        </div>
        <p className="text-muted-foreground">
          ไม่มีเซลส์คั่นกลาง ไม่มีส่งต่อทีม ตัดสินใจได้ในวันเดียว
          และคุยเรื่องเทคนิคกับคนที่พิมพ์โค้ดเองได้เลย
        </p>
      </div>
      <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {TEAM.map(({ icon: Icon, role, name, body, hue, tone }) => (
          <li key={name} className="flex">
            <GlowCard hue={hue} className="flex w-full flex-col p-5">
              <div className="grid aspect-[5/4] place-items-center">
                <Icon aria-hidden className="size-16" strokeWidth={1.3} style={{ color: tone }} />
              </div>
              <p className="mt-4 font-mono text-[0.7rem] uppercase text-muted-foreground">{role}</p>
              <p className="text-lg font-black">{name}</p>
              <p className="mt-1 text-sm text-muted-foreground">{body}</p>
            </GlowCard>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ── faq ────────────────────────────────────────────────────── */

export function FaqSection() {
  return (
    <section
      data-tide
      id="faq"
      className="mx-auto grid max-w-6xl scroll-mt-16 gap-12 px-4 pt-16 pb-24 sm:px-6 lg:grid-cols-[1fr_2fr]"
    >
      <div>
        <h2 className="text-4xl font-semibold tracking-tight sm:text-5xl">ถามกันบ่อย</h2>
        <Haggle />
      </div>
      <div className="flex flex-col">
        {FAQ.map(([q, a], i) => (
          <details key={q} open={i === 0} className="group border-b py-5">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-xl font-semibold [&::-webkit-details-marker]:hidden">
              {q}
              <span
                aria-hidden
                className="text-2xl font-normal cw-blue transition-transform group-open:rotate-45"
              >
                +
              </span>
            </summary>
            <p className="mt-3 text-muted-foreground">{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

/* ── contact + footer ───────────────────────────────────────── */

export function ContactSection() {
  const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? contactEmail;
  return (
    <div id="contact" className="scroll-mt-16">
      <section className="bg-[var(--em-ink-975)] text-[var(--em-ink-0)]">
        <div className="relative mx-auto max-w-6xl px-4 py-24 max-lg:pb-72 sm:px-6">
          <Croc
            pose="wave"
            className="absolute bottom-0 right-4 h-64 w-auto -scale-x-100 lg:h-80 xl:h-[26rem]"
          />
          <h2 className="text-4xl leading-tight font-semibold sm:text-6xl">
            ยังไม่มีสเปก
            <br />
            ก็ทักมาได้
          </h2>
          <p className="mt-6 max-w-xl text-[var(--em-ink-300)] sm:text-lg">
            แค่อยากรู้ว่าไอเดียนี้ทำได้ไหม ทักมาได้ ไม่ต้องเตรียมสไลด์ เล่าคร่าว ๆ ว่าอยากได้อะไร
            ใช้เมื่อไร ผมจะตอบว่าควรเริ่มตรงไหนให้พอกับงบ
          </p>
          <a
            href="#contact-form"
            className="cw-btn-blue mt-8 inline-flex min-h-12 items-center rounded-lg px-6 font-semibold"
          >
            เขียนข้อความถึงผม
          </a>
          <ul className="mt-10 flex max-w-xl flex-wrap gap-x-8 gap-y-2 text-sm text-[var(--em-ink-300)]">
            {email ? <li>อีเมล {email}</li> : null}
            <li>GitHub CROC101/software-empire</li>
            <li>ตอบภายใน 1 วันทำการ</li>
            <li>ไทยและอังกฤษ</li>
          </ul>
        </div>
      </section>
      <ContactForm />
    </div>
  );
}

const GITHUB = "https://github.com/CROC101/software-empire";

/** The closing envelope: the cord winds itself shut as it scrolls in; open it for the mail link. */
export function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <StringTieFooter
      meta={["crocwork.studio", `2569–${String(year + 543)}`, "Chiang Mai"]}
      title="Thank"
      titleAccent="You"
      tapes={["ขอบคุณที่แวะมา", "มีงานไหน เล่าให้ผมฟัง"]}
      email={process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? contactEmail}
      links={[
        { label: "CROC101/software-empire", href: GITHUB },
        ...contacts
          .filter((c) => c.href.startsWith("https:"))
          .map((c) => ({ ...c, icon: <BrandIcon name={c.icon} /> })),
      ]}
      regards="ด้วยความขอบคุณ"
      signatureText="crocwork"
      signatureLabel="ลงชื่อ crocwork"
      note={{
        kicker: "จดหมายในซอง",
        text: `เปิดรับงานอยู่ ตอบภายใน 1 วันทำการ · ทำคนเดียวทั้งระบบ ทดสอบ ${String(PGTAP_TESTS)} ข้อ`,
        cta: "เขียนถึงผม",
      }}
      copiedLabel="คัดลอกแล้ว"
      emailLabel="อีเมล"
      phoneLabel="โทร"
      untieLabel="แกะเชือก เปิดซอง"
      retieLabel="ผูกเชือกกลับ"
      height="min(100svh, 56rem)"
      paper="var(--em-ink-0)"
      ink="var(--em-ink-975)"
      bodyInk="var(--em-ink-100)"
      accent="var(--em-blue-600)"
      cord="var(--em-blue-500)"
      onAccent="var(--em-ink-0)"
      notePaper="var(--em-ink-25)"
      fontDisplay="'Plus Jakarta Sans UI', 'Noto Sans Thai UI', sans-serif"
      fontSans="'Noto Sans Thai UI', sans-serif"
      fontScript="'Plus Jakarta Sans UI', cursive"
    />
  );
}

/** The studio mascot, one drawn pose per file in public/mascot, all facing right. Decoration: the words beside it carry the meaning. */
function Croc({ pose, className }: { pose: string; className: string }) {
  return (
    <Image
      src={`/mascot/${pose}.webp`}
      alt=""
      width={480}
      height={480}
      className={`object-contain ${className}`}
    />
  );
}
