/**
 * Sign-in and sign-up input rules, shared by the hub's server actions (the trust boundary) and
 * its forms (live hints only). One source, so a hint can never promise what the server refuses.
 */
import { z } from "./zod-jitless";

export const email = z.email().max(254);

/** Each rule the password must pass, in the order the form lists them. */
export const PASSWORD_RULES = [
  { id: "length", label: "8 ตัวขึ้นไป", test: (p: string) => p.length >= 8 },
  { id: "letter", label: "มีตัวอักษร", test: (p: string) => /\p{L}/u.test(p) },
  { id: "digit", label: "มีตัวเลข", test: (p: string) => /\d/.test(p) },
] as const;

export const passedRules = (password: string) =>
  PASSWORD_RULES.filter((rule) => rule.test(password)).length;

export const signInInput = z.object({ email, password: z.string().min(8).max(72) });

/** A password typed twice: one rule for sign-up and for setting a new password. */
export const newPasswordInput = z
  .object({
    password: z
      .string()
      // Supabase Auth refuses more than 72 bytes (bcrypt); a Thai letter takes three
      .refine(
        (p) => new TextEncoder().encode(p).length <= 72,
        "รหัสผ่านยาวเกินไป ใช้ได้ไม่เกิน 72 ตัว หรือ 24 ตัวถ้าเป็นภาษาไทย (Too long: 72 characters at most, 24 in Thai.)",
      )
      .refine(
        (p) => passedRules(p) === PASSWORD_RULES.length,
        "รหัสผ่านต้องยาว 8 ตัวขึ้นไป มีทั้งตัวอักษรและตัวเลข (At least 8 characters, with letters and digits.)",
      ),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, {
    path: ["confirm"],
    message: "รหัสผ่านทั้งสองช่องไม่ตรงกัน (The two passwords do not match.)",
  });

export const signUpInput = z
  .object({
    // shown to other people, so no control characters or zero-width tricks
    name: z
      .string()
      .trim()
      .min(1, "กรอกชื่อที่จะแสดง")
      .max(40, "ชื่อยาวได้ไม่เกิน 40 ตัวอักษร")
      .refine((n) => !/[\p{Cc}\p{Cf}]/u.test(n), "ชื่อมีอักขระที่ใช้ไม่ได้"),
    email,
  })
  // `and` keeps the errors in the order of the form: name and email first
  .and(newPasswordInput);

export type SignUpInput = z.infer<typeof signUpInput>;

/**
 * Cloudflare Turnstile token from the hidden `cf-turnstile-response` field, for Supabase Auth's
 * `captchaToken`. Missing, empty or oversized = undefined (Supabase then refuses once CAPTCHA is on).
 */
export const captchaToken = (value: unknown) => z.string().min(1).max(2048).safeParse(value).data;
