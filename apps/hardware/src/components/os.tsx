import {
  FileText,
  Gamepad2,
  Gauge,
  Grid2x2,
  LayoutGrid,
  Maximize2,
  Minus,
  Monitor,
  Power,
  SquareTerminal,
  X,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Build } from "@/lib/build";
import { bench, GRID, newSnake, run, specLines, step, type Cell, type Files } from "@/lib/os";

const KEY = "crocos-files";
const START: Files = {
  "อ่านก่อน.txt":
    "ยินดีต้อนรับสู่ CrocOS\nเครื่องนี้ใช้ชิ้นส่วนที่คุณเพิ่งประกอบ\nเปิดเทอร์มินัลแล้วพิมพ์ help",
};

function load(): Files {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (saved && typeof saved === "object" && !Array.isArray(saved))
      return Object.fromEntries(
        Object.entries(saved).filter((e): e is [string, string] => typeof e[1] === "string"),
      );
  } catch {
    // unreadable storage: start over
  }
  return START;
}

const button = "rounded-md border border-white/15 px-3 py-1.5 text-sm hover:bg-white/10";

function About({ build }: { build: Build }) {
  return (
    <ul className="grid gap-1.5 text-sm">
      {specLines(build).map((line) => (
        <li key={line}>{line}</li>
      ))}
    </ul>
  );
}

function Editor({ files, save }: { files: Files; save: (files: Files) => void }) {
  const [name, setName] = useState(Object.keys(files)[0] ?? "");
  return (
    <div className="grid gap-2 text-sm">
      <div className="flex flex-wrap gap-1">
        {Object.keys(files).map((file) => (
          <button
            key={file}
            type="button"
            aria-pressed={file === name}
            onClick={() => setName(file)}
            className={`${button} aria-pressed:bg-white/15`}
          >
            {file}
          </button>
        ))}
        <button
          type="button"
          className={button}
          onClick={() => {
            let n = 1;
            while (Object.hasOwn(files, `โน้ต${n}.txt`)) n++;
            save({ ...files, [`โน้ต${n}.txt`]: "" });
            setName(`โน้ต${n}.txt`);
          }}
        >
          ไฟล์ใหม่
        </button>
      </div>
      {Object.hasOwn(files, name) && (
        <textarea
          aria-label={name}
          value={files[name]}
          onChange={(e) => save({ ...files, [name]: e.target.value })}
          className="h-40 resize-none rounded-md border border-white/15 bg-black/30 p-2"
        />
      )}
    </div>
  );
}

function Terminal({
  build,
  files,
  save,
  off,
}: {
  build: Build;
  files: Files;
  save: (files: Files) => void;
  off: () => void;
}) {
  const [log, setLog] = useState(["พิมพ์ help เพื่อดูคำสั่ง"]);
  const [line, setLine] = useState("");
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // braces: newer Chrome returns a promise here, which React would call as a cleanup
    end.current?.scrollIntoView({ block: "nearest" });
  }, [log]);
  return (
    <div className="font-mono text-xs">
      <div role="log" className="h-48 overflow-y-auto whitespace-pre-wrap">
        {log.map((text, i) => (
          <p key={i}>{text}</p>
        ))}
        <div ref={end} />
      </div>
      <form
        className="mt-2 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const result = run(line, build, files);
          if (result.files) save(result.files);
          if (result.off) off();
          setLog(result.clear ? [] : [...log, `> ${line}`, ...result.out].slice(-200));
          setLine("");
        }}
      >
        <span aria-hidden>&gt;</span>
        <input
          aria-label="คำสั่ง"
          value={line}
          onChange={(e) => setLine(e.target.value)}
          autoComplete="off"
          spellCheck={false}
          className="min-w-0 flex-1 border-b border-white/20 bg-transparent"
        />
      </form>
    </div>
  );
}

function Bench({ build }: { build: Build }) {
  const [done, setDone] = useState(0);
  const [going, setGoing] = useState(false);
  useEffect(() => {
    if (!going) return;
    const timer = setInterval(() => setDone((n) => Math.min(100, n + 4)), 80);
    return () => clearInterval(timer);
  }, [going]);
  const scores = bench(build);
  const top = Math.max(1, ...scores.map((s) => s.score ?? 0));
  return (
    <div className="grid gap-3 text-sm">
      <button
        type="button"
        className={button}
        onClick={() => {
          setDone(0);
          setGoing(true);
        }}
      >
        เริ่มวัด
      </button>
      {scores.map((s) => (
        <div key={s.name}>
          <p className="flex justify-between tabular-nums">
            <span>{s.name}</span>
            <span>
              {s.score === null ? "ไม่มีข้อมูล" : done ? Math.round((s.score * done) / 100) : "-"}
            </span>
          </p>
          <div className="h-2 rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-emerald-400"
              style={{ width: `${((s.score ?? 0) / top) * done}%` }}
            />
          </div>
        </div>
      ))}
      <p className="text-xs text-white/60">คะแนนคำนวณจากสเป็ก ไม่ใช่การวัดจริง</p>
    </div>
  );
}

