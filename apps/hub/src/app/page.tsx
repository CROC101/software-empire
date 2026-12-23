import {
  AmbienceButton,
  AppLauncher,
  BuildTour,
  CrocReveal,
  TideReveal,
  LiquidThemeToggle,
  Provably,
  SubsystemLogo,
} from "@empire/ui";
import {
  ArrowUp,
  Blocks,
  BriefcaseBusiness,
  Clock3,
  Cpu,
  GitBranch,
  Globe2,
  Hexagon,
  Laptop,
  ListChecks,
  LogIn,
  Mail,
  Megaphone,
  Newspaper,
  MessageCircleQuestion,
  MonitorSmartphone,
  Shirt,
  Smartphone,
  Sparkles,
  Store,
  Terminal,
  User,
  Users,
} from "lucide-react";
import { Suspense, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { appUrl } from "@/lib/apps";
import { subsystems } from "@/lib/subsystems";
import { BANNER_SLIDES, getContent, HUB_HOME, HUB_SUBSYSTEMS } from "@/lib/cms";
import { jsonLd, siteJsonLd } from "@/lib/seo";
import { UPDATES, updateId } from "@/lib/updates";
import { WORK } from "@/lib/work";
import { Banners } from "./banners";
import { ClientWork } from "./client-work";
import { MobileMenu } from "./mobile-menu";
import { GuideButton, SiteGuide } from "./site-guide";
import { BackToTop } from "./nav-spy";
import { CrocAssistant } from "@empire/ui/components/croc-assistant";
import { CROC_FACTS } from "@/lib/croc-facts";
import { DepthSection } from "./depth-section";
import { Stage } from "./stage";
import {
  ActivitySkyline,
  CodebaseHexes,
  CrocLab,
  FloatingMarket,
  HiddenWork,
  PocketSection,
  RhythmRing,
  SignOff,
  StackCard,
  Wardrobe,
  WhereSection,
} from "./lazy";
import { SiteNav } from "./site-nav";
import { LensSection } from "./lens-section";
import {
  AboutSection,
  ContactSection,
  FaqSection,
  HowSection,
  LaptopSection,
  PGTAP_TESTS,
  ServicesSection,
  ShotsSection,
  SiteFooter,
  SkillsSection,
  StatusSection,
  TeamSection,
  WorkReel,
  WorkSection,
  WorkTunnel,
} from "./sections";
import { EdgeNav } from "./edge-nav";

// three subsystems on the hero's sample cards; accents are their palette tokens
const HERO_CARDS = [
  ["canva", "pen", ["Layers", "Supabase Storage", "Vite", "RLS"]],
  ["commerce", "chart", ["Escrow จำลอง", "PromptPay", "Next.js", "pgTAP"]],
  ["design", "type", ["Components", "Prompts", "Next.js", "Copy code"]],
] as const;

const NAV = [
  { href: "#about", label: "เกี่ยวกับ" },
  { href: "#subsystems", label: "ผลงาน" },
  { href: "#services", label: "รับทำอะไร" },
  { href: "#how", label: "ทำงานยังไง" },
  { href: "#faq", label: "คำถาม" },
];

// the nine-dot grid: every subsystem, open ones link through /go, the rest show as coming soon
const LAUNCHER = {
  label: "ทางลัด",
  soonLabel: "เร็ว ๆ นี้",
  labels: {
    search: "ค้นหาส่วน ระบบ หรือลิงก์…",
    sections: "ไปที่ส่วน",
    apps: "ระบบทั้งหมด",
    links: "ลิงก์",
    empty: "ไม่เจอที่ค้นหา",
    now: "ตอนนี้อยู่ที่",
    often: "ใช้บ่อย",
  },
  // every part of the portfolio, in page order; keywords catch the words people type
  sections: [
    {
      href: "#news",
      label: "ประกาศและข่าว",
      icon: <Megaphone />,
      keywords: "news banner ข่าว รับงาน",
    },
    { href: "#status", label: "สถานะระบบ", icon: <Terminal />, keywords: "status live" },
    { href: "#about", label: "เกี่ยวกับผม", icon: <User />, keywords: "about" },
    {
      href: "#subsystems",
      label: `ผลงาน ${String(subsystems.length)} ระบบ`,
      icon: <Blocks />,
      keywords: "work portfolio",
    },
    {
      href: "#market",
      label: "ตลาดน้ำของทุกระบบ",
      icon: <Blocks />,
      keywords: "market apps ระบบ แอป ร้าน",
    },
    {
      href: "#clients",
      label: "งานลูกค้า",
      icon: <Store />,
      keywords: "clients freelance งานลูกค้า กราฟิก figma",
    },
    { href: "#fly", label: "บินเข้าไปในงาน", icon: <Sparkles />, keywords: "tunnel" },
    { href: "#screens", label: "หน้าจอจริง", icon: <MonitorSmartphone />, keywords: "screens" },
    { href: "#laptop", label: "บนโน้ตบุ๊ก", icon: <Laptop />, keywords: "notebook desktop" },
    { href: "#pocket", label: "บนมือถือ", icon: <Smartphone />, keywords: "mobile phone" },
    { href: "#skills", label: "ของที่ใช้ทุกวัน", icon: <Cpu />, keywords: "skills stack" },
    {
      href: "#activity",
      label: "กิจกรรม GitHub",
      icon: <GitBranch />,
      keywords: "activity commit",
    },
    {
      href: "#rhythm",
      label: "ช่วงเวลาที่ทำงาน",
      icon: <Clock3 />,
      keywords: "rhythm time commit",
    },
    { href: "#codebase", label: "โค้ดใน repo", icon: <Hexagon />, keywords: "codebase lines" },
    {
      href: "#services",
      label: "รับทำอะไร",
      icon: <BriefcaseBusiness />,
      keywords: "services ราคา price",
    },
    { href: "#how", label: "ทำงานยังไง", icon: <ListChecks />, keywords: "process ขั้นตอน" },
    { href: "#team", label: "ทีม", icon: <Users />, keywords: "team" },
    { href: "#wardrobe", label: "7 บทบาท", icon: <Shirt />, keywords: "roles wardrobe" },
    { href: "#faq", label: "คำถามที่พบบ่อย", icon: <MessageCircleQuestion />, keywords: "faq ถาม" },
    {
      href: "#where",
      label: "ทำงานจากที่ไหน",
      icon: <Globe2 />,
      keywords: "where bangkok time เวลา",
    },
    { href: "#contact", label: "ติดต่อ", icon: <Mail />, keywords: "contact email อีเมล" },
  ],
  links: [
    { href: "#contact", label: "คุยงานกับผม", icon: <Mail />, keywords: "hire จ้าง" },
    {
      href: "/updates",
      label: "มีอะไรใหม่",
      icon: <Newspaper />,
      keywords: "updates news changelog rss ข่าว อัปเดต",
    },
    {
      href: "https://github.com/CROC101/software-empire",
      label: "ซอร์สโค้ดบน GitHub",
      icon: <GitBranch />,
      keywords: "source code repo",
    },
    { href: "/login", label: "เข้าสู่ระบบ", icon: <LogIn />, keywords: "login sign in" },
    { href: "#top", label: "กลับขึ้นบนสุด", icon: <ArrowUp />, keywords: "top" },
  ],
  // found only by typing: every case study, the resume and each piece of news
  more: [
    ...WORK.map((w) => ({
      href: `/work/${w.slug}`,
      label: `ผลงาน: ${w.title}`,
      icon: <BriefcaseBusiness />,
      keywords: `${w.tag} ${w.slug} ${w.pitch} case study`,
    })),
    {
      href: "/crocbyte/resume",
      label: "เรซูเม่",
      icon: <User />,
      keywords: "resume cv ประวัติ การศึกษา",
    },
    ...UPDATES.map((u) => ({
      href: `/updates#${updateId(u)}`,
      label: `ข่าว: ${u.title}`,
      icon: <Newspaper />,
      keywords: "updates news ข่าว",
    })),
  ],
  apps: subsystems.map((s) => {
    return {
      slug: s.slug,
      name: s.name,
      href: `/go/${s.slug}`,
      icon: <SubsystemLogo base={`/logos/${s.slug}`} />,
      accent: s.accent,
      soon: !appUrl(s.slug),
    };
  }),
};

/** Sections whose HTML the server sends; the rest arrive as empty boxes and mount on approach. */
const SERVER_SECTIONS = 3;

/**
 * Anchor id and height (px at 390 x 844 / 1440 x 900, measured live) of each section, for the empty
 * box that stands in for it until it mounts. Close is enough: the box only sets the scrollbar and
 * where `#links` land before the section arrives. A section missing here is always sent.
 */
const DEFER: Record<string, { id?: string; height: readonly [number, number] }> = {
  lens: { id: "lens", height: [768, 768] },
  status: { id: "status", height: [1212, 770] },
  depth: { height: [675, 720] },
  croc: { height: [1371, 1466] },
  about: { id: "about", height: [1986, 1120] },
  "work-reel": { height: [1857, 1980] },
  work: { id: "subsystems", height: [6854, 4882] },
  market: { id: "market", height: [912, 1126] },
  "croc-lab": { id: "croc-lab", height: [1071, 872] },
  "work-tunnel": { id: "fly", height: [2701, 2880] },
  shots: { id: "screens", height: [1732, 2018] },
  laptop: { id: "laptop", height: [1857, 1980] },
  pocket: { id: "pocket", height: [1688, 1800] },
  "hidden-work": { height: [675, 720] },
  skills: { id: "skills", height: [1467, 867] },
  activity: { id: "activity", height: [866, 946] },
  rhythm: { id: "rhythm", height: [894, 920] },
  codebase: { id: "codebase", height: [814, 948] },
  services: { id: "services", height: [2658, 1708] },
  how: { id: "how", height: [2315, 1710] },
  team: { id: "team", height: [2008, 673] },
  wardrobe: { id: "wardrobe", height: [694, 776] },
  faq: { id: "faq", height: [949, 521] },
  where: { id: "where", height: [773, 593] },
  contact: { id: "contact", height: [776, 828] },
  "sign-off": { height: [660, 660] },
};

export default async function HomePage() {
  // No cookies or session here: the page is built once at deploy and served as a file, because
  // rendering it per visit costs more CPU than the Workers Free plan allows (error 1102).
  // The theme switch settles after hydration; /login sends people already signed in to /dashboard.
  const cta = { href: "/login?next=/dashboard", label: "เข้าสู่ระบบ" };
  // text, numbers and section order the owner edits at /admin (defaults when the DB is down)
  const [home, cards] = await Promise.all([getContent(HUB_HOME), getContent(HUB_SUBSYSTEMS)]);
  const summaries = Object.fromEntries(
    subsystems.map((x) => [x.slug, cards.text(`${x.slug}.summary`)]),
  );
  const banners = Array.from({ length: BANNER_SLIDES }, (_, i) => {
    const k = `banners.s${String(i + 1)}`;
    return {
      tag: home.text(`${k}tag`),
      title: home.text(`${k}title`),
      text: home.text(`${k}text`),
      link: home.link(`${k}link`),
    };
  }).filter((b) => b.title.trim());
  const sections = home.sections();
  // shortcuts to a section the owner switched off would scroll nowhere
  const off = new Set(
    sections.filter((x) => !x.visible).map((x) => `#${DEFER[x.key]?.id ?? x.key}`),
  );
  const launcher = { ...LAUNCHER, sections: LAUNCHER.sections.filter((x) => !off.has(x.href)) };
  const ticker = home
    .text("banners.ticker")
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean);
  const SECTIONS: Record<string, ReactNode> = {
    banners: <Banners slides={banners} ticker={ticker} />,
    status: (
      <StatusSection
        title1={home.text("status.title1")}
        title2={home.text("status.title2")}
        intro={home.text("status.intro")}
        rounds={home.number("status.rounds")}
      />
    ),
    lens: <LensSection />,
    depth: <DepthSection />,
    croc: (
      <CrocReveal
        word="CROCWORK"
        tagline="สตูดิโอนี้มีจระเข้ตัวเดียว"
        hint="เลื่อนลง"
        stickyTop="4rem"
        height="calc(100svh - 4rem)"
        scrollDistance="70svh"
        label="โปสเตอร์ CROCWORK ถูกฉีกออก จระเข้โผล่ขึ้นจากน้ำแล้วลืมตามอง"
      />
    ),
    about: <AboutSection />,
    "work-reel": <WorkReel />,
    work: <WorkSection summaries={summaries} />,
    market: (
      <FloatingMarket
        shops={subsystems.map(({ slug, name, accent }) => ({
          slug,
          name,
          accent,
          summary: summaries[slug] ?? "",
          live: Boolean(appUrl(slug)),
        }))}
      />
    ),
    clients: <ClientWork />,
    "croc-lab": <CrocLab />,
    "work-tunnel": <WorkTunnel />,
    shots: <ShotsSection summaries={summaries} />,
    laptop: <LaptopSection />,
    pocket: <PocketSection />,
    "hidden-work": <HiddenWork />,
    skills: <SkillsSection />,
    activity: <ActivitySkyline />,
    rhythm: <RhythmRing />,
    codebase: <CodebaseHexes />,
    services: <ServicesSection aside={<StackCard href="#subsystems" />} />,
    how: <HowSection />,
    team: <TeamSection />,
    wardrobe: <Wardrobe />,
    faq: <FaqSection />,
    where: <WhereSection />,
    contact: <ContactSection />,
    "sign-off": <SignOff />,
  };

  return (
    <div className="relative min-h-dvh overflow-x-clip bg-background">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(siteJsonLd()) }}
      />
      <BuildTour skipLabel="ข้ามการสร้าง" />
      <SiteGuide />
      <header data-tour-root className="vt-top sticky top-0 z-40 border-b bg-background/95">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link
            href="/"
            // this page itself: a prefetch only costs the phone a first WebCrypto digest (~60 ms)
            prefetch={false}
            className="flex items-center gap-2.5 font-heading text-lg font-extrabold"
          >
            <Image
              src="/crocwork-logo-sm.webp"
              alt=""
              width={28}
              height={32}
              priority
              style={{ width: "auto" }}
              className="h-8 w-auto drop-shadow-[0_2px_6px_color-mix(in_oklab,var(--em-blue-500)_35%,transparent)]"
            />
            crocwork.studio
          </Link>
          <div className="flex items-center gap-1 sm:gap-4">
            {/* the water pill; its own CSS sets display, so the breakpoint lives on a wrapper */}
            <span className="site-nav hidden lg:block">
              <SiteNav launcher={launcher} />
            </span>
            <span data-guide="theme" className="hidden items-center gap-2 lg:flex">
              <AmbienceButton cookieDomain={process.env.NEXT_PUBLIC_COOKIE_DOMAIN} />
              <LiquidThemeToggle cookieDomain={process.env.NEXT_PUBLIC_COOKIE_DOMAIN} />
            </span>
            <Link
              href={cta.href}
              className="cw-btn-blue hidden items-center gap-2 whitespace-nowrap px-4 py-2.5 text-sm font-bold sm:inline-flex"
            >
              {cta.label} <span aria-hidden>→</span>
            </Link>
            {/* the launcher lives in the capsule on desktop; here it stands alone */}
            <span className="lg:hidden">
              <AppLauncher {...launcher} />
            </span>
            <GuideButton />
            <MobileMenu items={NAV} cta={cta} />
          </div>
        </div>
      </header>

      <main data-tour-root>
        {/* Provably, kept as the original looks (only the words are ours); its own navbar stays
            hidden because brand and links are empty, so the water-drop navbar above leads.
            The heroes before it (MarqueeHero + GridPulse, StormHero, CloudHero) live in the design registry */}
        <Provably
          className="-mt-16"
          brand={{ name: "", href: "#top" }}
          copy={{
            eyebrow: "crocwork studio",
            lines: [home.text("hero.line1"), home.text("hero.line2")],
            // the switch stands in for the first letter, so the word starts with a space
            lastWord: ` ${home.text("hero.last")}`,
            subtext: home.text("hero.promise"),
          }}
          links={{
            explore: { label: home.text("hero.cta"), href: "#subsystems" },
            howItWorks: { label: "ลองเล่นดู", href: cta.href },
          }}
          toggle={{ label: "ตรวจระบบ", hint: { pointer: "คลิกเพื่อตรวจ", touch: "แตะเพื่อตรวจ" } }}
          stats={{
            value: subsystems.filter((x) => appUrl(x.slug)).length,
            suffix: "",
            word: "ระบบ",
            states: { off: "สร้างเสร็จ", on: "เปิดใช้แล้ว" },
            note: `จาก ${String(subsystems.length)} ระบบในพอร์ตนี้ · ${String(PGTAP_TESTS)} เทสต์ฐานข้อมูล`,
          }}
          certificate={{
            kicker: "Subsystem",
            type: "crocwork subsystem",
            sampleLabel: "การ์ดตัวอย่าง",
            demoNote: "ภาพประกอบ ไม่ใช่ใบรับรองจริง",
            recipientLabel: "สร้างโดย",
            recipientNote: "ผมคนเดียว",
            status: { on: "ผ่าน CI", off: "ยังไม่ตรวจ" },
            statusDetail: {
              on: "ทุก PR ของระบบนี้ต้องผ่าน lint, typecheck, test และ build ก่อน merge",
              off: "กดสวิตช์ตรวจระบบเพื่อดูผล",
            },
            hover: "ดูรายละเอียด",
            share: { idle: "คัดลอกลิงก์", done: "คัดลอกแล้ว", locked: "ตรวจก่อนจึงแชร์ได้" },
            tilt: { rest: 9, verified: 4, hover: 0 },
          }}
          credentials={HERO_CARDS.map(([slug, icon, skills]) => {
            const x = subsystems.find((y) => y.slug === slug);
            return {
              title: x?.name ?? slug,
              recipient: "crocwork studio",
              accent: x?.accent ?? "var(--em-blue-500)",
              icon,
              skills: [...skills],
            };
          })}
          statusBadge={{
            off: "READY TO CHECK",
            on: "TESTED IN CI",
            tail: "CROCWORK STUDIO",
            stampTilt: -6,
            hint: "ดูตรา",
            back: {
              title: "ตรวจได้ทุกระบบ",
              text: "ทุก PR ต้องผ่าน lint, typecheck, test และ build ก่อน merge",
              action: "กลับ",
            },
          }}
        />

        {sections
          .filter((x) => x.visible)
          .map((x, i) => (
            <Stage key={x.key} defer={i < SERVER_SECTIONS ? undefined : DEFER[x.key]}>
              {SECTIONS[x.key]}
            </Stage>
          ))}
      </main>
      <TideReveal />
      <EdgeNav
        items={launcher.sections
          .filter((x) => x.href.startsWith("#") && x.href !== "#top")
          .map((x) => ({ label: x.label, href: x.href }))}
      />
      <BackToTop />
      <CrocAssistant facts={CROC_FACTS} />
      <div data-tour-root>
        {/* its own boundary: the footer's code loads and hydrates after the hero, not with it */}
        <Suspense>
          <SiteFooter />
        </Suspense>
      </div>
    </div>
  );
}
