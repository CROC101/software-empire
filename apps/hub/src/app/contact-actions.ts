"use server";

import { captchaToken, email } from "@empire/core/auth";
import { headers } from "next/headers";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { verifyTurnstile } from "@/lib/turnstile";

export type ContactState = { ok: boolean; message: string } | null;

const TOPICS = ["website", "webapp", "design", "other"] as const;

const contact = z.object({
  name: z.string().trim().min(1).max(80),
  email,
  topic: z.enum(TOPICS),
  message: z.string().trim().min(10).max(4000),
});

/**
 * The home page contact form. A public POST endpoint, so: a honeypot field, Turnstile checked here
 * (siteverify), then hub.send_contact, which also caps messages per address and per hour in SQL.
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
    email: text("email"),
    topic: text("topic") || "other",
    message: text("message"),
  });
  if (!parsed.success)
    return { ok: false, message: "กรอกชื่อ อีเมล และข้อความอย่างน้อย 10 ตัวอักษร" };

  const ip = (await headers()).get("cf-connecting-ip");
  const bot = await verifyTurnstile(captchaToken(form.get("cf-turnstile-response")), ip);
  if (bot === "failed") return { ok: false, message: "ยืนยันว่าไม่ใช่บอทไม่ผ่าน ลองใหม่อีกครั้ง" };
  if (bot === "unavailable")
    return { ok: false, message: "ตอนนี้ฟอร์มส่งไม่ได้ ส่งอีเมลหาผมแทนได้เลย" };

  const { name, topic, message } = parsed.data;
  const { error } = await (await createClient()).schema("hub").rpc("send_contact", {
    p_name: name,
    p_email: parsed.data.email,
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