const TURNS: Record<string, Cell> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
};

function SnakeGame() {
  const [snake, setSnake] = useState(newSnake);
  const [going, setGoing] = useState(false);
  const want = useRef<Cell>([1, 0]);
  const moved = useRef<Cell>([1, 0]);
  useEffect(() => {
    if (!going || snake.dead) return;
    const timer = setTimeout(() => {
      moved.current = want.current;
      setSnake(step(snake, want.current));
    }, 170);
    return () => clearTimeout(timer);
  }, [going, snake]);
  const turn = (key: string) => {
    const to = TURNS[key];
    if (!to) return false;
    // no turning straight back into the neck
    if (to[0] + moved.current[0] || to[1] + moved.current[1]) want.current = to;
    setGoing(true);
    return true;
  };
  return (
    <div
      role="application"
      aria-label="เกมงู ใช้ปุ่มลูกศร"
      tabIndex={0}
      onKeyDown={(e) => {
        if (turn(e.key)) e.preventDefault();
      }}
      className="grid justify-items-center gap-2 text-sm"
    >
      <svg viewBox={`0 0 ${GRID} ${GRID}`} className="aspect-square w-56 rounded-md bg-black/40">
        {snake.body.map(([x, y], i) => (
          <rect key={i} x={x + 0.05} y={y + 0.05} width={0.9} height={0.9} fill="#34d399" />
        ))}
        <circle cx={snake.food[0] + 0.5} cy={snake.food[1] + 0.5} r={0.4} fill="#fbbf24" />
      </svg>
      <p role="status">
        {snake.dead ? "ชนแล้ว " : ""}คะแนน {snake.body.length - 3}
      </p>
      <div className="flex gap-1">
        {Object.keys(TURNS).map((key, i) => (
          <button key={key} type="button" className={button} onClick={() => turn(key)}>
            {["ขึ้น", "ลง", "ซ้าย", "ขวา"][i]}
          </button>
        ))}
        <button
          type="button"
          className={button}
          onClick={() => {
            want.current = moved.current = [1, 0];
            setSnake(newSnake());
            setGoing(false);
          }}
        >
          ใหม่
        </button>
      </div>
    </div>
  );
}

const FACES = ["CPU", "GPU", "RAM", "SSD", "PSU", "FAN", "MB", "LCD"];
const deal = () =>
  [...FACES, ...FACES]
    .map((face) => ({ face, at: Math.random() }))
    .sort((a, b) => a.at - b.at)
    .map((card) => card.face);

function Pairs() {
  const [cards, setCards] = useState(deal);
  const [up, setUp] = useState<number[]>([]);
  const [found, setFound] = useState<string[]>([]);
  const [turns, setTurns] = useState(0);
  const flip = (i: number) => {
    if (up.includes(i) || found.includes(cards[i] ?? "")) return;
    if (up.length !== 1) {
      setUp([i]);
      return;
    }
    setUp([...up, i]);
    setTurns(turns + 1);
    if (cards[up[0] ?? 0] === cards[i]) setFound([...found, cards[i] ?? ""]);
  };
  return (
    <div className="grid gap-2 text-sm">
      <div className="grid grid-cols-4 gap-1">
        {cards.map((face, i) => {
          const open = up.includes(i) || found.includes(face);
          return (
            <button
              key={i}
              type="button"
              aria-label={open ? face : `ใบที่ ${i + 1}`}
              onClick={() => flip(i)}
              className={`${button} h-14 font-mono ${open ? "bg-emerald-400/20" : ""}`}
            >
              {open ? face : ""}
            </button>
          );
        })}
      </div>
      <p role="status">
        {found.length === FACES.length ? "ครบแล้ว " : ""}พลิกไป {turns} ครั้ง
      </p>
      <button
        type="button"
        className={button}
        onClick={() => {
          setCards(deal());
          setUp([]);
          setFound([]);
          setTurns(0);
        }}
      >
        สับใหม่
      </button>
    </div>
  );
}

