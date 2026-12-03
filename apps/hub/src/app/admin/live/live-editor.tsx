"use client";

import { Button } from "@empire/ui";
import { Monitor, MousePointerClick, Smartphone } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { saveText, type SaveState } from "../actions";
import { ReleasePanel, type Release } from "../content/release-panel";
import { cardKey } from "../card-key";
import { SectionCard, type SectionCardProps } from "../editor";
import { Toast } from "../toast";
import { findTexts, words } from "./match";

export type LiveText = { key: string; live: string; draft: string };

type Props = {
  app: string;
  page: string;
  src: string;
  texts: LiveText[];
  cards: SectionCardProps[];
  pending: string[];
  releases: Release[];
};

const EDIT_STYLE = "outline: 2px dashed var(--em-blue-500); outline-offset: 2px; cursor: text;";

/**
 * The real page in a frame (same origin, so we can reach into it) beside the section cards and
 * the publish panel. In edit mode each text field the page shows gets a dashed outline; typing over
 * it saves to the draft. The frame shows what is published, with the draft's words laid on top.
 */
export function LiveEditor({ app, page, src, texts, cards, pending, releases }: Props) {
  const router = useRouter();
  const frame = useRef<HTMLIFrameElement>(null);
  // field key -> its element in the framed page, found once per load
  const spots = useRef(new Map<string, HTMLElement>());
  const latest = useRef(texts);
  // frame documents that already have our listeners (onLoad and the effect below can both run)
  const wired = useRef(new WeakSet<Document>());
  const [phone, setPhone] = useState(false);
  const [editing, setEditing] = useState(false);
  // the frame's handlers outlive renders, so they read edit mode from here
  const editRef = useRef(false);
  const [found, setFound] = useState<number | null>(null);
  const [state, setState] = useState<SaveState>(null);

  // find each text on the framed page, by its published words or the draft already laid on top
  const scan = () => {
    const doc = frame.current?.contentDocument;
    if (!doc?.body) return;
    const map = findTexts(
      doc.body,
      latest.current.flatMap((t) => [t.live, t.draft]),
      // hidden menus and screen-reader copies (sr-only, 1px) are not what people see
      (el) => el.getBoundingClientRect().width > 1,
    );
    spots.current = new Map();
    for (const t of latest.current) {
      const el = map.get(words(t.live)) ?? map.get(words(t.draft));
      if (!el) continue;
      el.dataset.cmsKey = t.key;
      el.dataset.cmsStyle ??= el.getAttribute("style") ?? "";
      spots.current.set(t.key, el);
    }
    setFound(spots.current.size);
  };

  // the draft's words over the published ones, and the edit outlines on or off
  const paint = () => {
    // the page re-renders parts of itself (late sections, hydration), which drops our marks
    if ([...spots.current.values()].some((el) => !el.isConnected)) scan();
    for (const t of latest.current) {
      const el = spots.current.get(t.key);
      if (!el?.isConnected) continue;
      if (el.ownerDocument.activeElement !== el && words(el.textContent) !== words(t.draft))
        el.textContent = t.draft;
      if (editRef.current) {
        el.contentEditable = "plaintext-only";
        el.setAttribute("style", `${el.dataset.cmsStyle ?? ""};${EDIT_STYLE}`);
      } else {
        el.removeAttribute("contenteditable");
        el.setAttribute("style", el.dataset.cmsStyle ?? "");
      }
    }
  };

  const save = async (el: HTMLElement, key: string) => {
    const t = latest.current.find((x) => x.key === key);
    const text = words(el.textContent);
    if (!t || text === words(t.draft)) return;
    const res = await saveText({ app, page, key, text });
    setState(res);
    if (!res?.ok) el.textContent = t.draft;
    router.refresh();
  };

  const onLoad = () => {
    const doc = frame.current?.contentDocument;
    if (!doc || wired.current.has(doc)) return;
    wired.current.add(doc);
    // let the framed page hydrate first, or React would replace the nodes we hold
    setTimeout(() => {
      scan();
      // in edit mode a click types, it does not follow links or press buttons
      doc.addEventListener(
        "click",
        (e) => {
          if (!editRef.current) return;
          if ((e.target as Element).closest("a, button, summary, label")) e.preventDefault();
        },
        true,
      );
      doc.addEventListener("keydown", (e) => {
        const el = e.target as HTMLElement;
        const key = el.dataset.cmsKey;
        if (!key) return;
        if (e.key === "Enter") {
          e.preventDefault();
          el.blur();
        } else if (e.key === "Escape") {
          el.textContent = latest.current.find((t) => t.key === key)?.draft ?? el.textContent;
          el.blur();
        }
      });
      doc.addEventListener("focusout", (e) => {
        const el = e.target as HTMLElement;
        const key = el.dataset.cmsKey;
        if (key) void save(el, key);
      });
      // sections mount when scrolled near and unmount when far (Stage), so look again once the
      // page settles; not while typing, the half-typed words would match nothing
      let settle = 0;
      new MutationObserver(() => {
        clearTimeout(settle);
        settle = window.setTimeout(() => {
          if ((doc.activeElement as HTMLElement | null)?.dataset.cmsKey) return;
          scan();
          paint();
        }, 300);
      }).observe(doc.body, { childList: true, subtree: true });
      paint();
    }, 800);
  };

  useEffect(() => {
    latest.current = texts;
    editRef.current = editing;
    // a cached frame can finish loading before React hydrates, and then onLoad never fires
    const doc = frame.current?.contentDocument;
    if (doc?.readyState === "complete" && doc.URL !== "about:blank") onLoad();
    paint();
  });

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start">
      <div className="grid gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant={editing ? "default" : "outline"}
            aria-pressed={editing}
            onClick={() => {
              // sections that mounted late (below the fold) get found when editing starts
              if (!editing) scan();
              setEditing(!editing);
            }}
          >
            <MousePointerClick aria-hidden className="size-4" />
            {editing ? "กำลังแก้ข้อความ" : "แก้ข้อความบนหน้า"}
          </Button>
          <div role="group" aria-label="ขนาดจอ" className="flex gap-1">
            <Button
              type="button"
              size="icon"
              variant={phone ? "default" : "outline"}
              aria-pressed={phone}
              aria-label="มือถือ"
              onClick={() => setPhone(true)}
            >
              <Smartphone aria-hidden className="size-4" />
            </Button>
            <Button
              type="button"
              size="icon"
              variant={phone ? "outline" : "default"}
              aria-pressed={!phone}
              aria-label="จอกว้าง"
              onClick={() => setPhone(false)}
            >
              <Monitor aria-hidden className="size-4" />
            </Button>
          </div>
          <p className="text-sm text-muted-foreground" aria-live="polite">
            {found === null
              ? "กำลังโหลดหน้า"
              : `ช่วงที่เห็นแก้บนหน้าได้ ${found} จาก ${texts.length} ข้อความ เลื่อนดูส่วนอื่น หรือแก้ที่แผงขวา`}
          </p>
        </div>
        <div className="overflow-hidden rounded-xl border bg-muted/40">
          <iframe
            // a new release reloads the frame, so it shows what was just published
            key={releases[0]?.id ?? 0}
            ref={frame}
            src={src}
            title="หน้าเว็บจริง"
            onLoad={onLoad}
            className={`mx-auto block h-[75vh] bg-background ${phone ? "w-[390px] max-w-full" : "w-full"}`}
          />
        </div>
      </div>
      <div className="grid gap-4 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto">
        <ReleasePanel app={app} page={page} pending={pending} releases={releases} />
        {cards.map((c) => (
          <SectionCard key={cardKey(c)} {...c} />
        ))}
      </div>
      <Toast state={state} />
    </div>
  );
}
