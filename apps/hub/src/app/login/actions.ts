"use server";

import {
  captchaToken as readCaptcha,
  email,
  newPasswordInput,
  signInInput,
  signUpInput,
} from "@empire/core/auth";
import { createServerSupabase } from "@empire/core/supabase";
import { safeNext } from "@/lib/apps";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import { env } from "@/lib/env";
import { PROOF_SECONDS, RESET_COOKIE, resetPath } from "@/lib/reset";
import { createClient } from "@/lib/supabase/server";
import { readReset } from "./read-reset";

/**
 * Why the code exists: "signup" = confirm a new address, "login" = passwordless sign-in,
 * "recovery" = set a new password. It decides which Supabase OTP type the code is checked against.
 */
export type CodePurpose = "signup" | "login" | "recovery";

/**
 * `email` and `name` come back so the form can refill them — React resets form fields after
 * every action. `field` names the input the error belongs to, for aria-invalid.
 */
export type AuthState = {
  error?: string;
  field?: "name" | "email" | "password" | "confirm";
  notice?: string;
  email?: string;
  name?: string;
  /** set when the next screen is "type the 6-digit code we emailed you" */
  verify?: CodePurpose;
};

export type VerifyState = {
  error?: string;
  /** refused before anything was checked, so it costs no try */
  incomplete?: boolean;
  notice?: string;
  sentAt?: number;
};

const verifyInput = z.object({
  email,
  purpose: z.enum(["signup", "login", "recovery"]),
  // exactly six digits — anything else never reaches Supabase
  token: z.string().regex(/^\d{6}$/),
});

const resendInput = verifyInput.omit({ token: true });

const field = (formData: FormData, key: string) => {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
};

// Turnstile's one-use token (turnstile.tsx); Supabase checks it once CAPTCHA is on in Auth settings
const captcha = (formData: FormData) => readCaptcha(formData.get("cf-turnstile-response"));
const BOT_CHECK =
  "ยืนยันว่าไม่ใช่บอทไม่ผ่าน รีเฟรชหน้าแล้วลองใหม่ (Bot check failed. Reload the page and try again.)";
const TOO_OFTEN =
  "ขอรหัสถี่เกินไป รอสักครู่แล้วลองใหม่ (Too many requests. Wait a moment and try again.)";
const botCheckFailed = (error: { code?: string } | null) => error?.code === "captcha_failed";

export async function authenticate(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const typed = field(formData, "email");
  const next = safeNext(formData.get("next"));
  const supabase = await createClient();
  const captchaToken = captcha(formData);

  if (formData.get("intent") === "code") {
    const parsed = email.safeParse(typed);
    if (!parsed.success) return { email: typed, error: "กรอกอีเมลให้ถูกต้อง" };
    // shouldCreateUser: false — a code login never creates accounts. Same answer whether or not
    // the address has an account, so the form can't be used to probe who is registered.
    const { error } = await supabase.auth.signInWithOtp({
      email: parsed.data,
      options: { shouldCreateUser: false, captchaToken },
    });
    if (botCheckFailed(error)) return { email: typed, error: BOT_CHECK };
    if (error?.status === 429) return { email: typed, error: TOO_OFTEN };
    return { email: parsed.data, verify: "login" };
  }

  if (formData.get("intent") === "signin") {
    const input = signInInput.safeParse({ email: typed, password: formData.get("password") });
    if (!input.success)
      return { email: typed, error: "กรอกอีเมลให้ถูกต้อง และรหัสผ่าน 8–72 ตัวอักษร" };
    const { error } = await supabase.auth.signInWithPassword({
      ...input.data,
      options: { captchaToken },
    });
    if (botCheckFailed(error)) return { email: typed, error: BOT_CHECK };
    // one message for every other failure — don't reveal which emails have accounts
    if (error) return { email: typed, error: "อีเมลหรือรหัสผ่านไม่ถูกต้อง" };
    redirect(next);
  }

  const name = field(formData, "name");
  const input = signUpInput.safeParse({
    name,
    email: typed,
    password: formData.get("password"),
    confirm: formData.get("confirm"),
  });
  if (!input.success) {
    const issue = input.error.issues[0];
    const at = issue?.path[0];
    return {
      email: typed,
      name,
      error: at === "email" ? "กรอกอีเมลให้ถูกต้อง" : (issue?.message ?? "ข้อมูลไม่ครบ"),
      field:
        at === "name" || at === "email" || at === "password" || at === "confirm" ? at : undefined,
    };
  }

  const { data, error } = await supabase.auth.signUp({
    email: input.data.email,
    password: input.data.password,
    options: {
      data: { display_name: input.data.name },
      emailRedirectTo: `${env.siteUrl}/auth/callback?next=${encodeURIComponent(next)}`,
      captchaToken,
    },
  });
  if (botCheckFailed(error)) return { email: typed, name, error: BOT_CHECK };
  if (error?.status === 429)
    return { email: typed, name, error: "ส่งอีเมลถี่เกินไป รอสักครู่แล้วลองใหม่" };
  // the project has sign-ups switched off: retrying cannot help, so say so
  if (error?.code === "signup_disabled")
    return { email: typed, name, error: "ตอนนี้ระบบยังปิดรับสมัครสมาชิกใหม่" };
  if (error) return { email: typed, name, error: "สมัครไม่สำเร็จ ลองใหม่อีกครั้ง" };
  // email confirmation on: no session until the emailed code (or link) is used
  if (!data.session) return { email: input.data.email, verify: "signup" };
  redirect(next);
}

