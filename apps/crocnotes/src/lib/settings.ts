/** How the app looks and the writing surface behaves. Kept in this browser only: it belongs to the device. */
export type Lang = "th" | "en";

export const SKINS = ["paper", "cream", "mint", "sky", "sakura", "lilac"] as const;
export const BACKDROPS = ["plain", "dots", "grid", "lines", "photo"] as const;
export const MOTIONS = ["full", "less", "off"] as const;

export type Settings = {
  lang: Lang;
  /** colour set of the whole app */
  skin: (typeof SKINS)[number];
  backdrop: (typeof BACKDROPS)[number];
  motion: (typeof MOTIONS)[number];
  snow: boolean;
  /** the hand-drawn pen mark on the menu that is selected */
  stroke: boolean;
  /** ignore fingers and the side of the hand, draw with a stylus only */
  penOnly: boolean;
  /** 0–100: how much hand shake is taken out of a line */
  smooth: number;
  center: boolean;
  sample: boolean;
  /** guide lines of the recording cell, percent from its top */
  baseline: number;
  xHeight: number;
  ascender: number;
  descender: number;
};

export const SETTINGS_KEY = "crocnotes-settings";

export const DEFAULTS: Settings = {
  lang: "th",
  skin: "paper",
  backdrop: "plain",
  motion: "full",
  snow: true,
  stroke: true,
  penOnly: false,
  smooth: 45,
  center: false,
  sample: true,
  baseline: 69,
  xHeight: 32,
  ascender: 16,
  descender: 89,
};

export function toSettings(value: unknown): Settings {
  const raw = (typeof value === "object" && value ? value : {}) as Partial<Settings>;
  const pick = <T extends string>(list: readonly T[], value: unknown, other: T) =>
    list.find((item) => item === value) ?? other;
  const flag = (key: "snow" | "stroke" | "penOnly" | "center" | "sample") =>
    typeof raw[key] === "boolean" ? raw[key] : DEFAULTS[key];
  const percent = (key: "smooth" | "baseline" | "xHeight" | "ascender" | "descender") =>
    typeof raw[key] === "number" && raw[key] >= 0 && raw[key] <= 100 ? raw[key] : DEFAULTS[key];
  return {
    lang: raw.lang === "en" ? "en" : "th",
    skin: pick(SKINS, raw.skin, DEFAULTS.skin),
    backdrop: pick(BACKDROPS, raw.backdrop, DEFAULTS.backdrop),
    motion: pick(MOTIONS, raw.motion, DEFAULTS.motion),
    snow: flag("snow"),
    stroke: flag("stroke"),
    penOnly: flag("penOnly"),
    center: flag("center"),
    sample: flag("sample"),
    smooth: percent("smooth"),
    baseline: percent("baseline"),
    xHeight: percent("xHeight"),
    ascender: percent("ascender"),
    descender: percent("descender"),
  };
}

/** The distance under which points are dropped: `base` at the default smoothing. */
export const smoothStep = (base: number, smooth: number) => (base * smooth) / DEFAULTS.smooth;

/** The user's own background picture. It ends up inside CSS `url()`, so nothing else gets through. */
export const toPhoto = (value: unknown) =>
  typeof value === "string" && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(value)
    ? value
    : "";
