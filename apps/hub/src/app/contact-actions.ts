"use server";

import { captchaToken } from "@empire/core/auth";
import { headers } from "next/headers";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { verifyTurnstile } from "@/lib/turnstile";

export type ContactState = { ok: boolean; message: string } | null;
export type ContactAccount = { name: string; email: string } | null;

const TOPICS = ["website", "webapp", "design", "other"] as const;

const contact = z.object({
  name: z.string().trim().min(1).max(80),
  channel: z.string().trim().min(2).max(120),
  topic: z.enum(TOPICS),
  message: z.string().trim().min(10).max(4000),
});

/** Who would send: the home page is static, so the form asks once it mounts. null = signed out. */
export async function contactAccount(): Promise<ContactAccount> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims.email) return null;
  const { data: profile } = await supabase
    .schema("hub")
    .from("profiles")
    .select("display_name")
    .maybeSingle();
  const meta = data.claims.user_metadata as { name?: unknown } | undefined;
  const name = profile?.display_name ?? (typeof meta?.name === "string" ? meta.name : "");
  return { name, email: data.claims.email };
}

/**
 * The home page contact form, for signed-in accounts only: the owner sees who wrote and replies
 * to the account's email. A honeypot field, Turnstile checked here (siteverify), then
 * hub.send_contact, which checks the session again and caps messages per account and per hour.
 */
export async function sendContact(_: ContactState, form: FormData): Promise<ContactState> {
  // bots fill every field; people never see this one
  if (form.get("company")) return { ok: true, message: "ส่งแล้ว ขอบคุณครับ" };
  const text = (key: string) => {
    const v = form.get(key);
    return typeof v === "string" ? v.trim() : "";
  };
  const parsed = contact.safeParse({
    name: text("name"),
    channel: text("channel"),
    topic: text("topic") || "other",
    message: text("message"),
  });
  if (!parsed.success)
    return {
      ok: false,
      message: "กรอกชื่อ ช่องทางติดต่อ และข้อความอย่างน้อย 10 ตัวอักษร",
    };

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth) return { ok: false, message: "เข้าสู่ระบบก่อนส่งข้อความ" };

  const ip = (await headers()).get("cf-connecting-ip");
  const bot = await verifyTurnstile(captchaToken(form.get("cf-turnstile-response")), ip);
  if (bot === "failed") return { ok: false, message: "ยืนยันว่าไม่ใช่บอทไม่ผ่าน ลองใหม่อีกครั้ง" };
  if (bot === "unavailable")
    return { ok: false, message: "ตอนนี้ฟอร์มส่งไม่ได้ ส่งอีเมลหาผมแทนได้เลย" };

  const { name, topic, message, channel } = parsed.data;
  const { error } = await supabase.schema("hub").rpc("send_contact", {
    p_name: name,
    p_channel: channel,
    p_topic: topic,
    p_message: message,
  });
  if (error)
    return {
      ok: false,
      message: error.message.includes("slow down")
        ? "ส่งถี่ไปหน่อย รอสักชั่วโมงแล้วค่อยส่งอีกครั้ง"
        : "ส่งไม่สำเร็จ ลองใหม่อีกครั้ง หรือส่งอีเมลหาผมแทน",
    };
  return { ok: true, message: "ได้รับแล้ว ผมจะตอบกลับทางอีเมลภายใน 1 วันทำการ" };
}
