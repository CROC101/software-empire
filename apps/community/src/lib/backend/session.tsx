import type { User } from "@supabase/supabase-js";
import { PhoneFrame } from "@empire/ui";
import { Loader2, LogIn, UserPlus } from "lucide-react";
import { createContext, use, useCallback, useEffect, useState, type ReactNode } from "react";
import { env } from "@/lib/env";
import { db, supabase } from "@/lib/supabase";

/// ตัวตนของผู้ใช้ — ใช้ session ของ Supabase ที่ Hub ตั้งไว้ (cookie เดียวกันทุกแอป)
/// รักษา API เดิมของ csmju-nexus (useMe · useSignOut · SessionProvider) ให้หน้าจอเดิมไม่ต้องแก้

/// the empire has two kinds of people: members, and admins (community.profiles.role = ADMIN)
export type CoreRole = "member" | "admin";
export type SubsystemRole = "GUEST" | "EDITOR" | "ADMIN";

export interface Me {
  /** Supabase user id — every `coreUserId` in this app is a user id. */
  id: string;
  email: string;
  coreRole: CoreRole;
  subsystemRole: SubsystemRole;
  session?: { expiresAt: string };
}

/** Hub sign-in page that sends the user back to `next` (a path on this app). */
export function loginHref(next?: string): string {
  const url = new URL("/login", env.hubUrl);
  url.searchParams.set("next", new URL(next ?? currentPath(), env.supabase.siteUrl).href);
  return url.href;
}

export function currentPath(): string {
  return window.location.pathname + window.location.search;
}

// role comes from community.profiles (admins are set in the database, never by the client);
// until that loads everyone is an EDITOR — the database still enforces the real role
const toMe = (user: User): Me => ({
  id: user.id,
  email: user.email ?? "",
  coreRole: "member",
  subsystemRole: "EDITOR",
});

type State = { status: "loading" } | { status: "signed-out" } | { status: "ready"; me: Me };

const MeContext = createContext<Me | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        setState({ status: "signed-out" });
        return;
      }
      const me = toMe(session.user);
      setState({ status: "ready", me });
      // after the callback returns: supabase-js deadlocks if we query inside onAuthStateChange
      setTimeout(() => {
        void db()
          .from("profiles")
          .select("role")
          .eq("user_id", me.id)
          .maybeSingle()
          .then(({ data: profile }) => {
            const role = profile?.role as SubsystemRole | undefined;
            if (!role || role === me.subsystemRole) return;
            setState({
              status: "ready",
              me: {
                ...me,
                subsystemRole: role,
                coreRole: role === "ADMIN" ? "admin" : me.coreRole,
              },
            });
          });
      }, 0);
    });
    return () => {
      data.subscription.unsubscribe();
    };
  }, []);

  if (state.status === "loading") {
    return (
      <div role="status" className="grid min-h-dvh place-items-center text-muted-foreground">
        <Loader2 aria-hidden className="size-6 animate-spin" />
        <span className="sr-only">กำลังตรวจสอบตัวตน…</span>
      </div>
    );
  }
  if (state.status === "signed-out") return <SignInScreen />;
  return <MeContext value={state.me}>{children}</MeContext>;
}

/** Hub sign-up: the same login page, opened on its "create account" tab. */
function signUpHref(): string {
  const url = new URL(loginHref());
  url.searchParams.set("mode", "signup");
  return url.href;
}

const SHOTS = [
  { src: "/previews/m-community.webp", tilt: "-rotate-[6deg] -translate-x-[38%]" },
  { src: "/previews/m-messages.webp", tilt: "rotate-[4deg] translate-x-[38%] -translate-y-4" },
];

function SignInScreen() {
  return (
    <main className="grid min-h-dvh bg-background lg:grid-cols-[1.1fr_1fr]">
      <section className="flex flex-col justify-center gap-8 px-6 pb-4 pt-12 sm:px-10 lg:py-16 lg:pl-16">
        <div className="flex items-center gap-3">
          <span className="nx-logo-badge grid size-10 place-items-center p-0.5">
            <img src="/crocwork-logo.webp" alt="" className="size-9 object-contain" />
          </span>
          <span className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground">
            crocwork community
          </span>
        </div>
        <div className="max-w-xl">
          <h1 className="font-heading text-4xl font-black leading-tight sm:text-5xl">
            แชร์รูป คุยกับเพื่อน
            <span className="block text-primary">ในที่เดียว</span>
          </h1>
          <p className="mt-4 max-w-md text-base text-muted-foreground">
            โพสต์รูปและคลิปสั้น ส่งข้อความ ตั้งห้องคุยตามเรื่องที่ชอบ และคุยเสียงกับเพื่อน ด้วยบัญชี
            crocwork บัญชีเดียวที่ใช้ได้ทุกระบบ
          </p>
        </div>
        <div aria-hidden className="relative mx-auto h-[19rem] w-full max-w-sm max-lg:hidden">
          {SHOTS.map((shot) => (
            <PhoneFrame
              key={shot.src}
              className={`absolute inset-x-0 top-0 w-[11rem] sm:w-[11rem] md:w-[11rem] ${shot.tilt}`}
            >
              <img src={shot.src} alt="" className="size-full object-cover object-top" />
            </PhoneFrame>
          ))}
        </div>
      </section>

      <section className="flex items-center justify-center px-6 pb-12 sm:px-10 lg:border-l lg:border-border lg:py-16">
        <div className="w-full max-w-sm">
          <h2 className="font-heading text-2xl font-bold">เข้าใช้ community</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            ล็อกอินที่ crocwork hub แล้วจะกลับมาหน้านี้เอง
          </p>
          <div className="mt-6 flex flex-col gap-3">
            <a
              href={loginHref()}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 font-semibold text-primary-foreground hover:bg-primary/90"
            >
              <LogIn aria-hidden className="size-5" />
              เข้าสู่ระบบ
            </a>
            <a
              href={signUpHref()}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border px-5 font-semibold hover:bg-accent"
            >
              <UserPlus aria-hidden className="size-5" />
              สมัครสมาชิก
            </a>
          </div>
          <div aria-hidden className="relative mx-auto mt-10 h-[16rem] w-full max-w-xs lg:hidden">
            {SHOTS.map((shot) => (
              <PhoneFrame
                key={shot.src}
                className={`absolute inset-x-0 top-0 w-[9rem] sm:w-[9rem] md:w-[9rem] ${shot.tilt}`}
              >
                <img src={shot.src} alt="" className="size-full object-cover object-top" />
              </PhoneFrame>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}

export function useMe(): Me {
  const me = use(MeContext);
  if (!me) throw new Error("useMe ต้องอยู่ใต้ <SessionProvider>");
  return me;
}

/** Clears the shared cookie — signs the user out of every Empire app. */
export function useSignOut(): () => Promise<void> {
  return useCallback(async () => {
    await supabase.auth.signOut();
  }, []);
}
