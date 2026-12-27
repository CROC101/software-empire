import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { PhoneFrame } from "@empire/ui";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { notFound } from "next/navigation";
import { Fragment } from "react";
import { appUrl } from "@/lib/apps";
import { FLOORS, ROOMS } from "@/lib/house";
import { phrases, WORK, workBySlug } from "@/lib/work";
import { LineHouse } from "../../house/line-house";
import { RoomView } from "../../house/room-view";
import { WindowMark } from "../../house/window-mark";
import { SiteFooter } from "../../sections";
import { ToolLogo } from "../../tool-logo";
import { PageBar } from "../../wordmark";
import "../../house/house.css";
import "./work.css";

// one page per case study, built ahead; any other slug is a 404
export const dynamicParams = false;

export function generateStaticParams() {
  return WORK.map((w) => ({ slug: w.slug }));
}

export async function generateMetadata({ params }: PageProps<"/work/[slug]">): Promise<Metadata> {
  const w = workBySlug((await params).slug);
  if (!w) return {};
  const image = {
    url: `/og/${w.slug}.jpg`,
    width: 1200,
    height: 630,
    alt: `${w.title}: ${w.pitch}`,
  };
  return {
    title: `${w.title} · ผลงาน`,
    description: w.pitch,
    alternates: { canonical: `/work/${w.slug}` },
    openGraph: {
      type: "article",
      url: `/work/${w.slug}`,
      title: `${w.title} · ผลงานของ crocwork studio`,
      description: w.pitch,
      images: [image],
    },
    twitter: { card: "summary_large_image", images: [image.url] },
  };
}

// the walk of the tour, past the rooms that have no case study
const WALK = ROOMS.flatMap(({ slug, place, floor }) => {
  const w = workBySlug(slug);
  return w ? [{ ...w, place: `${place} ${FLOORS[floor]}` }] : [];
});
const DOORS = Object.fromEntries(
  WALK.map((w) => [w.slug, { name: w.title, href: `/work/${w.slug}` }]),
);

// the words stand beside the room in the same two columns as everything below it
const COLUMNS = "grid gap-x-16 lg:grid-cols-[38fr_62fr]";
const ROW = `${COLUMNS} gap-y-3 border-t py-8`;
const LABEL = "font-medium text-muted-foreground";
const NEIGHBOUR =
  "font-heading text-lg font-semibold decoration-1 underline-offset-4 group-hover:underline lg:text-xl";

/** As inline blocks the phrases stay whole: a line ends at a space of the sentence. */
function Phrases({ text, className }: { text: string; className: string }) {
  return phrases(text).map((phrase) => (
    <Fragment key={phrase}>
      <span className={className}>{phrase}</span>{" "}
    </Fragment>
  ));
}

