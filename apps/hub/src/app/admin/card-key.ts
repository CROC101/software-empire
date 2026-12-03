import type { SectionCardProps } from "./editor";

// a card remounts when its saved values change. Not in editor.tsx: that is a client module and a
// server page cannot call its exports (this was the /admin/content 500 on prod).
export const cardKey = (c: SectionCardProps) =>
  `${c.section}:${JSON.stringify(c.fields.map((f) => f.value))}`;
