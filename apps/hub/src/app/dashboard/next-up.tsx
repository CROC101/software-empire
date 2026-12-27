import { predict, type SuggestMemory } from "@empire/core/suggest";
import { SubsystemLogo } from "@empire/ui";
import type { CSSProperties } from "react";
import type { App } from "./house-map";

/**
 * "Open next": this device's guess at where the person goes now, from what they opened right
 * after their last pick (Markov) and what they open most (frecency). Same memory as the site
 * launcher (localStorage em-suggest), so the guesses follow them across the hub. Nothing leaves
 * the browser.
 */
export function NextUp({ apps, memory }: { apps: App[]; memory: SuggestMemory }) {
  const items = apps
    .filter((a) => a.open)
    .map((a) => ({ id: `/go/${a.slug}`, text: [a.name, a.slug], app: a }));
  const guesses = predict(items, memory)
    .slice(0, 3)
    .map((r) => r.item);

  return (
    <section aria-labelledby="next-up">
      <h2 id="next-up" className="font-heading text-lg font-semibold">
        เปิดต่อ
      </h2>
      {guesses.length ? (
        <ul className="mt-2 grid grid-cols-3 gap-2">
          {guesses.map(({ id, app }) => (
            <li key={id} data-room={app.slug}>
              <a
                href={id}
                style={{ "--tile": app.accent } as CSSProperties}
                className="flex h-full flex-col items-center gap-2 rounded-lg border bg-card p-2 text-xs font-medium outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none xl:flex-row xl:p-2.5 xl:text-sm"
              >
                <span
                  aria-hidden
                  className="grid size-8 shrink-0 place-items-center overflow-hidden rounded-md bg-[var(--tile)]"
                >
                  <SubsystemLogo base={`/logos/${app.slug}`} className="size-full" />
                </span>
                <span className="max-w-full min-w-0 truncate">{app.name}</span>
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-1 max-w-prose text-sm text-pretty text-muted-foreground">
          เปิดระบบไหนก็ได้จากในบ้านหรือในรายการ ครั้งหน้าตรงนี้จะเดาว่าคุณจะไปไหนต่อ
          เรียนรู้ในเครื่องนี้เท่านั้น
        </p>
      )}
    </section>
  );
}
