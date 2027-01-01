import { Copy } from "lucide-react";
import { useState } from "react";
import { SLOTS, type Build } from "@/lib/build";
import { shops } from "@/lib/shops";
import { title } from "@/lib/specs";

/** Where to buy a finished build: every part, searched at each shop. */
export function Buy({ build }: { build: Build }) {
  const [copied, setCopied] = useState("");
  const parts = SLOTS.flatMap(({ slot, label }) => {
    const part = build[slot];
    return part ? [{ slot, label, name: title(part) }] : [];
  });
  const list = parts.map((p) => `${p.label}: ${p.name}`).join("\n");
  return (
    <div>
      <ul className="grid grid-cols-1 gap-3">
        {parts.map((p) => (
          <li key={p.slot} className="text-sm">
            <p className="line-clamp-2">
              <span className="text-[var(--muted-foreground)]">{p.label}</span> {p.name}
            </p>
            <p className="mt-1 flex flex-wrap gap-1">
              {shops(p.name).map(({ shop, href }) => (
                <a
                  key={shop}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${shop} ${p.name}`}
                  className="neon rounded-full px-2.5 py-2 text-xs"
                >
                  {shop}
                </a>
              ))}
            </p>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() => {
          navigator.clipboard.writeText(list).then(
            () => setCopied("คัดลอกแล้ว"),
            () => setCopied("คัดลอกไม่ได้"),
          );
        }}
        className="neon mt-3 flex w-full items-center justify-center gap-2 rounded-lg py-2 text-sm"
      >
        <Copy size={16} strokeWidth={1.5} aria-hidden />
        {copied || "คัดลอกสเป็กทั้งชุดไปส่งร้าน"}
      </button>
    </div>
  );
}
