import { Button } from "@empire/ui";
import { useState } from "react";
import { env } from "@/lib/env";
import { NAME } from "@/lib/name";
import { supabase, type User } from "@/lib/supabase";

export function Login({
  user,
  failed,
  onBack,
}: {
  user: User | null;
  failed: string;
  onBack: () => void;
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
        <img src="/icon.png" alt="" width="72" height="72" />
        <h1>{user ? user.name : `เข้าสู่ระบบ ${NAME}`}</h1>
        <p className="gn-note">ลายมือและงานเขียนยังเก็บอยู่ในเบราว์เซอร์นี้เท่านั้น</p>
        {user ? (
          <Button variant="outline" onClick={() => void supabase?.auth.signOut()}>
            ออกจากระบบ
          </Button>
        ) : (
          <Button variant="outline" onClick={() => void signIn()}>
            ดำเนินการต่อด้วย Google
          </Button>
        )}
        {error && (
          <p role="alert" className="gn-error">
            {error}
          </p>
        )}
        <button type="button" className="gn-link" onClick={onBack}>
          กลับหน้าแรก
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
