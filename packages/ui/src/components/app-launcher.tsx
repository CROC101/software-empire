"use client";

import {
  complete,
  emptyMemory,
  learn,
  parseMemory,
  rank,
  type SuggestItem,
} from "@empire/core/suggest";
import { Grip, Search } from "lucide-react";
import * as React from "react";
import { cn } from "../lib/cn";
import { useSectionSpy } from "../lib/use-section-spy";

/**
 * App launcher: a Google-style nine-dot button that opens a glass panel to get anywhere fast.
 * A search box on top filters everything at once; below it, jump links to every part of the page
 * (in page order), the studio's apps (open ones link, others show dimmed) and a few useful links.
 * Ctrl/⌘ K or "/" opens it from anywhere; Enter takes the first match.
 *
 * The search learns from the person using it, on their device only (localStorage, no server):
 * results are ranked by text match + what they open often + what they opened after typing
 * something like this before; grey ghost text completes the query (Tab or → takes it), and with
 * nothing typed a "used often" row shows their usual places. Engine: @empire/core/suggest.
 *
 * It follows the reader: the section crossing the middle of the screen is "now" (one
 * IntersectionObserver, no scroll handlers). The closed button fills with water to that point of
 * the page, a ring shows the same, and the panel opens on that section, lit and scrolled to.
 *
 * Native popover: light dismiss, Escape and focus return come from the browser. When the page
 * has several launchers (desktop and phone headers), only the visible one answers the shortcut.
 * Styles: `.lgn-*` in styles.css.
 */

export type LauncherApp = {
  slug: string;
  name: string;
  href: string;
  icon: React.ReactNode;
  /** A palette token for the tile, e.g. "var(--em-violet-600)". */
  accent: string;
  /** Not open yet: shown dimmed, not a link. */
  soon?: boolean;
};

export type LauncherLink = {
  href: string;
  label: string;
  icon?: React.ReactNode;
  /** Extra words that should find it, e.g. "price ราคา". */
  keywords?: string;
};

const toItem = (l: LauncherLink): SuggestItem & { link: LauncherLink } => ({
  id: l.href,
  text: [l.label, l.keywords, l.href],
  link: l,
});

/** This device's search memory, kept per launcher key; private browsing just starts empty. */
export function useSuggestMemory(key = "em-suggest") {
  const [memory, setMemory] = React.useState(emptyMemory);
  React.useEffect(() => {
    try {
      setMemory(parseMemory(localStorage.getItem(key)));
    } catch {
      /* storage blocked */
    }
  }, [key]);
  const remember = React.useCallback(
    (id: string, query: string) => {
      setMemory((m) => {
        let next = learn(m, id, query);
        try {
          // the other launcher on the page (desktop/phone header) may have learned too
          const stored = localStorage.getItem(key);
          if (stored) next = learn(parseMemory(stored), id, query);
          localStorage.setItem(key, JSON.stringify(next));
        } catch {
          /* storage blocked or full: still learns for this visit */
        }
        return next;
      });
    },
    [key],
  );
  return [memory, remember] as const;
}

