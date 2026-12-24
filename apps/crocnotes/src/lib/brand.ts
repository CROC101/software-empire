/** The maker's own colours, kept on this device and offered wherever a colour is picked. */
const KEY = "crocnotes.brand";
export const MAX_BRAND = 8;

/** Only plain hex colours get through: these end up inside the drawn page. */
export function toBrand(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const hex = value.filter((c): c is string => typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c));
  return [...new Set(hex)].slice(-MAX_BRAND);
}

export function loadBrand(): string[] {
  try {
    return toBrand(JSON.parse(localStorage.getItem(KEY) ?? "[]"));
  } catch {
    return [];
  }
}

export function saveBrand(colours: string[]): string[] {
  const next = toBrand(colours);
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // storage is full or blocked: the colours last until the page is closed
  }
  return next;
}
