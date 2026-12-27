"use server";

import { cmsValue, resolveCms, type CmsField, type CmsRow } from "@empire/core/cms";
import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { byChapter, chapterAt } from "@/lib/chapters";
import { CMS_PAGES, CMS_TAG } from "@/lib/cms";
import { createClient } from "@/lib/supabase/server";
import { plan, withDraft } from "./draft";

export type SaveState = { ok: boolean; message: string } | null;

/**
 * Every action re-checks: a server action is a public POST endpoint, the proxy only knows that
 * someone is signed in. RLS on cms.entries / cms.drafts enforces the same rule a second time.
 * Edits land in cms.drafts; the public site changes only on publish (cms.publish_page).
 */
async function adminClient() {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims) return null;
  const { data } = await supabase.schema("cms").rpc("is_admin");
  return data === true ? supabase : null;
}

type Admin = NonNullable<Awaited<ReturnType<typeof adminClient>>>;
type Wanted = {
  key: string;
  kind: CmsField["kind"] | "section";
  value: Record<string, string | number | boolean> | null;
};

/** Puts wanted values in the page's draft; a value equal to what is live leaves the draft instead. */
// the editor only says "try again"; the reason goes to the server log
const fail = (error: { message: string }) => {
  console.error("cms draft:", error.message);
  return false;
};

async function stage(supabase: Admin, app: string, page: string, wanted: Wanted[]) {
  const cms = supabase.schema("cms");
  const keys = wanted.map((w) => w.key);
  const { data: live, error } = await cms
    .from("entries")
    .select("key, kind, value")
    .eq("app", app)
    .eq("page", page)
    .in("key", keys);
  if (error) return fail(error);
  const { keep, drop } = plan(live, wanted);
  if (keep.length) {
    const { error } = await cms.from("drafts").upsert(keep.map((w) => ({ app, page, ...w })));
    if (error) return fail(error);
  }
  if (drop.length) {
    const { error } = await cms
      .from("drafts")
      .delete()
      .eq("app", app)
      .eq("page", page)
      .in("key", drop);
    if (error) return fail(error);
  }
  // both editors, /admin/content and /admin/live
  revalidatePath("/admin", "layout");
  return true;
}

const ids = z.object({
  app: z.string().regex(/^[a-z0-9-]{1,32}$/),
  page: z.string().regex(/^[a-z0-9-]{1,64}$/),
  section: z.string().regex(/^[a-z0-9-]{1,64}$/),
});

const pageOf = (app: string, page: string) =>
  CMS_PAGES.find((p) => p.app === app && p.page === page);

const field = (form: FormData, name: string) => {
  const v = form.get(name);
  return typeof v === "string" ? v.trim() : "";
};

/** The value a field's inputs hold, in the shape cms.entries stores. */
function readField(f: CmsField, key: string, form: FormData) {
  switch (f.kind) {
    case "text":
      return cmsValue.text.safeParse({ text: field(form, key) });
    case "number": {
      const raw = field(form, key).replace(/,/g, "");
      return cmsValue.number.safeParse({ n: raw === "" ? Number.NaN : Number(raw) });
    }
    case "image":
      return cmsValue.image.safeParse({
        url: field(form, `${key}:url`),
        alt: field(form, `${key}:alt`),
      });
    case "link":
      return cmsValue.link.safeParse({
        label: field(form, `${key}:label`),
        href: field(form, `${key}:href`),
      });
  }
}

const defaultOf = (f: CmsField) =>
  f.kind === "text" ? { text: f.default } : f.kind === "number" ? { n: f.default } : f.default;

