import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";
import { createContext, runInContext } from "node:vm";

// run by `node --test`: a file passes when nothing throws
const read = (path: string) => new URL(`../../public/${path}`, import.meta.url);
const boot = readFileSync(read("intro-boot.js"), "utf8");

interface Device {
  sun?: string;
  upright?: boolean;
  /** what mediaCapabilities says about the HEVC film; it never answers without this */
  chip?: Partial<MediaCapabilitiesInfo>;
  connection?: { effectiveType: string };
  /** columns of the screen */
  dots?: number;
  webkit?: boolean;
  missing?: RegExp;
  /** too big for the line: it does not start */
  slow?: RegExp;
  /** taps again and scrolls, at the end */
  impatient?: boolean;
}

const clock = { now: () => performance.now() * 10 };

/** Runs the real script on a pretended device: the films it asks for, in order, and what it says. */
async function visit({
  sun = "night",
  upright = false,
  chip,
  connection,
  dots = 1920,
  webkit,
  missing = /^$/,
  slow = /^$/,
  impatient,
}: Device) {
  const films: string[] = [];
  const classes = new Set<string>();
  const words: unknown[] = [];
  let speed = 0;
  const screen = new EventTarget();
  const rates: string[] = [];
  const moves: object[] = [];

  class El extends EventTarget {
    dataset: Record<string, string> = { sun };
    buffered = { length: 0 };
    style = { setProperty() {}, removeProperty() {} };
    classList = {
      add: (name: string) => classes.add(name),
      remove: (...names: string[]) => names.forEach((name) => classes.delete(name)),
      contains: (name: string) => classes.has(name),
    };
    parentNode?: El;
    tag: string;
    #src = "";
    constructor(tag: string) {
      super();
      this.tag = tag;
    }
    set playbackRate(rate: number) {
      speed = rate;
    }
    get src() {
      return this.#src;
    }
    set src(url: string) {
      this.#src = url;
      if (this.tag !== "video") return;
      if (!webkit) films.push(url);
      if (slow.test(url)) return;
      setTimeout(() => this.dispatchEvent(new Event(missing.test(url) ? "error" : "playing")));
    }
    append(...inside: unknown[]) {
      if (this.tag === "p") words.push(inside[0]);
      for (const el of inside) if (el instanceof El) el.parentNode = this;
    }
    decode() {
      return Promise.resolve();
    }
    setAttribute() {}
    removeAttribute() {}
    toggleAttribute() {}
    pause() {}
    load() {}
    remove() {}
  }

  const page = {
    document: {
      documentElement: new El("html"),
      body: new El("body"),
      cookie: "",
      createElement: (tag: string) => new El(tag),
    },
    navigator: {
      connection,
      mediaCapabilities: {
        decodingInfo: () => (chip ? Promise.resolve(chip) : new Promise(() => undefined)),
      },
    },
    matchMedia: (query: string) => ({ matches: query.includes("max-aspect-ratio") && upright }),
    fetch: (url: string) => {
      films.push(url);
      return Promise.resolve({ ok: !missing.test(url), blob: () => Promise.resolve(url) });
    },
    URL: { createObjectURL: (file: string) => `blob:${file}`, revokeObjectURL() {} },
    MutationObserver: class {
      observe() {}
    },
    localStorage: { getItem: () => null, setItem() {} },
    sessionStorage: { getItem: () => (impatient ? "1" : null) },
    location: { pathname: "/", search: "", hash: "" },
    // ten times as fast
    setTimeout: (run: () => void, ms: number) => setTimeout(run, ms / 10).unref(),
    requestAnimationFrame: (run: (now: number) => void) =>
      setTimeout(() => run(clock.now()), 2).unref(),
    performance: clock,
    addEventListener: screen.addEventListener.bind(screen),
    getAnimations: () => moves,
    scrollY: 0,
    clearTimeout,
    innerWidth: dots,
    devicePixelRatio: 1,
    AbortController,
    window: {},
  };
  page.window = webkit ? Object.assign(page, { GestureEvent: 1 }) : page;
  Object.assign(page.document, { getAnimations: page.getAnimations, timeline: {} });
  for (const [animationName, timeline] of [
    ["house-words", (page.document as { timeline?: object }).timeline],
    ["house-leave", {}],
  ] as const)
    moves.push({
      animationName,
      timeline,
      updatePlaybackRate: () => rates.push(animationName),
    });
  runInContext(boot, createContext(page));
  await sleep(130);
  const seen = { films, words, moves: speed === 1, eyes: classes.has("em-intro-go") };
  if (impatient) {
    assert.equal(page.document.documentElement.dataset.eliasSeen, "", "a second visit is marked");
    // a second tap while the eyes open, then a first scroll
    await sleep(100);
    // the script reads the time of a tap against its own clock
    const tap = Object.defineProperty(new Event("wheel"), "timeStamp", { value: Infinity });
    screen.dispatchEvent(tap);
    assert.deepEqual(rates, ["house-words"], "what follows the scroll keeps its pace");
    page.scrollY = 9;
    screen.dispatchEvent(new Event("scroll"));
    assert.ok(!classes.has("em-intro"), "the first scroll ends the film");
  }
  return seen;
}

