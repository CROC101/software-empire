import Image from "next/image";
import Link from "next/link";
import { Moustache } from "./moustache";

type Action = { label: string; href: string };

/** The studio at night: one drawn scene fills the first screen, the words sit on its empty wall. */
export function Hero({
  lines,
  text,
  primary,
  secondary,
}: {
  lines: [string, string, string];
  text: string;
  primary: Action;
  secondary: Action;
}) {
  return (
    <section
      id="top"
      className="relative isolate flex min-h-[calc(100svh-4rem)] flex-col overflow-clip bg-[var(--em-ink-975)] text-[var(--em-ink-0)] lg:justify-center"
    >
      <div className="mx-auto w-full max-w-6xl px-4 pt-12 sm:px-6 lg:pb-24 lg:pt-0">
        <h1 className="font-heading text-[2.75rem] font-semibold leading-[1.3] sm:text-6xl sm:leading-[1.3] xl:text-7xl xl:leading-[1.3]">
          {lines[0]}
          <br />
          {lines[1]}
          <br />
          <span className="relative inline-block pb-6 sm:pb-8">
            {lines[2]}
            <Moustache className="absolute bottom-0 left-0 h-5 w-auto text-[var(--em-gold-300)] sm:h-7" />
          </span>
        </h1>
        <p className="mt-6 max-w-md text-base lg:max-w-xs leading-relaxed text-[var(--em-ink-300)] sm:text-lg">
          {text}
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href={primary.href}
            className="inline-flex h-12 items-center rounded-lg bg-[var(--em-ink-0)] px-6 font-semibold text-[var(--em-ink-975)] transition-colors hover:bg-[var(--em-ink-300)]"
          >
            {primary.label}
          </Link>
          <Link
            href={secondary.href}
            className="inline-flex h-12 items-center rounded-lg border border-[color-mix(in_oklab,var(--em-ink-0)_24%,transparent)] px-6 font-medium transition-colors hover:bg-[color-mix(in_oklab,var(--em-ink-0)_10%,transparent)]"
          >
            {secondary.label}
          </Link>
        </div>
      </div>
      {/* a phone stacks: the desk stands under the words and its wall fades into the page */}
      <div className="relative -z-10 mt-4 min-h-80 flex-1 max-lg:[mask-image:linear-gradient(transparent,black_30%)] lg:absolute lg:inset-0 lg:mt-0">
        <Image
          src="/scenes/hero.webp"
          alt="จระเข้มีหนวดนั่งพิมพ์งานที่โต๊ะไม้ใต้โคมไฟ กลางคืน มีกระดาษปลิวรอบห้อง"
          fill
          priority
          sizes="(min-width: 64rem) 100vw, 200vw"
          className="object-cover object-[94%_100%]"
        />
      </div>
    </section>
  );
}
