"use client";

import { PASSWORD_RULES, passedRules } from "@empire/core/auth";
import { Button, Input, Label } from "@empire/ui";
import { ArrowRight, Check, Eye, EyeOff, Mail } from "lucide-react";
import Link from "next/link";
import {
  useActionState,
  useEffect,
  useId,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import { resetPath } from "@/lib/reset";
import { authenticate, type AuthState } from "./actions";
import { Turnstile } from "./turnstile";
import { VerifyCode } from "./verify-code";

export type AuthMode = "signin" | "signup";

const TABS: { id: AuthMode; label: string }[] = [
  { id: "signin", label: "เข้าสู่ระบบ" },
  { id: "signup", label: "สมัครสมาชิก" },
];

export const PRIMARY = "h-11 w-full cw-btn-blue font-semibold";

const HEADING: Record<AuthMode, [string, string]> = {
  signin: ["เข้าสู่ระบบ", "เข้าสู่ระบบด้วยรหัสผ่าน หรือรับรหัสทางอีเมล"],
  signup: ["สร้างบัญชีใหม่", "กรอกข้อมูลด้านล่าง แล้วยืนยันด้วยรหัสที่ส่งไปทางอีเมล"],
};

/** Sign in and sign up on one card; both end on the 6-digit code screen when email is needed. */
export function AuthPanel({
  next,
  mode: initial,
  alert,
}: {
  next: string;
  mode: AuthMode;
  /** a problem from before this page (an expired email link) */
  alert?: string;
}) {
  const [mode, setMode] = useState(initial);
  const id = useId();
  const [title, lead] = HEADING[mode];
  return (
    <>
      <h1>{title}</h1>
      <p>{lead}</p>
      {alert && (
        <p role="alert" className="mb-3 text-sm text-destructive">
          {alert}
        </p>
      )}
      {/* a plain link, not <Link>: a prefetch would start a sign-in nobody asked for */}
      <Button asChild variant="outline" className="mb-3 h-11 w-full">
        <a href={`/auth/google?next=${encodeURIComponent(next)}`}>
          <GoogleMark />
          ดำเนินการต่อด้วย Google
        </a>
      </Button>
      <div className="mb-3">
        <Divider>หรือใช้อีเมล</Divider>
      </div>
      <div>
        <div
          role="tablist"
          aria-label="เลือกวิธีเข้าใช้"
          className="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-muted p-1"
        >
          {TABS.map((tab) => (
            <button
              key={tab.id}
              id={`${id}-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={mode === tab.id}
              aria-controls={`${id}-panel`}
              onClick={() => setMode(tab.id)}
              className={
                mode === tab.id
                  ? "min-h-11 rounded-lg bg-background font-medium ring-1 ring-border"
                  : "min-h-11 rounded-lg font-medium text-muted-foreground hover:text-foreground"
              }
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div id={`${id}-panel`} role="tabpanel" aria-labelledby={`${id}-${mode}`}>
          {/* key: switching tabs starts the other form fresh, errors included */}
          {mode === "signin" ? (
            <SignInForm key="signin" next={next} onSignUp={() => setMode("signup")} />
          ) : (
            <SignUpForm key="signup" next={next} onSignIn={() => setMode("signin")} />
          )}
        </div>
      </div>
    </>
  );
}

/** Google's own four-colour G, which its branding rules ask for on sign-in buttons. */
function GoogleMark() {
  return (
    <svg aria-hidden viewBox="0 0 48 48" className="size-4">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

/** Once the server asks for a code, show the code screen; "เปลี่ยนอีเมล" comes back here. */
function useCodeStep(state: AuthState, next: string) {
  const [left, setLeft] = useState<AuthState | null>(null);
  // back from the code screen: the button that had focus is gone with it
  useEffect(() => {
    if (left) document.querySelector<HTMLInputElement>('input[type="email"]')?.focus();
  }, [left]);
  if (!state.verify || !state.email || left === state) return null;
  return (
    <VerifyCode
      email={state.email}
      purpose={state.verify}
      next={next}
      onBack={() => setLeft(state)}
    />
  );
}

function SignInForm({ next, onSignUp }: { next: string; onSignUp: () => void }) {
  const [state, action, pending] = useActionState(authenticate, {} satisfies AuthState);
  const code = useCodeStep(state, next);
  if (code) return code;

  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="next" value={next} />
      <Field label="อีเมล" htmlFor="signin-email">
        <Input
          id="signin-email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="you@example.com"
          defaultValue={state.email}
          className="h-11"
          required
        />
      </Field>
      <Field label="รหัสผ่าน" htmlFor="signin-password">
        <PasswordInput
          id="signin-password"
          autoComplete="current-password"
          minLength={8}
          aria-invalid={state.error ? true : undefined}
          aria-describedby="signin-error"
        />
        {/* stands beside the label, but after the field in reading and Tab order */}
        <Link
          href={resetPath(next)}
          className="absolute -top-2.5 right-0 pb-1.5 pt-2.5 text-sm leading-none text-muted-foreground hover:text-foreground hover:underline"
        >
          ลืมรหัสผ่าน
        </Link>
      </Field>
      <Turnstile reset={state} />
      <FormMessage id="signin-error" state={state} />

      <Button type="submit" name="intent" value="signin" className={PRIMARY} disabled={pending}>
        {pending ? "กำลังเข้าสู่ระบบ…" : "เข้าสู่ระบบ"}
        {!pending && <ArrowRight aria-hidden className="size-4" />}
      </Button>

      <Divider>หรือ</Divider>
      {/* formNoValidate: a code login needs only the email, not the password */}
      <Button
        type="submit"
        name="intent"
        value="code"
        variant="outline"
        formNoValidate
        className="h-11 w-full"
        disabled={pending}
      >
        <Mail aria-hidden className="size-4" />
        รับรหัส 6 หลักทางอีเมล ไม่ต้องใช้รหัสผ่าน
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        ยังไม่มีบัญชี?{" "}
        <button type="button" onClick={onSignUp} className="cw-blue font-medium">
          สมัครสมาชิก
        </button>
      </p>
    </form>
  );
}

function SignUpForm({ next, onSignIn }: { next: string; onSignIn: () => void }) {
  const [state, action, pending] = useActionState(authenticate, {} satisfies AuthState);
  // controlled: React empties uncontrolled fields after every action, and retyping a long
  // password because the name was too long is the kind of thing that makes people leave
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  // the refusal whose field was changed since: it says nothing about what stands there now
  const [typedOver, setTypedOver] = useState<AuthState>();
  // a refused field gets focus, so keyboard and screen-reader users land on what to fix
  useEffect(() => {
    if (state.field) document.getElementById(`signup-${state.field}`)?.focus();
  }, [state]);
  const code = useCodeStep(state, next);
  if (code) return code;

  const strength = passedRules(password);
  const mismatch = confirm.length > 0 && confirm !== password;
  const error = (name: AuthState["field"]) =>
    state.field === name && state !== typedOver ? state.error : undefined;
  const invalid = (name: AuthState["field"]) => (error(name) ? true : undefined);

  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="next" value={next} />
      <input type="hidden" name="intent" value="signup" />
      <Field label="ชื่อที่แสดง" htmlFor="signup-name" error={error("name")}>
        <Input
          id="signup-name"
          name="name"
          autoComplete="nickname"
          placeholder="เช่น จระเข้น้ำจืด"
          maxLength={40}
          defaultValue={state.name}
          className="h-11"
          aria-invalid={invalid("name")}
          aria-describedby="signup-name-error"
          required
        />
      </Field>
      <Field
        label="อีเมล"
        htmlFor="signup-email"
        hint="เราจะส่งรหัสยืนยัน 6 หลักไปที่อีเมลนี้"
        error={error("email")}
      >
        <Input
          id="signup-email"
          name="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          placeholder="you@example.com"
          defaultValue={state.email}
          className="h-11"
          aria-invalid={invalid("email")}
          aria-describedby="signup-email-error"
          required
        />
      </Field>
      <Field label="รหัสผ่าน" htmlFor="signup-password" error={error("password")}>
        <PasswordInput
          id="signup-password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            if (state.field === "password" || state.field === "confirm") setTypedOver(state);
          }}
          aria-invalid={invalid("password")}
          aria-describedby="signup-password-error signup-rules"
        />
        <Strength id="signup-rules" password={password} passed={strength} />
      </Field>
      <Field label="ยืนยันรหัสผ่าน" htmlFor="signup-confirm" error={error("confirm")}>
        <PasswordInput
          id="signup-confirm"
          name="confirm"
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => {
            setConfirm(e.target.value);
            if (state.field === "confirm") setTypedOver(state);
          }}
          aria-invalid={mismatch || invalid("confirm")}
          aria-describedby="signup-confirm-error signup-confirm-note"
        />
        {!error("confirm") && (
          <p
            id="signup-confirm-note"
            className={`min-h-4 text-sm ${mismatch ? "text-destructive" : "text-muted-foreground"}`}
          >
            {mismatch ? "ยังไม่ตรงกับรหัสผ่านด้านบน" : confirm && "ตรงกันแล้ว"}
          </p>
        )}
      </Field>
      <Turnstile reset={state} />
      {/* errors that belong to a field show under it; this line is for the rest */}
      <FormMessage id="signup-error" state={state.field ? {} : state} />

      {/* never disabled for bad input: a dead button doesn't say what is wrong, the server does */}
      <Button type="submit" className={PRIMARY} disabled={pending}>
        {pending ? "กำลังส่งรหัสยืนยัน…" : "สมัครสมาชิก"}
        {!pending && <ArrowRight aria-hidden className="size-4" />}
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        มีบัญชีอยู่แล้ว?{" "}
        <button type="button" onClick={onSignIn} className="cw-blue font-medium">
          เข้าสู่ระบบ
        </button>
      </p>
    </form>
  );
}

export function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  /** refused by the server; the input points here with aria-describedby `${htmlFor}-error` */
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="relative flex flex-col gap-1.5">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
      <p id={`${htmlFor}-error`} role="alert" className="text-sm text-destructive empty:sr-only">
        {error}
      </p>
    </div>
  );
}

/** Password with a show/hide eye; name defaults to "password". */
export function PasswordInput(props: ComponentProps<typeof Input>) {
  const [shown, setShown] = useState(false);
  return (
    <div className="relative">
      <Input
        name="password"
        type={shown ? "text" : "password"}
        maxLength={72}
        required
        className="h-11 pr-11"
        {...props}
      />
      <button
        type="button"
        onClick={() => setShown((s) => !s)}
        aria-label={shown ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
        aria-pressed={shown}
        className="absolute inset-y-0 right-0 grid w-11 place-items-center text-muted-foreground hover:text-foreground"
      >
        {shown ? <EyeOff aria-hidden className="size-4" /> : <Eye aria-hidden className="size-4" />}
      </button>
    </div>
  );
}

/** Three bars + the rules, ticking off as they pass (same rules the server enforces). */
export function Strength({
  id,
  password,
  passed,
}: {
  id: string;
  password: string;
  passed: number;
}) {
  const tone = ["bg-border", "bg-destructive", "bg-[var(--em-sky-500)]", "bg-[var(--em-blue-600)]"];
  return (
    <div id={id}>
      <div aria-hidden className="mt-1 grid grid-cols-3 gap-1">
        {PASSWORD_RULES.map((rule, i) => (
          <span
            key={rule.id}
            className={`h-1 rounded-full transition-colors ${i < passed ? tone[passed] : "bg-border"}`}
          />
        ))}
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm">
        {PASSWORD_RULES.map((rule) => {
          const ok = rule.test(password);
          return (
            <li
              key={rule.id}
              className={`flex items-center gap-1 ${ok ? "text-foreground" : "text-muted-foreground"}`}
            >
              <Check
                aria-hidden
                className={`size-3.5 ${ok ? "text-[var(--em-blue-600)]" : "opacity-30"}`}
                strokeWidth={3}
              />
              {rule.label}
              <span className="sr-only">{ok ? "(ผ่าน)" : "(ยังไม่ผ่าน)"}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function FormMessage({ id, state }: { id: string; state: AuthState }) {
  return (
    <>
      <p id={id} role="alert" className="text-sm text-destructive empty:hidden">
        {state.error}
      </p>
      {state.notice && (
        <p role="status" className="text-sm text-muted-foreground">
          {state.notice}
        </p>
      )}
    </>
  );
}

function Divider({ children }: { children: ReactNode }) {
  return <p className="text-center text-sm text-muted-foreground">{children}</p>;
}
