import { at as item, letters, pen, sparkle, type Point } from "./shape";
import { score, VERSE, type Sound } from "./sound";
import { INK, type Kind, type RGB, type Shell, type Stage } from "./stage";
import { when } from "./time";
import { WISHES } from "./words";

export type Scene = "call" | "old" | "new" | "draw" | "wishes" | "letter" | "lantern" | "end";
type Timers = {
  at: (s: number, run: () => void) => void;
  every: (s: number, run: () => void) => void;
};

const KINDS: readonly Kind[] = ["peony", "ring", "crackle", "palm"];
const COLOURS: readonly (readonly [RGB, RGB])[] = [
  [INK.rose, INK.silver],
  [INK.magenta, INK.gold],
  [INK.gold, INK.red],
  [INK.red, INK.amber],
  [INK.silver, INK.magenta],
];
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T>(list: readonly T[]) => item(list, Math.floor(Math.random() * list.length));

/** A burst of any colour, with whatever is given fixed. */
export function shell(more: Shell = {}): Shell {
  const [a, b] = pick(COLOURS);
  return { kind: pick(KINDS), a, b, ...more };
}

/** The sky holds its breath while the last seconds of Bri's 2026 are written in it. */
const still = () => {
  const { left } = when(Date.now());
  return left > 1 && left < 14;
};

const far = (stage: Stage) => {
  if (still()) return;
  const { aspect } = stage.room();
  stage.fire(
    shell({ x: rnd(-1.2, 1.2) * aspect, y: rnd(0, 0.6), z: 3, size: rnd(0.14, 0.22), quiet: true }),
  );
};
const near = (stage: Stage) => {
  if (still()) return;
  const { aspect } = stage.room();
  stage.fire(
    shell({
      x: rnd(-0.85, 0.85) * aspect,
      y: rnd(0.3, 0.86),
      size: rnd(0.26, 0.5),
      ...(Math.random() < 0.3 && { kind: "willow" }),
    }),
  );
};

const word = (stage: Stage, text: string, hold: number, i: number, tall = 0.17) => {
  const [a, b] = item(COLOURS, i),
    dots = sparkle(letters(text), Math.max(2, text.length) * (tall > 0.2 ? 130 : 84));
  const wide = Math.max(...dots.map(([x]) => Math.abs(x))),
    high = Math.max(...dots.map(([, y]) => Math.abs(y)));
  const size = Math.min((stage.room().aspect * 0.88) / wide, tall / high);
  stage.fire({ dots, x: 0, y: 0.92 - size * high, size, rise: 0.9, hold, a, b });
};

/** The name of a month in sparks, at the place Bri touched. */
export function month(stage: Stage, i: number, at?: Point) {
  const { aspect } = stage.room(),
    size = Math.min(0.42, aspect * 0.62),
    side = Math.max(0, aspect - size);
  const [x, y] = at ?? [rnd(-side, side), rnd(0.25, 0.7)],
    [a, b] = item(COLOURS, i);
  stage.fire({
    dots: sparkle(letters(item(WISHES, i)[0].slice(0, 3).toUpperCase()), 240),
    x: Math.max(-side, Math.min(side, x)),
    y: Math.max(0.05, Math.min(0.8, y)),
    size,
    rise: 0.8,
    hold: 2.2,
    a,
    b,
  });
}

let ink: HTMLCanvasElement | undefined;
/** Bri's words on the paper of the lantern that is still down here. */
export function write(stage: Stage, text: string) {
  ink ??= Object.assign(document.createElement("canvas"), { width: 512, height: 512 });
  const c = pen(ink),
    lines: string[] = [];
  c.clearRect(0, 0, 512, 512);
  c.font = "500 76px Caveat";
  c.textAlign = "center";
  c.fillStyle = "#3a0a06";
  for (const next of text.split(/\s+/)) {
    const line = `${lines.at(-1) ?? ""} ${next}`.trim();
    if (lines.length && c.measureText(line).width <= 400) lines[lines.length - 1] = line;
    else lines.push(next);
  }
  lines.forEach((l, i) => c.fillText(l, 256, 282 + (i - (lines.length - 1) / 2) * 72, 440));
  stage.hold(ink, [0, 0.3], Math.min(0.42, stage.room().aspect * 0.8));
}

