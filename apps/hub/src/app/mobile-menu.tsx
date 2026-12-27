"use client";

import { AmbienceButton, LiquidThemeToggle } from "@empire/ui";
import { ArrowRight, Menu, X } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";

/**
 * Hamburger for phones and portrait iPad (< lg). A native <dialog>: Escape, focus trap and
 * focus return come from the browser; the sheet slides down with a transform-only animation.
 */
export function MobileMenu({
  items,
  cta,
  initialTheme,
}: {
  items: readonly {
    href: string;
    label: string;
    links: readonly { href: string; label: string }[];
  }[];
  cta: { href: string; label: string };
  /** The theme the server read from the cookie (undefined for "system"). */
  initialTheme?: "light" | "dark";
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const close = () => ref.current?.close();
  const domain = process.env.NEXT_PUBLIC_COOKIE_DOMAIN;

  return (
    <>
      <button
        type="button"
        aria-label="เปิดเมนู"
        aria-haspopup="dialog"
        onClick={() => ref.current?.showModal()}
        className="grid size-10 place-items-center rounded-full border border-border lg:hidden"
      >
        <Menu aria-hidden className="size-5" />
      </button>
      <dialog
        ref={ref}
        aria-label="เมนู"
        // a click on the backdrop lands on the <dialog> itself
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
        className="em-sheet m-0 mt-0 h-auto max-h-dvh w-full max-w-none bg-background p-0 text-foreground backdrop:bg-black/50 backdrop:backdrop-blur-sm lg:hidden"
      >
        <div className="flex items-center justify-between border-b px-4 py-3">
          <span className="font-heading text-lg font-semibold">crocwork.studio</span>
          <button
            type="button"
            aria-label="ปิดเมนู"
            onClick={close}
            className="grid size-10 place-items-center rounded-full border border-border"
          >
            <X aria-hidden className="size-5" />
          </button>
        </div>
        <nav aria-label="เมนูหลัก" className="px-4 py-2">
          <ul>
            {items.map((item, i) => (
              <li
                key={item.href}
                className="em-sheet-item border-b py-2"
                style={{ animationDelay: `${String(60 + i * 45)}ms` }}
              >
                <a
                  href={item.href}
                  onClick={close}
                  className="flex items-baseline justify-between py-2 text-2xl font-semibold"
                >
                  {item.label}
                  <span className="text-sm font-normal tabular-nums text-muted-foreground">
                    0{i + 1}
                  </span>
                </a>
                {item.links.length > 0 ? (
                  <ul className="flex flex-wrap gap-x-5">
                    {item.links.map((x) => (
                      <li key={x.href}>
                        <Link
                          href={x.href}
                          onClick={close}
                          className="flex min-h-11 items-center text-[0.9375rem] text-muted-foreground"
                        >
                          {x.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-2 px-4 pb-6 pt-3">
          <LiquidThemeToggle cookieDomain={domain} size={36} initial={initialTheme} />
          <AmbienceButton cookieDomain={domain} />
          <Link href={cta.href} onClick={close} className="cw-btn ml-auto h-11 px-5 text-sm">
            {cta.label}
            <ArrowRight aria-hidden strokeWidth={1.5} className="size-[1.125rem]" />
          </Link>
        </div>
      </dialog>
    </>
  );
}
