import { TAROT_HOME } from "@empire/core/cms-pages";
import { Button } from "@empire/ui";
import { ChevronDown, Megaphone, MessageCircle } from "lucide-react";
import { useCmsContent } from "@/lib/cms";
import { env } from "@/lib/env";

/** The owner's notice from the hub's /admin; hidden there with the section switch. */
export function Announcement() {
  const cms = useCmsContent(TAROT_HOME);
  const shown = cms.sections().find((s) => s.key === "announce")?.visible ?? true;
  const title = cms.text("announce.title").trim();
  const body = cms.text("announce.body").trim();
  if (!shown || (!title && !body)) return null;
  return (
    <aside
      aria-label="ประกาศ"
      className="flex max-w-3xl gap-4 border-l-2 border-foreground py-1 pl-5"
    >
      <Megaphone className="mt-1 size-[18px] shrink-0" strokeWidth={1.5} aria-hidden />
      <div>
        {title && <p className="text-lg font-semibold">{title}</p>}
        {body && (
          <p className="leading-relaxed text-pretty whitespace-pre-line text-muted-foreground">
            {body}
          </p>
        )}
      </div>
    </aside>
  );
}

/** Questions people ask, and how to reach the studio; both edited at the hub's /admin. */
export function Help() {
  const cms = useCmsContent(TAROT_HOME);
  const visible = (key: string) => cms.sections().find((s) => s.key === key)?.visible ?? true;
  const faq = [1, 2, 3, 4, 5]
    .map((i) => ({
      q: cms.text(`faq.q${String(i)}`).trim(),
      a: cms.text(`faq.a${String(i)}`).trim(),
    }))
    .filter((x) => x.q);
  const line = cms.text("contact.line").trim().replace(/^@?/, "@");

  return (
    <>
      {visible("faq") && faq.length > 0 && (
        <section aria-labelledby="faq-title">
          <h2 id="faq-title" className="text-xl font-semibold">
            คำถามที่พบบ่อย
          </h2>
          <div className="mt-3 divide-y border-y">
            {faq.map(({ q, a }) => (
              <details key={q} className="group">
                <summary className="flex min-h-13 cursor-pointer list-none items-center justify-between gap-4 rounded-md py-3 font-medium [&::-webkit-details-marker]:hidden">
                  {q}
                  <ChevronDown
                    className="size-[18px] shrink-0 transition-transform group-open:rotate-180"
                    strokeWidth={1.5}
                    aria-hidden
                  />
                </summary>
                <p className="max-w-prose pb-5 leading-relaxed text-pretty whitespace-pre-line text-muted-foreground">
                  {a}
                </p>
              </details>
            ))}
          </div>
        </section>
      )}
      {visible("contact") && (
        <section aria-labelledby="contact-title">
          <h2 id="contact-title" className="text-xl font-semibold">
            ติดต่อเรา
          </h2>
          <div className="mt-4 flex flex-wrap gap-3">
            {line !== "@" && (
              <Button asChild variant="outline" className="h-11">
                <a
                  href={`https://line.me/R/ti/p/${encodeURIComponent(line)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <MessageCircle className="size-[18px]" strokeWidth={1.5} aria-hidden />
                  LINE {line}
                </a>
              </Button>
            )}
            <Button asChild variant="outline" className="h-11">
              <a href={new URL("/#contact", env.hubUrl).href}>ติดต่อ crocwork studio</a>
            </Button>
          </div>
        </section>
      )}
    </>
  );
}
