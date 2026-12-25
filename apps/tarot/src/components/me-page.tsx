import { Button, cn } from "@empire/ui";
import { LogOut } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { useTarotData } from "@/lib/data";
import { signInUrl, signOut, useSession } from "@/lib/session";
import { signOf } from "@/lib/zodiac";
import { Help } from "./announce";
import { Coin } from "./coin";
import { OwnCard } from "./own-card";
import { LINE, ProfileForm, type Draft } from "./profile-form";
import { Reminder } from "./reminder";
import { Seat } from "./seat";
import { StandingCard } from "./stand";

const TITLE = "text-3xl leading-tight font-semibold sm:text-4xl lg:text-[3.5rem]";
const LINK =
  "underline decoration-foreground/30 underline-offset-4 hover:decoration-foreground rounded-[3px]";
const HAIR = "border-[color-mix(in_oklab,var(--foreground)_12%,transparent)]";

/** The reader's own place: their card in the stand, and what the app knows about them. */
export function MePage() {
  const { user, ready } = useSession();
  const { profile, loaded, failed, reload } = useTarotData();
  const [draft, setDraft] = useState<Draft>();
  const [open, setOpen] = useState(false);

  // the card lies face down until it is known whose it is, then turns over by itself
  const known = ready && (!user || loaded);
  useEffect(() => {
    if (!known) return;
    const turn = setTimeout(() => {
      setOpen(true);
    }, 300);
    return () => {
      clearTimeout(turn);
    };
  }, [known]);

  const { nickname: name = "", birth_date: born = null } = (user && (draft ?? profile)) || {};
  const sign = born ? signOf(born) : undefined;

  return (
    <>
      <Seat
        stand={(place) => (
          <StandingCard
            {...place}
            face={<OwnCard name={name} sign={sign} phase={place.phase} />}
            open={open && known}
            onTurn={setOpen}
            disabled={!known}
            label={
              open
                ? `ไพ่ของ${name || "คุณ"}${sign ? ` ราศี${sign.th}` : ""} แตะเพื่อคว่ำ`
                : "ไพ่ของคุณ แตะเพื่อเปิด"
            }
          />
        )}
        head={ready && (user ? <Greeting signed={known ? !!sign : undefined} /> : <Stranger />)}
        aside={user && !failed && <Figures />}
      >
        {user && (
          <div className="@container mt-10 max-w-3xl md:mt-12">
            {failed ? (
              <div role="alert">
                <p className="text-lg">โหลดโปรไฟล์ไม่สำเร็จ เช็กอินเทอร์เน็ตแล้วลองใหม่อีกครั้ง</p>
                <Button type="button" className="tt-ink mt-4 h-11 px-5" onClick={reload}>
                  ลองใหม่
                </Button>
              </div>
            ) : (
              // what was typed belongs to one loaded profile
              <ProfileForm key={String(loaded)} onDraft={setDraft} />
            )}
            <div className={`mt-8 border-t pt-6 ${HAIR}`}>
              <Reminder />
            </div>
            <div className={`mt-6 border-t pt-6 ${HAIR}`}>
              <Account email={user.email} />
            </div>
          </div>
        )}
      </Seat>
      {ready && (
        <>
          <div className="mt-16 grid items-start gap-x-16 gap-y-12 lg:mt-24 lg:grid-cols-[3fr_2fr]">
            <Help />
          </div>
          <p className="mt-12 text-sm text-muted-foreground">
            crocwork tarot รุ่น {__APP_VERSION__}
          </p>
        </>
      )}
    </>
  );
}

function Greeting({
  signed,
}: {
  /** whether the birthday is known; undefined until the profile is loaded */
  signed: boolean | undefined;
}) {
  return (
    <>
      <h1 className={TITLE}>
        <span className="inline-block">โปรไฟล์</span>
        <span className="inline-block">ของฉัน</span>
      </h1>
      <p
        className={cn(
          "mt-3 max-w-prose text-pretty max-md:hidden lg:text-lg",
          signed === undefined && "invisible",
        )}
      >
        {signed
          ? "ภาพบนไพ่คือกลุ่มดาวราศีเกิดของคุณ ตอนขึ้นจากขอบฟ้าทะเล"
          : "ใส่วันเกิด แล้วกลุ่มดาวราศีของคุณจะขึ้นมาแทนพระจันทร์คืนนี้"}
      </p>
    </>
  );
}

function Stranger() {
  return (
    <>
      <h1 className={TITLE}>
        <span className="inline-block">ไพ่ใบนี้</span>
        <span className="inline-block">ยังไม่มีชื่อ</span>
      </h1>
      <p className="mt-3 max-w-prose text-balance lg:text-lg">
        เข้าสู่ระบบแล้วชื่อกับดาวราศีของคุณจะอยู่บนไพ่ บัญชีเดียวใช้ได้ทุกระบบของ crocwork
        เก็บเหรียญและโปรไฟล์ของคุณไว้
      </p>
      <Button asChild className="tt-ink mt-5 h-11 px-5">
        <a href={signInUrl(window.location.href)}>เข้าสู่ระบบ</a>
      </Button>
    </>
  );
}

const Figure = ({ name, children }: { name: string; children: ReactNode }) => (
  <div
    className={`flex min-h-12 flex-wrap items-center justify-between gap-x-4 border-t py-2 first:border-t-0 ${HAIR}`}
  >
    <dt>{name}</dt>
    <dd className="flex items-center gap-2 font-semibold tabular-nums">{children}</dd>
  </div>
);

/** Coins, the run of days and today, as they are; a grey bar while they are not known. */
function Figures() {
  const { status } = useTarotData();
  const wait = <span className="tt-late h-5 w-12 rounded-[3px] bg-foreground/15" />;
  return (
    <dl className="max-md:mt-4 max-md:text-sm" aria-busy={!status}>
      <Figure name="เหรียญ">
        {status ? (
          <>
            <Coin className="size-5" />
            {status.coins}
          </>
        ) : (
          wait
        )}
      </Figure>
      <Figure name="เช็กอินติดกัน">{status ? `${String(status.streak)} วัน` : wait}</Figure>
      <Figure name="วันนี้">
        {status ? (
          status.checked_today ? (
            "เช็กอินแล้ว"
          ) : (
            <Link to="/#coins" className={LINK}>
              ไปเช็กอิน
            </Link>
          )
        ) : (
          wait
        )}
      </Figure>
    </dl>
  );
}

function Account({ email }: { email?: string }) {
  const [state, setState] = useState<"in" | "leaving" | "failed">("in");
  const leave = async () => {
    setState("leaving");
    try {
      await signOut();
    } catch (error) {
      console.error(error);
      setState("failed");
    }
  };
  return (
    <section aria-labelledby="account-title" className={LINE}>
      <h2 id="account-title" className="font-medium @lg:pt-2.5">
        บัญชี crocwork
      </h2>
      <div>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <p className="min-w-0 break-words">{email}</p>
          <Button
            type="button"
            variant="outline"
            className="h-11 px-4"
            disabled={state === "leaving"}
            onClick={() => void leave()}
          >
            <LogOut className="size-4" strokeWidth={1.5} aria-hidden />
            {state === "leaving" ? "กำลังออก" : "ออกจากระบบ"}
          </Button>
        </div>
        <p role="alert" className="text-sm font-medium text-destructive">
          {state === "failed" && "ออกจากระบบไม่สำเร็จ ลองใหม่อีกครั้ง"}
        </p>
      </div>
    </section>
  );
}
