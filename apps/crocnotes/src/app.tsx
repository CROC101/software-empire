import { Invent } from "@/components/invent";
import { Logo } from "./components/logo";
import { tr } from "./lib/lang";
import { subsystems } from "@empire/core/subsystems";
import { Button, HubSwitcher } from "@empire/ui";
import {
  Gift,
  House,
  Languages,
  Library as Books,
  PanelLeft,
  PenLine,
  Settings,
  User,
} from "lucide-react";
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
import { SaveStatus } from "@/components/status";
import { Preferences } from "@/components/settings";
import { Dialog } from "@/components/controls";
import { Write } from "@/components/write";
import { Live } from "@/components/live";
import { useLiveRoom } from "@/lib/room-hook";
import { History } from "@/components/versions";
import { Recorder } from "@/components/recorder";
import { addHeard } from "@/lib/speech";
import { MAX_TEXT, newDoc, type Doc } from "@/lib/doc";
import { addDoc, hasWork, openDoc, putDoc, SHELF_KEY, toShelf } from "@/lib/docs";
import { env } from "@/lib/env";
import { blend, HANDS_KEY, openSet, putSet, toHands } from "@/lib/hands";
import { fromHash } from "@/lib/link";
import { NAME } from "@/lib/name";
import { Look } from "@/components/look";
import { SETTINGS_KEY, toPhoto, toSettings } from "@/lib/settings";
import { backup, restore } from "@/lib/backup";
import { CARD_KEY, toCard } from "@/lib/card";
import { useStored } from "@/lib/stored";
import { signInError, useUser } from "@/lib/supabase";

// the pictures of the cards are only loaded with this tab
const Card = lazy(() => import("@/components/card"));
const Learn = lazy(() => import("@/components/learn"));
const Landing = lazy(() => import("@/components/landing"));

