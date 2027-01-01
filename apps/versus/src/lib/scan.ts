import { z } from "zod";

// A scan can come from someone else's computer, so every field is checked before use. A bad name
// drops that row, a bad detail becomes "", and unknown keys (the machine id) are never kept.
const NAME = /^[\p{L}\p{N}_][\p{L}\p{M}\p{N}_ .:@-]{0,79}$/u; // names of any language
const text = (re: RegExp) => z.string().regex(re).catch("");
const list = <T extends z.ZodType>(item: T) =>
  z
    .array(z.unknown())
    .max(5000)
    .transform((rows) =>
      rows.flatMap((row) => {
        const read = item.safeParse(row);
        return read.success ? [read.data] : [];
      }),
    );

const pluginSchema = z.object({
  name: z.string().regex(NAME),
  on: z.boolean().catch(false),
  version: text(/^[\w.+-]{1,12}$/),
  market: text(/^[\w.-]{1,80}$/),
  repo: text(/^[\w.-]{1,80}\/[\w.-]{1,100}$/),
});
const mcpSchema = z.object({
  name: z.string().regex(NAME),
  status: z.enum(["ok", "auth", "off", "fail", "project", "unknown"]).catch("unknown"),
});
const skillSchema = z.object({
  name: z.string().regex(NAME),
  state: z.enum(["auto", "manual", "off"]).catch("auto"),
  from: text(NAME),
});

export const scanSchema = z.object({
  v: z.literal(1),
  at: text(/^[\dT:-]{10,16}$/),
  model: text(/^[\w.[\]-]{1,60}$/),
  plugins: list(pluginSchema),
  mcp: list(mcpSchema),
  skills: list(skillSchema),
});

export type Plugin = z.infer<typeof pluginSchema>;
export type Mcp = z.infer<typeof mcpSchema>;
export type Skill = z.infer<typeof skillSchema>;
export type Scan = z.infer<typeof scanSchema>;
export type Kind = "plugins" | "mcp" | "skills";
/** `id` is "file", "sample" or the shared row's id. */
export type Pc = { id: string; label: string; scan: Scan };

export const MAX_FILE = 5_000_000;

export async function readScanFile(file: File): Promise<Scan> {
  if (file.size > MAX_FILE) throw new Error("ไฟล์ใหญ่เกิน 5 MB");
  let json: unknown;
  try {
    json = JSON.parse((await file.text()).replace(/^\uFEFF/, ""));
  } catch {
    throw new Error("ไฟล์นี้ไม่ใช่ JSON");
  }
  const scan = scanSchema.safeParse(json);
  if (!scan.success) throw new Error("ไฟล์นี้ไม่ได้มาจากตัวสแกน scan-pc.mjs");
  return scan.data;
}
