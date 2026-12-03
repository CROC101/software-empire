"use client";

import { predict } from "@empire/core/suggest";
import { SubsystemLogo, useSuggestMemory } from "@empire/ui";
import { ArrowUpRight } from "lucide-react";
import { useEffect, type CSSProperties } from "react";

type App = { slug: string; name: string; accent: string };

/**
 * "Open next": this device's guess at where the person goes now, from what they opened right
 * after their last pick (Markov) and what they open most (frecency). Same memory as the site
 * launcher (localStorage em-suggest), so the guesses follow them across the hub. Nothing leaves
 * the browser. Any /go/ link inside [data-learn] on this page teaches it too.
 */
export function NextUp({ apps }: { apps: App[] }) {
  const [memory, remember] = useSuggestMemory();

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element).closest<HTMLAnchorElement>('[data-learn] a[href^="/go/"]');
      if (a) remember(a.getAttribute("href") ?? "", "");
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [remember]);

  const items = apps.map((a) => ({ id: `/go/${a.slug}`, text: [a.name, a.slug], app: a }));
  const guesses = predict(items, memory)
    .slice(0, 3)
    .map((r) => r.item);

  return (
    <div className="relative mt-6">
      <p className="text-sm font-bold text-white/80">เปิดต่อ</p>
      {guesses.length ? (
        <ul className="mt-2 grid gap-2 sm:grid-cols-3">
          {guesses.map(({ id, app }) => (
            <li key={id}>
              <a
                href={id}
                style={{ "--tile": app.accent } as CSSProperties}
                className="group flex items-center gap-3 rounded-lg border border-white/15 bg-white/8 p-2.5 outline-none transition-colors hover:bg-white/14 focus-visible:ring-2 focus-visible:ring-white motion-reduce:transition-none"
              >
                <span
                  aria-hidden
                  className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-md bg-[var(--tile)]"
                >
                  <SubsystemLogo base={`/logos/${app.slug}`} className="size-full" />
                </span>
                <span className="min-w-0 flex-1 truncate font-medium">{app.name}</span>
                <ArrowUpRight
                  aria-hidden
                  className="size-4 text-white/60 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 motion-reduce:transition-none"
                />
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-1 max-w-prose text-sm text-white/70">
          เปิดระบบไหนก็ได้ด้านล่าง ครั้งหน้าตรงนี้จะเดาว่าคุณจะไปไหนต่อ เรียนรู้ในเครื่องนี้เท่านั้น
        </p>
      )}
    </div>
  );
}
