import { subsystems } from "@empire/core/subsystems";
import { Button, HubSwitcher } from "@empire/ui";
import { lazy, Suspense, useEffect, useState } from "react";
import { Connect } from "@/components/connect";
import type { Message } from "@/components/controls";
import { MyHand } from "@/components/hand";
import { Login } from "@/components/login";
import { Write } from "@/components/write";
import { MAX_TEXT, toDoc, type Doc } from "@/lib/doc";
import { env } from "@/lib/env";
import { fromHash } from "@/lib/link";
import { NAME } from "@/lib/name";
import { toHand } from "@/lib/pen";
import { useStored } from "@/lib/stored";
import { signInError, useUser } from "@/lib/supabase";

// the pictures of the cards are only loaded with this tab
const Card = lazy(() => import("@/components/card"));
const Landing = lazy(() => import("@/components/landing"));

const TABS = { write: "เขียน", card: "การ์ด", hand: "ลายมือของฉัน", ai: "เชื่อม AI" };
type Tab = keyof typeof TABS | "home" | "login";

const leaveLink = () => {
  history.replaceState(null, "", location.pathname);
};

export function App() {
  // read once: coming back from Google with an error opens the sign-in page with the reason
  const [authError] = useState(() => signInError(new URL(location.href)));
  const [tab, setTab] = useState<Tab>(authError ? "login" : "home");
  const user = useUser();
  const [doc, setDoc, docFailed] = useStored("goodnotes", toDoc);
  const [hand, setHand, handFailed] = useStored("goodnotes-hand", toHand);
  const [own, setOwn] = useStored("goodnotes-own", (raw) => raw !== false);
  // a note from a link never touches the work in this browser until the user says so
  const [shared, setShared] = useState<Doc | null>(null);
  const [message, setMessage] = useState<Message | null>(null);

  useEffect(() => {
    const read = () => {
      if (!location.hash.startsWith("#n=")) {
        setShared(null);
        return;
      }
      void fromHash(location.hash).then((note) => {
        setTab("write");
        if (note) {
          setMessage(null);
          setShared({ text: note.text.slice(0, MAX_TEXT), look: note.look, strokes: [] });
        } else {
          setMessage({ text: "ลิงก์นี้เปิดไม่ได้ อาจคัดลอกมาไม่ครบ" });
        }
      });
    };
    read();
    window.addEventListener("hashchange", read);
    return () => {
      window.removeEventListener("hashchange", read);
    };
  }, []);

  return (
    <div className="flex min-h-dvh flex-col text-[var(--foreground)]">
      <header className="gn-top">
        <HubSwitcher
          hubUrl={env.hubUrl}
          apps={subsystems}
          current="crocnotes"
          cookieDomain={import.meta.env.VITE_COOKIE_DOMAIN}
          iconOnly
          className="size-11 justify-center rounded-md text-[var(--foreground)] hover:bg-[color-mix(in_oklab,var(--foreground)_10%,transparent)]"
        />
        <button
          type="button"
          className="gn-logo"
          onClick={() => {
            setTab("home");
          }}
        >
          {NAME}
        </button>
        <nav aria-label="หน้า">
          {(Object.keys(TABS) as (keyof typeof TABS)[]).map((key) => (
            <button
              key={key}
              type="button"
              aria-current={key === tab ? "page" : undefined}
              onClick={() => {
                setTab(key);
              }}
            >
              {TABS[key]}
            </button>
          ))}
        </nav>
        <button
          type="button"
          className="gn-account"
          onClick={() => {
            setTab("login");
          }}
        >
          {user ? (
            <>
              {user.picture && (
                <img
                  src={user.picture}
                  alt=""
                  width="28"
                  height="28"
                  referrerPolicy="no-referrer"
                />
              )}
              <span>{user.name}</span>
            </>
          ) : (
            "เข้าสู่ระบบ"
          )}
        </button>
      </header>
      <main id="content" className="flex-1">
        {tab === "home" && (
          <Suspense fallback={<p className="gn-note p-6">กำลังหยิบการ์ด</p>}>
            <Landing
              hand={hand}
              own={own}
              onEdit={() => {
                setTab("card");
              }}
              onRecord={() => {
                setTab("hand");
              }}
            />
          </Suspense>
        )}
        {tab === "login" && (
          <Login
            user={user}
            failed={authError}
            onBack={() => {
              leaveLink();
              setTab("home");
            }}
          />
        )}
        {tab === "write" && (
          <Write
            doc={shared ?? doc}
            hand={hand}
            own={own}
            onOwn={setOwn}
            onChange={shared ? setShared : setDoc}
            message={message}
            onMessage={setMessage}
          >
            <h1 className="sr-only">พิมพ์ข้อความแล้วได้ลายมือบนกระดาษ</h1>
            {docFailed && (
              <p role="alert" className="gn-error">
                เบราว์เซอร์ไม่ยอมให้บันทึก งานนี้จะหายเมื่อปิดหน้า
              </p>
            )}
            {shared && (
              <div className="gn-notice">
                <p>โน้ตนี้เปิดจากลิงก์ งานเดิมของคุณยังอยู่ครบ</p>
                <Button
                  size="sm"
                  onClick={() => {
                    setDoc(shared);
                    setShared(null);
                    leaveLink();
                    setMessage({
                      text: "เก็บโน้ตจากลิงก์แทนงานเดิมแล้ว",
                      undo: () => {
                        setDoc(doc);
                      },
                    });
                  }}
                >
                  เก็บแทนงานเดิม
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setShared(null);
                    setMessage(null);
                    leaveLink();
                  }}
                >
                  กลับไปงานเดิม
                </Button>
              </div>
            )}
          </Write>
        )}
        {tab === "card" && (
          <Suspense fallback={<p className="gn-note p-6">กำลังหยิบการ์ด</p>}>
            <Card
              hand={hand}
              own={own}
              onOwn={setOwn}
              onRecord={() => {
                setTab("hand");
              }}
            />
          </Suspense>
        )}
        {tab === "hand" && <MyHand hand={hand} onChange={setHand} failed={handFailed} />}
        {tab === "ai" && <Connect />}
      </main>
    </div>
  );
}
