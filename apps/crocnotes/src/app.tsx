import { subsystems } from "@empire/core/subsystems";
import { Button, HubSwitcher } from "@empire/ui";
import { Gift, House, Library as Books, PanelLeft, PenLine, Settings, User } from "lucide-react";
import { lazy, Suspense, useEffect, useState } from "react";
import { Connect } from "@/components/connect";
import type { Message } from "@/components/controls";
import { DocBar, Home } from "@/components/docs";
import { MyHand } from "@/components/hand";
import Library, { SetPicker } from "@/components/library";
import { Login } from "@/components/login";
import { liveDocs } from "@/lib/docs";
import { liveSets } from "@/lib/hands";
import { useSync } from "@/lib/sync";
import { Preferences } from "@/components/settings";
import { Write } from "@/components/write";
import { MAX_TEXT, newDoc, type Doc } from "@/lib/doc";
import { addDoc, hasWork, openDoc, putDoc, SHELF_KEY, toShelf } from "@/lib/docs";
import { env } from "@/lib/env";
import { blend, HANDS_KEY, openSet, putSet, toHands } from "@/lib/hands";
import { fromHash } from "@/lib/link";
import { NAME } from "@/lib/name";
import { SETTINGS_KEY, toSettings } from "@/lib/settings";
import { useStored } from "@/lib/stored";
import { signInError, useUser } from "@/lib/supabase";

// the pictures of the cards are only loaded with this tab
const Card = lazy(() => import("@/components/card"));
const Landing = lazy(() => import("@/components/landing"));

const TABS = {
  home: ["หน้าแรก", House],
  library: ["คลัง", Books],
  write: ["สตูดิโอ", PenLine],
  card: ["การ์ด", Gift],
  settings: ["ตั้งค่า", Settings],
} as const;
type Tab = keyof typeof TABS | "landing" | "hand" | "login";

const leaveLink = () => {
  history.replaceState(null, "", location.pathname);
};

export function App() {
  // read once: coming back from Google with an error opens the sign-in page with the reason
  const [authError] = useState(() => signInError(new URL(location.href)));
  const [tab, setTab] = useState<Tab>(() => (authError ? "login" : hasWork() ? "home" : "landing"));
  const user = useUser();
  const [shelf, setShelf, docFailed] = useStored(SHELF_KEY, toShelf);
  const [folded, setFolded] = useStored("crocnotes-nav", (raw) => raw === true);
  const doc = openDoc(shelf);
  const setDoc = (next: Doc) => {
    setShelf(putDoc(shelf, next));
  };
  const [hands, setHands, handFailed] = useStored(HANDS_KEY, toHands);
  const [settings, setSettings] = useStored(SETTINGS_KEY, toSettings);
  const writing = openSet(hands);
  const hand = blend(hands);
  const [own, setOwn] = useStored("goodnotes-own", (raw) => raw !== false);
  const cloud = useSync(user?.id, { hands, shelf }, (next) => {
    setHands(next.hands);
    setShelf(next.shelf);
  });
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
          setShared(newDoc({ text: note.text.slice(0, MAX_TEXT), look: note.look }));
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

  const go = (next: Tab) => {
    setMessage(null);
    setTab(next);
  };
  const open = (id: string) => {
    setShelf({ ...shelf, active: id });
    go("write");
  };
  const add = (next: Doc) => {
    setShelf(addDoc(shelf, next));
    go("write");
  };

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
            go("home");
          }}
        >
          {NAME}
        </button>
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
      <div className="gn-shell" data-folded={folded || undefined}>
        <nav aria-label="หน้า" className="gn-side">
          {(Object.keys(TABS) as (keyof typeof TABS)[]).map((key) => {
            const [label, Icon] = TABS[key];
            return (
              <button
                key={key}
                type="button"
                title={label}
                aria-current={key === tab ? "page" : undefined}
                onClick={() => {
                  go(key);
                }}
              >
                <Icon size={18} strokeWidth={1.5} aria-hidden />
                <span>{label}</span>
              </button>
            );
          })}
          <button
            type="button"
            className="gn-me"
            title={user ? user.name : "เข้าสู่ระบบ"}
            onClick={() => {
              setTab("login");
            }}
          >
            <b aria-hidden>{user ? user.name.slice(0, 1) : <User size={16} />}</b>
            <span>{user ? user.name : "เข้าสู่ระบบ"}</span>
          </button>
          <button
            type="button"
            className="gn-fold"
            aria-label="พับเมนู"
            aria-pressed={folded}
            onClick={() => {
              setFolded(!folded);
            }}
          >
            <PanelLeft size={18} strokeWidth={1.5} aria-hidden />
          </button>
        </nav>
        <main id="content" className="min-w-0 flex-1">
          {tab === "landing" && (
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
          {tab === "home" && (
            <Home
              shelf={shelf}
              hand={hand}
              setName={writing.name}
              name={user?.name}
              onOpen={open}
              onAdd={add}
              onCard={() => {
                go("card");
              }}
              onHand={() => {
                go("hand");
              }}
              onLibrary={() => {
                go("library");
              }}
            />
          )}
          {tab === "library" && (
            <Library
              shelf={shelf}
              hands={hands}
              onShelf={setShelf}
              onHands={setHands}
              onOpen={open}
              onAdd={add}
              onWrite={(id) => {
                setHands({ ...hands, active: id });
                go("hand");
              }}
            />
          )}
          {tab === "login" && (
            <Login
              user={user}
              failed={authError}
              cloud={cloud}
              summary={() => ({
                documents: liveDocs(shelf).length,
                handwritingSets: liveSets(hands).length,
                recordedLetters: Object.keys(hand).length,
              })}
              onBack={() => {
                leaveLink();
                setTab(hasWork() ? "home" : "landing");
              }}
            />
          )}
          {tab === "write" && (
            <Write
              key={(shared ?? doc).id}
              doc={shared ?? doc}
              hand={blend(hands, (shared ?? doc).sets)}
              own={own}
              onOwn={setOwn}
              onChange={shared ? setShared : setDoc}
              message={message}
              onMessage={setMessage}
            >
              <h1 className="sr-only">พิมพ์ข้อความแล้วได้ลายมือบนกระดาษ</h1>
              {!shared && (
                <DocBar
                  shelf={shelf}
                  doc={doc}
                  onOpen={open}
                  onAdd={add}
                  onRename={(title) => {
                    setDoc({ ...doc, title });
                  }}
                />
              )}
              {!shared && (
                <SetPicker
                  hands={hands}
                  chosen={doc.sets}
                  onChange={(sets) => {
                    setDoc({ ...doc, sets });
                  }}
                />
              )}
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
                      setShelf(addDoc(shelf, shared));
                      setShared(null);
                      leaveLink();
                      setMessage({
                        text: "เก็บโน้ตจากลิงก์เป็นเอกสารใหม่แล้ว",
                        undo: () => {
                          setShelf(shelf);
                        },
                      });
                    }}
                  >
                    เก็บเป็นเอกสารใหม่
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
          {tab === "hand" && (
            <MyHand
              key={writing.id}
              name={writing.name}
              hand={writing.hand}
              onChange={(next) => {
                setHands(putSet(hands, { ...writing, hand: next }));
              }}
              failed={handFailed}
              settings={settings}
            />
          )}
          {tab === "settings" && (
            <Preferences
              settings={settings}
              onChange={setSettings}
              onHand={() => {
                go("hand");
              }}
            >
              <Connect />
            </Preferences>
          )}
        </main>
      </div>
    </div>
  );
}
