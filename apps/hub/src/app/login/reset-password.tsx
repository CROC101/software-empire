"use client";

import { passedRules } from "@empire/core/auth";
import { Button, Input } from "@empire/ui";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { sendResetCode, setNewPassword, type AuthState } from "./actions";
import { Field, FormMessage, PasswordInput, PRIMARY, Strength } from "./login-form";
import { Turnstile } from "./turnstile";
import { VerifyCode } from "./verify-code";

/** Forgot password, steps 1 and 2: the address, then the code mailed to it. */
export function ForgotForm({
  next,
  email,
  expired,
}: {
  next: string;
  /** the signed-in account, when someone comes from /profile */
  email?: string;
  expired: boolean;
}) {
  const [state, action, pending] = useActionState(sendResetCode, {} satisfies AuthState);
  // "เปลี่ยนอีเมล" on the code screen leaves that answer behind and comes back here
  const [left, setLeft] = useState<AuthState | null>(null);

  return (
    <>
      <h1>{email ? "เปลี่ยนรหัสผ่าน" : "ลืมรหัสผ่าน"}</h1>
      <p>รับรหัส OTP 6 หลักทางอีเมล แล้วตั้งรหัสผ่านใหม่</p>
      {state.verify && state.email && left !== state ? (
        <VerifyCode
          email={state.email}
          purpose={state.verify}
          next={next}
          onBack={() => setLeft(state)}
        />
      ) : (
        <form action={action} className="flex flex-col gap-3">
          {expired && !state.email && (
            <p role="alert" className="text-sm text-destructive">
              หมดเวลาตั้งรหัสผ่านแล้ว ขอรหัส OTP ใหม่อีกครั้ง (Time is up. Request a new code.)
            </p>
          )}
          <Field
            label="อีเมล"
            htmlFor="forgot-email"
            hint="บัญชีที่เข้าด้วย Google ยังไม่มีรหัสผ่าน แต่ตั้งได้ที่นี่"
          >
            <Input
              id="forgot-email"
              name="email"
              type="email"
              autoComplete="email"
              inputMode="email"
              placeholder="you@example.com"
              defaultValue={state.email ?? email}
              className="h-11"
              aria-invalid={state.error ? true : undefined}
              aria-describedby="forgot-error"
              autoFocus
              required
            />
          </Field>
          <Turnstile reset={state} />
          <FormMessage id="forgot-error" state={state} />
          <Button type="submit" className={PRIMARY} disabled={pending}>
            {pending ? "กำลังส่งรหัส…" : "ส่งรหัส OTP"}
            {!pending && <ArrowRight aria-hidden className="size-4" />}
          </Button>
          <Link
            href={email ? next : `/login?next=${encodeURIComponent(next)}`}
            className="cw-blue self-center py-1 text-sm font-medium"
          >
            {email ? "ยกเลิก" : "กลับไปเข้าสู่ระบบ"}
          </Link>
        </form>
      )}
    </>
  );
}

/** Step 3. The server shows this form, and accepts it, only on a session with a fresh code. */
export function NewPasswordForm({ next, email }: { next: string; email?: string }) {
  const [state, action, pending] = useActionState(setNewPassword, {} satisfies AuthState);
  // controlled, as at sign-up: a refused password must not have to be typed again
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  // the refusal whose field was changed since: it says nothing about what stands there now
  const [typedOver, setTypedOver] = useState<AuthState>();
  // the refused field: where keyboard and screen-reader users go on
  useEffect(() => {
    if (state.field) document.getElementById(`reset-${state.field}`)?.focus();
  }, [state]);

  const mismatch = confirm.length > 0 && confirm !== password;
  const refused = (name: AuthState["field"]) =>
    state.field === name && state !== typedOver ? state.error : undefined;

  return (
    <>
      <h1>ตั้งรหัสผ่านใหม่</h1>
      <p>
        สำหรับบัญชี{" "}
        <span className="font-medium text-foreground [overflow-wrap:anywhere]">{email}</span>
      </p>
      <form action={action} className="flex flex-col gap-3">
        <input type="hidden" name="next" value={next} />
        {/* tells password managers which account to update, and the server which one was shown */}
        <input type="text" name="email" autoComplete="username" value={email} readOnly hidden />
        <Field label="รหัสผ่านใหม่" htmlFor="reset-password" error={refused("password")}>
          <PasswordInput
            id="reset-password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setTypedOver(state);
            }}
            aria-invalid={refused("password") ? true : undefined}
            aria-describedby="reset-password-error reset-rules"
            autoFocus
          />
          <Strength id="reset-rules" password={password} passed={passedRules(password)} />
        </Field>
        <Field label="ยืนยันรหัสผ่านใหม่" htmlFor="reset-confirm" error={refused("confirm")}>
          <PasswordInput
            id="reset-confirm"
            name="confirm"
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => {
              setConfirm(e.target.value);
              if (state.field === "confirm") setTypedOver(state);
            }}
            aria-invalid={mismatch || refused("confirm") ? true : undefined}
            aria-describedby="reset-confirm-error reset-confirm-note"
          />
          {!refused("confirm") && (
            <p
              id="reset-confirm-note"
              className={`min-h-4 text-sm ${mismatch ? "text-destructive" : "text-muted-foreground"}`}
            >
              {mismatch
                ? "ยังไม่ตรงกับรหัสผ่านด้านบน (Does not match yet.)"
                : confirm && "ตรงกันแล้ว"}
            </p>
          )}
        </Field>
        <FormMessage id="reset-error" state={state.field ? {} : state} />
        <Button type="submit" className={PRIMARY} disabled={pending}>
          {pending ? "กำลังบันทึก…" : "บันทึกรหัสผ่านใหม่"}
        </Button>
      </form>
    </>
  );
}

/** After step 3, at an address of its own: a reload or the back button must not offer the form. */
export function ResetDone({ next }: { next: string }) {
  // where keyboard and screen-reader users go on
  useEffect(() => document.getElementById("reset-done")?.focus(), []);

  return (
    <>
      <h1 id="reset-done" tabIndex={-1}>
        ตั้งรหัสผ่านใหม่แล้ว
      </h1>
      <p>อุปกรณ์อื่นที่เข้าสู่ระบบไว้ต้องเข้าใหม่ด้วยรหัสผ่านใหม่</p>
      {/* a plain link: next may be another app of the family */}
      <Button asChild className={PRIMARY}>
        <a href={next}>
          ไปต่อ
          <ArrowRight aria-hidden className="size-4" />
        </a>
      </Button>
    </>
  );
}
