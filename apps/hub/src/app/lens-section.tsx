import { CurvedLens } from "./lazy";
import { appUrl } from "@/lib/apps";
import { ROOMS } from "@/lib/house";
import { subsystems } from "@/lib/subsystems";

/** Section 2: every system as its room in the house, through a curved lens; the centred card opens the app. */
export function LensSection() {
  const slides = ROOMS.flatMap(({ slug, place }) => {
    const s = subsystems.find((x) => x.slug === slug);
    return s
      ? [{ title: s.name, kicker: place, image: `/house/night-${slug}.webp`, href: appUrl(slug) }]
      : [];
  });
  return (
    <section
      id="lens"
      aria-label="ระบบย่อย"
      className="flex h-[min(48rem,100svh)] min-h-[44rem] flex-col bg-[var(--em-ink-975)] text-[var(--em-ink-50)]"
    >
      <h2 className="text-balance px-5 pt-14 text-3xl font-semibold leading-tight sm:text-4xl landscape:px-[max(4%,calc(50%-50rem))]">
        <span className="inline-block">ครบทั้ง {slides.length} ระบบ</span>{" "}
        <span className="inline-block">เลือกห้องแล้วเข้าไปได้เลย</span>
      </h2>
      <CurvedLens
        slides={slides}
        label="กดภาพตรงกลางเพื่อเปิดระบบ"
        name="ระบบย่อย"
        className="hub-lens min-h-0 flex-1 pt-3"
      />
    </section>
  );
}