const good = { supported: true, smooth: true, powerEfficient: true };
const line = { effectiveType: "4g" };

const words = ["โลกตอนนี้", "อ่าวไทย", "เชียงใหม่", "คืนยี่เป็ง", "บ้านของผม"];
const best = await visit({ chip: good, connection: line });
assert.deepEqual(best, {
  films: ["/intro/world-night-hd.mp4"],
  words,
  moves: true,
  eyes: false,
});

const asks = async (device: Device, films: string[], why: string) => {
  assert.deepEqual((await visit(device)).films, films, why);
};
await asks(
  { chip: good, upright: true },
  ["/intro/world-night-tall-hd.mp4"],
  "upright, no connection API",
);
await asks({ upright: true }, ["/intro/world-night-tall.mp4"], "no answer in 150 ms");
await asks(
  { chip: { ...good, powerEfficient: false } },
  ["/intro/world-night.mp4"],
  "no chip for it",
);
await asks({ chip: { ...good, smooth: false } }, ["/intro/world-night.mp4"], "a chip too slow");
await asks({ chip: good, dots: 1366 }, ["/intro/world-night.mp4"], "small laptop");
await asks(
  { chip: good, dots: 720, upright: true },
  ["/intro/world-night-tall.mp4"],
  "small phone",
);
await asks(
  { chip: good, connection: { effectiveType: "3g" } },
  ["/intro/world-night.mp4"],
  "slow line",
);
await asks(
  { chip: good, slow: /-hd/ },
  ["/intro/world-night-hd.mp4", "/intro/world-night.mp4"],
  "a line that turns out to be slow",
);

// a missing file: the next one, then the eyes
for (const webkit of [false, true]) {
  const films = ["/intro/world-night-hd.mp4", "/intro/world-night.mp4"];
  const one = await visit({ chip: good, webkit, missing: /-hd/ });
  assert.deepEqual(one, { films, words, moves: true, eyes: false });
  const none = await visit({ chip: good, webkit, missing: /./ });
  assert.deepEqual(none, { films, words, moves: false, eyes: true });
}

await visit({ chip: good, missing: /./, impatient: true });

// every film that a device asks for lies in the folder, and nothing else does
const asked = new Set<string>();
for (const sun of ["night", "dawn", "day", "dusk"])
  for (const upright of [false, true]) {
    const { films } = await visit({ sun, upright, chip: good, missing: /./ });
    for (const film of films) asked.add(film);
  }
const there = readdirSync(read("intro/")).map((file) => `/intro/${file}`);
assert.deepEqual([...asked].sort(), there.sort());
