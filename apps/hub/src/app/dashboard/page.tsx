import { BrandMark, GlassClock } from "@empire/ui";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { appUrl } from "@/lib/apps";
import { getClaims } from "@/lib/supabase/server";
import { subsystems } from "@/lib/subsystems";
import { AccountMenu } from "../account-menu";
import { SubsystemGrid } from "../subsystem-grid";
import { NextUp } from "./next-up";

export const metadata: Metadata = { title: "แดชบอร์ด" };

export default async function DashboardPage() {
  // proxy.ts gates this route too; checking here keeps the page safe if the matcher changes
  const claims = await getClaims();
  if (!claims) redirect("/login?next=/dashboard");
  const open = subsystems
    .filter((s) => appUrl(s.slug))
    .map(({ slug, name, accent }) => ({ slug, name, accent }));

  return (
    <div className="hub-aurora-backdrop min-h-dvh">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-4 py-5 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5 font-heading font-bold tracking-tight">
          <BrandMark />
          <span>crocwork</span>
        </Link>
        <AccountMenu />
      </header>
      <main data-learn className="mx-auto grid max-w-7xl gap-10 px-4 pb-20 pt-2 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_16rem] lg:items-center">
          <section
            aria-labelledby="dash-title"
            className="relative overflow-hidden rounded-xl bg-[var(--em-ink-975)] px-6 pb-14 pt-7 text-white sm:px-8"
          >
            <h1 id="dash-title" className="font-heading text-3xl font-black sm:text-4xl">
              แดชบอร์ด
            </h1>
            <p className="mt-1 text-sm text-white/70">{claims.email}</p>
            <NextUp apps={open} />
            <span className="cw-water" aria-hidden>
              <span />
              <span />
            </span>
          </section>
          <GlassClock brand="crocwork" place="Chiang Mai" className="mx-auto w-56 lg:w-full" />
        </div>
        <section aria-labelledby="all-apps">
          <h2 id="all-apps" className="mb-4 font-heading text-xl font-black">
            ทุกระบบ
          </h2>
          <SubsystemGrid />
        </section>
      </main>
    </div>
  );
}
