"use client";

import {
  Activity,
  DatabaseBackup,
  Flag,
  History,
  Inbox,
  LayoutDashboard,
  MousePointerClick,
  Newspaper,
  PenLine,
  Power,
  Users,
  Workflow,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PAGES } from "./palette-items";

const ICONS: Record<string, LucideIcon> = {
  "/admin": LayoutDashboard,
  "/admin/content": PenLine,
  "/admin/live": MousePointerClick,
  "/admin/users": Users,
  "/admin/stats": Activity,
  "/admin/system": Power,
  "/admin/jobs": Workflow,
  "/admin/backups": DatabaseBackup,
  "/admin/news": Newspaper,
  "/admin/inbox": Inbox,
  "/admin/flags": Flag,
  "/admin/log": History,
};

/** The back office's rooms; the one you are in is lit. */
export function AdminTabs() {
  const path = usePathname();
  return (
    <nav
      aria-label="หลังบ้าน"
      className="cw-glass flex w-fit max-w-full gap-1 overflow-x-auto rounded-xl p-1"
    >
      {PAGES.map(({ href, label }) => {
        const on = path === href;
        const Icon = ICONS[href] ?? LayoutDashboard;
        return (
          <Link
            key={href}
            href={href}
            aria-current={on ? "page" : undefined}
            className={`flex shrink-0 items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold transition-colors ${
              on ? "cw-btn-blue" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Icon aria-hidden className="size-4" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