export async function saveSection(_: SaveState, form: FormData): Promise<SaveState> {
  const where = ids.safeParse({
    app: form.get("app"),
    page: form.get("page"),
    section: form.get("section"),
  });
  if (!where.success) return { ok: false, message: "ไม่รู้จักส่วนนี้" };
  const { app, page, section } = where.data;
  const supabase = await adminClient();
  if (!supabase) return { ok: false, message: "บัญชีนี้แก้เนื้อหาไม่ได้ ลองเข้าสู่ระบบใหม่" };
  const fields = pageOf(app, page)?.sections.find((s) => s.key === section)?.fields;
  if (!fields) return { ok: false, message: "ไม่รู้จักส่วนนี้" };

  const wanted: Wanted[] = [];
  for (const [name, f] of Object.entries(fields)) {
    const key = `${section}.${name}`;
    const parsed = readField(f, key, form);
    if (!parsed.success)
      return {
        ok: false,
        message: `${f.label}: ${parsed.error.issues[0]?.message ?? "ไม่ถูกต้อง"}`,
      };
    // back to the default: null drops the row on publish, so a later change of the default in code shows through
    const isDefault = JSON.stringify(parsed.data) === JSON.stringify(defaultOf(f));
    wanted.push({ key, kind: f.kind, value: isDefault ? null : parsed.data });
  }

  if (!(await stage(supabase, app, page, wanted)))
    return { ok: false, message: "บันทึกไม่สำเร็จ ลองอีกครั้ง" };
  const at = new Intl.DateTimeFormat("th-TH", {
    timeStyle: "short",
    timeZone: "Asia/Bangkok",
  }).format(new Date());
  return { ok: true, message: `บันทึกร่างแล้ว เวลา ${at} กดเผยแพร่เมื่อพร้อม` };
}

const textInput = z.object({
  app: ids.shape.app,
  page: ids.shape.page,
  key: z.string().regex(/^[a-z0-9-]{1,64}\.[a-zA-Z0-9]{1,64}$/),
  text: z.string(),
});

/** One text field typed straight onto the page (/admin/live); lands in the draft like saveSection. */
export async function saveText(input: z.input<typeof textInput>): Promise<SaveState> {
  const parsed = textInput.safeParse(input);
  if (!parsed.success) return { ok: false, message: "ไม่รู้จักข้อความนี้" };
  const { app, page, key } = parsed.data;
  const [section, name = ""] = key.split(".");
  const f = pageOf(app, page)?.sections.find((s) => s.key === section)?.fields?.[name];
  if (f?.kind !== "text") return { ok: false, message: "ข้อความนี้แก้บนหน้าไม่ได้" };
  const supabase = await adminClient();
  if (!supabase) return { ok: false, message: "บัญชีนี้แก้เนื้อหาไม่ได้ ลองเข้าสู่ระบบใหม่" };
  // typed on the page as one line, whatever the layout wrapped (texts with line breaks are
  // edited at the side panel, /admin/live leaves them out)
  const text = parsed.data.text.replace(/\s+/g, " ").trim();
  const value = cmsValue.text.safeParse({ text });
  if (!value.success)
    return { ok: false, message: `${f.label}: ${value.error.issues[0]?.message ?? "ไม่ถูกต้อง"}` };
  const wanted = { key, kind: "text" as const, value: text === f.default ? null : value.data };
  if (!(await stage(supabase, app, page, [wanted])))
    return { ok: false, message: "บันทึกไม่สำเร็จ ลองอีกครั้ง" };
  return { ok: true, message: `บันทึก "${f.label}" ลงร่างแล้ว` };
}

const arrangeInput = ids.extend({
  visible: z.boolean().optional(),
  move: z.union([z.literal(-1), z.literal(1)]).optional(),
});

/** Shows / hides a section or moves it one place; rewrites every movable section's order. */
export async function arrangeSection(input: z.input<typeof arrangeInput>): Promise<SaveState> {
  const parsed = arrangeInput.safeParse(input);
  if (!parsed.success) return { ok: false, message: "ไม่รู้จักส่วนนี้" };
  const { app, page, section, visible, move } = parsed.data;
  const supabase = await adminClient();
  if (!supabase) return { ok: false, message: "บัญชีนี้แก้เนื้อหาไม่ได้ ลองเข้าสู่ระบบใหม่" };
  const def = pageOf(app, page);
  if (!def?.sections.some((s) => s.key === section && s.movable !== false)) {
    return { ok: false, message: "ส่วนนี้ย้ายหรือซ่อนไม่ได้" };
  }

  // the order as the draft has it, so two moves in a row both count
  const cms = supabase.schema("cms");
  const [live, draft] = await Promise.all(
    (["entries", "drafts"] as const).map((table) =>
      cms
        .from(table)
        .select("key, kind, value")
        .eq("app", app)
        .eq("page", page)
        .eq("kind", "section"),
    ),
  );
  if (!live?.data || !draft?.data) return { ok: false, message: "โหลดลำดับไม่สำเร็จ ลองอีกครั้ง" };

  const movable = new Set(def.sections.filter((s) => s.movable !== false).map((s) => s.key));
  const list = byChapter(
    def,
    resolveCms(def, withDraft(live.data, draft.data) as CmsRow[])
      .sections()
      .filter((s) => movable.has(s.key)),
  );
  const at = list.findIndex((s) => s.key === section);
  const item = list[at];
  if (!item) return { ok: false, message: "ไม่รู้จักส่วนนี้" };
  if (visible !== undefined) item.visible = visible;
  const to = at + (move ?? 0);
  const next = list[to];
  if (!next || chapterAt(def, next.key) !== chapterAt(def, section))
    return { ok: true, message: "" };
  list.splice(at, 1);
  list.splice(to, 0, item);

  const rows = list.map((s, order) => ({
    key: s.key,
    kind: "section" as const,
    value: { visible: s.visible, order },
  }));
  if (!(await stage(supabase, app, page, rows)))
    return { ok: false, message: "บันทึกไม่สำเร็จ ลองอีกครั้ง" };
  return { ok: true, message: "" };
}