export default async function WorkPage({ params }: PageProps<"/work/[slug]">) {
  const { slug } = await params;
  const at = WALK.findIndex((w) => w.slug === slug);
  const w = WALK[at];
  if (!w) notFound();
  const url = appUrl(w.slug);
  const back = WALK.at(at - 1);
  const next = WALK[(at + 1) % WALK.length];
  return (
    <>
      <PageBar>
        <Link
          href="/#subsystems"
          className="flex min-h-11 items-center gap-1.5 font-medium hover:underline"
        >
          <ArrowLeft aria-hidden strokeWidth={1.5} className="size-4" /> ผลงานทั้งหมด
        </Link>
      </PageBar>
      <main className="px-5 pb-20 landscape:px-[max(4%,calc(50%-50rem))]">
        <article>
          <header className={`${COLUMNS} items-center gap-y-7 pb-14 pt-5 lg:pb-20 lg:pt-16`}>
            <figure className="lg:order-last">
              <div className="work-room work-hero">
                <RoomView
                  room={w.slug}
                  alt={`ห้องของ ${w.title} ในบ้านจระเข้`}
                  sizes="(min-width: 64rem) 58vw, 92vw"
                />
              </div>
              <figcaption className="mt-3 text-sm text-muted-foreground">{w.place}</figcaption>
            </figure>
            <div>
              <h1 className="font-heading text-[clamp(2.25rem,3.6vw,3.5rem)] font-semibold leading-[1.24] tracking-[-0.01em]">
                {w.title}
              </h1>
              <p className="mt-1 text-muted-foreground">case study · {w.tag}</p>
              <p className="mt-5 max-w-112 text-lg leading-[1.7] lg:text-xl lg:leading-[1.7]">
                <Phrases text={w.pitch} className="inline-block text-balance" />
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-4">
                {url && (
                  <a href={`/go/${w.slug}`} className="cw-btn h-12 gap-2 px-6">
                    เปิดห้องนี้ <span className="sr-only">{w.title}</span>
                    <ArrowUpRight aria-hidden strokeWidth={1.5} className="size-4.5" />
                  </a>
                )}
                <p>
                  <WindowMark lit={Boolean(url)} />
                  {url ? "เปิดใช้แล้ว" : "กำลังทำ"}
                </p>
              </div>
            </div>
          </header>

          <section className={ROW}>
            <h2 className={`${LABEL} lg:pt-1.5`}>เบื้องหลัง</h2>
            <p className="max-w-176 text-xl leading-[1.7] lg:text-2xl lg:leading-[1.7]">
              <Phrases text={w.detail} className="lg:inline-block" />
            </p>
          </section>
          <section className={ROW}>
            <h2 className={LABEL}>จุดเด่น</h2>
            <p>{w.label}</p>
          </section>
          <section className={`${ROW} pb-14 lg:pb-20`}>
            <h2 className={LABEL}>สร้างด้วย</h2>
            <ul className="flex max-w-176 flex-wrap gap-x-6 gap-y-3">
              {w.stack.map((s) => (
                <li key={s} className="inline-flex items-center gap-2">
                  <ToolLogo name={s} />
                  {s}
                </li>
              ))}
            </ul>
          </section>

          <div className="work-screens">
            <figure>
              <Image
                src={w.desktop}
                alt={`หน้าจอจริงของ ${w.title} บนเดสก์ท็อป`}
                width={2880}
                height={1800}
                sizes="(min-width: 48rem) 70vw, 92vw"
                className="w-full rounded-2xl outline outline-foreground/20"
              />
              <figcaption className="mt-3 text-sm text-muted-foreground">
                หน้าจอจริงบนเดสก์ท็อป ไม่ใช่ภาพตัวอย่าง
              </figcaption>
            </figure>
            {w.shots.map((shot) => (
              <PhoneFrame key={shot}>
                <Image
                  src={shot}
                  alt={`หน้าจอจริงของ ${w.title} บนมือถือ`}
                  fill
                  sizes="(min-width: 48rem) 21vw, 55vw"
                  className="object-cover object-top"
                />
              </PhoneFrame>
            ))}
          </div>
        </article>

        <nav aria-label="ผลงานอื่น" className="work-walk mt-20 border-t pt-10 lg:mt-24 lg:pt-12">
          {back && (
            <Link href={`/work/${back.slug}`} className="work-step group">
              <span className="work-room">
                <RoomView room={back.slug} alt="" sizes="(min-width: 64rem) 34vw, 46vw" />
              </span>
              <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <ArrowLeft aria-hidden strokeWidth={1.5} className="size-4" /> ห้องก่อนหน้า
              </span>
              <span className={NEIGHBOUR}>{back.title}</span>
            </Link>
          )}
          {next && (
            <Link href={`/work/${next.slug}`} className="work-step group">
              <span className="work-room">
                <RoomView room={next.slug} alt="" sizes="(min-width: 64rem) 34vw, 46vw" />
              </span>
              <span className="flex items-center justify-end gap-1.5 text-sm text-muted-foreground">
                ห้องถัดไป <ArrowRight aria-hidden strokeWidth={1.5} className="size-4" />
              </span>
              <span className={NEIGHBOUR}>{next.title}</span>
            </Link>
          )}
          <LineHouse lit={w.slug} rooms={DOORS} />
        </nav>
      </main>
      <SiteFooter />
    </>
  );
}