type Skin = "win" | "mac" | "linux";
const SKINS: Record<Skin, { name: string; wall: string; window: string; bar: string }> = {
  win: {
    name: "แบบ Windows",
    wall: "bg-[radial-gradient(ellipse_at_50%_110%,#38bdf8,#1d4ed8_35%,#0b1437_75%)]",
    window: "rounded-lg border-white/20 bg-[#1f2430]",
    bar: "border-white/10 bg-[#111827]/90",
  },
  mac: {
    name: "แบบ macOS",
    wall: "bg-[linear-gradient(160deg,#4c1d95,#be185d_45%,#f59e0b)]",
    window: "rounded-xl border-white/25 bg-[#24202b]",
    bar: "border-white/15 bg-black/40",
  },
  linux: {
    name: "แบบ Linux",
    wall: "bg-[radial-gradient(circle_at_20%_20%,#c2410c,#581c3c_45%,#1c0b1a)]",
    window: "rounded-2xl border-white/10 bg-[#2b2b2f]",
    bar: "border-white/10 bg-[#141416]",
  },
};
const SKIN_KEY = "crocos-skin";

function loadSkin(): Skin {
  try {
    const saved = localStorage.getItem(SKIN_KEY);
    if (saved === "mac" || saved === "linux") return saved;
  } catch {
    // blocked storage: the first skin
  }
  return "win";
}

function Window({
  title,
  index,
  skin,
  hidden,
  onFront,
  onHide,
  onClose,
  children,
}: {
  title: string;
  index: number;
  skin: Skin;
  hidden: boolean;
  onFront: () => void;
  onHide: () => void;
  onClose: () => void;
  children: ReactNode;
}) {
  // a phone has no room to step the windows sideways
  const [at, setAt] = useState(() => ({
    x: window.innerWidth < 640 ? 0 : 24 * index,
    y: 24 * index,
  }));
  const [full, setFull] = useState(false);
  const grab = useRef<{ x: number; y: number } | null>(null);
  const mac = skin === "mac";
  const controls = [
    { label: `ย่อ${title}`, icon: Minus, run: onHide, dot: "bg-[#febc2e]" },
    { label: `ขยาย${title}`, icon: Maximize2, run: () => setFull(!full), dot: "bg-[#28c840]" },
    { label: `ปิด${title}`, icon: X, run: onClose, dot: "bg-[#ff5f57]" },
  ];
  // macOS puts close first, on the left
  if (mac) controls.sort((x, y) => y.dot.localeCompare(x.dot));
  return (
    <section
      aria-label={title}
      hidden={hidden}
      onPointerDown={onFront}
      style={full ? undefined : { translate: `${at.x}px ${at.y}px` }}
      className={`rise absolute flex flex-col overflow-hidden border text-white shadow-2xl ${SKINS[skin].window} ${
        full
          ? "inset-0 h-full"
          : "left-2 top-2 w-[min(22rem,calc(100%-1rem))] sm:left-6 sm:top-6 lg:w-[26rem]"
      }`}
    >
      <header
        className="flex cursor-grab touch-none items-center gap-2 border-b border-white/10 px-2"
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest("button")) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          grab.current = { x: e.clientX - at.x, y: e.clientY - at.y };
        }}
        onPointerMove={(e) => {
          const g = grab.current;
          if (g && !full) setAt({ x: e.clientX - g.x, y: Math.max(-16, e.clientY - g.y) });
        }}
        onPointerUp={() => (grab.current = null)}
      >
        <h2 className={`flex-1 py-2 text-sm font-semibold ${mac ? "order-2 text-center" : "pl-2"}`}>
          {title}
        </h2>
        <span className={`flex ${mac ? "order-1" : ""}`}>
          {controls.map(({ label, icon: Icon, run, dot }) => (
            <button
              key={label}
              type="button"
              aria-label={label}
              onClick={run}
              className={
                mac
                  ? "grid size-7 place-items-center"
                  : "grid h-9 w-10 place-items-center hover:bg-white/15"
              }
            >
              {mac ? (
                <span className={`size-3 rounded-full ${dot}`} />
              ) : (
                <Icon size={14} strokeWidth={1.5} aria-hidden />
              )}
            </button>
          ))}
        </span>
      </header>
      <div className={`overflow-auto p-4 ${full ? "min-h-0 flex-1" : "max-h-[50dvh]"}`}>
        {children}
      </div>
    </section>
  );
}

