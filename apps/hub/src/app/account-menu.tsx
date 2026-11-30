import { UserMenu, userMenuItemClass } from "@empire/ui";
import { Activity, LayoutDashboard, LogOut, UserRound, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "./dashboard/actions";
import { Beacon } from "./beacon";

/**
 * The account menu for signed-in hub pages (dashboard, profile, back office), plus the page beacon.
 * Name comes from hub.profiles, falling back to the sign-up name, then the email.
 */
export async function AccountMenu() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data) return null;
  const { claims } = data;
  const [{ data: profile }, { data: role }] = await Promise.all([
    supabase.schema("hub").from("profiles").select("display_name").maybeSingle(),
    // the role, not is_admin(): before the TOTP step is_admin() is false, and the link leads there
    supabase.schema("cms").rpc("admin_role"),
  ]);
  const meta = claims.user_metadata as { name?: unknown } | undefined;
  const name = profile?.display_name ?? (typeof meta?.name === "string" ? meta.name : "");

  const links = [
    { href: "/dashboard", label: "แดชบอร์ด", icon: <LayoutDashboard /> },
    { href: "/profile", label: "โปรไฟล์ของฉัน", icon: <UserRound /> },
    ...(role
      ? [
          { href: "/admin/users", label: "จัดการผู้ใช้", icon: <Users /> },
          { href: "/admin/stats", label: "สถิติการเข้าใช้", icon: <Activity /> },
        ]
      : []),
  ];

  return (
    <>
      <Beacon />
      <UserMenu
        name={name}
        email={claims.email ?? ""}
        badge={role === "owner" ? "เจ้าของเว็บ" : role ? "แอดมิน" : undefined}
        links={links}
        signOut={
          <form action={signOut}>
            <button type="submit" className={userMenuItemClass}>
              <LogOut aria-hidden className="size-4 text-muted-foreground" />
              ออกจากระบบ
            </button>
          </form>
        }
      />
    </>
  );
}
