"use client";

import { StackLogo } from "@empire/ui";

const CHIPS =
  "PostgreSQL, Supabase, Next.js, React, Tailwind CSS, TypeScript, Cloudflare Workers, Ollama";

/** Tool chips with each tool's real logo (CC0/MIT marks); a name with no logo stays a plain chip. */
export default function StackLogosDemo({
  names = CHIPS,
  dark = false,
}: {
  /** comma-separated tool names, written as in copy */
  names?: string;
  /** a band that is dark in both themes */
  dark?: boolean;
}) {
  const list = names
    .split(",")
    .map((n) => n.trim())
    .filter(Boolean);
  return (
    <div
      className={`grid size-full min-h-56 place-items-center p-6 ${dark ? "bg-(--em-ink-975) text-(--em-ink-50)" : ""}`}
    >
      <ul className="flex max-w-xl flex-wrap justify-center gap-2">
        {list.map((n) => (
          <li
            key={n}
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-sm ${dark ? "border-white/15" : ""}`}
          >
            <StackLogo name={n} onDark={dark} />
            {n}
          </li>
        ))}
      </ul>
    </div>
  );
}
