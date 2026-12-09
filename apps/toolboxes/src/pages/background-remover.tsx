import { Link } from "react-router";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import {
  Brush,
  ChevronRight,
  CircleQuestionMark,
  Clipboard,
  CloudUpload,
  Cpu,
  Download,
  Eraser,
  Hand,
  ImagePlus,
  Redo2,
  RotateCcw,
  ShieldCheck,
  Undo2,
  X,
  Zap,
} from "lucide-react";
import { proxy, transfer, wrap, type Remote } from "@empire/core/worker";
import { frame, MAX_PIXELS, type Box, type Preset } from "@/lib/cutout/matte";
import { MODELS, type Quality } from "@/lib/cutout/model";
import type { CutoutApi } from "@/lib/cutout/worker";

type Source = { file: File; photo: ImageBitmap };
type Info = { width: number; height: number; backend: "webgpu" | "wasm"; downscaled: boolean };
type Stroke = { mode: "keep" | "erase"; size: number; points: [number, number][] };
type Tool = "view" | "keep" | "erase";
type Bg =
  | { kind: "none" }
  | { kind: "color"; color: string }
  | { kind: "blur" }
  | { kind: "image"; bitmap: ImageBitmap };
type Look = { bg: Bg; shadow: boolean; outline: boolean; preset: Preset };
type Progress = { stage: string; fraction: number };

const MAX_FILE_BYTES = 25 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp"];
const PREVIEW_SIDE = 1600;
const PAD = 0.08;
const FAST_MB = Math.round(MODELS.fast.bytes / 1e5) / 10;
const FINE_MB = Math.round(MODELS.fine.bytes / 1e6);
const MAX_MP = MAX_PIXELS / 1e6;

// swatches name palette tokens; the canvas gets the resolved colour at draw time
const SWATCHES = [
  { label: "ขาว", token: "--em-ink-0" },
  { label: "เทาอ่อน", token: "--em-ink-100" },
  { label: "หมึก", token: "--em-ink-900" },
  { label: "ฟ้า", token: "--em-sky-400" },
  { label: "น้ำเงิน", token: "--em-blue-600" },
  { label: "เขียว", token: "--em-croc-400" },
  { label: "ทอง", token: "--em-gold-300" },
  { label: "ส้มอิฐ", token: "--em-coral-400" },
];
const PRESETS: { key: Preset; label: string }[] = [
  { key: "original", label: "ขนาดเดิม" },
  { key: "subject", label: "ครอปพอดีวัตถุ" },
  { key: "1:1", label: "1:1 โพสต์" },
  { key: "4:5", label: "4:5 ฟีด" },
  { key: "9:16", label: "9:16 สตอรี่" },
];

const token = (name: string) =>
  getComputedStyle(document.documentElement).getPropertyValue(name).trim() || "white";

const checker = {
  backgroundImage:
    "repeating-conic-gradient(var(--color-surface-container) 0 25%, var(--color-card) 0 50%)",
  backgroundSize: "20px 20px",
};

function canvas2d(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("เบราว์เซอร์นี้วาดรูปไม่ได้");
  ctx.imageSmoothingQuality = "high";
  return { c, ctx };
}

function cover(
  ctx: CanvasRenderingContext2D,
  img: CanvasImageSource & { width: number; height: number },
  w: number,
  h: number,
  grow = 0,
) {
  const s = Math.max((w + 2 * grow) / img.width, (h + 2 * grow) / img.height);
  const dw = img.width * s;
  const dh = img.height * s;
  ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
}

/**
 * Draws the finished picture: background, the original faintly (brush mode), the subject with an
 * optional sticker outline and drop shadow. Units are photo pixels times `scale`.
 */
function compose(
  target: HTMLCanvasElement,
  cut: ImageBitmap,
  photo: ImageBitmap,
  box: Box | null,
  look: Look,
  scale: number,
  ghost: boolean,
) {
  const f = frame(look.preset, cut.width, cut.height, box, PAD);
  const w = Math.max(1, Math.round(f.width * scale));
  const h = Math.max(1, Math.round(f.height * scale));
  target.width = w;
  target.height = h;
  const ctx = target.getContext("2d");
  if (!ctx) return f;
  ctx.imageSmoothingQuality = "high";
  const long = Math.max(w, h);
  const at = (img: CanvasImageSource, c = ctx) =>
    c.drawImage(img, f.dx * scale, f.dy * scale, cut.width * scale, cut.height * scale);

  const { bg } = look;
  if (bg.kind === "color") {
    ctx.fillStyle = bg.color;
    ctx.fillRect(0, 0, w, h);
  } else if (bg.kind === "image") {
    cover(ctx, bg.bitmap, w, h);
  } else if (bg.kind === "blur") {
    const r = Math.max(6, Math.round(long / 50));
    ctx.filter = `blur(${r}px)`;
    cover(ctx, photo, w, h, r * 2);
    ctx.filter = "none";
  }
  if (ghost) {
    ctx.globalAlpha = 0.3;
    at(photo);
    ctx.globalAlpha = 1;
  }

  const layer = canvas2d(w, h);
  if (look.outline) {
    const r = Math.max(2, long * 0.012);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      layer.ctx.drawImage(
        cut,
        f.dx * scale + Math.cos(a) * r,
        f.dy * scale + Math.sin(a) * r,
        cut.width * scale,
        cut.height * scale,
      );
    }
    layer.ctx.globalCompositeOperation = "source-in";
    layer.ctx.fillStyle = token("--em-ink-0");
    layer.ctx.fillRect(0, 0, w, h);
    layer.ctx.globalCompositeOperation = "source-over";
  }
  at(cut, layer.ctx);
  if (look.shadow) {
    ctx.shadowColor = "rgb(0 0 0 / 0.35)";
    ctx.shadowBlur = long * 0.03;
    ctx.shadowOffsetY = long * 0.015;
  }
  ctx.drawImage(layer.c, 0, 0);
  ctx.shadowColor = "transparent";
  return f;
}