export function AppLauncher({
  apps,
  sections = [],
  links = [],
  more = [],
  label,
  soonLabel,
  labels = {},
  memoryKey = "em-suggest",
  navigate,
  hotkey = true,
  glyph,
  className,
}: {
  apps: readonly LauncherApp[];
  /** Parts of the current page, in order, e.g. { href: "#faq", label: "คำถาม" }. */
  sections?: readonly LauncherLink[];
  /** Other useful links (contact, source code…). */
  links?: readonly LauncherLink[];
  /** Pages found only by typing (case studies, news…), listed with the links. */
  more?: readonly LauncherLink[];
  /** Name of the button and the panel, e.g. "ทางลัด". */
  label: string;
  soonLabel: string;
  labels?: {
    search?: string;
    sections?: string;
    apps?: string;
    links?: string;
    empty?: string;
    /** Before the current section's name, e.g. "ตอนนี้อยู่ที่". */
    now?: string;
    /** The row of places this person opens most, e.g. "ใช้บ่อย". */
    often?: string;
  };
  /** localStorage key for what the search has learned; one per site. */
  memoryKey?: string;
  /** Single-page apps: open same-site paths ("/feed") with the router instead of reloading. */
  navigate?: (href: string) => void;
  /** false: Ctrl K and / stay with the app's own search (toolboxes has its tool palette) */
  hotkey?: boolean;
  /** the button's icon; the nine dots by default */
  glyph?: React.ReactNode;
  className?: string;
}) {
  const id = `lgn-apps-${React.useId().replace(/:/g, "")}`;
  const panel = React.useRef<HTMLDivElement>(null);
  const input = React.useRef<HTMLInputElement>(null);
  const [q, setQ] = React.useState("");
  const [now, setNow] = React.useState<string>();
  const query = q.trim().toLowerCase();
  const [memory, remember] = useSuggestMemory(memoryKey);

  // the section crossing the middle of the screen is the one being read
  const ids = sections.flatMap((s) => (s.href.startsWith("#") ? [s.href.slice(1)] : []));
  useSectionSpy(ids, "-50% 0px -50% 0px", setNow);

  React.useEffect(() => {
    const el = panel.current;
    if (!el) return;
    const onKey = (e: KeyboardEvent) => {
      if (!hotkey) return;
      const typing =
        e.target instanceof HTMLElement &&
        (e.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName));
      const combo = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k";
      if (!combo && (e.key !== "/" || typing)) return;
      // the launcher in the hidden header (desktop vs phone) stays out of it
      const button = document.querySelector<HTMLElement>(`[popovertarget="${id}"]`);
      if (!button?.offsetParent) return;
      e.preventDefault();
      el.togglePopover();
    };
    const onToggle = (e: Event) => {
      if ((e as ToggleEvent).newState === "open") {
        setQ("");
        input.current?.focus();
        // open on the current section: centre it in the list (the list only, never the page)
        const scroller = el.querySelector<HTMLElement>(".lgn-scroll");
        const item = el.querySelector<HTMLElement>('[aria-current="location"]');
        if (scroller && item) {
          const delta = item.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
          scroller.scrollTop += delta - scroller.clientHeight / 2 + item.offsetHeight / 2;
        }
      }
    };
    window.addEventListener("keydown", onKey);
    el.addEventListener("toggle", onToggle);
    return () => {
      window.removeEventListener("keydown", onKey);
      el.removeEventListener("toggle", onToggle);
    };
  }, [id, hotkey]);

  const close = () => panel.current?.hidePopover();
  // what was typed when something is opened is the training example
  const opened = (href: string, e?: React.MouseEvent) => {
    remember(href, q);
    close();
    // a plain click on an in-app path: let the router take it (new tab / ctrl-click still work)
    if (navigate && e && href.startsWith("/") && !(e.ctrlKey || e.metaKey || e.shiftKey)) {
      e.preventDefault();
      navigate(href);
    }
  };

  const sectionItems = sections.map(toItem);
  const linkItems = links.map(toItem);
  const moreItems = more.map(toItem);
  const appItems = apps.map((a) => ({ id: a.href, text: [a.name, a.slug], app: a }));
  // nothing typed: page order; typing: best first
  const shownSections = query ? rank(sectionItems, q, memory).map((r) => r.item.link) : sections;
  const shownApps = query ? rank(appItems, q, memory).map((r) => r.item.app) : apps;
  const shownLinks = query
    ? rank([...linkItems, ...moreItems], q, memory).map((r) => r.item.link)
    : links;
  const none = !shownSections.length && !shownApps.length && !shownLinks.length;
  const ghost = complete(q, [...sectionItems, ...appItems, ...linkItems, ...moreItems], memory);
  const often = query
    ? []
    : rank([...sectionItems, ...linkItems, ...moreItems], "", memory)
        .slice(0, 4)
        .map((r) => r.item.link);
  const at = sections.findIndex((s) => s.href === `#${now ?? ""}`);
  const current = sections[at];
  // how far down the page, 0..1, by section (the water level in the button)
  const progress = at < 0 ? 0 : (at + 1) / sections.length;

  // Thai headings: never letter-spaced or set in mono
  const head = (text?: string) =>
    text && (
      <p className="mb-1.5 mt-3 px-1 text-xs font-bold text-muted-foreground first:mt-0">{text}</p>
    );

  return (
    <>
      <button
        type="button"
        popoverTarget={id}
        aria-label={current ? `${label} · ${labels.now ?? ""} ${current.label}` : label}
        title={`${current ? current.label : label}${hotkey ? " (Ctrl K)" : ""}`}
        className={cn("lgn-launch", className)}
        style={{ "--lgn-p": progress } as React.CSSProperties}
      >
        <span aria-hidden className="lgn-fill" />
        <svg aria-hidden viewBox="0 0 36 36" className="lgn-ring">
          <circle cx="18" cy="18" r="16.5" pathLength="1" />
        </svg>
        {glyph ?? <Grip aria-hidden className="relative size-[18px]" strokeWidth={2.4} />}
      </button>
      <div ref={panel} id={id} popover="auto" className="lgn-apps" aria-label={label}>
        <form
          role="search"
          className="lgn-search"
          onSubmit={(e) => {
            e.preventDefault();
            // Enter: the first thing that matches
            const first = panel.current?.querySelector<HTMLAnchorElement>("a.lgn-hit");
            first?.click();
          }}
        >
          <Search aria-hidden className="size-4 shrink-0 text-muted-foreground" />
          <span className="relative flex min-w-0 flex-1">
            {/* the guessed rest of the query, drawn behind the input */}
            <span aria-hidden className="lgn-ghost">
              <span className="invisible">{q}</span>
              {ghost.slice(q.length)}
            </span>
            <input
              ref={input}
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
              }}
              onKeyDown={(e) => {
                const atEnd = e.currentTarget.selectionStart === q.length;
                if (ghost && (e.key === "Tab" || (e.key === "ArrowRight" && atEnd))) {
                  e.preventDefault();
                  setQ(ghost);
                }
              }}
              placeholder={labels.search ?? label}
              aria-label={labels.search ?? label}
              aria-autocomplete="both"
              autoComplete="off"
              className="relative min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
          </span>
          {hotkey && <kbd className="lgn-kbd">Ctrl K</kbd>}
        </form>

        {current && !query && (
          <a
            href={current.href}
            onClick={close}
            className="lgn-now"
            style={{ "--lgn-p": progress } as React.CSSProperties}
          >
            <span className="lgn-now-text">
              <span className="text-muted-foreground">{labels.now}</span>{" "}
              <span className="font-bold">{current.label}</span>
            </span>
            <span className="lgn-now-count">
              {at + 1}/{sections.length}
            </span>
            <span aria-hidden className="lgn-now-bar" />
          </a>
        )}

        <div className="lgn-scroll">
          {often.length > 0 && (
            <>
              {head(labels.often)}
              <ul className="mb-1 flex flex-wrap gap-1">
                {often.map((l) => (
                  <li key={l.href}>
                    <a
                      href={l.href}
                      onClick={(e) => opened(l.href, e)}
                      className="lgn-hit lgn-chip"
                    >
                      {l.label}
                    </a>
                  </li>
                ))}
              </ul>
            </>
          )}

          {shownSections.length > 0 && (
            <>
              {head(labels.sections)}
              <ul className="grid grid-cols-2 gap-1">
                {shownSections.map((s) => (
                  <li key={s.href}>
                    <a
                      href={s.href}
                      onClick={(e) => opened(s.href, e)}
                      aria-current={s.href === `#${now ?? ""}` ? "location" : undefined}
                      className="lgn-hit lgn-row"
                    >
                      {s.icon && (
                        <span aria-hidden className="lgn-ico">
                          {s.icon}
                        </span>
                      )}
                      <span className="truncate">{s.label}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </>
          )}

          {shownApps.length > 0 && (
            <>
              {head(labels.apps)}
              <ul className="grid grid-cols-4 gap-1">
                {shownApps.map((app) => {
                  const tile = (
                    <>
                      <span
                        aria-hidden
                        className="grid size-11 place-items-center overflow-hidden rounded-2xl text-white shadow-md [&_img]:size-full [&_svg]:size-5"
                        style={{
                          background: `linear-gradient(145deg, color-mix(in oklab, ${app.accent} 80%, white), ${app.accent})`,
                        }}
                      >
                        {app.icon}
                      </span>
                      <span className="line-clamp-2 text-center text-[11px] leading-tight font-semibold break-words">
                        {app.name}
                      </span>
                      {app.soon && (
                        <span className="-mt-1 text-[9px] text-muted-foreground">{soonLabel}</span>
                      )}
                    </>
                  );
                  return (
                    <li key={app.slug}>
                      {app.soon ? (
                        <span aria-disabled className="lgn-app opacity-45">
                          {tile}
                        </span>
                      ) : (
                        <a
                          href={app.href}
                          onClick={(e) => opened(app.href, e)}
                          className="lgn-hit lgn-app"
                        >
                          {tile}
                        </a>
                      )}
                    </li>
                  );
                })}
              </ul>
            </>
          )}

          {shownLinks.length > 0 && (
            <>
              {head(labels.links)}
              <ul className="flex flex-col gap-0.5">
                {shownLinks.map((l) => (
                  <li key={l.href}>
                    <a href={l.href} onClick={(e) => opened(l.href, e)} className="lgn-hit lgn-row">
                      {l.icon && (
                        <span aria-hidden className="lgn-ico">
                          {l.icon}
                        </span>
                      )}
                      <span className="truncate">{l.label}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </>
          )}

          {none && (
            <p className="px-1 py-6 text-center text-sm text-muted-foreground">{labels.empty}</p>
          )}
        </div>
      </div>
    </>
  );
}
