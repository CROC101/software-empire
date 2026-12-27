import { GlassClock } from "@empire/ui";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { appUrl } from "@/lib/apps";
import { getClaims } from "@/lib/supabase/server";
import { subsystems } from "@/lib/subsystems";
import { AccountMenu } from "../account-menu";
import { PageBar } from "../wordmark";
import { HouseMap } from "./house-map";

export const metadata: Metadata = { title: "แดชบอร์ด" };

export default async function DashboardPage() {
  // proxy.ts gates this route too; checking here keeps the page safe if the matcher changes
  const claims = await getClaims();
  if (!claims) redirect("/login?next=/dashboard");

  return (
    <div className="relative min-h-dvh">
      <div className="map-bar">
        <PageBar>
          <AccountMenu />
        </PageBar>
      </div>
      <HouseMap apps={subsystems.map((s) => ({ ...s, open: !!appUrl(s.slug) }))}>
        <div className="map-words">
          <h1 className="font-heading text-3xl font-semibold landscape:text-4xl">แดชบอร์ด</h1>
          <p className="mt-1 truncate text-sm text-[var(--house-ink-2)]">{claims.email}</p>
        </div>
        <GlassClock brand="crocwork" place="Chiang Mai" className="map-clock" />
      </HouseMap>
    </div>
  );
}