/** What the sky does by itself in each scene. */
export const SHOW: Record<Scene, (stage: Stage, sound: Sound | null, timers: Timers) => void> = {
  call(stage, _, { every }) {
    stage.clear();
    stage.dim(0.7);
    every(1.1, () => far(stage));
  },
  old(stage, _, { every }) {
    stage.lanterns(false);
    stage.dim(1);
    stage.year(["2", "0", "2", "6"]);
    every(2.4, () => far(stage));
  },
  new(stage, sound, { at, every }) {
    const { aspect } = stage.room(),
      start = 3.1;
    stage.dim(1);
    stage.pop(3);
    sound?.pop();
    if ("vibrate" in navigator) navigator.vibrate(60);
    at(1, () => stage.arrive("7", 3, 1));
    at(start, () => sound?.tune());
    // every note of the first verse is one shell: high notes burst high and to the right, long notes hang
    score()
      .slice(0, VERSE)
      .forEach((note, i) => {
        const high = (note.pitch + 5) / 14,
          [a, b] = item(COLOURS, i);
        at(start + note.at - 0.9, () =>
          stage.fire({
            kind: note.long > 1.2 ? "willow" : item(KINDS, i),
            x: (high * 2 - 1) * aspect * 0.82,
            y: 0.22 + high * 0.58,
            size: 0.26 + note.long * 0.22,
            rise: 0.9,
            a,
            b,
          }),
        );
      });
    at(6.4, () => word(stage, "HAPPY", 1.4, 0));
    at(8.7, () => word(stage, "NEW", 1.4, 1));
    at(10.9, () => word(stage, "YEAR", 1.8, 3));
    at(15.3, () => word(stage, "Bri", 4.5, 4, 0.24));
    at(23, () => every(1.5, () => near(stage)));
  },
  draw(stage, _, { every }) {
    stage.leave();
    stage.dim(0.8);
    every(4, () => far(stage));
  },
  wishes(stage, _, { every }) {
    stage.leave();
    stage.dim(0.85);
    every(3.4, () => far(stage));
  },
  letter(stage, _, { every }) {
    stage.leave();
    stage.dim(0.45);
    every(2.6, () =>
      stage.fire(
        shell({
          kind: "willow",
          x: rnd(-1, 1) * stage.room().aspect,
          y: rnd(0.3, 0.8),
          size: 0.5,
          quiet: true,
        }),
      ),
    );
  },
  lantern(stage) {
    stage.dim(0.75);
    write(stage, "");
  },
  end(stage, sound, { at, every }) {
    stage.dim(1);
    stage.lanterns(true);
    sound?.tune();
    at(1.2, () => word(stage, "2027", 3.5, 1));
    at(4, () => every(1.2, () => near(stage)));
  },
};

/** One second of the wait for Bri's midnight. A shell climbs for 0.9 seconds, so every number leaves a second early. */
export function count(stage: Stage, left: number) {
  if (left > 1 && left <= 11) word(stage, String(left - 1), 0.75, left, 0.3);
  else if (left % 60 === 1) for (let i = 0; i < 6; i++) near(stage);
}

/** Midnight on Bri's side, live: everything goes up at once. */
export function midnight(stage: Stage, sound: Sound | null, { at }: Pick<Timers, "at">) {
  stage.dim(1);
  stage.lanterns(true);
  sound?.tune();
  word(stage, "2027", 5, 1, 0.24);
  for (let i = 0; i < 40; i++) at(0.4 + i * 0.3, () => near(stage));
  for (const s of [1, 1.6, 2]) at(s, () => sound?.meow());
}

/** The same drawing, big and made of sparks. The points are in the units of the sky. */
export function copy(stage: Stage, lines: Point[][]) {
  const all = lines.flat(),
    { aspect } = stage.room();
  const [xs, ys] = [all.map((p) => p[0]), all.map((p) => p[1])];
  const [left, right, low, high] = [
    Math.min(...xs),
    Math.max(...xs),
    Math.min(...ys),
    Math.max(...ys),
  ];
  const size = Math.max(
    0.25,
    Math.min(aspect * 0.9, 0.62, Math.max(right - left, high - low) * 0.625),
  );
  const side = Math.max(0, aspect - size);
  stage.fire({
    dots: sparkle(lines, 460),
    x: Math.max(-side, Math.min(side, (left + right) / 2)),
    y: Math.max(0.2, Math.min(0.95 - size, (low + high) / 2)),
    size,
    rise: 0.9,
    hold: 3.4,
    a: INK.rose,
    b: INK.gold,
  });
}
