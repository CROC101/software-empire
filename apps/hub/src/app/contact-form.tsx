"use client";

import { useActionState } from "react";
import { sendContact, type ContactState } from "./contact-actions";
import { Turnstile } from "./login/turnstile";

const field =
  "cw-glass w-full rounded-xl bg-background px-3 py-2 text-base focus-visible:outline-2 focus-visible:outline-primary";

const TOPICS = [
  ["website", "เว็บไซต์"],
  ["webapp", "เว็บแอป / ระบบ"],
  ["design", "ออกแบบ"],
  ["other", "อื่น ๆ"],
] as const;

/** Write to the owner without leaving the page; lands in /admin/inbox. */
export function ContactForm() {
  const [state, act, pending] = useActionState<ContactState, FormData>(sendContact, null);
  const sent = state?.ok === true;
  return (
    <form
      id="contact-form"
      action={act}
      className="mx-auto grid w-full max-w-2xl scroll-mt-20 gap-4 px-4 py-16 sm:px-6"
    >
      <div>
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
          write to me
        </p>
        <h2 className="mt-1 font-heading text-3xl font-black">เล่าให้ผมฟังตรงนี้ก็ได้</h2>
        <p className="mt-1 text-muted-foreground">
          ข้อความถึงผมคนเดียว ไม่มีใครเห็นอีเมลของคุณ ผมตอบกลับทางอีเมลภายใน 1 วันทำการ
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1 text-sm">
          <span className="font-semibold">ชื่อ</span>
          <input name="name" required maxLength={80} autoComplete="name" className={field} />
        </label>
        <label className="grid gap-1 text-sm">
          <span className="font-semibold">อีเมลสำหรับตอบกลับ</span>
          <input
            name="email"
            type="email"
            required
            maxLength={254}
            autoComplete="email"
            className={field}
          />
        </label>
      </div>
      <fieldset className="flex flex-wrap gap-2">
        <legend className="mb-1 text-sm font-semibold">เรื่อง</legend>
        {TOPICS.map(([value, label], i) => (
          <label
            key={value}
            className="flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border px-3 text-sm has-[:checked]:border-primary has-[:checked]:bg-primary/10 has-[:checked]:font-bold"
          >
            <input type="radio" name="topic" value={value} defaultChecked={i === 0} />
            {label}
          </label>
        ))}
      </fieldset>
      <label className="grid gap-1 text-sm">
        <span className="font-semibold">อยากได้อะไร ใช้เมื่อไร</span>
        <textarea
          name="message"
          required
          minLength={10}
          maxLength={4000}
          rows={5}
          className={field}
        />
      </label>
      {/* honeypot: hidden from people and screen readers, bots fill it */}
      <input
        name="company"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden
        className="absolute -left-[9999px] size-px opacity-0"
      />
      <Turnstile reset={state} />
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={pending || sent}
          className="cw-btn-blue min-h-11 rounded-lg px-5 font-bold disabled:opacity-60"
        >
          {pending ? "กำลังส่ง…" : sent ? "ส่งแล้ว" : "ส่งข้อความ →"}
        </button>
        <p
          role="status"
          aria-live="polite"
          className={`text-sm ${state && !state.ok ? "text-destructive" : "text-muted-foreground"}`}
        >
          {state?.message}
        </p>
      </div>
    </form>
  );
}
