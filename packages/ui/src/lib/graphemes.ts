/** Thai and Latin text only: letters, marks, digits, punctuation and spaces (no emoji, no other scripts). */
const SIMPLE = /^[\p{sc=Thai}\p{sc=Latin}\p{M}\p{N}\p{P}\p{Zs}]*$/u;
/** A base character and the marks on it. Thai SARA AM is a letter, yet it joins the consonant before it. */
const CLUSTER = /\P{M}[\p{M}\u0E33]*/gu;

let segmenter: Intl.Segmenter | undefined;

/**
 * Thai vowels and tone marks stay with their consonant: split by grapheme, not by code unit. Thai and
 * Latin text is split with a regular expression; the first `Intl.Segmenter` loads ICU's break rules,
 * about 40 ms on a mid-range phone, which the hub's hero paid while hydrating. Anything else (emoji,
 * other scripts) still goes through the segmenter.
 */
export const graphemes = (text: string): string[] => {
  if (SIMPLE.test(text)) return text.match(CLUSTER) ?? [];
  if (typeof Intl === "undefined" || typeof Intl.Segmenter !== "function") return Array.from(text);
  segmenter ??= new Intl.Segmenter("th", { granularity: "grapheme" });
  return Array.from(segmenter.segment(text), (s) => s.segment);
};