type App = "about" | "files" | "term" | "bench" | "snake" | "pairs";
const APPS: { id: App; name: string; icon: LucideIcon; tile: string }[] = [
  { id: "about", name: "เครื่องนี้", icon: Monitor, tile: "from-sky-400 to-blue-600" },
  { id: "files", name: "ไฟล์", icon: FileText, tile: "from-amber-300 to-orange-500" },
  { id: "term", name: "เทอร์มินัล", icon: SquareTerminal, tile: "from-zinc-600 to-zinc-900" },
  { id: "bench", name: "วัดคะแนน", icon: Gauge, tile: "from-rose-400 to-red-600" },
  { id: "snake", name: "เกมงู", icon: Gamepad2, tile: "from-emerald-400 to-green-700" },
  { id: "pairs", name: "จับคู่", icon: Grid2x2, tile: "from-fuchsia-400 to-purple-700" },
];

function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 10_000);
    return () => clearInterval(timer);
  }, []);
  return (
    <time className="text-xs tabular-nums">
      {now.toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" })}
    </time>
  );
}

export function Os({
  build,
  onLeave,
  onOff,
}: {
  build: Build;
  onLeave: () => void;
  onOff: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [booted, setBooted] = useState(0);
  const [open, setOpen] = useState<App[]>([]);
  const [hidden, setHidden] = useState<App[]>([]);
  const [order, setOrder] = useState<App[]>([]);
  const [files, setFiles] = useState(load);
  const [skin, setSkin] = useState(loadSkin);
  const [menu, setMenu] = useState(false);
  const lines = ["CrocOS", ...specLines(build), "พร้อมใช้งาน"];
  const ready = booted > lines.length;

  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  useEffect(() => {
    if (ready) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = setTimeout(() => setBooted(still ? lines.length + 1 : booted + 1), 160);
    return () => clearTimeout(timer);
  }, [booted, ready, lines.length]);

  const save = (next: Files) => {
    setFiles(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // full or blocked storage: the files last until the machine is closed
    }
  };
  const pickSkin = (next: Skin) => {
    setSkin(next);
    setMenu(false);
    try {
      localStorage.setItem(SKIN_KEY, next);
    } catch {
      // blocked storage: the skin lasts until the machine is closed
    }
  };
  const front = (id: App) => setOrder([...order.filter((a) => a !== id), id]);
  const launch = (id: App) => {
    if (!open.includes(id)) setOpen([...open, id]);
    setHidden(hidden.filter((a) => a !== id));
    setMenu(false);
    front(id);
  };

  const body: Record<App, ReactNode> = {
    about: <About build={build} />,
    files: <Editor files={files} save={save} />,
    term: <Terminal build={build} files={files} save={save} off={onOff} />,
    bench: <Bench build={build} />,
    snake: <SnakeGame />,
    pairs: <Pairs />,
  };
  const look = SKINS[skin];
  const top = [...order].reverse().find((id) => open.includes(id) && !hidden.includes(id));
  const nameOf = (id: App) => APPS.find((a) => a.id === id)?.name ?? id;

  const start = (
    <button
      type="button"
      aria-label="เมนูโปรแกรม"
      aria-expanded={menu}
      onClick={() => setMenu(!menu)}
      className="grid size-9 shrink-0 place-items-center rounded-lg hover:bg-white/15"
    >
      <LayoutGrid size={18} strokeWidth={1.5} aria-hidden />
    </button>
  );
  const tray = (
    <div className="ml-auto flex items-center gap-1">
      <select
        aria-label="หน้าตาระบบ"
        value={skin}
        onChange={(e) => pickSkin(e.target.value as Skin)}
        className="h-8 rounded-md border border-white/20 bg-black/40 px-1 text-xs text-white"
      >
        {Object.entries(SKINS).map(([id, { name }]) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>
      <Clock />
      <button
        type="button"
        aria-label="กลับไปดูเครื่อง"
        onClick={onLeave}
        className="grid size-8 place-items-center rounded-md hover:bg-white/15"
      >
        <X size={16} strokeWidth={1.5} aria-hidden />
      </button>
      <button
        type="button"
        aria-label="ปิดเครื่อง"
        onClick={onOff}
        className="grid size-8 place-items-center rounded-md hover:bg-white/15"
      >
        <Power size={16} strokeWidth={1.5} aria-hidden />
      </button>
    </div>
  );
  const launcher = APPS.map(({ id, name, icon: Icon, tile }) => (
    <button
      key={id}
      type="button"
      title={name}
      aria-label={name}
      onClick={() => launch(id)}
      className="group grid shrink-0 justify-items-center gap-0.5 p-0.5"
    >
      <span
        className={`grid size-9 place-items-center rounded-xl bg-gradient-to-br shadow-lg transition-transform sm:size-11 ${tile} ${
          skin === "mac"
            ? "group-hover:-translate-y-2 group-hover:scale-125"
            : "group-hover:scale-110"
        }`}
      >
        <Icon size={20} strokeWidth={1.5} aria-hidden />
      </span>
      <span className={`size-1 rounded-full ${open.includes(id) ? "bg-white" : ""}`} />
    </button>
  ));

  return (
    <dialog
      ref={dialog}
      aria-label="CrocOS"
      onClose={onLeave}
      className="m-auto h-[92dvh] max-h-none w-[min(80rem,96vw)] max-w-none overflow-hidden rounded-2xl border border-white/20 bg-black p-0 text-white backdrop:bg-black/70 max-sm:h-dvh max-sm:w-screen max-sm:rounded-none"
    >
      {!ready ? (
        <button
          type="button"
          onClick={() => setBooted(lines.length + 1)}
          className="block size-full p-6 text-left font-mono text-sm"
        >
          {lines.slice(0, booted).map((line) => (
            <span key={line} className="block">
              {line}
            </span>
          ))}
          <span className="mt-4 block text-white/50">กดเพื่อข้าม</span>
        </button>
      ) : (
        <div className={`flex size-full flex-col ${look.wall}`}>
          {skin !== "win" && (
            <header className={`flex items-center gap-2 border-b px-2 py-1 ${look.bar}`}>
              {start}
              <strong className="truncate text-sm">{top ? nameOf(top) : "CrocOS"}</strong>
              {tray}
            </header>
          )}
          <div
            className={`flex min-h-0 flex-1 ${skin === "linux" ? "flex-col-reverse sm:flex-row" : "flex-col"}`}
          >
            {skin === "linux" && (
              <nav
                aria-label="โปรแกรม"
                className={`flex shrink-0 justify-around gap-1 p-1 sm:flex-col sm:justify-start ${look.bar}`}
              >
                {launcher}
              </nav>
            )}
            <div className="relative min-h-0 min-w-0 flex-1 overflow-hidden">
              {open.map((id, i) => (
                // order of focus decides which window is on top, so the DOM never reorders
                <div key={id} className="contents">
                  <div
                    className="pointer-events-none absolute inset-0 *:pointer-events-auto"
                    style={{ zIndex: order.indexOf(id) + 1 }}
                  >
                    <Window
                      title={nameOf(id)}
                      index={i}
                      skin={skin}
                      hidden={hidden.includes(id)}
                      onFront={() => front(id)}
                      onHide={() => setHidden([...hidden, id])}
                      onClose={() => setOpen(open.filter((a) => a !== id))}
                    >
                      {body[id]}
                    </Window>
                  </div>
                </div>
              ))}
              {!open.length && (
                <p className="p-6 text-sm text-white/80">เลือกโปรแกรมจากแถบโปรแกรม</p>
              )}
              {menu && (
                <div
                  className={`rise absolute z-50 grid grid-cols-3 gap-2 border border-white/15 bg-black/80 p-4 ${
                    skin === "win"
                      ? "bottom-2 left-1/2 w-[min(22rem,94%)] -translate-x-1/2 rounded-xl"
                      : skin === "mac"
                        ? "left-2 top-2 w-[min(20rem,94%)] rounded-xl"
                        : "inset-0 content-center justify-items-center"
                  }`}
                >
                  {APPS.map(({ id, name, icon: Icon }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => launch(id)}
                      className="grid justify-items-center gap-1 rounded-lg p-3 text-xs hover:bg-white/15"
                    >
                      <Icon size={28} strokeWidth={1.5} aria-hidden />
                      {name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
          {skin === "mac" && (
            <nav
              aria-label="โปรแกรม"
              className="mx-auto mb-2 flex max-w-[calc(100%-1rem)] justify-center gap-1 rounded-2xl border border-white/25 bg-white/15 px-2 pt-1"
            >
              {launcher}
            </nav>
          )}
          {skin === "win" && (
            <footer
              className={`flex flex-wrap items-center gap-x-2 border-t px-2 py-1 ${look.bar}`}
            >
              <nav
                aria-label="โปรแกรม"
                className="flex flex-1 items-center justify-center gap-0.5 sm:gap-1"
              >
                {start}
                {launcher}
              </nav>
              {tray}
            </footer>
          )}
        </div>
      )}
    </dialog>
  );
}
