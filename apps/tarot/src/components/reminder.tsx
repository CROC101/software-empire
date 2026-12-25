import { cn } from "@empire/ui";
import { useEffect, useState } from "react";
import { disablePush, enablePush, pushState, pushSupported, type PushState } from "@/lib/push";
import { LINE } from "./profile-form";

/** The morning reminder switch: one notification at 08:00 to open the day's card. */
export function Reminder() {
  // what the browser can or may do is known at once; whether it is on has to be asked for
  const [state, setState] = useState<PushState | null>(() => {
    if (!pushSupported()) return "unsupported";
    return Notification.permission === "denied" ? "denied" : null;
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    pushState()
      .then(setState)
      .catch(() => {
        setState("unsupported");
      });
  }, []);

  const toggle = async () => {
    setBusy(true);
    setError("");
    try {
      setState(state === "on" ? await disablePush() : await enablePush());
    } catch (err) {
      console.error(err);
      setError("ตั้งค่าแจ้งเตือนไม่สำเร็จ ลองใหม่อีกครั้ง");
    } finally {
      setBusy(false);
    }
  };

  const on = state === "on";
  return (
    <section aria-labelledby="reminder-title" className={LINE}>
      <h2 id="reminder-title" className="font-medium @lg:pt-2.5">
        เตือนทุกเช้า 8 โมง
      </h2>
      <div>
        {state === "unsupported" || state === "denied" ? null : (
          <button
            type="button"
            role="switch"
            aria-checked={on}
            aria-labelledby="reminder-title"
            aria-describedby="reminder-text"
            onClick={() => void toggle()}
            disabled={busy || state === null}
            className="group -ml-2 flex h-11 items-center gap-3 rounded-[3px] px-2 outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span
              className={cn(
                "flex h-6 w-11 items-center rounded-full border p-0.5 transition-colors duration-200",
                on ? "border-foreground bg-foreground" : "border-muted-foreground bg-card",
              )}
            >
              <span
                className={cn(
                  "size-[18px] rounded-full transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-active:scale-90",
                  on ? "translate-x-5 bg-background" : "bg-foreground",
                )}
              />
            </span>
            {state !== null && (on ? "เปิดอยู่" : "ปิดอยู่")}
          </button>
        )}
        <p id="reminder-text" className="max-w-prose text-pretty text-muted-foreground @lg:pt-2.5">
          {state === "unsupported"
            ? "เบราว์เซอร์นี้ยังรับการแจ้งเตือนไม่ได้ ถ้าใช้ iPhone ให้กดแชร์ เลือก “เพิ่มไปยังหน้าจอโฮม” แล้วเปิดจากไอคอนที่ได้"
            : state === "denied"
              ? "เบราว์เซอร์นี้ปิดการแจ้งเตือนของเว็บไว้ เปิดได้ที่ไอคอนหน้าลิงก์ของเว็บ แล้วโหลดหน้านี้ใหม่"
              : "นกฮูกจะชวนมาเปิดไพ่ประจำวันและเช็กอิน"}
        </p>
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      </div>
    </section>
  );
}