export async function verifyCode(_prev: VerifyState, formData: FormData): Promise<VerifyState> {
  const input = verifyInput.safeParse({
    email: field(formData, "email"),
    purpose: formData.get("purpose"),
    token: field(formData, "token"),
  });
  if (!input.success)
    return { error: "กรอกรหัส 6 หลักให้ครบ (Enter all 6 digits.)", incomplete: true };

  const { email: address, purpose, token } = input.data;
  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({
    email: address,
    token,
    type: purpose === "login" ? "email" : purpose,
  });
  if (error?.status === 429)
    return {
      error:
        "ลองผิดหลายครั้งเกินไป รอสักครู่แล้วขอรหัสใหม่ (Too many attempts. Wait a moment, then request a new code.)",
    };
  // wrong, expired and already-used codes look the same from outside
  if (error) return { error: "รหัสไม่ถูกต้องหรือหมดอายุแล้ว (The code is wrong or has expired.)" };
  const next = safeNext(formData.get("next"));
  if (purpose !== "recovery") redirect(next);

  const { data } = await supabase.auth.getClaims();
  // for every path: /mfa sends second-factor accounts back to step 3
  (await cookies()).set(RESET_COOKIE, data?.claims.session_id ?? "", {
    httpOnly: true,
    sameSite: "lax",
    secure: env.siteUrl.startsWith("https:"),
    maxAge: PROOF_SECONDS,
  });
  redirect(resetPath(next));
}

export async function resendCode(_prev: VerifyState, formData: FormData): Promise<VerifyState> {
  const input = resendInput.safeParse({
    email: field(formData, "email"),
    purpose: formData.get("purpose"),
  });
  if (!input.success) return { error: "ขอรหัสใหม่ไม่สำเร็จ (Could not request a new code.)" };

  const { email: address, purpose } = input.data;
  const captchaToken = captcha(formData);
  if (purpose === "recovery") {
    const refused = await requestResetCode(address, captchaToken);
    if (refused) return { error: refused };
    return {
      notice: "ถ้ามีบัญชีที่ใช้อีเมลนี้ ระบบได้ส่งรหัสใหม่แล้ว รหัสเดิมใช้ไม่ได้แล้ว",
      sentAt: Date.now(),
    };
  }
  const supabase = await createClient();
  const { error } =
    purpose === "signup"
      ? await supabase.auth.resend({ type: "signup", email: address, options: { captchaToken } })
      : await supabase.auth.signInWithOtp({
          email: address,
          options: { shouldCreateUser: false, captchaToken },
        });
  if (botCheckFailed(error)) return { error: BOT_CHECK };
  // Supabase enforces the real resend cooldown; the button timer only mirrors it
  if (error?.status === 429) return { error: TOO_OFTEN };
  return { notice: "ส่งรหัสใหม่แล้ว รหัสเดิมใช้ไม่ได้แล้ว", sentAt: Date.now() };
}

