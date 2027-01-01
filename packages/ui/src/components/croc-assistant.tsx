"use client";

import * as React from "react";
import { Send, X } from "lucide-react";
import { cn } from "../lib/cn";
import {
  answerFromSite,
  askOllama,
  nearestFacts,
  ollamaModel,
  stripThinking,
  systemPrompt,
  type CrocFact,
} from "../lib/croc-answer";
import {
  geminiState,
  hasWebGPU,
  loadGemini,
  loadWebAI,
  webAIChosen,
  WEB_MODEL_MB,
  type Ask,
} from "../lib/croc-local-ai";

export type { CrocFact };

/**
 * Croc assistant: a crocodile resting at the waterline in the corner; tap it and ask about the
 * site. Answers come from AI in the visitor's browser (Gemini Nano built into Chrome, or Qwen3 0.6B
 * loaded on their click), or their own Ollama when they connect it (always tried on localhost),
 * otherwise from `facts`, matched in the browser. Questions never leave the visitor's device.
 */

type Msg = { from: "croc" | "me"; text: string; href?: string };
type Mode = "site" | "checking" | "loading" | "gemini" | "web" | "ollama";

const LABEL: Record<Exclude<Mode, "loading">, string> = {
  site: "ตอบจากข้อมูลในเว็บนี้",
  checking: "กำลังหา AI ในเครื่อง...",
  gemini: "ตอบด้วย Gemini ใน Chrome ของคุณ ทำงานบนเครื่องคุณ",
  web: "ตอบด้วย AI ในเว็บ ทำงานบนเครื่องคุณ",
  ollama: "ตอบด้วย AI ในเครื่องคุณ (Ollama)",
};

// a public site asking for localhost makes Chrome ask the visitor for local network access,
// so only the visitor who opts in (or a page on localhost) ever sends that request
const OPT_IN = "em-croc-ollama";
const onLocalhost = () => ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
function optedIn() {
  try {
    return localStorage.getItem(OPT_IN) === "1";
  } catch {
    return false;
  }
}
function remember(on: boolean) {
  try {
    if (on) localStorage.setItem(OPT_IN, "1");
    else localStorage.removeItem(OPT_IN);
  } catch {
    // private window: the choice lasts for this page only
  }
}

// a question typed only in Latin letters gets the "do not know" in English
const UNKNOWN_EN = "I don't know that one yet. Please ask the site owner directly.";
const inEnglish = (q: string) => /[a-z]/i.test(q) && !/[\u0E00-\u0E7F]/.test(q);

/** The croc's head at the waterline, drawn from numbers, coloured by palette tokens. */
export function CrocHead({ className }: { className?: string }) {
  const id = React.useId();
  return (
    <svg viewBox="0 0 64 64" aria-hidden className={className}>
      <defs>
        <linearGradient id={`${id}-w`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: "var(--em-sky-500)" }} />
          <stop offset="0.5" style={{ stopColor: "var(--em-blue-500)" }} />
          <stop offset="1" style={{ stopColor: "var(--em-blue-700)" }} />
        </linearGradient>
      </defs>
      {/* snout and skull, facing left */}
      <path
        d="M5 42c0-6 6-9 13-9l14-1c6-4 18-5 25 0 3 2 4 6 4 10z"
        style={{ fill: "var(--em-croc-600)" }}
      />
      {/* nostrils */}
      <ellipse cx="11" cy="34" rx="4.5" ry="3" style={{ fill: "var(--em-croc-800)" }} />
      <circle cx="9.6" cy="33.4" r="0.9" style={{ fill: "var(--em-croc-950)" }} />
      <circle cx="12.4" cy="33.4" r="0.9" style={{ fill: "var(--em-croc-950)" }} />
      {/* scutes along the back */}
      <path d="M50 33l2-3 2 3zm5 1.5l1.8-2.6 1.6 3z" style={{ fill: "var(--em-croc-800)" }} />
      {/* eye mounds: gold eyes, slit pupils, a lid that blinks */}
      {[36, 46].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy="30" rx="5.6" ry="5" style={{ fill: "var(--em-croc-600)" }} />
          <circle cx={x} cy="30" r="3.2" style={{ fill: "var(--em-gold-300)" }} />
          <ellipse cx={x} cy="30" rx="0.8" ry="2.8" style={{ fill: "var(--em-ink-975)" }} />
          <ellipse
            className="em-croc-lid"
            cx={x}
            cy="30"
            rx="3.6"
            ry="3.6"
            style={{ fill: "var(--em-croc-800)", transform: "scaleY(0)" }}
          />
        </g>
      ))}
      {/* the water, with a V of wake ahead of the snout */}
      <path
        d="M0 41c5-2 9 2 14 0s9-2 14 0 9 2 14 0 9-2 14 0 6 1 8 0v23H0z"
        fill={`url(#${id}-w)`}
      />
      <path
        d="M3 44l-3 3m6-3l-2 6"
        style={{ stroke: "var(--em-ink-0)" }}
        strokeWidth="1"
        strokeLinecap="round"
        opacity="0.6"
      />
    </svg>
  );
}

