import type { Metadata } from "next";
import { z } from "zod";
import { requireAdmin } from "../guard";
import { FlagForm } from "./flag-form";

export const metadata: Metadata = { title: "ฟีเจอร์แฟล็ก · หลังบ้าน" };

const flags = z.array(
  z.object({
    key: z.string(),
    note: z.string(),
    rollout: z.enum(["off", "admins", "testers", "on"]),
    testers: z.array(z.object({ id: z.string(), email: z.string().nullable() })),
  }),
);

export default async function AdminFlagsPage() {
  const supabase = await requireAdmin("/admin/flags");
  const { data, error } = await supabase.schema("hub").rpc("admin_flags");
  const list = flags.safeParse(data ?? []);

  return (
    <main className="mx-auto grid max-w-6xl gap-6 px-4 pb-20 pt-4 sm:px-6">
      <div>
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">Flags</p>
        <h1 className="mt-1 font-heading text-3xl font-black">ปล่อยฟีเจอร์ทีละกลุ่ม</h1>
        <p className="mt-1 text-muted-foreground">
          เปิดให้แอดมินก่อน แล้วบัญชีทดสอบ แล้วค่อยทุกคน · แอปอ่านด้วย readFlags จาก
          @empire/core/flags
        </p>
      </div>

      <FlagForm />

      <section aria-labelledby="flags-title" className="grid gap-3">
        <h2 id="flags-title" className="font-heading text-xl font-bold">
          แฟล็กทั้งหมด
        </h2>
        {error || !list.success ? (
          <p className="text-destructive">โหลดแฟล็กไม่สำเร็จ</p>
        ) : list.data.length === 0 ? (
          <p className="text-sm text-muted-foreground">ยังไม่มีแฟล็ก</p>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {list.data.map((f) => (
              <FlagForm key={f.key} flag={f} />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
