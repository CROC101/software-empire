import {
  AmbienceButton,
  AppLauncher,
  BuildTour,
  CrocReveal,
  TideReveal,
  LiquidThemeToggle,
  SubsystemLogo,
} from "@empire/ui";
import {
  AppWindow,
  ArrowUp,
  Blocks,
  BriefcaseBusiness,
  Clock3,
  Cpu,
  DoorOpen,
  Fish,
  GitBranch,
  Globe2,
  Hexagon,
  LampDesk,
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
  Waves,
} from "lucide-react";
import { Suspense, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { appUrl } from "@/lib/apps";
import { byChapter, chapterAt, CHAPTERS, type SectionKey } from "@/lib/chapters";
import { cameraKeyframes } from "@/lib/house";
import { subsystems } from "@/lib/subsystems";
import { SYSTEMS_DO, SYSTEMS_FOR } from "@/lib/systems-do";
import { BANNER_SLIDES, getContent, HUB_HOME, HUB_SUBSYSTEMS } from "@/lib/cms";
import { jsonLd, siteJsonLd } from "@/lib/seo";
import { UPDATES, updateId } from "@/lib/updates";
import { WORK } from "@/lib/work";
import { Banners } from "./banners";
import { Band } from "./chapter";
import { ClientWork } from "./client-work";
import { Made } from "./made";
import { MobileMenu } from "./mobile-menu";
import { GuideButton, SiteGuide } from "./site-guide";
import { BackToTop } from "./nav-spy";
import { CrocAssistant } from "@empire/ui/components/croc-assistant";
import { CROC_FACTS } from "@/lib/croc-facts";
import { DepthSection } from "./depth-section";
import { HouseStage } from "./house/house-stage";
import { LaptopStage } from "./laptop-stage";
import { ReplayIntro } from "./replay-intro";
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

const CHAPTER_ICONS = { desk: <LampDesk />, shop: <Store />, canal: <Waves />, deep: <Fish /> };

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
  // every part of the portfolio; the page puts them in its own order, chapter by chapter.
  // keywords catch the words people type
  sections: [
    {
      href: "#room-hall",
      label: "เดินดูทีละห้อง",
      icon: <DoorOpen />,
      keywords: "house tour rooms บ้าน จระเข้ ห้อง",
    },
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
      href: "#made",
      label: "ทำอะไรไปแล้วบ้าง",
      icon: <AppWindow />,
      keywords:
        "rush rosso lingua bytebzr bytebazaar croc chat pond chat backlot bosona higgsfield feemue fastwork studio crocbyte templates preview พรีวิว เว็บ ผลงาน",
    },
    {
      href: "#market",
      label: "ตลาดน้ำทุกระบบ",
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

/**
 * Sections whose HTML the server sends: who he is, what he takes on and the proof, for search
 * engines and readers without scripts. The rest arrive as empty boxes and mount on approach.
 */
const SENT = new Set(["about", "banners", "clients", "status"]);

/**
 * Anchor id and height (px at 390 x 844 / 1440 x 900, measured live) of each section, for the empty
 * box that stands in for it until it mounts. Close is enough: the box only sets the scrollbar and
 * where `#links` land before the section arrives. A section missing here is always sent.
 */
const DEFER: Record<string, { id?: string; height: readonly [number, number] }> = {
  lens: { id: "lens", height: [768, 768] },
  status: { id: "status", height: [1422, 975] },
  depth: { height: [675, 720] },
  banners: { id: "news", height: [524, 552] },
  croc: { height: [1371, 1466] },
  about: { id: "about", height: [1349, 938] },
  made: { id: "made", height: [8440, 6920] },
  "work-reel": { height: [1857, 1980] },
  work: { id: "subsystems", height: [7368, 4886] },
  market: { id: "market", height: [912, 1126] },
  clients: { id: "clients", height: [3073, 1722] },
  "croc-lab": { id: "croc-lab", height: [1071, 872] },
  "work-tunnel": { id: "fly", height: [2701, 2880] },
  shots: { id: "screens", height: [1736, 2022] },
  pocket: { id: "pocket", height: [1688, 1800] },
  "hidden-work": { height: [675, 720] },
  skills: { id: "skills", height: [1587, 1055] },
  activity: { id: "activity", height: [931, 1049] },
  rhythm: { id: "rhythm", height: [898, 924] },
  codebase: { id: "codebase", height: [818, 952] },
  services: { id: "services", height: [2666, 1795] },
  how: { id: "how", height: [2375, 1710] },
  team: { id: "team", height: [2009, 676] },
  wardrobe: { id: "wardrobe", height: [698, 766] },
  faq: { id: "faq", height: [953, 521] },
  where: { id: "where", height: [777, 593] },
  contact: { id: "contact", height: [1212, 1206] },
  "sign-off": { height: [664, 772] },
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
  const systems = subsystems.map((x) => ({
    slug: x.slug,
    name: x.name,
    accent: x.accent,
    summary: summaries[x.slug] ?? x.summary,
    does: SYSTEMS_DO[x.slug] ?? [],
    live: Boolean(appUrl(x.slug)),
  }));
  const banners = Array.from({ length: BANNER_SLIDES }, (_, i) => {
    const k = `banners.s${String(i + 1)}`;
    return {
      tag: home.text(`${k}tag`),
      title: home.text(`${k}title`),
      text: home.text(`${k}text`),
      link: home.link(`${k}link`),
    };
  }).filter((b) => b.title.trim());
  const sections = byChapter(HUB_HOME, home.sections());
  const anchor = (key: string) => `#${DEFER[key]?.id ?? key}`;
  // shortcuts to a section the owner switched off would scroll nowhere
  const off = new Set(sections.filter((x) => !x.visible).map((x) => anchor(x.key)));
  const chapters = CHAPTERS.map((c, i) => ({
    ...c,
    links: c.links.filter((x) => !off.has(x.href)),
    shown: sections.filter((x) => x.visible && chapterAt(HUB_HOME, x.key) === i),
  })).filter((c) => c.shown.length > 0 || c.id === "desk" || c.id === "deep");
  const shortcut = (href: string) => LAUNCHER.sections.filter((x) => x.href === href);
  const walk = [
    ...shortcut("#room-hall"),
    ...chapters.flatMap((c) => [
      { href: `#${c.id}`, label: c.title, icon: CHAPTER_ICONS[c.id], keywords: c.line },
      ...(c.id === "desk" ? shortcut("#laptop") : []),
      ...c.shown.flatMap((x) => shortcut(anchor(x.key))),
    ]),
  ];
  const launcher = { ...LAUNCHER, sections: walk };
  const ticker = home
    .text("banners.ticker")
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean);
  const SECTIONS: Record<SectionKey, ReactNode> = {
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
    made: <Made />,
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
      <a
        href="#content"
        className="sr-only z-50 rounded-md border bg-background px-4 py-3 focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        ข้ามไปเนื้อหา
      </a>
      <BuildTour auto={false} skipLabel="ข้ามการสร้าง" />
      <SiteGuide />
      <header
        data-tour-root
        className="site-bar vt-top sticky top-0 z-40 border-b bg-background/95"
      >
        {/* as wide as the house below it */}
        <div className="relative flex h-16 items-center justify-between gap-4 px-5 landscape:px-[max(4%,calc(50%-50rem))]">
          <Link
            href="/"
            // this page itself: a prefetch only costs the phone a first WebCrypto digest (~60 ms)
            prefetch={false}
            className="flex items-center gap-2.5 font-heading text-lg font-semibold"
          >
            <Image
              src="/crocwork-logo-sm.webp"
              alt=""
              width={28}
              height={32}
              priority
              style={{ width: "auto" }}
              className="h-8 w-auto"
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
            <Link href={cta.href} className="cw-btn hidden h-10 px-4 text-sm sm:inline-flex">
              {cta.label}
            </Link>
            {/* the launcher lives in the capsule on desktop; here it stands alone */}
            <span className="lg:hidden">
              <AppLauncher {...launcher} />
            </span>
            <GuideButton />
            <MobileMenu
              items={[
                { href: "#room-hall", label: "เดินดูทุกห้อง", links: [] },
                ...chapters.map((c) => ({ href: `#${c.id}`, label: c.title, links: c.links })),
              ]}
              cta={cta}
            />
          </div>
        </div>
      </header>

      <main id="content" tabIndex={-1} data-tour-root>
        <style>{cameraKeyframes()}</style>
        <HouseStage
          lines={[home.text("hero.line1"), home.text("hero.line2")]}
          promise={home.text("hero.promise")}
          primary={{ label: home.text("hero.cta"), href: "#room-hall" }}
          secondary={cta}
          systems={systems.map((x) => {
            const study = WORK.find((w) => w.slug === x.slug);
            return {
              ...x,
              // the case study says more than the card, and the laptop below already shows the card
              summary: study?.pitch ?? x.summary,
              fits: SYSTEMS_FOR[x.slug] ?? "",
              study: Boolean(study),
            };
          })}
        />
        {/* The heroes before it (MarqueeHero + GridPulse, StormHero, CloudHero, Provably) live in the design registry */}
        {chapters.map((c) => (
          <section key={c.id} id={c.id} aria-labelledby={`${c.id}-title`}>
            <Band chapter={c} />
            {c.id === "desk" ? (
              <LaptopStage
                lines={["ไม่ต้องเชื่อผม", "เปิดสวิตช์ดูเลย", home.text("hero.last")]}
                systems={systems}
                tests={PGTAP_TESTS}
                demoHref={cta.href}
              />
            ) : null}
            {c.shown.map((x) => (
              <Stage key={x.key} defer={SENT.has(x.key) ? undefined : DEFER[x.key]}>
                {SECTIONS[x.key as SectionKey]}
              </Stage>
            ))}
          </section>
        ))}
      </main>
      <TideReveal />
      <EdgeNav items={walk.map(({ label, href }) => ({ label, href }))} />
      <BackToTop />
      <CrocAssistant
        facts={CROC_FACTS}
        className="house-helper max-sm:bottom-3 max-sm:left-3 max-sm:[&>button]:size-12 max-sm:[&>button>svg]:size-12"
      />
      <div data-tour-root className="deep">
        {/* its own boundary: the footer's code loads and hydrates after the hero, not with it */}
        <Suspense>
          <SiteFooter />
        </Suspense>
        <ReplayIntro />
      </div>
    </div>
  );
}