function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** before / after split; `after` is in the flow and sets the size, `before` lies under it */
function Compare({
  before,
  after,
  pos,
  onPos,
  label,
}: {
  before: ReactNode;
  after: ReactNode;
  pos: number;
  onPos: (v: number) => void;
  label: string;
}) {
  return (
    <div
      className="relative inline-block max-w-full overflow-hidden rounded-xl align-top"
      style={checker}
    >
      {/* clip both sides: the cutout is transparent, so an unclipped original would show through it */}
      <div
        className="absolute inset-0 [&>*]:size-full"
        style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}
      >
        {before}
      </div>
      <div className="relative" style={{ clipPath: `inset(0 0 0 ${pos}%)` }}>
        {after}
      </div>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-card shadow"
        style={{ left: `${pos}%` }}
      />
      <input
        type="range"
        min={0}
        max={100}
        value={pos}
        aria-label={label}
        onChange={(e) => onPos(Number(e.target.value))}
        className="absolute inset-0 size-full cursor-ew-resize opacity-0"
      />
    </div>
  );
}

/** our own demo art: a potted plant by the water, drawn with palette tokens */
function DemoArt({ withBackground }: { withBackground: boolean }) {
  return (
    <svg
      viewBox="0 0 400 300"
      className="block h-auto w-full"
      role="img"
      aria-label={withBackground ? "รูปตัวอย่างก่อนลบพื้นหลัง" : "รูปตัวอย่างหลังลบพื้นหลัง"}
    >
      {withBackground && (
        <>
          <defs>
            <linearGradient id="demo-water" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="var(--em-sky-400)" />
              <stop offset="0.6" stopColor="var(--em-blue-500)" />
              <stop offset="1" stopColor="var(--em-blue-700)" />
            </linearGradient>
          </defs>
          <rect width="400" height="300" fill="url(#demo-water)" />
          <circle cx="330" cy="62" r="26" fill="var(--em-ink-0)" opacity="0.85" />
          <path
            d="M0 220 Q100 205 200 220 T400 220 V300 H0Z"
            fill="var(--em-blue-800)"
            opacity="0.55"
          />
        </>
      )}
      <g>
        <path
          d="M200 190 C170 150 120 140 104 104 C150 108 186 140 200 186Z"
          fill="var(--em-croc-600)"
        />
        <path
          d="M200 190 C230 140 286 128 304 92 C252 98 214 132 200 186Z"
          fill="var(--em-croc-400)"
        />
        <path
          d="M200 192 C196 140 206 96 232 62 C238 112 222 156 200 192Z"
          fill="var(--em-croc-600)"
        />
        <path
          d="M200 192 C186 150 160 120 150 70 C182 98 200 150 200 192Z"
          fill="var(--em-croc-400)"
        />
        <path d="M146 186 H254 L240 266 Q200 276 160 266Z" fill="var(--em-ink-800)" />
        <rect x="140" y="180" width="120" height="16" rx="4" fill="var(--em-ink-700)" />
        <path
          d="M234 200 L226 258"
          stroke="var(--em-ink-500)"
          strokeWidth="5"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

export default function BackgroundRemoverPage() {
  const inputRef = useRef<HTMLInputElement>(null);
  const bgInputRef = useRef<HTMLInputElement>(null);
  const helpRef = useRef<HTMLDialogElement>(null);
  const apiRef = useRef<Remote<CutoutApi> | null>(null);
  const afterRef = useRef<HTMLCanvasElement>(null);
  const beforeRef = useRef<HTMLCanvasElement>(null);
  const seq = useRef(0);
  const drawing = useRef<Stroke | null>(null);

  const [quality, setQuality] = useState<Quality>("fast");
  /** the big fine model is on this device already (the fast one needs no consent) */
  const [cached, setCached] = useState<boolean | null>(null);
  const [gpu, setGpu] = useState<"webgpu" | "wasm" | null>(null);
  const [source, setSource] = useState<Source | null>(null);
  const [consent, setConsent] = useState(false);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [info, setInfo] = useState<Info | null>(null);
  const [result, setResult] = useState<{ bitmap: ImageBitmap; box: Box | null } | null>(null);
  const [edge, setEdge] = useState({ shift: 0, feather: 0, clean: true });
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [redo, setRedo] = useState<Stroke[]>([]);
  const [tool, setTool] = useState<Tool>("view");
  const [brush, setBrush] = useState(40);
  const [live, setLive] = useState<Stroke | null>(null);
  const [look, setLook] = useState<Look>({
    bg: { kind: "none" },
    shadow: false,
    outline: false,
    preset: "original",
  });
  const [pos, setPos] = useState(50);
  const [demoPos, setDemoPos] = useState(50);
  const [view, setView] = useState({ scale: 1, dx: 0, dy: 0, w: 1, h: 1 });
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const [note, setNote] = useState("");

  useEffect(() => {
    const worker = new Worker(new URL("../lib/cutout/worker.ts", import.meta.url), {
      type: "module",
    });
    const api = wrap<CutoutApi>(worker);
    apiRef.current = api;
    void api.cached("fine").then(setCached);
    void api.backend().then(setGpu);
    return () => worker.terminate();
  }, []);

  const cut = useCallback(async (photo: ImageBitmap, q: Quality) => {
    const api = apiRef.current;
    if (!api) return;
    setError("");
    setProgress({ stage: "download", fraction: 0 });
    try {
      // the worker gets a copy already capped at MAX_PIXELS: no second full-size decode
      const shrink = Math.min(1, Math.sqrt(MAX_PIXELS / (photo.width * photo.height)));
      const bitmap = await createImageBitmap(
        photo,
        shrink < 1
          ? {
              resizeWidth: Math.max(1, Math.round(photo.width * shrink)),
              resizeHeight: Math.max(1, Math.round(photo.height * shrink)),
              resizeQuality: "high",
            }
          : {},
      );
      const out = await api.cut(
        transfer({ bitmap, quality: q }, [bitmap]),
        proxy((stage: string, fraction: number) => setProgress({ stage, fraction })),
      );
      if (q === "fine") setCached(true);
      setInfo({ ...out, downscaled: shrink < 1 });
      setGpu(out.backend);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "ลบพื้นหลังไม่สำเร็จ ลองอีกครั้ง");
    } finally {
      setProgress(null);
    }
  }, []);

  const acceptFile = useCallback(
    async (file?: File | null) => {
      if (!file) return;
      if (!TYPES.includes(file.type)) {
        setError("เลือกไฟล์ JPG, PNG หรือ WebP เท่านั้น");
        return;
      }
      if (file.size > MAX_FILE_BYTES) {
        setError("ไฟล์ต้องมีขนาดไม่เกิน 25 MB");
        return;
      }
      try {
        const photo = await createImageBitmap(file);
        setError("");
        setInfo(null);
        setResult((old) => {
          old?.bitmap.close();
          return null;
        });
        setStrokes([]);
        setRedo([]);
        setTool("view");
        setSource((old) => {
          old?.photo.close();
          return { file, photo };
        });
        if (quality === "fast" || cached || consent) void cut(photo, quality);
      } catch {
        setError("เปิดรูปนี้ไม่ได้ ลองไฟล์อื่น");
      }
    },
    [quality, cached, consent, cut],
  );

  // Ctrl+V a picture from anywhere on the page
  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      const file = Array.from(event.clipboardData?.files ?? []).find((f) => TYPES.includes(f.type));
      if (file) void acceptFile(file);
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [acceptFile]);

  // edits replay in the worker on the stored pixels; only the newest answer is kept
  useEffect(() => {
    const api = apiRef.current;
    if (!api || !info) return;
    const id = ++seq.current;
    const timer = setTimeout(() => {
      api
        .render({ ...edge, strokes })
        .then((out) => {
          if (id !== seq.current) {
            out.bitmap.close();
            return;
          }
          setResult((old) => {
            old?.bitmap.close();
            return out;
          });
        })
        .catch((cause: unknown) =>
          setError(cause instanceof Error ? cause.message : "แก้ขอบไม่สำเร็จ"),
        );
    }, 90);
    return () => clearTimeout(timer);
  }, [info, edge, strokes]);

  // preview at up to 1600 px; export redraws at full size
  useEffect(() => {
    if (!result || !source || !afterRef.current || !beforeRef.current) return;
    const f = frame(look.preset, result.bitmap.width, result.bitmap.height, result.box, PAD);
    const scale = Math.min(1, PREVIEW_SIDE / Math.max(f.width, f.height));
    compose(
      afterRef.current,
      result.bitmap,
      source.photo,
      result.box,
      look,
      scale,
      tool !== "view",
    );
    const before = beforeRef.current;
    before.width = afterRef.current.width;
    before.height = afterRef.current.height;
    before
      .getContext("2d")
      ?.drawImage(
        source.photo,
        f.dx * scale,
        f.dy * scale,
        result.bitmap.width * scale,
        result.bitmap.height * scale,
      );
    setView({ scale, dx: f.dx, dy: f.dy, w: afterRef.current.width, h: afterRef.current.height });
  }, [result, source, look, tool]);

  const undo = useCallback(() => {
    setStrokes((s) => {
      if (!s.length) return s;
      setRedo((r) => [...r, s[s.length - 1]]);
      return s.slice(0, -1);
    });
  }, []);
  const again = useCallback(() => {
    setRedo((r) => {
      if (!r.length) return r;
      setStrokes((s) => [...s, r[r.length - 1]]);
      return r.slice(0, -1);
    });
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "z") return;
      if ((event.target as HTMLElement).closest("input, textarea")) return;
      event.preventDefault();
      if (event.shiftKey) again();
      else undo();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, again]);

  // pointer → photo pixels (the stage shows the framed picture scaled down)
  const toPhoto = (event: PointerEvent<HTMLCanvasElement>): [number, number] => {
    const rect = event.currentTarget.getBoundingClientRect();
    const k = event.currentTarget.width / rect.width / view.scale;
    return [(event.clientX - rect.left) * k - view.dx, (event.clientY - rect.top) * k - view.dy];
  };
  const onDown = (event: PointerEvent<HTMLCanvasElement>) => {
    if (tool === "view") return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const rect = event.currentTarget.getBoundingClientRect();
    const size = Math.min(
      2000,
      Math.max(1, (brush * event.currentTarget.width) / rect.width / view.scale),
    );
    drawing.current = { mode: tool, size, points: [toPhoto(event)] };
    setLive({ ...drawing.current });
  };
  const onMove = (event: PointerEvent<HTMLCanvasElement>) => {
    const s = drawing.current;
    if (!s || s.points.length >= 20_000) return;
    s.points.push(toPhoto(event));
    setLive({ ...s, points: [...s.points] });
  };
  const onUp = () => {
    const s = drawing.current;
    drawing.current = null;
    setLive(null);
    if (!s) return;
    setStrokes((old) => [...old.slice(-499), s]);
    setRedo([]);
  };

  const fullCanvas = (forceWhite: boolean) => {
    if (!result || !source) return null;
    const c = document.createElement("canvas");
    const bg: Bg =
      forceWhite && look.bg.kind === "none"
        ? { kind: "color", color: token("--em-ink-0") }
        : look.bg;
    compose(c, result.bitmap, source.photo, result.box, { ...look, bg }, 1, false);
    return c;
  };
  const baseName = () => `${source?.file.name.replace(/\.[^.]+$/, "") ?? "image"}-cutout`;

  const exportAs = async (kind: "png" | "webp" | "jpeg" | "mask") => {
    try {
      if (kind === "mask") {
        const blob = await apiRef.current?.mask({ ...edge, strokes });
        if (blob) save(blob, `${baseName()}-mask.png`);
        return;
      }
      const c = fullCanvas(kind === "jpeg");
      if (!c) return;
      const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, `image/${kind}`, 0.92));
      if (!blob) throw new Error("ส่งออกไม่สำเร็จ");
      save(blob, `${baseName()}.${kind === "jpeg" ? "jpg" : kind}`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "ส่งออกไม่สำเร็จ");
    }
  };

  const copy = async () => {
    const c = fullCanvas(false);
    if (!c) return;
    try {
      await navigator.clipboard.write([
        new ClipboardItem({
          "image/png": new Promise<Blob>((ok, no) =>
            c.toBlob((b) => (b ? ok(b) : no(new Error("copy"))), "image/png"),
          ),
        }),
      ]);
      setNote("คัดลอกรูปแล้ว วางในแชตหรือโปรแกรมแต่งรูปได้เลย");
    } catch {
      setNote("เบราว์เซอร์นี้คัดลอกรูปไม่ได้ ใช้ปุ่มดาวน์โหลดแทน");
    }
    setTimeout(() => setNote(""), 3500);
  };

  const pickBackground = async (file?: File) => {
    if (!file || !TYPES.includes(file.type)) return;
    try {
      const bitmap = await createImageBitmap(file);
      setLook((l) => {
        if (l.bg.kind === "image") l.bg.bitmap.close();
        return { ...l, bg: { kind: "image", bitmap } };
      });
    } catch {
      setError("เปิดรูปพื้นหลังนี้ไม่ได้");
    }
  };

  const reset = () => {
    seq.current++;
    setSource((old) => {
      old?.photo.close();
      return null;
    });
    setResult((old) => {
      old?.bitmap.close();
      return null;
    });
    setInfo(null);
    setStrokes([]);
    setRedo([]);
    setError("");
    if (inputRef.current) inputRef.current.value = "";
  };

  const busy = progress !== null;
  const btn =
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-container disabled:opacity-50";
  const solid = `${btn} bg-primary-container text-primary-foreground hover:brightness-95`;
  const ghost = `${btn} border border-surface-variant bg-card hover:bg-surface-container`;
  const chip = (on: boolean) =>
    `min-h-10 rounded-lg border px-3 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-container ${on ? "border-primary-container bg-primary-container/10 text-primary-container" : "border-surface-variant hover:bg-surface-container"}`;

  const progressBar = progress && (
    <div className="w-full max-w-72 text-center text-sm text-on-surface-variant" role="status">
      <div
        role="progressbar"
        aria-label="ความคืบหน้า"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress.fraction * 100)}
        className="h-2 overflow-hidden rounded-full bg-surface-variant"
      >
        <div
          className="h-full origin-left rounded-full bg-primary-container transition-transform"
          style={{ transform: `scaleX(${progress.fraction})` }}
        />
      </div>
      <p className="mb-0 mt-3">
        {progress.stage === "download"
          ? `กำลังโหลดโมเดล ${Math.round(progress.fraction * 100)}% · ครั้งแรกครั้งเดียว`
          : gpu === "webgpu"
            ? "กำลังตัดพื้นหลังด้วยการ์ดจอ…"
            : "กำลังตัดพื้นหลังด้วย CPU อาจใช้เวลาหลายวินาที…"}
      </p>
    </div>
  );

  return (
    <main
      className="min-h-screen bg-surface px-4 pb-24 pt-6 text-on-surface sm:px-8"
      style={{
        backgroundImage:
          "linear-gradient(180deg, color-mix(in oklab, var(--em-blue-500) 8%, transparent), transparent 420px)",
      }}
    >
      <div className="mx-auto max-w-6xl">
        <nav
          aria-label="breadcrumb"
          className="flex flex-wrap items-center gap-1 text-sm text-on-surface-variant"
        >
          <Link to="/" className="rounded px-1 py-1 hover:text-primary-container">
            หน้าหลัก
          </Link>
          <ChevronRight size={14} aria-hidden="true" />
          <Link to="/category/image" className="rounded px-1 py-1 hover:text-primary-container">
            เครื่องมือรูปภาพ
          </Link>
          <ChevronRight size={14} aria-hidden="true" />
          <span aria-current="page" className="px-1 text-on-surface">
            ลบพื้นหลังรูปภาพ
          </span>
        </nav>

        <p className="mx-auto mt-4 flex w-fit flex-wrap items-center justify-center gap-2 rounded-lg bg-card px-3 py-2 text-center text-sm text-on-surface-variant shadow-sm">
          <ShieldCheck size={15} className="text-success" aria-hidden="true" />
          รูปของคุณไม่ถูกอัปโหลดไปที่ไหน AI ตัดพื้นหลังบนเครื่องนี้ทั้งหมด
        </p>

        <header className="mt-8 text-center">
          <h1 className="m-0 text-4xl font-black leading-tight sm:text-6xl">ลบพื้นหลังรูปภาพ</h1>
          <p className="mx-auto mb-0 mt-3 max-w-2xl text-base leading-7 text-on-surface-variant sm:text-lg">
            ลบพื้นหลังรูปไหนก็ได้ในไม่กี่วินาที ขอบผมคม ไม่ลดความละเอียด ฟรี ไม่ต้องมีทักษะดีไซน์
          </p>
        </header>

        {!source ? (
          <>
            <section className="mt-8 grid gap-5 md:grid-cols-2">
              <div className="grid place-items-center rounded-xl bg-card p-4 shadow-sm">
                <Compare
                  label="เลื่อนดูก่อนและหลังลบพื้นหลัง"
                  pos={demoPos}
                  onPos={setDemoPos}
                  before={<DemoArt withBackground />}
                  after={<DemoArt withBackground={false} />}
                />
              </div>
              <div
                onDragOver={(event) => {
                  event.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(event: DragEvent<HTMLDivElement>) => {
                  event.preventDefault();
                  setDragging(false);
                  void acceptFile(event.dataTransfer.files[0]);
                }}
                className={`flex min-h-72 flex-col items-center justify-center rounded-xl border-2 border-dashed px-5 py-10 text-center transition ${dragging ? "border-primary-container bg-primary-container/10" : "border-surface-variant bg-card"}`}
              >
                <CloudUpload size={44} className="text-primary-container" aria-hidden="true" />
                <h2 className="mb-1 mt-4 text-lg font-semibold">วางไฟล์ที่นี่ หรือ</h2>
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className={`${solid} mt-3 px-6`}
                >
                  <ImagePlus size={17} aria-hidden="true" />
                  อัปโหลดรูปภาพ
                </button>
                <p className="mb-0 mt-4 text-sm text-on-surface-variant">
                  หรือกด{" "}
                  <kbd className="rounded border border-surface-variant px-1.5 font-mono text-xs">
                    Ctrl
                  </kbd>{" "}
                  +{" "}
                  <kbd className="rounded border border-surface-variant px-1.5 font-mono text-xs">
                    V
                  </kbd>{" "}
                  เพื่อวางรูป
                </p>
                <p className="mb-0 mt-2 text-sm text-on-surface-variant">
                  JPG, PNG หรือ WebP · ไม่เกิน 25 MB · สูงสุด {MAX_MP} ล้านพิกเซล
                </p>
              </div>
            </section>
            <p className="mx-auto mt-5 max-w-3xl text-center text-xs leading-6 text-on-surface-variant">
              เมื่ออัปโหลดรูป แปลว่าคุณมีสิทธิ์ใช้รูปนั้น โหมดเร็วใช้โมเดล U²-Netp {FAST_MB} MB
              จากเว็บนี้ เริ่มได้ทันที โหมดละเอียดโหลด BiRefNet {FINE_MB} MB ครั้งเดียว ดู
              <Link to="/licenses" className="underline">
                สัญญาอนุญาต
              </Link>
            </p>
            <div className="mt-4 flex justify-center">
              <button type="button" onClick={() => inputRef.current?.click()} className={ghost}>
                อัปโหลดรูปภาพของคุณ
              </button>
            </div>

            <section aria-labelledby="extras" className="mt-14">
              <h2 id="extras" className="text-center text-2xl font-black">
                มากกว่าการลบพื้นหลัง
              </h2>
              <ul className="mt-6 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  [
                    "เร็วหรือละเอียด เลือกได้",
                    `โหมดเร็ว ${FAST_MB} MB ใช้ได้ทุกเครื่อง โหมดละเอียด 1024 px เก็บขอบผมบนเครื่องที่มีการ์ดจอ แล้วเกลาขอบตามรูปจริงด้วย guided filter`,
                  ],
                  [
                    "ไม่ลดความละเอียด",
                    `ส่งออกเท่ารูปต้นฉบับสูงสุด ${MAX_MP} ล้านพิกเซล ใช้พิกเซลเดิมทุกจุด`,
                  ],
                  [
                    "ล้างสีพื้นหลังที่ติดขอบ",
                    "เอาสีกำแพงหรือฉากเขียวที่ซึมเข้าเส้นผมออก วางบนพื้นใหม่แล้วไม่มีขอบเรือง",
                  ],
                  [
                    "แปรงเก็บ ลบ ย้อนกลับได้",
                    "ระบายส่วนที่ AI พลาด ขยาย หด หรือทำขอบนุ่ม ย้อนกลับด้วย Ctrl+Z",
                  ],
                  [
                    "พื้นหลัง เงา สติกเกอร์",
                    "สีพื้น เบลอพื้นเดิม รูปของคุณเอง เงาตกกระทบ หรือขอบขาวแบบสติกเกอร์",
                  ],
                  [
                    "ครอปพร้อมโพสต์",
                    "ครอปพอดีวัตถุ หรือสัดส่วน 1:1 4:5 9:16 ส่งออก PNG WebP JPG และมาสก์",
                  ],
                ].map(([t, d]) => (
                  <li key={t} className="rounded-xl border border-surface-variant bg-card p-4">
                    <p className="m-0 font-semibold">{t}</p>
                    <p className="mb-0 mt-1 text-sm leading-6 text-on-surface-variant">{d}</p>
                  </li>
                ))}
              </ul>
            </section>
          </>
        ) : (
          <section className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
            <div className="min-w-0 rounded-xl border border-surface-variant bg-card p-4 shadow-sm sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div role="radiogroup" aria-label="เครื่องมือ" className="flex flex-wrap gap-2">
                  {(
                    [
                      ["view", "ดู", Hand],
                      ["keep", "แปรงเก็บ", Brush],
                      ["erase", "แปรงลบ", Eraser],
                    ] as const
                  ).map(([key, label, Icon]) => (
                    <button
                      key={key}
                      type="button"
                      role="radio"
                      aria-checked={tool === key}
                      disabled={!result}
                      onClick={() => setTool(key)}
                      className={`${chip(tool === key)} inline-flex items-center gap-1.5 disabled:opacity-50`}
                    >
                      <Icon size={16} aria-hidden="true" />
                      {label}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={undo}
                    disabled={!strokes.length}
                    aria-label="ย้อนกลับ (Ctrl+Z)"
                    title="ย้อนกลับ (Ctrl+Z)"
                    className={`${chip(false)} grid w-10 place-items-center px-0 disabled:opacity-40`}
                  >
                    <Undo2 size={16} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={again}
                    disabled={!redo.length}
                    aria-label="ทำซ้ำ (Ctrl+Shift+Z)"
                    title="ทำซ้ำ (Ctrl+Shift+Z)"
                    className={`${chip(false)} grid w-10 place-items-center px-0 disabled:opacity-40`}
                  >
                    <Redo2 size={16} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={reset}
                    disabled={busy}
                    aria-label="เปลี่ยนรูป"
                    title="เปลี่ยนรูป"
                    className={`${chip(false)} grid w-10 place-items-center px-0 disabled:opacity-40`}
                  >
                    <X size={16} aria-hidden="true" />
                  </button>
                </div>
              </div>
              {tool !== "view" && (
                <label className="mt-3 flex items-center gap-3 text-sm">
                  <span className="shrink-0">ขนาดแปรง</span>
                  <input
                    type="range"
                    min={4}
                    max={160}
                    value={brush}
                    onChange={(e) => setBrush(Number(e.target.value))}
                    className="w-full accent-primary-container"
                  />
                  <span className="w-12 text-right font-mono tabular-nums text-on-surface-variant">
                    {brush}px
                  </span>
                </label>
              )}

              <div className="mt-4 grid min-h-72 place-items-center">
                {!result &&
                  (busy
                    ? progressBar
                    : quality === "fine" &&
                      !consent &&
                      !cached &&
                      !error && (
                        <div className="max-w-md text-center">
                          <p className="m-0 font-semibold">
                            โหมดละเอียดต้องโหลดโมเดล AI ประมาณ {FINE_MB} MB ก่อน
                          </p>
                          <p className="mb-0 mt-2 text-sm leading-6 text-on-surface-variant">
                            โหลดครั้งเดียวแล้วเก็บในเครื่อง ครั้งต่อไปเริ่มทันที แนะนำให้ใช้ Wi-Fi
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setConsent(true);
                              void cut(source.photo, "fine");
                            }}
                            className={`${solid} mt-4`}
                          >
                            <Download size={16} aria-hidden="true" />
                            โหลดโมเดลแล้วเริ่ม
                          </button>
                        </div>
                      ))}
                {!result && !busy && error && (
                  <button
                    type="button"
                    onClick={() => void cut(source.photo, quality)}
                    className={ghost}
                  >
                    <RotateCcw size={16} aria-hidden="true" /> ลองอีกครั้ง
                  </button>
                )}
                <div className={result ? "relative max-w-full" : "hidden"}>
                  <Compare
                    label="เลื่อนดูก่อนและหลัง"
                    pos={tool === "view" ? pos : 0}
                    onPos={setPos}
                    before={<canvas ref={beforeRef} aria-hidden="true" />}
                    after={
                      <canvas
                        ref={afterRef}
                        role="img"
                        aria-label="ผลลัพธ์หลังลบพื้นหลัง"
                        onPointerDown={onDown}
                        onPointerMove={onMove}
                        onPointerUp={onUp}
                        onPointerCancel={onUp}
                        className={`block h-auto max-h-[65vh] w-auto max-w-full ${tool === "view" ? "" : "relative z-10 cursor-crosshair touch-none"}`}
                      />
                    }
                  />
                  {live && (
                    <svg
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 z-20 size-full"
                      viewBox={`0 0 ${view.w} ${view.h}`}
                      preserveAspectRatio="none"
                    >
                      <polyline
                        points={live.points
                          .map(
                            ([x, y]) =>
                              `${(x + view.dx) * view.scale},${(y + view.dy) * view.scale}`,
                          )
                          .join(" ")}
                        fill="none"
                        stroke={live.mode === "keep" ? "var(--em-croc-400)" : "var(--em-coral-400)"}
                        strokeOpacity={0.6}
                        strokeWidth={live.size * view.scale}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                </div>
              </div>
              {result && (
                <p className="mb-0 mt-3 text-center text-sm text-on-surface-variant">
                  {tool === "view"
                    ? "ลากบนรูปเพื่อเทียบก่อนและหลัง"
                    : tool === "keep"
                      ? "ระบายส่วนที่ควรอยู่ รูปเดิมจาง ๆ ช่วยให้เห็นว่าระบายตรงไหน"
                      : "ระบายส่วนที่ควรหายไป"}
                </p>
              )}
              {error && (
                <p
                  role="alert"
                  className="mb-0 mt-4 rounded-lg bg-error-container px-4 py-3 text-sm text-on-error-container"
                >
                  {error}
                </p>
              )}
            </div>

            <aside className="flex h-fit flex-col gap-5 rounded-xl border border-surface-variant bg-card p-5 shadow-sm">
              <div className="flex flex-wrap gap-2 text-sm">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-success/10 px-3 py-1 text-success">
                  <ShieldCheck size={14} aria-hidden="true" /> บนอุปกรณ์นี้
                </span>
                {gpu && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-container px-3 py-1 text-on-surface-variant">
                    {gpu === "webgpu" ? (
                      <Zap size={14} aria-hidden="true" />
                    ) : (
                      <Cpu size={14} aria-hidden="true" />
                    )}
                    {gpu === "webgpu" ? "การ์ดจอ (WebGPU)" : "CPU"}
                  </span>
                )}
              </div>
              {info && (
                <p className="m-0 text-sm text-on-surface-variant">
                  <span className="font-mono tabular-nums">
                    {info.width} × {info.height}
                  </span>{" "}
                  px
                  {info.downscaled && ` · ย่อจากต้นฉบับที่ใหญ่เกิน ${MAX_MP} ล้านพิกเซล`}
                </p>
              )}

              <fieldset disabled={busy} className="m-0 border-0 p-0 disabled:opacity-50">
                <legend className="mb-2 p-0 text-base font-semibold">โหมด</legend>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      ["fast", "เร็ว", `${FAST_MB} MB · ทุกเครื่อง`],
                      ["fine", "ละเอียด", `${FINE_MB} MB · ต้องมีการ์ดจอ`],
                    ] as const
                  ).map(([q, label, hint]) => (
                    <button
                      key={q}
                      type="button"
                      aria-pressed={quality === q}
                      disabled={q === "fine" && gpu !== "webgpu"}
                      onClick={() => {
                        if (q === quality) return;
                        setQuality(q);
                        setInfo(null);
                        setResult((old) => {
                          old?.bitmap.close();
                          return null;
                        });
                        if (source && (q === "fast" || cached || consent))
                          void cut(source.photo, q);
                      }}
                      className={`${chip(quality === q)} flex flex-col items-start py-2 text-left disabled:cursor-not-allowed disabled:opacity-50`}
                    >
                      <span className="font-semibold">{label}</span>
                      <span className="text-xs font-normal text-on-surface-variant">{hint}</span>
                    </button>
                  ))}
                </div>
                {gpu === "wasm" && (
                  <p className="mb-0 mt-2 text-xs leading-5 text-on-surface-variant">
                    เครื่องนี้ไม่มีการ์ดจอที่เบราว์เซอร์ใช้ได้ จึงใช้ได้แค่โหมดเร็ว
                  </p>
                )}
              </fieldset>

              <fieldset
                disabled={!result}
                className="m-0 flex flex-col gap-3 border-0 p-0 disabled:opacity-50"
              >
                <legend className="mb-2 p-0 text-base font-semibold">ขอบ</legend>
                <label className="grid gap-1 text-sm">
                  <span className="flex justify-between">
                    หด / ขยายขอบ{" "}
                    <span className="font-mono tabular-nums text-on-surface-variant">
                      {edge.shift}
                    </span>
                  </span>
                  <input
                    type="range"
                    min={-20}
                    max={20}
                    value={edge.shift}
                    onChange={(e) => setEdge((s) => ({ ...s, shift: Number(e.target.value) }))}
                    className="accent-primary-container"
                  />
                </label>
                <label className="grid gap-1 text-sm">
                  <span className="flex justify-between">
                    ขอบนุ่ม{" "}
                    <span className="font-mono tabular-nums text-on-surface-variant">
                      {edge.feather}
                    </span>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={20}
                    value={edge.feather}
                    onChange={(e) => setEdge((s) => ({ ...s, feather: Number(e.target.value) }))}
                    className="accent-primary-container"
                  />
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={edge.clean}
                    onChange={(e) => setEdge((s) => ({ ...s, clean: e.target.checked }))}
                    className="size-4 accent-primary-container"
                  />
                  ล้างสีพื้นเดิมที่ติดขอบ
                </label>
              </fieldset>

              <fieldset disabled={!result} className="m-0 border-0 p-0 disabled:opacity-50">
                <legend className="mb-2 p-0 text-base font-semibold">พื้นหลัง</legend>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    aria-pressed={look.bg.kind === "none"}
                    onClick={() => setLook((l) => ({ ...l, bg: { kind: "none" } }))}
                    className={`${chip(look.bg.kind === "none")} size-10 px-0`}
                    style={checker}
                    title="โปร่งใส"
                    aria-label="โปร่งใส"
                  />
                  {SWATCHES.map((s) => {
                    const on = look.bg.kind === "color" && look.bg.color === token(s.token);
                    return (
                      <button
                        key={s.token}
                        type="button"
                        aria-pressed={on}
                        aria-label={s.label}
                        title={s.label}
                        onClick={() =>
                          setLook((l) => ({ ...l, bg: { kind: "color", color: token(s.token) } }))
                        }
                        className={`${chip(on)} size-10 px-0`}
                        style={{ background: `var(${s.token})` }}
                      />
                    );
                  })}
                  <label
                    className={`${chip(false)} relative grid size-10 cursor-pointer place-items-center overflow-hidden px-0`}
                    title="เลือกสีเอง"
                  >
                    <span className="sr-only">เลือกสีเอง</span>
                    <input
                      type="color"
                      onChange={(e) =>
                        setLook((l) => ({ ...l, bg: { kind: "color", color: e.target.value } }))
                      }
                      className="absolute inset-0 size-full cursor-pointer opacity-0"
                    />
                    <span
                      aria-hidden="true"
                      className="size-5 rounded-full"
                      style={{
                        background:
                          "conic-gradient(var(--em-coral-400), var(--em-gold-300), var(--em-croc-400), var(--em-sky-400), var(--em-blue-600), var(--em-coral-400))",
                      }}
                    />
                  </label>
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    aria-pressed={look.bg.kind === "blur"}
                    onClick={() => setLook((l) => ({ ...l, bg: { kind: "blur" } }))}
                    className={chip(look.bg.kind === "blur")}
                  >
                    เบลอพื้นเดิม
                  </button>
                  <button
                    type="button"
                    aria-pressed={look.bg.kind === "image"}
                    onClick={() => bgInputRef.current?.click()}
                    className={chip(look.bg.kind === "image")}
                  >
                    รูปของฉัน
                  </button>
                </div>
              </fieldset>

              <fieldset disabled={!result} className="m-0 border-0 p-0 disabled:opacity-50">
                <legend className="mb-2 p-0 text-base font-semibold">เอฟเฟกต์</legend>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    aria-pressed={look.shadow}
                    onClick={() => setLook((l) => ({ ...l, shadow: !l.shadow }))}
                    className={chip(look.shadow)}
                  >
                    เงา
                  </button>
                  <button
                    type="button"
                    aria-pressed={look.outline}
                    onClick={() => setLook((l) => ({ ...l, outline: !l.outline }))}
                    className={chip(look.outline)}
                  >
                    ขอบสติกเกอร์
                  </button>
                </div>
              </fieldset>

              <fieldset disabled={!result} className="m-0 border-0 p-0 disabled:opacity-50">
                <legend className="mb-2 p-0 text-base font-semibold">จัดกรอบ</legend>
                <div className="flex flex-wrap gap-2">
                  {PRESETS.map((p) => (
                    <button
                      key={p.key}
                      type="button"
                      aria-pressed={look.preset === p.key}
                      onClick={() => setLook((l) => ({ ...l, preset: p.key }))}
                      className={chip(look.preset === p.key)}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </fieldset>

              <fieldset disabled={!result} className="m-0 border-0 p-0 disabled:opacity-50">
                <legend className="mb-2 p-0 text-base font-semibold">ส่งออก</legend>
                <button
                  type="button"
                  onClick={() => void exportAs("png")}
                  className={`${solid} w-full`}
                >
                  <Download size={16} aria-hidden="true" /> ดาวน์โหลด PNG
                </button>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => void exportAs("webp")}
                    className={`${ghost} px-2`}
                  >
                    WebP
                  </button>
                  <button
                    type="button"
                    onClick={() => void exportAs("jpeg")}
                    className={`${ghost} px-2`}
                  >
                    JPG
                  </button>
                  <button
                    type="button"
                    onClick={() => void exportAs("mask")}
                    className={`${ghost} px-2`}
                  >
                    มาสก์
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => void copy()}
                  className={`${ghost} mt-2 w-full`}
                >
                  <Clipboard size={16} aria-hidden="true" /> คัดลอกรูป
                </button>
                <p aria-live="polite" className="mb-0 mt-2 min-h-5 text-sm text-success">
                  {note}
                </p>
              </fieldset>
            </aside>
          </section>
        )}

        <input
          ref={inputRef}
          className="hidden"
          type="file"
          accept={TYPES.join(",")}
          onChange={(e: ChangeEvent<HTMLInputElement>) => void acceptFile(e.target.files?.[0])}
        />
        <input
          ref={bgInputRef}
          className="hidden"
          type="file"
          accept={TYPES.join(",")}
          onChange={(e: ChangeEvent<HTMLInputElement>) => void pickBackground(e.target.files?.[0])}
        />
        {!source && error && (
          <p
            role="alert"
            className="mx-auto mt-4 max-w-xl rounded-lg bg-error-container px-4 py-3 text-center text-sm text-on-error-container"
          >
            {error}
          </p>
        )}
      </div>

      <button
        type="button"
        onClick={() => helpRef.current?.showModal()}
        aria-label="วิธีใช้"
        className="fixed bottom-5 right-5 z-30 grid size-12 place-items-center rounded-full bg-card text-on-surface shadow-md ring-1 ring-surface-variant transition hover:text-primary-container focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-container"
      >
        <CircleQuestionMark size={22} aria-hidden="true" />
      </button>
      <dialog
        ref={helpRef}
        aria-labelledby="help-title"
        className="m-auto w-[min(92vw,30rem)] rounded-xl border border-surface-variant bg-card p-6 text-on-surface shadow-xl backdrop:bg-black/40"
        onClick={(e) => e.target === e.currentTarget && helpRef.current?.close()}
      >
        <h2 id="help-title" className="m-0 text-lg font-semibold">
          วิธีใช้
        </h2>
        <ol className="mb-0 mt-3 grid gap-2 pl-5 text-sm leading-6">
          <li>เลือก ลาก หรือกด Ctrl+V วางรูป AI ตัดพื้นหลังให้เองบนเครื่องนี้</li>
          <li>ขอบยังไม่ดี ปรับ หด / ขยายขอบ หรือใช้แปรงเก็บและแปรงลบระบายเฉพาะจุด</li>
          <li>Ctrl+Z ย้อนกลับ · Ctrl+Shift+Z ทำซ้ำ</li>
          <li>เลือกพื้นหลัง เงา ขอบสติกเกอร์ และกรอบ แล้วดาวน์โหลดหรือคัดลอกไปวางได้เลย</li>
          <li>
            รูปโปร่งใสใช้ PNG หรือ WebP · JPG เติมพื้นขาวให้เอง · มาสก์ =
            ขาวดำไว้ใช้ในโปรแกรมแต่งรูป
          </li>
        </ol>
        <p className="mb-0 mt-3 text-xs leading-5 text-on-surface-variant">
          เบราว์เซอร์ที่มี WebGPU (Chrome หรือ Edge 137 ขึ้นไป) เร็วที่สุด เครื่องอื่นใช้ CPU
          ช้ากว่าแต่ได้ผลเท่ากัน
        </p>
        <form method="dialog" className="mt-4 flex justify-end">
          <button className={solid}>เข้าใจแล้ว</button>
        </form>
      </dialog>
    </main>
  );
}
