import {
  CircleAlert,
  CircleCheck,
  CircleHelp,
  Expand,
  PanelRightOpen,
  Power,
  RotateCcw,
  Sparkles,
  TriangleAlert,
  Undo2,
  X,
  type LucideIcon,
} from "lucide-react";
import { useMemo, useState, type CSSProperties } from "react";
import { cn } from "@empire/ui";
import {
  check,
  missing,
  power,
  SLOTS,
  type Build,
  type Check,
  type Level,
  type Slot,
} from "@/lib/build";
import { STARTERS } from "@/lib/route";
import { brief, title } from "@/lib/specs";
import { Buy } from "./buy";
import { Os } from "./os";
import { Picker } from "./picker";
import { Stage } from "./stage";

const LEVEL: Record<Level, { icon: LucideIcon; color: string; name: string }> = {
  bad: { icon: CircleAlert, color: "text-[var(--destructive)]", name: "ใส่ไม่ได้" },
  warn: { icon: TriangleAlert, color: "text-[var(--warning)]", name: "ควรระวัง" },
  blank: { icon: CircleHelp, color: "text-[var(--muted-foreground)]", name: "ข้อมูลไม่พอ" },
  ok: { icon: CircleCheck, color: "text-[var(--success)]", name: "ผ่าน" },
};

function Results({ items }: { items: Check[] }) {
  return (
    <ul className="grid gap-2">
      {items.map((c) => {
        const { icon: Icon, color, name } = LEVEL[c.level];
        return (
          <li key={c.id} className="flex gap-2 text-sm">
            <Icon
              size={16}
              strokeWidth={1.5}
              className={cn("mt-1 shrink-0", color)}
              role="img"
              aria-label={name}
            />
            {c.text}
          </li>
        );
      })}
    </ul>
  );
}

const section = "border-t border-[color-mix(in_oklab,var(--foreground)_8%,transparent)] p-4";