const TABS = {
  home: [tr("หน้าแรก", "Home"), House],
  library: [tr("คลัง", "Library"), Books],
  write: [tr("สตูดิโอ", "Studio"), PenLine],
  card: [tr("การ์ด", "Cards"), Gift],
  learn: [tr("เรียนภาษา", "Learn"), Languages],
  settings: [tr("ตั้งค่า", "Settings"), Settings],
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
  const [guest] = useState(() => `${tr("เพื่อน", "Guest")} ${Math.floor(10 + Math.random() * 90)}`);
  const [hands, setHands, handFailed] = useStored(HANDS_KEY, toHands);
  const [settings, setSettings] = useStored(SETTINGS_KEY, toSettings);
  const [photo, setPhoto, photoFailed] = useStored("crocnotes-backdrop", toPhoto);
  const writing = openSet(hands);
  const hand = blend(hands);
  const [own, setOwn] = useStored("goodnotes-own", (raw) => raw !== false);
  const [cardSaves, setCardSaves] = useState(0);
  const cloud = useSync(
    user?.id,
    { hands, shelf },
    (next) => {
      setHands(next.hands);
      setShelf(next.shelf);
    },
    cardSaves,
  );
  // a note from a link never touches the work in this browser until the user says so
  const [shared, setShared] = useState<Doc | null>(null);
  const [message, setMessage] = useState<Message | null>(null);
  const live = useLiveRoom(
    user?.name ?? guest,
    (id, read) => {
      setShelf((was) => ({
        ...was,
        docs: was.docs.map((d) => (d.id === id ? read(d) : d)),
      }));
    },
    (id) => {
      setShelf((was) =>
        was.docs.some((d) => d.id === id)
          ? { ...was, active: id }
          : addDoc(was, newDoc({ id, text: "" })),
      );
      setTab("write");
    },
  );
  const room = live.id === doc.id ? live.room : null;
  const setDoc = (next: Doc, from: Doc = doc) => {
    // nothing to edit until the room has sent the document; typing now would be overwritten
    if (live.id === next.id && !live.room?.has()) return;
    setShelf(putDoc(shelf, next));
    if (live.id === next.id) live.room?.write(from, next);
  };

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
          setMessage({
            text: tr(
              "ลิงก์นี้เปิดไม่ได้ อาจคัดลอกมาไม่ครบ",
              "This link can't be opened. It may have been copied incompletely",
            ),
          });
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

  const preferences = (
    <Preferences
      settings={settings}
      onChange={setSettings}
      onHand={() => {
        go("hand");
      }}
      account={user?.name}
      onAccount={() => {
        setTab("login");
      }}
      photo={photo}
      photoFailed={photoFailed}
      onPhoto={setPhoto}
      onExport={() => {
        const link = document.createElement("a");
        const card = localStorage.getItem(CARD_KEY);
        const text = backup(hands, shelf, card ? toCard(JSON.parse(card)) : null);
        link.href = URL.createObjectURL(new Blob([text], { type: "application/json" }));
        link.download = `crocnotes-backup-${new Date().toISOString().slice(0, 10)}.json`;
        link.click();
        URL.revokeObjectURL(link.href);
      }}
      onImport={async (file) => {
        try {
          const next = restore(hands, shelf, await file.text());
          setHands(next.hands);
          setShelf(next.shelf);
          if (next.card && !localStorage.getItem(CARD_KEY)) {
            localStorage.setItem(CARD_KEY, JSON.stringify(next.card));
            setCardSaves((n) => n + 1);
            next.added++;
          }
          const full = next.skipped
            ? tr(` เต็มแล้ว ข้าม ${next.skipped}`, `. No room for ${next.skipped}`)
            : "";
          return tr(`เพิ่มแล้ว ${next.added} รายการ`, `Added ${next.added}`) + full;
        } catch {
          return tr("ไฟล์นี้ไม่ใช่ไฟล์สำรองของ CrocNotes", "This is not a CrocNotes backup");
        }
      }}
      agents={<Connect />}
    />
  );

  return (
    <div className="flex min-h-dvh flex-col text-[var(--foreground)]">
      <header className="gn-top">
        <HubSwitcher
          // Look draws the snow here, so the settings switch is the only one
          ambience={false}
          hubUrl={env.hubUrl}
          apps={subsystems}
          current="crocnotes"
          cookieDomain={import.meta.env.VITE_COOKIE_DOMAIN}
          iconOnly
          className="size-11 justify-center rounded-md text-[var(--gn-on-ink)] hover:bg-[var(--gn-ink-up)]"
        />
        <button
          type="button"
          className="gn-logo"
          onClick={() => {
            go("home");
          }}
          aria-label={NAME}
        >
          <Logo />
        </button>
        <SaveStatus
          signedIn={!!user}
          cloud={cloud}
          failed={docFailed || handFailed}
          onRetry={() => {
            if (docFailed) setShelf(shelf);
            if (handFailed) setHands(hands);
            void cloud.sync();
          }}
        />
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
            tr("เข้าสู่ระบบ", "Sign in")
          )}
        </button>
      </header>
      <Look settings={settings} photo={photo} />
      <div className="gn-shell" data-folded={folded || undefined}>
        <nav aria-label={tr("หน้า", "Page")} className="gn-side">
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
            title={user ? user.name : tr("เข้าสู่ระบบ", "Sign in")}
            onClick={() => {
              setTab("login");
            }}
          >
            <b aria-hidden>{user ? user.name.slice(0, 1) : <User size={16} />}</b>
            <span>{user ? user.name : tr("เข้าสู่ระบบ", "Sign in")}</span>
          </button>
          <button
            type="button"
            className="gn-fold"
            aria-label={tr("พับเมนู", "Collapse menu")}
            aria-pressed={folded}
            onClick={() => {
              setFolded(!folded);
            }}
          >
            <PanelLeft size={18} strokeWidth={1.5} aria-hidden />
          </button>
        </nav>
        <main id="content" className="min-w-0 flex-1">
          {location.pathname !== "/" && (
            <p role="status" className="p-6">
              {tr(
                "ไม่พบหน้าที่เปิด จึงแสดงหน้านี้แทน",
                "That page does not exist, so this one is shown",
              )}{" "}
              <a href="/" className="underline underline-offset-4">
                {tr("กลับหน้าแรก", "Home")}
              </a>
            </p>
          )}
          {tab === "landing" && (
            <Suspense
              fallback={<p className="gn-note p-6">{tr("กำลังหยิบการ์ด", "Fetching the card")}</p>}
            >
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
              {...(room &&
                !shared && {
                  live: { history: room.history, peers: live.peers, point: room.point },
                })}
              message={message}
              onMessage={setMessage}
            >
              <h1 className="sr-only">
                {tr("พิมพ์ข้อความแล้วได้ลายมือบนกระดาษ", "Type, and get handwriting on paper")}
              </h1>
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
              <div className="gn-actions">
                <Dialog label={tr("ตั้งค่า", "Settings")} icon={<Settings size={16} aria-hidden />}>
                  {preferences}
                </Dialog>
                {!shared && (
                  <Live
                    inRoom={live.id === doc.id}
                    waiting={!room?.has()}
                    peers={live.peers}
                    onShare={() => {
                      live.share(doc);
                    }}
                    onLeave={live.leave}
                  />
                )}
                {!shared && <History doc={doc} onRestore={setDoc} />}
                {!shared && (
                  <Recorder
                    onHeard={(heard) => {
                      setDoc({ ...doc, text: addHeard(doc.text, heard) });
                    }}
                  />
                )}
              </div>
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
                  {tr(
                    "เบราว์เซอร์ไม่ยอมให้บันทึก งานนี้จะหายเมื่อปิดหน้า",
                    "Your browser won't save. This work is lost when you close the page",
                  )}
                </p>
              )}
              {shared && (
                <div className="gn-notice">
                  <p>
                    {tr(
                      "โน้ตนี้เปิดจากลิงก์ งานเดิมของคุณยังอยู่ครบ",
                      "This note came from a link. Your own work is untouched",
                    )}
                  </p>
                  <Button
                    size="sm"
                    onClick={() => {
                      setShelf(addDoc(shelf, shared));
                      setShared(null);
                      leaveLink();
                      setMessage({
                        text: tr(
                          "เก็บโน้ตจากลิงก์เป็นเอกสารใหม่แล้ว",
                          "Saved the linked note as a new document",
                        ),
                        undo: () => {
                          setShelf(shelf);
                        },
                      });
                    }}
                  >
                    {tr("เก็บเป็นเอกสารใหม่", "Save as new document")}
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
                    {tr("กลับไปงานเดิม", "Back to my work")}
                  </Button>
                </div>
              )}
            </Write>
          )}
          {tab === "card" && (
            <Suspense
              fallback={<p className="gn-note p-6">{tr("กำลังหยิบการ์ด", "Fetching the card")}</p>}
            >
              <Card
                onSaved={() => {
                  setCardSaves((n) => n + 1);
                }}
                hand={hand}
                own={own}
                onOwn={setOwn}
                onRecord={() => {
                  setTab("hand");
                }}
              />
            </Suspense>
          )}
          {tab === "learn" && (
            <Suspense
              fallback={<p className="gn-note p-6">{tr("กำลังเปิดตำรา", "Opening the book")}</p>}
            >
              <Learn />
            </Suspense>
          )}
          {tab === "hand" && (
            <div className="gn-hand-invent">
              <Invent
                hands={hands}
                onHands={(next) => {
                  setHands(next);
                  setOwn(true);
                }}
              />
            </div>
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
          {tab === "settings" && preferences}
        </main>
      </div>
    </div>
  );
}
