import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { StackLogo } from "@empire/ui";
import { notFound } from "next/navigation";
import { appUrl } from "@/lib/apps";
import { WORK, workBySlug } from "@/lib/work";
import { Phones, SiteFooter } from "../../sections";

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

const EYEBROW = "font-mono text-xs uppercase tracking-[0.2em]";
// Thai labels: never mono or letter-spaced
const LABEL = "text-sm font-bold text-muted-foreground";

export default async function WorkPage({ params }: PageProps<"/work/[slug]">) {
  const { slug } = await params;
  const at = WORK.findIndex((w) => w.slug === slug);
  const w = WORK[at];
  if (!w) notFound();
  const url = appUrl(w.slug);
  const prev = WORK[(at - 1 + WORK.length) % WORK.length];
  const next = WORK[(at + 1) % WORK.length];
  return (
    <>
      <main className="mx-auto max-w-6xl px-4 pb-24 sm:px-6">
        <nav className="flex items-center justify-between gap-4 py-5 text-sm">
          <Link href="/" className="flex items-center gap-2.5 font-heading font-bold">
            <Image
              src="/crocwork-logo-sm.webp"
              alt=""
              width={28}
              height={32}
              className="h-8 w-auto"
            />
            crocwork.studio
          </Link>
          <Link href="/#subsystems" className="font-semibold hover:underline">
            ← ผลงานทั้งหมด
          </Link>
        </nav>

        <article>
          <header className="grid items-center gap-10 border-b pb-16 pt-8 lg:grid-cols-2">
            <div className="flex flex-col gap-5">
              <p className={`${EYEBROW} cw-blue`}>case study · {w.tag}</p>
              <h1 className="pk-depth text-5xl font-black leading-[1.05] tracking-tight sm:text-7xl">
                {w.title}
              </h1>
              <p className="text-xl">{w.pitch}</p>
              <p className="flex flex-wrap gap-2 text-xs">
                <span
                  className={`border px-2 py-1 font-medium ${url ? "text-success" : "text-warning"}`}
                >
                  {url ? "● เปิดใช้แล้ว" : "◐ กำลังทำ"}
                </span>
              </p>
              {url && (
                <a
                  href={`/go/${w.slug}`}
                  className="cw-btn-blue inline-flex min-h-11 w-fit items-center px-5 font-bold"
                >
                  เปิด {w.title} ↗
                </a>
              )}
            </div>
            <Phones shots={w.shots} flip={false} hue={w.hue} seed={at * 4 + 2} />
          </header>

          <div className="grid gap-12 py-16 lg:grid-cols-[1.4fr_1fr]">
            <section className="flex flex-col gap-4">
              <h2 className={LABEL}>เบื้องหลัง</h2>
              <p className="text-lg leading-relaxed">{w.detail}</p>
              <p className="flex gap-3">
                <span className="text-sm font-bold cw-blue">จุดเด่น</span>
                {w.label}
              </p>
            </section>
            <section className="flex flex-col gap-4">
              <h2 className={LABEL}>สร้างด้วย</h2>
              <ul className="flex flex-wrap gap-2">
                {w.stack.map((s) => (
                  <li
                    key={s}
                    className="cw-glass inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm"
                  >
                    <StackLogo name={s} />
                    {s}
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {w.desktop && (
            <figure className="flex flex-col gap-3">
              <Image
                src={w.desktop}
                alt={`หน้าจอจริงของ ${w.title} บนเดสก์ท็อป`}
                width={2880}
                height={1800}
                sizes="(min-width: 1152px) 1104px, 100vw"
                className="w-full rounded-xl border shadow-lg"
              />
              <figcaption className="text-sm text-muted-foreground">
                หน้าจอจริงบนเดสก์ท็อป ไม่ใช่ภาพตัวอย่าง
              </figcaption>
            </figure>
          )}
        </article>

        <nav
          aria-label="ผลงานอื่น"
          className="mt-20 grid gap-4 border-t pt-10 text-sm sm:grid-cols-2"
        >
          {prev && (
            <a href={`/work/${prev.slug}`} className="flex flex-col gap-1 hover:underline">
              <span className="text-muted-foreground">← ก่อนหน้า</span>
              <span className="text-xl font-black">{prev.title}</span>
            </a>
          )}
          {next && (
            <a
              href={`/work/${next.slug}`}
              className="flex flex-col gap-1 hover:underline sm:items-end sm:text-right"
            >
              <span className="text-muted-foreground">ถัดไป →</span>
              <span className="text-xl font-black">{next.title}</span>
            </a>
          )}
        </nav>
      </main>
      <SiteFooter />
    </>
  );
}