const releaseInput = z.object({
  app: ids.shape.app,
  page: ids.shape.page,
  intent: z.union([
    z.literal("publish"),
    z.literal("discard"),
    z.string().regex(/^restore:[1-9][0-9]{0,17}$/),
  ]),
});

/** Publish the page's draft, throw it away, or put the page back as an earlier release left it. */
export async function releaseAction(_: SaveState, form: FormData): Promise<SaveState> {
  const parsed = releaseInput.safeParse({
    app: form.get("app"),
    page: form.get("page"),
    intent: form.get("intent"),
  });
  if (!parsed.success) return { ok: false, message: "ไม่รู้จักคำสั่งนี้" };
  const { app, page, intent } = parsed.data;
  const supabase = await adminClient();
  if (!supabase) return { ok: false, message: "บัญชีนี้แก้เนื้อหาไม่ได้ ลองเข้าสู่ระบบใหม่" };
  const cms = supabase.schema("cms");

  if (intent === "discard") {
    const { error } = await cms.from("drafts").delete().eq("app", app).eq("page", page);
    if (error) return { ok: false, message: "ทิ้งร่างไม่สำเร็จ ลองอีกครั้ง" };
    revalidatePath("/admin", "layout");
    return { ok: true, message: "ทิ้งร่างแล้ว หน้าเว็บยังเป็นแบบเดิม" };
  }
  const { error } =
    intent === "publish"
      ? await cms.rpc("publish_page", { app, page })
      : await cms.rpc("restore_release", { id: Number(intent.slice("restore:".length)) });
  if (error)
    return {
      ok: false,
      message: error.message.includes("nothing to publish")
        ? "ไม่มีอะไรในร่างให้เผยแพร่"
        : "ทำไม่สำเร็จ ลองอีกครั้ง",
    };
  updateTag(CMS_TAG);
  revalidatePath("/admin", "layout");
  return {
    ok: true,
    message:
      intent === "publish"
        ? "เผยแพร่แล้ว หน้าเว็บเปลี่ยนแล้ว"
        : "ย้อนกลับแล้ว หน้าเว็บเป็นแบบฉบับนั้น",
  };
}

const IMAGE_TYPES = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};

/**
 * A one-time upload URL for an image in cms-media. The file goes from the browser straight to
 * storage (no 1 MB server-action limit); the bucket itself caps size (5 MB) and type.
 */
export async function imageUploadUrl(
  type: string,
): Promise<{ error: string } | { signedUrl: string; publicUrl: string }> {
  const ext = IMAGE_TYPES[type as keyof typeof IMAGE_TYPES] as string | undefined;
  if (!ext) return { error: "ใช้ได้เฉพาะ PNG JPG WEBP GIF AVIF" };
  const supabase = await adminClient();
  if (!supabase) return { error: "บัญชีนี้แก้เนื้อหาไม่ได้" };
  const bucket = supabase.storage.from("cms-media");
  const path = `${crypto.randomUUID()}.${ext}`;
  const { data, error } = await bucket.createSignedUploadUrl(path);
  if (error) return { error: "เตรียมอัปโหลดไม่สำเร็จ" };
  return { signedUrl: data.signedUrl, publicUrl: bucket.getPublicUrl(path).data.publicUrl };
}
