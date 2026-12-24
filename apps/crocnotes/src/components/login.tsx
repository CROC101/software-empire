import { lang, tr } from "../lib/lang";
import { Button } from "@empire/ui";
import { useState } from "react";
import { CopyButton, Dialog } from "@/components/controls";
import { env } from "@/lib/env";
import { NAME } from "@/lib/name";
import { supabase, type User } from "@/lib/supabase";
import { eraseAll, lastSync, type useSync } from "@/lib/sync";

const when = new Intl.DateTimeFormat(lang === "en" ? "en-GB" : "th-TH", {
  dateStyle: "medium",
  timeStyle: "short",
});

function Account({
  user,
  cloud,
  summary,
}: {
  user: User;
  cloud: ReturnType<typeof useSync>;
  summary: () => Record<string, number>;
}) {
  const [failed, setFailed] = useState(false);
  const last = lastSync(user.id);
  return (
    <>
      <div className="gn-who">
        {user.picture ? (
          <img src={user.picture} alt="" width="56" height="56" referrerPolicy="no-referrer" />
        ) : (
          <b aria-hidden>{user.name.slice(0, 1)}</b>
        )}
        <div>
          {last && cloud.state !== "failed" && (
            <p className="gn-pill">{tr("เชื่อมต่อคลาวด์แล้ว", "Connected to the cloud")}</p>
          )}
          <h1>{user.name}</h1>
          <p className="gn-note">{user.email}</p>
        </div>
      </div>
      <p className="gn-note" role="status">
        {cloud.state === "busy"
          ? tr("กำลังซิงก์", "Syncing")
          : cloud.state === "failed"
            ? tr(
                "ซิงก์ไม่สำเร็จ งานในเบราว์เซอร์นี้ยังอยู่ครบ ลองใหม่อีกครั้ง",
                "Sync failed. Your work in this browser is safe. Please try again",
              )
            : cloud.held
              ? tr(
                  "งานในเบราว์เซอร์นี้เคยซิงก์กับบัญชีอื่น กดซิงก์ถ้าต้องการคัดลอกเข้าบัญชีนี้ด้วย",
                  "This browser's work was synced to another account. Press sync to copy it into this one too",
                )
              : last
                ? tr(`ซิงก์ล่าสุด ${when.format(last.at)}`, `Last synced ${when.format(last.at)}`)
                : tr("กำลังเตรียมซิงก์", "Getting ready to sync")}
      </p>
      <div className="gn-two">
        <Button disabled={cloud.state === "busy"} onClick={() => void cloud.sync()}>
          {tr("ซิงก์ตอนนี้", "Sync now")}
        </Button>
        <Button variant="outline" onClick={() => void supabase?.auth.signOut()}>
          {tr("ออกจากระบบ", "Sign out")}
        </Button>
      </div>
      <div className="gn-two">
        {/* counts and times only: nothing that identifies the person or the project */}
        <CopyButton
          text={() =>
            JSON.stringify({
              app: NAME,
              time: new Date().toISOString(),
              browser: navigator.userAgent,
              sync: cloud.state,
              lastSync: last ? new Date(last.at).toISOString() : null,
              ...summary(),
            })
          }
        >
          {tr("คัดลอกข้อมูลสำหรับแจ้งปัญหา", "Copy diagnostic info")}
        </CopyButton>
        <Dialog label={tr(`ลบข้อมูล ${NAME} ทั้งหมด`, `Delete all ${NAME} data`)}>
          <p>
            {tr(
              "ลายมือ เอกสาร ถังขยะ และการ์ดจะถูกลบทั้งในบัญชีและในเบราว์เซอร์นี้ กู้คืนไม่ได้ บัญชีของคุณยังอยู่",
              "Handwriting, documents, trash and cards are deleted from your account and from this browser. This cannot be undone. Your account remains",
            )}
          </p>
          {failed && (
            <p role="alert" className="gn-error">
              {tr(
                "ลบไม่สำเร็จ ยังไม่มีอะไรถูกลบในเบราว์เซอร์นี้",
                "Delete failed. Nothing in this browser was deleted",
              )}
            </p>
          )}
          <Button
            size="sm"
            className="gn-danger"
            onClick={() => {
              eraseAll(user.id).then(
                () => {
                  location.reload();
                },
                () => {
                  setFailed(true);
                },
              );
            }}
          >
            {tr("ลบถาวร", "Delete forever")}
          </Button>
        </Dialog>
      </div>
    </>
  );
}

export function Login({
  user,
  failed,
  onBack,
  cloud,
  summary,
}: {
  user: User | null;
  failed: string;
  onBack: () => void;
  cloud: ReturnType<typeof useSync>;
  summary: () => Record<string, number>;
}) {
  const [error, setError] = useState(failed);

  async function signIn() {
    if (!supabase) {
      setError(
        tr(
          "เครื่องนี้ยังไม่ได้ตั้งค่า Supabase จึงเข้าสู่ระบบไม่ได้",
          "Supabase isn't set up on this device, so you can't sign in",
        ),
      );
      return;
    }
    const { error: reason } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: env.siteUrl },
    });
    if (reason)
      setError(tr("เข้าสู่ระบบไม่สำเร็จ ลองใหม่อีกครั้ง", "Sign-in failed. Please try again"));
  }

  return (
    <div className="gn-login">
      <section>
        {user ? (
          <Account user={user} cloud={cloud} summary={summary} />
        ) : (
          <>
            <img src="/icon.png" alt="" width="72" height="72" />
            <h1>
              {tr("เข้าสู่ระบบ", "Sign in to")} {NAME}
            </h1>
            <p className="gn-note">
              {tr(
                "ไม่ต้องเข้าสู่ระบบก็ใช้ได้ งานจะอยู่ในเบราว์เซอร์นี้ เมื่อเข้าสู่ระบบแล้ว ลายมือ เอกสาร และการ์ดจะขึ้นบัญชีเองโดยอัตโนมัติ",
                "You can use it without signing in. Work stays in this browser. Once you sign in, handwriting, documents and cards upload to your account automatically",
              )}
            </p>
            <Button variant="outline" onClick={() => void signIn()}>
              {tr("ดำเนินการต่อด้วย Google", "Continue with Google")}
            </Button>
            {/* the hub signs in to the same accounts and sends the person back here */}
            <Button
              variant="outline"
              onClick={() => {
                const url = new URL("/login", env.hubUrl);
                url.searchParams.set("next", env.siteUrl);
                location.assign(url);
              }}
            >
              {tr("ดำเนินการต่อด้วยบัญชี crocwork", "Continue with your crocwork account")}
            </Button>
          </>
        )}
        {error && (
          <p role="alert" className="gn-error">
            {error}
          </p>
        )}
        <button type="button" className="gn-link" onClick={onBack}>
          {tr("← กลับ", "← Back")}
        </button>
      </section>
      <Legal />
    </div>
  );
}

export function Legal() {
  return (
    <p className="gn-legal">
      <a href="/terms.html">{tr("ข้อตกลงการใช้งาน", "Terms of use")}</a>
      <a href="/privacy.html">{tr("นโยบายความเป็นส่วนตัว", "Privacy policy")}</a>
    </p>
  );
}