export function Builder({
  build,
  onChange,
  onUndo,
}: {
  build: Build;
  onChange: (build: Build) => void;
  onUndo?: () => void;
}) {
  const [slot, setSlot] = useState<Slot | null>(null);
  const [open, setOpen] = useState(false);
  const [apart, setApart] = useState(false);
  const [on, setOn] = useState(false);
  const [home, setHome] = useState(0);
  const [note, setNote] = useState("");
  const [screen, setScreen] = useState(false);
  const [show, setShow] = useState(0);
  const [cheered, setCheered] = useState(0);

  const checks = useMemo(() => check(build), [build]);
  const use = useMemo(() => power(build), [build]);
  const gaps = missing(build);
  const bad = checks.filter((c) => c.level === "bad");
  const warn = checks.filter((c) => c.level === "warn");
  const rest = checks.filter((c) => c.level === "ok" || c.level === "blank");
  const ready = gaps.length === 0 && bad.length === 0;
  const running = on && ready;
  const view = useMemo(
    () => ({ open, apart, on: running, focus: slot }),
    [open, apart, running, slot],
  );

  const change = (next: Build) => {
    // nobody swaps parts in a running machine
    setOn(false);
    setNote("");
    // the last part going in, or a whole ready-made set, gets the show
    if (!missing(next).length && !check(next).some((c) => c.level === "bad")) setShow(show + 1);
    onChange(next);
  };
  const remove = (gone: Slot) =>
    change(Object.fromEntries(Object.entries(build).filter(([key]) => key !== gone)));
  const toggle = () => {
    if (ready) {
      setOn(!running);
      setScreen(!running);
      setNote(running ? "ปิดเครื่องแล้ว" : `เปิดเครื่องแล้ว กินไฟสูงสุดราว ${use.total} W`);
    } else
      setNote(
        gaps.length
          ? `ยังเปิดไม่ได้ ขาด${gaps.map((g) => g.label).join(" ")}`
          : `ยังเปิดไม่ได้ ${bad[0]?.text}`,
      );
  };

  const choosing = SLOTS.find((s) => s.slot === slot);
  const box = build.case;
  const size = [box?.d, box?.w, box?.h].every(Boolean)
    ? `${box?.d} × ${box?.w} × ${box?.h} มม.`
    : "";
  const tools = [
    {
      label: "ถอดฝาข้าง",
      icon: PanelRightOpen,
      pressed: open || apart,
      run: () => (apart ? setApart(false) : setOpen(!open)),
    },
    { label: "แยกชิ้น", icon: Expand, pressed: apart, run: () => setApart(!apart) },
    { label: "เปิดเครื่อง", icon: Power, pressed: running, run: toggle },
    { label: "มุมเริ่มต้น", icon: RotateCcw, run: () => setHome(home + 1) },
    { label: "ประกอบโชว์", icon: Sparkles, run: () => setShow(show + 1) },
  ];

  return (
    <div className="flex flex-1 flex-col lg:grid lg:h-[calc(100dvh-3.75rem)] lg:flex-none lg:grid-cols-[22.5rem_minmax(0,1fr)]">
      <section
        aria-label="ภาพ 3 มิติ"
        className="relative h-[52dvh] shrink-0 bg-[var(--muted)] lg:order-2 lg:h-auto"
      >
        <div className="stage-fx" aria-hidden />
        <Stage
          show={show}
          build={build}
          view={view}
          home={home}
          label={box ? `คอมในเคส ${title(box)} ลากเพื่อหมุน กดชิ้นส่วนเพื่อเปลี่ยน` : "ยังไม่มีเคส"}
          onPick={(hit) => (hit === "power" ? toggle() : setSlot(hit))}
        />
        {show > cheered && ready && (
          <div
            key={show}
            className="cheer"
            aria-hidden
            // taken out when done: left in place, the thrown paper keeps the page scrollable sideways
            onAnimationEnd={(e) => {
              if (e.target === e.currentTarget) setCheered(show);
            }}
          >
            <b>ประกอบเสร็จ!</b>
            {Array.from({ length: 36 }, (_, i) => (
              <i
                key={i}
                style={
                  {
                    background: `hsl(${i * 47} 90% 60%)`,
                    "--x": `${Math.cos(i * 2.4) * (8 + (i % 7) * 3)}rem`,
                    "--y": `${Math.sin(i * 2.4) * (6 + (i % 5) * 3)}rem`,
                  } as CSSProperties
                }
              />
            ))}
          </div>
        )}
        <div className="pointer-events-none absolute inset-x-4 top-4 text-sm lg:inset-x-6 lg:top-6">
          <h1 className="truncate text-base font-semibold lg:text-xl">
            {box ? title(box) : "เลือกเคสเพื่อเริ่มประกอบ"}
          </h1>
          <p className="tabular-nums text-[var(--muted-foreground)]">{size}</p>
        </div>
        <div className="absolute inset-x-4 bottom-4 grid justify-items-center gap-3">
          <p
            role="status"
            className="rounded-lg bg-[var(--card)] px-3 py-1.5 text-center text-sm empty:hidden"
          >
            {note}
          </p>
          {running && (
            <button
              type="button"
              onClick={() => setScreen(true)}
              className="rounded-lg bg-[var(--primary)] px-4 py-2 text-sm text-[var(--primary-foreground)]"
            >
              เข้าใช้งานเครื่อง
            </button>
          )}
          <div className="flex gap-1 rounded-xl border border-[color-mix(in_oklab,var(--foreground)_8%,transparent)] bg-[var(--card)] p-1">
            {tools.map(({ label, icon: Icon, pressed, run }) => (
              <button
                key={label}
                type="button"
                aria-pressed={pressed}
                aria-label={label}
                onClick={run}
                className={cn(
                  "flex h-10 min-w-11 items-center justify-center gap-2 rounded-lg px-3 text-sm transition-colors hover:bg-[var(--muted)]",
                  pressed &&
                    "bg-[var(--accent)] text-[var(--accent-foreground)] hover:bg-[var(--accent)]",
                )}
              >
                <Icon size={18} strokeWidth={1.5} aria-hidden />
                <span className="max-sm:sr-only">{label}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      <section
        aria-label="ชิ้นส่วน"
        className="flex min-h-0 flex-col border-r border-[color-mix(in_oklab,var(--foreground)_8%,transparent)] bg-[var(--card)] max-lg:flex-1"
      >
        {slot && choosing ? (
          <Picker
            key={slot}
            slot={choosing}
            build={build}
            onBack={() => setSlot(null)}
            onPick={(part) => {
              change({ ...build, [slot]: part });
              setSlot(null);
            }}
          />
        ) : (
          <div className="min-h-0 flex-1 overflow-y-auto">
            <div className="flex min-h-14 items-center gap-2 px-4 pt-2">
              <p className="flex-1 text-sm">
                {bad.length
                  ? `ใส่ไม่ได้ ${bad.length} จุด`
                  : gaps.length
                    ? `ยังขาด ${gaps.length} ชิ้น`
                    : "ครบทุกชิ้นที่ต้องมี และใส่กันได้"}
              </p>
              {onUndo && (
                <button
                  type="button"
                  onClick={() => {
                    setNote("");
                    onUndo();
                  }}
                  className="flex h-9 items-center gap-2 rounded-lg px-2 text-sm transition-colors hover:bg-[var(--muted)]"
                >
                  <Undo2 size={16} strokeWidth={1.5} aria-hidden />
                  ย้อนกลับ
                </button>
              )}
            </div>
            {ready && (
              <details className="rise neon mx-4 mb-3 rounded-xl p-3">
                <summary className="cursor-pointer py-1.5 text-sm font-semibold">
                  ประกอบครบแล้ว ซื้อที่ไหนดี
                </summary>
                <div className="mt-3">
                  <Buy build={build} />
                </div>
              </details>
            )}
            <ul className="px-2 pb-2">
              {SLOTS.map(({ slot: s, kind, label, needed }) => {
                const part = build[s];
                const worst = [...bad, ...warn].find((c) => c.slots.includes(s))?.level;
                return (
                  <li key={s} className="relative">
                    <button
                      type="button"
                      onClick={() => setSlot(s)}
                      className="grid min-h-16 w-full content-center rounded-lg py-2 pl-2 pr-10 text-left transition-colors hover:bg-[var(--muted)]"
                    >
                      <span className="flex items-center gap-1.5 text-xs text-[var(--muted-foreground)]">
                        {label}
                        {worst && <span className={LEVEL[worst].color}>{LEVEL[worst].name}</span>}
                      </span>
                      <span className={cn("truncate text-sm", !part && "text-[var(--primary)]")}>
                        {part ? title(part) : needed ? `เลือก${label}` : "เพิ่มได้ ไม่บังคับ"}
                      </span>
                      {part && (
                        <span className="truncate text-xs tabular-nums text-[var(--muted-foreground)]">
                          {brief(kind, part)}
                        </span>
                      )}
                    </button>
                    {part && (
                      <button
                        type="button"
                        onClick={() => remove(s)}
                        aria-label={`เอา${label}ออก`}
                        className="absolute right-1 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-[var(--muted-foreground)] transition-colors hover:bg-[color-mix(in_oklab,var(--foreground)_8%,transparent)] hover:text-[var(--foreground)]"
                      >
                        <X size={16} strokeWidth={1.5} aria-hidden />
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>

            <div className={section}>
              <h2 className="mb-3 text-sm font-semibold">ตรวจการใส่กัน</h2>
              <Results items={[...bad, ...warn]} />
              {rest.length > 0 && (
                <details className="mt-3 text-sm first:mt-0" open={!bad.length && !warn.length}>
                  <summary className="mb-2 cursor-pointer text-[var(--muted-foreground)]">
                    อีก {rest.length} ข้อที่ตรวจแล้ว
                  </summary>
                  <Results items={rest} />
                </details>
              )}
              {!checks.length && (
                <p className="text-sm text-[var(--muted-foreground)]">
                  เลือกชิ้นส่วนอย่างน้อยสองชิ้นเพื่อเริ่มตรวจ
                </p>
              )}
            </div>

            <div className={section}>
              <h2 className="mb-3 text-sm font-semibold">ไฟที่ใช้</h2>
              <dl className="grid grid-cols-[1fr_auto] gap-y-1 text-sm tabular-nums">
                {use.rows.map((r) => (
                  <div key={r.slot} className="contents text-[var(--muted-foreground)]">
                    <dt>{SLOTS.find((s) => s.slot === r.slot)?.label}</dt>
                    <dd className="text-right">{r.watt} W</dd>
                  </div>
                ))}
                <dt className="mt-2">รวมสูงสุด</dt>
                <dd className="mt-2 text-right">{use.total} W</dd>
                <dt>พาวเวอร์ที่แนะนำ</dt>
                <dd className="text-right">{use.advise} W ขึ้นไป</dd>
              </dl>
              <p className="mt-3 text-xs text-[var(--muted-foreground)]">
                ประมาณจากสเป็ก เผื่อไว้ 40% ให้ช่วงที่การ์ดจอดึงไฟกระชาก
              </p>
            </div>

            <div className={section}>
              <h2 className="mb-2 text-sm font-semibold">เริ่มจากชุดตัวอย่าง</h2>
              <div className="-mx-2 grid">
                {STARTERS.map((s) => (
                  <button
                    key={s.name}
                    type="button"
                    onClick={() => change(s.build)}
                    className="h-9 rounded-lg px-2 text-left text-sm transition-colors hover:bg-[var(--muted)]"
                  >
                    {s.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>
      {running && screen && (
        <Os
          build={build}
          onLeave={() => setScreen(false)}
          onOff={() => {
            setScreen(false);
            setOn(false);
            setNote("ปิดเครื่องแล้ว");
          }}
        />
      )}
    </div>
  );
}
