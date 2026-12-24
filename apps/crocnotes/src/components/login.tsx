import { Button } from "@empire/ui";
import { useState } from "react";
import { CopyButton, Dialog } from "@/components/controls";
import { env } from "@/lib/env";
import { NAME } from "@/lib/name";
import { supabase, type User } from "@/lib/supabase";
import { eraseAll, lastSync, type useSync } from "@/lib/sync";

const when = new Intl.DateTimeFormat("th-TH", { dateStyle: "medium", timeStyle: "short" });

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
          {last && cloud.state !== "failed" && <p className="gn-pill">เชื่อมต่อคลาวด์แล้ว</p>}
          <h1>{user.name}</h1>
          <p className="gn-note">{user.email}</p>
        </div>
      </div>
      <p className="gn-note" role="status">
        {cloud.state === "busy"
          ? "กำลังซิงก์"
          : cloud.state === "failed"
            ? "ซิงก์ไม่สำเร็จ งานในเบราว์เซอร์นี้ยังอยู่ครบ ลองใหม่อีกครั้ง"
            : last
              ? `ซิงก์ล่าสุด ${when.format(last.at)}`
              : "กดซิงก์เพื่อคัดลอกลายมือ เอกสาร และการ์ดในเบราว์เซอร์นี้เข้าบัญชีนี้"}
      </p>
      <div className="gn-two">
        <Button disabled={cloud.state === "busy"} onClick={() => void cloud.sync()}>
          ซิงก์ตอนนี้
        </Button>
        <Button variant="outline" onClick={() => void supabase?.auth.signOut()}>
          ออกจากระบบ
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
          คัดลอกข้อมูลสำหรับแจ้งปัญหา
        </CopyButton>
        <Dialog label={`ลบข้อมูล ${NAME} ทั้งหมด`}>
          <p>
            ลายมือ เอกสาร ถังขยะ และการ์ดจะถูกลบทั้งในบัญชีและในเบราว์เซอร์นี้ กู้คืนไม่ได้
            บัญชีของคุณยังอยู่
          </p>
          {failed && (
            <p role="alert" className="gn-error">
              ลบไม่สำเร็จ ยังไม่มีอะไรถูกลบในเบราว์เซอร์นี้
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
            ลบถาวร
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
      setError("เครื่องนี้ยังไม่ได้ตั้งค่า Supabase จึงเข้าสู่ระบบไม่ได้");
      return;
    }
    const { error: reason } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: env.siteUrl },
    });
    if (reason) setError("เข้าสู่ระบบไม่สำเร็จ ลองใหม่อีกครั้ง");
  }

  return (
    <div className="gn-login">
      <section>
        {user ? (
          <Account user={user} cloud={cloud} summary={summary} />
        ) : (
          <>
            <img src="/icon.png" alt="" width="72" height="72" />
            <h1>เข้าสู่ระบบ {NAME}</h1>
            <p className="gn-note">
              ไม่ต้องเข้าสู่ระบบก็ใช้ได้ งานจะอยู่ในเบราว์เซอร์นี้
              เข้าสู่ระบบเมื่ออยากซิงก์ข้ามเครื่อง
            </p>
            <Button variant="outline" onClick={() => void signIn()}>
              ดำเนินการต่อด้วย Google
            </Button>
          </>
        )}
        {error && (
          <p role="alert" className="gn-error">
            {error}
          </p>
        )}
        <button type="button" className="gn-link" onClick={onBack}>
          ← กลับ
        </button>
      </section>
      <Legal />
    </div>
  );
}

export function Legal() {
  return (
    <p className="gn-legal">
      <a href="/terms.html">ข้อตกลงการใช้งาน</a>
      <a href="/privacy.html">นโยบายความเป็นส่วนตัว</a>
    </p>
  );
}
