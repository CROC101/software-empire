import type { CmsContent } from "@empire/core/cms";

const outside = { target: "_blank", rel: "sponsored noopener noreferrer" };

/** The owner's shop banners. Words, picture and link come from /admin. */
export function Ads({ cms }: { cms: CmsContent }) {
  const shown = cms
    .sections()
    .filter((s) => s.visible && s.key.startsWith("banner") && cms.text(`${s.key}.title`).trim());
  if (!shown.length) return null;
  return (
    <aside aria-label="โฆษณา" className="mx-auto w-full max-w-[90rem] px-4 py-6 lg:px-8">
      <p className="text-xs text-[var(--muted-foreground)]">โฆษณา</p>
      <ul className="mt-2 grid gap-3 md:grid-cols-[repeat(auto-fit,minmax(20rem,1fr))]">
        {shown.map(({ key }) => {
          const image = cms.image(`${key}.image`);
          const link = cms.link(`${key}.link`);
          const text = cms.text(`${key}.text`);
          return (
            <li key={key}>
              <a
                {...outside}
                href={link.href}
                className="flex h-full items-center gap-4 rounded-xl border border-[color-mix(in_oklab,var(--foreground)_8%,transparent)] bg-[var(--card)] p-4 transition-colors hover:bg-[var(--muted)]"
              >
                <img
                  src={image.url}
                  alt={image.alt}
                  loading="lazy"
                  className="size-20 shrink-0 rounded-lg object-cover sm:size-24"
                />
                <span className="grid min-w-0 flex-1 gap-1">
                  <span className="font-semibold">{cms.text(`${key}.title`)}</span>
                  {text && <span className="text-sm text-[var(--muted-foreground)]">{text}</span>}
                  <span className="text-sm text-[var(--primary)] underline underline-offset-4">
                    {link.label}
                  </span>
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}

/** A link to the shop for one model; `{q}` in the address takes the model's name. */
export function ShopLink({ cms, name }: { cms: CmsContent; name: string }) {
  const link = cms.link("shop.link");
  return (
    <a
      {...outside}
      href={link.href.replace("{q}", encodeURIComponent(name))}
      className="mt-2 block text-sm font-normal text-[var(--primary)] underline underline-offset-4"
    >
      {link.label}
    </a>
  );
}
