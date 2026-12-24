/** How the writing surface behaves. Kept in this browser only: it belongs to the device. */
export type Lang = "th" | "en";

export type Settings = {
  lang: Lang;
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
  const flag = (key: "penOnly" | "center" | "sample") =>
    typeof raw[key] === "boolean" ? raw[key] : DEFAULTS[key];
  const percent = (key: "smooth" | "baseline" | "xHeight" | "ascender" | "descender") =>
    typeof raw[key] === "number" && raw[key] >= 0 && raw[key] <= 100 ? raw[key] : DEFAULTS[key];
  return {
    lang: raw.lang === "en" ? "en" : "th",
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
