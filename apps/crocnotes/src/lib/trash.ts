/** What documents and handwriting sets have in common: they go to the trash before they go. */
export type Item = { id: string; updatedAt: number; deletedAt: number | null };

export const KEEP_DAYS = 7;
const DAY = 86_400_000;

/** Drops what has been in the trash for longer than KEEP_DAYS. */
export const kept = <T extends Item>(items: T[], now = Date.now()) =>
  items.filter((item) => item.deletedAt === null || now - item.deletedAt < KEEP_DAYS * DAY);

/** Into the trash (a time) or back out of it (null). */
export const mark = <T extends Item>(items: T[], id: string, deletedAt: number | null) =>
  items.map((item) => (item.id === id ? { ...item, deletedAt, updatedAt: Date.now() } : item));

export const daysLeft = (deletedAt: number, now = Date.now()) =>
  Math.max(1, Math.ceil(KEEP_DAYS - (now - deletedAt) / DAY));