export function CrocAssistant({
  facts,
  greeting = "สวัสดีครับ ผมเป็นจระเข้ประจำเว็บนี้ ถามเรื่องงาน ผลงาน หรือการติดต่อได้เลย",
  unknown = "เรื่องนี้ผมยังไม่รู้ครับ ลองถามเจ้าของเว็บโดยตรงดีกว่า",
  contactHref = "#contact",
  more = "อ่านต่อ",
  className,
}: {
  facts: readonly CrocFact[];
  greeting?: string;
  unknown?: string;
  contactHref?: string;
  /** the link under an answer */
  more?: string;
  className?: string;
}) {
  const [open, setOpen] = React.useState(false);
  const [msgs, setMsgs] = React.useState<Msg[]>([{ from: "croc", text: greeting }]);
  const [busy, setBusy] = React.useState(false);
  const [mode, setMode] = React.useState<Mode>("site");
  const [loaded, setLoaded] = React.useState(0);
  const [gemini, setGemini] = React.useState<"ready" | "download" | null>(null);
  const ai = React.useRef<Ask | null>(null);
  const tried = React.useRef(false);
  const input = React.useRef<HTMLInputElement>(null);
  const list = React.useRef<HTMLOListElement>(null);
  const toggle = React.useRef<HTMLButtonElement>(null);
  const panelId = React.useId();

  const connect = React.useCallback(async (manual: boolean) => {
    setMode("checking");
    const name = await ollamaModel();
    ai.current = name ? (system, q) => askOllama(name, system, q) : null;
    setMode(name ? "ollama" : "site");
    if (manual) {
      remember(!!name);
      if (!name)
        setMsgs((m) => [
          ...m,
          {
            from: "croc",
            text: "ยังต่อ Ollama ในเครื่องนี้ไม่ได้ครับ เปิด Ollama และอนุญาตเว็บนี้ใน OLLAMA_ORIGINS ก่อน ระหว่างนี้ผมตอบจากข้อมูลในเว็บให้",
          },
        ]);
    }
  }, []);

  const startWebAI = React.useCallback(async (manual: boolean) => {
    setMode("loading");
    setLoaded(0);
    try {
      ai.current = await loadWebAI(setLoaded);
      setMode("web");
    } catch {
      ai.current = null;
      setMode("site");
      if (manual)
        setMsgs((m) => [
          ...m,
          {
            from: "croc",
            text: "เปิด AI ในเว็บไม่สำเร็จครับ การ์ดจอหรือหน่วยความจำของเครื่องนี้อาจไม่พอ ระหว่างนี้ผมตอบจากข้อมูลในเว็บให้",
          },
        ]);
    }
  }, []);

  const startGemini = React.useCallback(async (manual: boolean) => {
    setMode("loading");
    setLoaded(0);
    try {
      ai.current = await loadGemini(setLoaded);
      setMode("gemini");
    } catch (cause) {
      console.warn("croc Gemini:", cause);
      ai.current = null;
      setMode("site");
      if (manual)
        setMsgs((m) => [
          ...m,
          {
            from: "croc",
            text: "เปิด Gemini ใน Chrome ไม่สำเร็จครับ ระหว่างนี้ผมตอบจากข้อมูลในเว็บให้",
          },
        ]);
    }
  }, []);

  // the AI the visitor already has or chose, without downloading anything they did not ask for
  const pickAI = React.useCallback(async () => {
    const state = await geminiState();
    setGemini(state);
    if (state === "ready") void startGemini(false);
    else if (webAIChosen() && hasWebGPU()) void startWebAI(false);
    else if (onLocalhost() || optedIn()) void connect(false);
  }, [connect, startGemini, startWebAI]);

  React.useEffect(() => {
    if (!open) return;
    // phones would raise the keyboard over the suggested questions
    if (matchMedia("(pointer: fine)").matches) input.current?.focus();
    if (!tried.current) {
      tried.current = true;
      void pickAI();
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      toggle.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, pickAI]);

  React.useEffect(() => {
    list.current?.lastElementChild?.scrollIntoView({ block: "nearest" });
  }, [msgs, busy]);

  async function ask(question: string) {
    const q = question.trim();
    if (!q || busy) return;
    setMsgs((m) => [...m, { from: "me", text: q }]);
    setBusy(true);
    const fact = answerFromSite(facts, q);
    const raw = await ai.current?.(systemPrompt(nearestFacts(facts, q)), q);
    const said = raw ? stripThinking(raw) : null;
    const reply: Msg = said
      ? { from: "croc", text: said, href: fact?.href }
      : fact
        ? { from: "croc", text: fact.a, href: fact.href }
        : { from: "croc", text: inEnglish(q) ? UNKNOWN_EN : unknown, href: contactHref };
    setMsgs((m) => [...m, reply]);
    setBusy(false);
  }

  // after an answered question, suggest the next-closest facts (a short question can fit more
  // than one); after an unknown one, near matches are noise, so go back to the opening ones
  const said = new Set(msgs.map((m) => m.text));
  const last = msgs.findLast((m) => m.from === "me")?.text;
  const lost = [unknown, UNKNOWN_EN].includes(msgs.at(-1)?.text ?? "");
  const chips = (last && !lost ? nearestFacts(facts, last, 6) : facts)
    .filter((f) => !said.has(f.q) && !said.has(f.a))
    .slice(0, 3);

  return (
    <div className={cn("vt-top fixed bottom-6 left-4 z-40 sm:left-6", className)}>
      {open && (
        <section
          id={panelId}
          role="dialog"
          aria-label="ถามจระเข้"
          className="absolute bottom-16 left-0 flex max-h-[min(34rem,calc(100dvh-8rem))] w-[min(22rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-xl border border-border bg-background text-foreground shadow-xl"
        >
          <header className="flex items-center gap-3 border-b border-border px-4 py-3">
            <CrocHead className="size-9 shrink-0 rounded-full bg-muted" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">ถามจระเข้</p>
              <p className="text-xs text-muted-foreground" aria-live="polite">
                {mode === "loading"
                  ? `กำลังโหลด AI ${Math.round(loaded * 100)}% ระหว่างนี้ตอบจากข้อมูลในเว็บ`
                  : LABEL[mode]}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="ปิด"
              className="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <X aria-hidden className="size-4" />
            </button>
          </header>

          <ol ref={list} aria-live="polite" className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
            {msgs.map((m, i) => (
              <li key={i} className={cn("flex", m.from === "me" && "justify-end")}>
                <div
                  className={cn(
                    "max-w-[85%] whitespace-pre-line rounded-lg px-3 py-2 text-sm leading-relaxed",
                    m.from === "me" ? "bg-primary text-primary-foreground" : "bg-muted",
                  )}
                >
                  {m.text}
                  {m.href && (
                    <a
                      href={m.href}
                      onClick={() => m.href?.startsWith("#") && setOpen(false)}
                      className="mt-1 block text-xs font-medium underline underline-offset-2"
                    >
                      {m.text === UNKNOWN_EN
                        ? "Contact the owner"
                        : m.text === unknown
                          ? "ติดต่อเจ้าของเว็บ"
                          : more}
                    </a>
                  )}
                </div>
              </li>
            ))}
            {busy && <li className="text-xs text-muted-foreground">จระเข้กำลังคิด...</li>}
          </ol>

          {chips.length > 0 && (
            <div className="flex flex-wrap gap-2 px-4 pb-3">
              {chips.map((f) => (
                <button
                  key={f.q}
                  type="button"
                  disabled={busy}
                  onClick={() => void ask(f.q)}
                  className="rounded-full border border-border px-3 py-1 text-xs hover:bg-muted disabled:opacity-50"
                >
                  {f.q}
                </button>
              ))}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const el = input.current;
              if (!el) return;
              void ask(el.value);
              el.value = "";
            }}
            className="flex items-center gap-2 border-t border-border px-3 py-3"
          >
            <label htmlFor={`${panelId}-q`} className="sr-only">
              คำถาม
            </label>
            <input
              ref={input}
              id={`${panelId}-q`}
              autoComplete="off"
              maxLength={300}
              placeholder="พิมพ์คำถาม"
              className="h-10 min-w-0 flex-1 rounded-md border border-border bg-background px-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
            />
            <button
              type="submit"
              disabled={busy}
              aria-label="ส่ง"
              className="grid size-10 bg-primary text-primary-foreground place-items-center rounded-md disabled:opacity-50"
            >
              <Send aria-hidden className="size-4" />
            </button>
          </form>
          {mode === "site" && (
            <div className="flex flex-col border-t border-border px-4 py-2 text-left text-xs text-muted-foreground">
              {gemini && (
                <button
                  type="button"
                  onClick={() => void startGemini(true)}
                  className="min-h-8 py-1 text-left pointer-coarse:min-h-11 font-medium text-foreground underline-offset-2 hover:underline"
                >
                  {gemini === "ready"
                    ? "ใช้ Gemini ใน Chrome ของคุณ"
                    : "ใช้ Gemini ใน Chrome (Chrome โหลดโมเดลให้ครั้งแรก)"}
                </button>
              )}
              {hasWebGPU() && (
                <button
                  type="button"
                  onClick={() => void startWebAI(true)}
                  className="min-h-8 py-1 text-left pointer-coarse:min-h-11 font-medium text-foreground underline-offset-2 hover:underline"
                >
                  เปิด AI ในเว็บ (ครั้งแรกโหลดประมาณ {WEB_MODEL_MB} MB เก็บไว้ในเครื่อง)
                </button>
              )}
              <button
                type="button"
                onClick={() => void connect(true)}
                className="min-h-8 py-1 text-left pointer-coarse:min-h-11 hover:text-foreground"
              >
                มี Ollama ในเครื่อง? กดเพื่อเชื่อม
              </button>
            </div>
          )}
        </section>
      )}

      <button
        ref={toggle}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-label={open ? "ปิดแชตจระเข้" : "ถามจระเข้ผู้ช่วย"}
        className="grid size-14 max-sm:size-11 place-items-center overflow-hidden rounded-full border border-border bg-background shadow-lg transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <CrocHead className="size-14 max-sm:size-11" />
      </button>
    </div>
  );
}