/** Long enough to hear about a failed bot check, whatever the mail server does meanwhile. */
const ANSWER_MS = 2000;

/**
 * Asks Supabase to mail a new-password code. Returns the text of a refusal, or nothing.
 * Every answer takes ANSWER_MS: only an address with an account has to wait for the mail server.
 */
async function requestResetCode(address: string, captchaToken: string | undefined) {
  // no cookies: Supabase's PKCE cookie would be set for some answers and taken back for others
  const supabase = createServerSupabase(env, { getAll: () => [], setAll: () => undefined });
  const sent = supabase.auth.resetPasswordForEmail(address, { captchaToken });
  after(async () => {
    const { error } = await sent;
    if (error) console.error("reset code not sent:", error.code ?? error.status);
  });
  const pause = new Promise<undefined>((done) => setTimeout(() => done(undefined), ANSWER_MS));
  const error = (await Promise.race([sent, pause]))?.error;
  await pause;
  // the two refusals that say nothing about the account; the others (mail limit, mail server)
  // happen only when it exists, so they stay in the log
  if (error?.code === "captcha_failed") return BOT_CHECK;
  if (error?.code === "over_request_rate_limit") return TOO_OFTEN;
}

/** Forgot password, step 1: same answer whether or not the address has an account. */
export async function sendResetCode(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const typed = field(formData, "email");
  const address = email.safeParse(typed);
  if (!address.success)
    return { email: typed, error: "กรอกอีเมลให้ถูกต้อง (Enter a valid email address.)" };
  const refused = await requestResetCode(address.data, captcha(formData));
  return refused ? { email: typed, error: refused } : { email: address.data, verify: "recovery" };
}

/** Forgot password, step 3. Only a refusal comes back: success has its own address. */
export async function setNewPassword(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const next = safeNext(formData.get("next"));
  const { step, email: account } = await readReset();
  // the page sends a session without its second factor on to /mfa
  if (step === "mfa") redirect(resetPath(next));
  if (step === "code") redirect(`${resetPath(next)}&error=expired`);
  // another tab may have signed in to another account since the form was drawn: draw it again
  if (field(formData, "email") !== account) redirect(resetPath(next));

  const input = newPasswordInput.safeParse({
    password: formData.get("password"),
    confirm: formData.get("confirm"),
  });
  if (!input.success) {
    const issue = input.error.issues[0];
    return {
      error: issue?.message,
      field: issue?.path[0] === "confirm" ? "confirm" : "password",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: input.data.password });
  if (error?.code === "same_password")
    return {
      field: "password",
      error:
        "รหัสผ่านใหม่ต้องไม่ซ้ำกับรหัสผ่านเดิม (The new password must differ from the old one.)",
    };
  if (error?.code === "weak_password")
    return {
      field: "password",
      error:
        "รหัสผ่านนี้เดาง่ายหรือเคยรั่วไหล เลือกรหัสผ่านอื่น (Too easy to guess, or found in a leak. Choose another one.)",
    };
  if (error) {
    console.error("new password refused:", error.code ?? error.status);
    return {
      error: "ตั้งรหัสผ่านไม่สำเร็จ ลองใหม่อีกครั้ง (Could not set the password. Try again.)",
    };
  }

  const others = await supabase.auth.signOut({ scope: "others" });
  if (others.error) console.error("other sessions kept:", others.error.code);
  // one code, one new password
  (await cookies()).delete(RESET_COOKIE);
  redirect(`${resetPath(next)}&done=1`, "replace");
}
