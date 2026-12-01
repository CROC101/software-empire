"use server";

import { z } from "zod";
import { appUrl } from "@/lib/apps";
import { createClient } from "@/lib/supabase/server";
import type { Item } from "./palette-items";

const found = z.object({
  users: z.array(
    z.object({ id: z.string(), email: z.string().nullable(), name: z.string().nullable() }),
  ),
  orders: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      status: z.string(),
      buyer: z.string().nullable(),
    }),
  ),
});

/**
 * Ctrl+K lookup. A server action is a public POST endpoint: hub.admin_search checks admin + TOTP
 * itself with this person's JWT, so a non-admin gets nothing back.
 */
export async function adminSearch(q: unknown): Promise<Item[]> {
  const term = z.string().trim().min(2).max(80).safeParse(q);
  if (!term.success) return [];
  const { data } = await (await createClient()).schema("hub").rpc("admin_search", { q: term.data });
  const parsed = found.safeParse(data);
  if (!parsed.success) return [];
  const shop = appUrl("commerce");
  return [
    ...parsed.data.users.map((u): Item => ({
      id: u.id,
      group: "user",
      label: u.name ?? u.email ?? u.id,
      hint: u.name ? (u.email ?? "") : "บัญชี",
      href: `/admin/users?q=${encodeURIComponent(u.email ?? u.id)}`,
    })),
    // commerce lets staff open any order; not deployed = nowhere to go, so leave orders out
    ...(shop
      ? parsed.data.orders.map((o): Item => ({
          id: o.id,
          group: "order",
          label: o.title,
          hint: `${o.status} · ${o.buyer ?? "-"} · ${o.id.slice(0, 8)}`,
          href: `${shop}/orders/${o.id}`,
        }))
      : []),
  ];
}
