"use client";
import { titles as toolHeadings } from "@/lib/tools-titles";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  Download,
  Eye,
  FolderOpen,
  ImagePlus,
  Layers,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Upload,
  X,
  Copy,
  SlidersHorizontal,
} from "lucide-react";
import { art } from "../lib/art";
import { apps, categories, effects, effectUse, type ToolEntry } from "../lib/tools";
import type { Create, Open } from "../lib/content";
import type { StudioAsset } from "../lib/studio";
import "./tool-routes.css";
type Props = {
  path: string;
  go: (url: string) => void;
  create: Create;
  open: Open;
  prompt: string;
  onSave: (item: StudioAsset) => void;
};
type OptionProps = { options: string[]; value: string; set: (next: string) => void };
const mediaTypes = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/avif",
  "video/mp4",
  "video/webm",
  "video/ogg",
  "video/quicktime",
];
function Choices({ options, value, set }: OptionProps) {
  return (
    <div className="tr-options">
      {options.map((name) => (
        <button key={name} aria-pressed={value === name} onClick={() => set(name)}>
          {name}
        </button>
      ))}
    </div>
  );
}
function Gallery({ path, go }: Props) {
  const [q, setQ] = useState("");
  const [more, setMore] = useState(false);
  const visual = path === "/effects";
  const cat = categories.findIndex(([slug]) => path === "/apps/" + slug);
  const matches = (row: ToolEntry) => row.title.toLowerCase().includes(q.trim().toLowerCase());
  const shown = (visual ? effects : apps)
    .filter(matches)
    .filter((t) => cat === -1 || cat === t.section);
  function card(row: ToolEntry, i: number) {
    return (
      <button key={row.path} className="tr-card" onClick={() => go(row.path)}>
        <span>
          <img loading={i > 4 ? "lazy" : "eager"} alt="" src={art(row.cover)} />
          {!visual && (
            <strong>
              Run <ArrowRight size={15} />
            </strong>
          )}
        </span>
        <b>{row.title}</b>
        {!visual && <small>{row.description}</small>}
      </button>
    );
  }
  return (
    <main className="tr-page tr-gallery">
      <div className="tr-heading">
        {visual && <span className="tr-pill">Now in Parley</span>}
        <h1>{visual ? "Visual Effects" : "Welcome to Bosona apps"}</h1>
        {!visual && (
          <p>Discover tools for studio shoots, visual experiments and your next campaign.</p>
        )}
        <label>
          <Search size={19} />
          <input
            aria-label="Search tools"
            type="search"
            placeholder="Search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </label>
      </div>
      <nav
        aria-label={visual ? "Effects" : "App categories"}
        className={"tr-cats" + (more ? " expanded" : "")}
      >
        {visual ? (
          <>
            {effects.map((row) => (
              <button key={row.path} onClick={() => go(row.path)}>
                {row.title}
              </button>
            ))}
            <button className="tr-more" onClick={() => setMore(false)}>
              Less
            </button>
          </>
        ) : (
          <>
            <button aria-pressed={cat === -1} onClick={() => go("/apps")}>
              All
            </button>
            {categories.map(([slug, title], i) => (
              <button key={slug} aria-pressed={cat === i} onClick={() => go("/apps/" + slug)}>
                {title}
              </button>
            ))}
          </>
        )}
      </nav>
      {visual && !more && (
        <button className="tr-show" onClick={() => setMore(true)}>
          All effects ({effects.length})
        </button>
      )}
      {!shown.length && (
        <div className="tr-empty">
          No matches for “{q}” <button onClick={() => setQ("")}>Clear search</button>
        </div>
      )}
      {visual ? (
        <div className="tr-effects">
          {shown.map((row, i) => (
            <div className="tr-visual" key={row.path}>
              <button onClick={() => go(row.path)}>
                <img src={art(row.cover)} alt={row.title} loading={i > 7 ? "lazy" : "eager"} />
              </button>
              <div>
                <button onClick={() => go(row.path)}>{row.title}</button>
                <button className="tr-generate" onClick={() => go(effectUse(row))}>
                  <Sparkles size={15} /> Generate
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        categories.map(([slug, title, desc], i) => {
          const rows = shown.filter((t) => t.section === i);
          if (!rows.length) return null;
          const all = cat !== -1 || !!q;
          return (
            <section key={slug} className="tr-category">
              <div className="tr-section">
                <div>
                  <h2>{title}</h2>
                  <p>{desc}</p>
                </div>
                {!all && (
                  <button onClick={() => go("/apps/" + slug)}>
                    See all <ChevronRight size={15} />
                  </button>
                )}
              </div>
              <div className="tr-cards">{(all ? rows : rows.slice(0, 5)).map(card)}</div>
            </section>
          );
        })
      )}
    </main>
  );
}
function Examples({ item, go, create, open }: Props & { item: ToolEntry }) {
  const [copied, setCopied] = useState(false);
  const index = effects.indexOf(item);
  const series = [
    {
      label: "Masterpiece",
      slugs: ["fallen-angel", "cyclope", "pearl-earring"],
      intro: "Reimagine a painting in motion. Pick a scene, then direct its first movement.",
    },
    {
      label: "Animal Ride",
      slugs: ["pigeons", "skatedog"],
      intro: "Choose a surreal animal ride and plan its camera movement.",
    },
  ].find((s) => s.slugs.some((slug) => item.path.endsWith("/" + slug)));
  const variants = series
    ? effects.filter((effect) => series.slugs.some((slug) => effect.path.endsWith("/" + slug)))
    : [];
  const related = [item, ...variants.filter((effect) => effect !== item)];
  const list = [
    item.cover,
    ...Array.from({ length: 7 }, (_, i) => effects[(index + 7 * i + 1) % effects.length].cover),
  ];
  return (
    <main className="tr-page tr-gallery tr-examples">
      <button className="tr-back" onClick={() => go("/effects")}>
        <ArrowLeft size={17} /> Back
      </button>
      <div className="tr-heading">
        <h1>{series?.label || item.title}</h1>
        <p>{series?.intro || item.description}</p>
        {series && (
          <div className="tr-actions">
            {related.map((effect) => (
              <button
                key={effect.path}
                aria-pressed={effect === item}
                className={"hf-btn " + (effect === item ? "white" : "glass")}
                onClick={() => go(effect.path)}
              >
                {effect.title}
              </button>
            ))}
          </div>
        )}
        <div className="tr-actions">
          <button className="hf-btn" onClick={() => go(effectUse(item))}>
            <Sparkles size={16} />
            Generate
          </button>
          <button
            className="hf-btn glass"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(item.description);
                setCopied(true);
              } catch {
                create("Video", "Driftline 2.6", item.description);
              }
            }}
          >
            {copied ? <Check size={16} /> : <Copy size={16} />}
            {copied ? "Copied" : "Copy prompt"}
          </button>
        </div>
      </div>
      <div className="tr-effects">
        {list.map((sample, i) => {
          const variant = related[i % related.length];
          const id = i < related.length ? variant.cover : sample;
          return (
            <div className="tr-visual" key={i}>
              <button onClick={() => (series ? go(effectUse(variant)) : open(id, variant.title))}>
                <img src={art(id)} alt={variant.title + " sample " + (i + 1)} />
              </button>
              <div>
                <h2 style={{ fontSize: "inherit" }}>{variant.title}</h2>
                <button
                  className="tr-generate"
                  onClick={() =>
                    series
                      ? go(effectUse(variant))
                      : create(
                          "Video",
                          "Driftline 2.6",
                          item.description + " Reference scene " + (i + 1) + ".",
                        )
                  }
                >
                  <Sparkles size={14} />
                  Recreate
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </main>
  );
}
const photos = [
  295, 320, 289, 318, 191, 181, 268, 144, 285, 5, 9, 7, 237, 80, 83, 210, 272, 226, 116, 128,
];
function Moodboard({ go, create, open }: Props) {
  const [pins, setPins] = useState<number[]>([237, 318, 191, 83, 7, 272]);
  const [title, setTitle] = useState("Midnight in the city");
  const [editing, setEditing] = useState(false);
  const [sort, setSort] = useState("Collage");
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("hf-echo-board") || "null");
      if (Array.isArray(saved?.pins) && typeof saved.title === "string") {
        setPins(saved.pins.flatMap((n: unknown) => photos.filter((id) => id === n)));
        setTitle(saved.title);
      }
    } catch {}
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready)
      try {
        localStorage.setItem("hf-echo-board", JSON.stringify({ pins, title }));
      } catch {}
  }, [pins, title, ready]);
  function toggle(id: number) {
    setPins((old) => (old.includes(id) ? old.filter((n) => n !== id) : [...old, id]));
  }
  return (
    <main className="tr-page tr-gallery tr-board">
      <div className="tr-crumb">
        <button onClick={() => go("/ai/image")}>Image</button>
        <ChevronRight size={14} />
        <h1 style={{ font: "inherit" }}>Echo Moodboard</h1>
      </div>
      <div className="tr-section">
        <div>
          <input
            value={title}
            maxLength={50}
            aria-label="Board title"
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Untitled moodboard"
          />
          <p>{pins.length} references · Stored in this browser</p>
        </div>
        <div className="tr-actions">
          <button className="hf-btn glass" onClick={() => setEditing(!editing)}>
            {editing ? <Check size={16} /> : <Plus size={16} />}
            {editing ? "Done" : "Add references"}
          </button>
          <button
            className="hf-btn"
            disabled={!pins.length}
            onClick={() =>
              create(
                "Image",
                "Bosona Echo",
                title + ": " + pins.length + " visual references.",
              )
            }
          >
            <Sparkles size={16} />
            Create image
          </button>
        </div>
      </div>
      <Choices options={["Collage", "Grid"]} value={sort} set={setSort} />
      <div className={"tr-pins " + (sort === "Grid" ? "grid" : "")}>
        {(editing ? photos : pins).map((id) => (
          <div key={id}>
            <button
              aria-label={(editing ? "Select " : "View ") + "reference " + id}
              onClick={() => (editing ? toggle(id) : open(id, title))}
            >
              <img src={art(id)} alt="" />
            </button>
            <button
              aria-label={(pins.includes(id) ? "Remove " : "Add ") + "reference " + id}
              onClick={() => toggle(id)}
            >
              {!pins.includes(id) ? <Plus /> : editing ? <Check /> : <X />}
            </button>
          </div>
        ))}
      </div>
      {!editing && !pins.length && (
        <button className="tr-empty" onClick={() => setEditing(true)}>
          Choose references to build your board
        </button>
      )}
    </main>
  );
}
const editors: Record<string, [string, string, number, boolean?]> = {
  "/layers": ["Edit Image", "Compose an image and title as independent layers.", 237],
  "/character": [
    "Echo ID Character",
    "Give your character a name and choose a reference for the next shoot.",
    268,
  ],
  "/ai-influencer-studio": [
    "AI Influencer",
    "Choose a look and plan the first post for your creator.",
    295,
  ],
  "/upscale": ["Upscale", "Increase the size of an image or a single video frame.", 80],
  "/ai/video/edit": ["Edit Video", "Choose a frame and plan your edit.", 132, true],
  "/ai/video/reframe": ["Reframe", "Crop a video to fit the screen you have in mind.", 272, true],
};
function Slider({
  name,
  value,
  min = 0,
  max = 100,
  set,
}: {
  name: string;
  value: number;
  min?: number;
  max?: number;
  set: (n: number) => void;
}) {
  return (
    <label className="tr-field">
      {name}
      <output>{value}</output>
      <input
        type="range"
        aria-label={name}
        value={value}
        min={min}
        max={max}
        onChange={(e) => set(Number(e.target.value))}
      />
    </label>
  );
}
function Editor({ path, go, create, onSave, prompt, item }: Props & { item?: ToolEntry }) {
  const [title, desc, cover, video] = item
    ? ([item.title, item.description, item.cover, item.video] as const)
    : editors[path];
  const effect = item?.section === -1,
    grading = path === "/apps/color-grading",
    light = path === "/apps/relight",
    layers = path === "/layers",
    animate = path === "/ai/video/edit" || path === "/ai/video/reframe",
    up = path === "/upscale",
    character = path === "/character" || path === "/ai-influencer-studio";
  const [chosen, setChosen] = useState(cover);
  const [source, setSource] = useState<{ url: string; video: boolean; name: string } | null>(null);
  const [ratio, setRatio] = useState(
    character || effect || path === "/ai/video/reframe" ? "9:16" : "Original",
  );
  const [tone, setTone] = useState("Natural");
  const [text, setText] = useState(prompt || (layers ? "AFTER DARK" : effect ? desc : ""));
  const [person, setPerson] = useState("");
  const [mix, setMix] = useState(light ? 66 : 100);
  const [x, setX] = useState(50),
    [y, setY] = useState(layers ? 78 : 50);
  const [color, setColor] = useState(light ? "#ffd9a4" : "#ffffff");
  const [size, setSize] = useState("2×");
  const [res, setRes] = useState("720p");
  const [visible, setVisible] = useState(true);
  const [before, setBefore] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [view, setView] = useState("Preview");
  const [info, setInfo] = useState("");
  const input = useRef<HTMLInputElement>(null),
    image = useRef<HTMLImageElement | null>(null),
    fail = useRef(() => {}),
    clip = useRef<HTMLVideoElement>(null),
    canvas = useRef<HTMLCanvasElement>(null);
  const acceptsVideo = !!(video || up) && !effect;
  const url = source?.url ?? art(chosen);
  const [ver, setVer] = useState(0);
  const reload = () => setVer((v) => v + 1);
  useEffect(
    () => () => {
      if (source) URL.revokeObjectURL(source.url);
    },
    [source],
  );
  useEffect(
    () => setSaved(false),
    [chosen, ratio, tone, text, person, color, x, y, mix, res, size, source, visible],
  );
  function select(file?: File) {
    if (!file) return;
    const movie = file.type.startsWith("video/");
    if (
      !(/image\/(png|jpeg|webp|avif)/.test(file.type) || (acceptsVideo && movie)) ||
      file.size > 150 * 1024 * 1024
    ) {
      setError("Choose a supported file smaller than 150 MB.");
      return;
    }
    // Typed from our own list, so a chosen file can never be opened as a page
    const type = mediaTypes.find((known) => known === file.type) ?? "video/mp4";
    const media = new Blob([file], { type });
    setSource({ url: URL.createObjectURL(media), video: movie, name: file.name });
    setError("");
    setView("Preview");
  }
  // Loaded outside the markup, so the address of a chosen file is never an attribute
  useEffect(() => {
    if (source?.video) {
      if (clip.current) clip.current.src = url;
      return;
    }
    const el = new Image();
    el.onload = () => {
      image.current = el;
      reload();
    };
    el.onerror = () => fail.current();
    el.src = url;
    return () => {
      el.onload = el.onerror = null;
      image.current = null;
    };
  }, [source?.video, url]);
  useEffect(() => {
    const el = source?.video ? clip.current : image.current;
    const out = canvas.current;
    if (!el || !out) return;
    const w = el instanceof HTMLVideoElement ? el.videoWidth : el.naturalWidth;
    const h = el instanceof HTMLVideoElement ? el.videoHeight : el.naturalHeight;
    if (!w || !h || (el instanceof HTMLVideoElement && el.readyState < 2)) return;
    const [a, b] = ratio.split(":").map(Number);
    const r = a && b ? a / b : w / h;
    const cw = Math.min(w, h * r),
      ch = cw / r;
    const scale = Math.min(up ? parseInt(size) : 1, (up ? 4096 : 1920) / Math.max(cw, ch));
    out.width = Math.max(1, Math.round(cw * scale));
    out.height = Math.max(1, Math.round(ch * scale));
    const ctx = out.getContext("2d");
    if (!ctx) return;
    const W = out.width,
      H = out.height;
    ctx.imageSmoothingQuality = "high";
    const fx =
      tone === "Mono"
        ? "grayscale(1) contrast(1.15)"
        : tone === "Warm"
          ? "sepia(.42) saturate(1.28)"
          : tone === "Night"
            ? "hue-rotate(25deg) contrast(1.2) brightness(.76)"
            : "none";
    ctx.filter = before ? "none" : fx;
    const ox = light || layers || before ? 0.5 : x / 100,
      oy = light || layers || before ? 0.5 : y / 100;
    ctx.drawImage(el, (w - cw) * ox, (h - ch) * oy, cw, ch, 0, 0, W, H);
    ctx.filter = "none";
    if (light && !before) {
      const cx = (W * x) / 100,
        cy = (H * y) / 100;
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.76);
      grad.addColorStop(0, color);
      grad.addColorStop(1, color + "00");
      ctx.globalAlpha = mix / 100;
      ctx.globalCompositeOperation = "screen";
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
    }
    if (layers && visible && text && !before) {
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "900 " + Math.round(W * 0.1) + "px Inter, sans-serif";
      ctx.fillStyle = color;
      ctx.globalAlpha = mix / 100;
      ctx.fillText(text, (W * x) / 100, (H * y) / 100, W * 0.94);
    }
    setInfo(W + " × " + H);
  }, [source, ver, ratio, x, y, mix, size, light, up, layers, visible, text, color, before, tone]);
  function download() {
    if (!canvas.current || !info) return;
    canvas.current.toBlob((blob) => {
      if (!blob) return;
      const a = document.createElement("a");
      a.download = title.replaceAll(" ", "-") + ".png";
      a.href = URL.createObjectURL(blob);
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    });
  }
  const brief = [person, text, item?.title ?? title, ratio, tone, effect ? res : ""]
    .filter(Boolean)
    .join(" · ");
  const clips = character
    ? [268, 320, 318, 295, 289, 5, 285]
    : [cover, ...photos.filter((id) => id !== cover).slice(video ? 10 : 1, video ? 16 : 7)];
  const handleError = () => {
    setError("Unable to preview this media. Please try a different file.");
    setSource(null);
  };  useEffect(() => {
    fail.current = handleError;
  });

  const target = video ? "Video" : "Image";
  const model = video ? "Driftline 2.6" : character ? "Bosona Echo" : "Tiny Mango 3";
  return (
    <main className="tr-page tr-work">
      <div className="tr-crumb">
        <button
          onClick={() =>
            go(item ? (effect ? "/effects" : "/apps") : video ? "/ai/video" : "/ai/image")
          }
        >
          {item ? (effect ? "Effects" : "Apps") : target}
        </button>
        <ChevronRight size={14} />
        {title}
      </div>
      <div className="tr-editor">
        <aside>
          <div className="tr-intro">
            <h1>
              {path === "/ai/video/reframe"
                ? "Make your AI video in three steps"
                : toolHeadings[path] || title}
            </h1>
            <p>{desc}</p>
          </div>
          {effect && (
            <label className="tr-field">
              Effect
              <select
                value={item.path}
                onChange={(e) => go(e.target.value.replace("/examples/", "/use/"))}
              >
                {effects.map((e) => (
                  <option key={e.path} value={e.path}>
                    {e.title}
                  </option>
                ))}
              </select>
            </label>
          )}
          <button
            className="tr-upload"
            onClick={() => input.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              select(e.dataTransfer.files[0]);
            }}
          >
            <Upload size={20} />
            <b>{source?.name || "Upload media"}</b>
            <small>JPG, PNG, WebP, AVIF{acceptsVideo ? " or video" : ""}</small>
          </button>
          <input
            hidden
            type="file"
            ref={input}
            aria-label="Upload media file"
            accept={"image/jpeg,image/png,image/webp,image/avif" + (acceptsVideo ? ",video/*" : "")}
            onChange={(e) => {
              select(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          {source && (
            <button className="tr-back" onClick={() => setSource(null)}>
              <X size={14} /> Remove media
            </button>
          )}
          {error && <small role="alert">{error}</small>}
          {character && (
            <label className="tr-field">
              Character name
              <input
                value={person}
                onChange={(e) => setPerson(e.target.value)}
                maxLength={42}
                placeholder="Name your character"
              />
            </label>
          )}
          {layers && (
            <div className="tr-layers">
              <span>
                <Layers size={16} />
                Layers
              </span>
              <button onClick={() => setVisible(!visible)} aria-pressed={visible}>
                <Eye size={15} />
                {visible ? "Hide" : "Show"} title
              </button>
            </div>
          )}
          {!up && !grading && (
            <label className="tr-field">
              {layers ? "Title" : character ? "Describe the look" : "Prompt"}
              <textarea
                value={text}
                maxLength={layers ? 42 : 1200}
                onChange={(e) => setText(e.target.value)}
                placeholder={layers ? "Add a title" : "Describe your idea…"}
              />
            </label>
          )}
          {up ? (
            <div className="tr-field">
              Upscale factor
              <Choices options={["2×", "3×", "4×"]} value={size} set={setSize} />
              <small>Local resampling · 4096 px maximum</small>
            </div>
          ) : (
            <div className="tr-field">
              Aspect ratio
              <Choices
                options={["Original", "16:9", "1:1", "9:16", "4:5"]}
                value={ratio}
                set={setRatio}
              />
            </div>
          )}
          {(light || layers) && (
            <>
              <label className="tr-color">
                {light ? "Light" : "Title"} color
                <input type="color" value={color} onChange={(e) => setColor(e.target.value)} />
              </label>
              <Slider name={light ? "Intensity" : "Opacity"} value={mix} set={setMix} />
            </>
          )}
          {(light || layers || ratio !== "Original") && (
            <>
              <Slider name="Horizontal position" value={x} set={setX} />
              <Slider name="Vertical position" value={y} set={setY} />
            </>
          )}
          {effect && (
            <div className="tr-field">
              Resolution
              <Choices options={["720p", "1080p"]} value={res} set={setRes} />
            </div>
          )}
          {!up && (
            <div className="tr-field">
              Color grade
              <Choices options={["Natural", "Warm", "Night", "Mono"]} value={tone} set={setTone} />
            </div>
          )}
          <div className="tr-bottom">
            <button
              className="hf-btn"
              onClick={() =>
                up || layers || light || grading ? download() : create(target, model, brief)
              }
            >
              {up || layers || light || grading ? <Download size={16} /> : <Sparkles size={16} />}
              {up
                ? "Upscale & download"
                : layers || light || grading
                  ? "Export PNG"
                  : character
                    ? "Create image"
                    : "Generate"}
            </button>
            <small>
              {up || layers || light || grading
                ? "PNG · Current frame only"
                : "Studio demo · Prompt and settings only"}
            </small>
          </div>
        </aside>
        <div className="tr-preview">
          <div className="tr-section">
            <Choices options={["Preview", "How it works"]} value={view} set={setView} />
            <button
              className="tr-reset"
              onClick={() => {
                setRatio("Original");
                setX(50);
                setY(layers ? 78 : 50);
                setBefore(false);
                setTone("Natural");
                setSize("2×");
                setColor(light ? "#ffd9a4" : "#ffffff");
                setMix(light ? 66 : 100);
                setVisible(true);
              }}
            >
              <RotateCcw size={15} />
              Reset
            </button>
          </div>
          <div
            className="tr-viewer"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              select(e.dataTransfer.files[0]);
            }}
          >
            {source?.video ? (
              <video
                ref={clip}
                controls
                muted
                playsInline
                onLoadedData={(e) => {
                  reload();
                  // The first frame can be painted only after this event
                  e.currentTarget.requestVideoFrameCallback?.(reload);
                }}
                onSeeked={reload}
                onTimeUpdate={reload}
                onError={handleError}
              />
            ) : null}
            <canvas
              ref={canvas}
              aria-label={title + " local preview"}
              onClick={(e) => {
                if (!light && !layers) return;
                const rect = e.currentTarget.getBoundingClientRect();
                setX(Math.round(((e.clientX - rect.left) / rect.width) * 100));
                setY(Math.round(((e.clientY - rect.top) / rect.height) * 100));
              }}
              style={{ cursor: light || layers ? "crosshair" : "default" }}
            />
            <small>
              {before ? "Before" : source ? "Local preview" : "Sample"} · {info}
            </small>
            {view === "How it works" && (
              <div className="tr-how">
                <button onClick={() => setView("Preview")} aria-label="Close instructions">
                  <X />
                </button>
                <h2>{animate ? "Edit a video in three steps" : "How it works"}</h2>
                <p>
                  <ImagePlus />
                  1. Pick a reference or upload your own file.
                </p>
                <p>
                  <SlidersHorizontal />
                  2.{" "}
                  {light || layers
                    ? "Click the preview to position the " + (light ? "light." : "title.")
                    : "Choose a frame and adjust the settings."}
                </p>
                <p>
                  <Download />
                  3. Download the frame as a PNG. Files stay in this tab.
                </p>
              </div>
            )}
          </div>
          <div className="tr-actions">
            <button
              className="hf-btn glass"
              aria-pressed={before}
              onClick={() => setBefore(!before)}
            >
              <Eye size={16} />
              {before ? "After" : "Before"}
            </button>
            <button className="hf-btn glass" onClick={download}>
              <Download size={16} />
              Download frame
            </button>
            {!source && (
              <button
                className="hf-btn glass"
                disabled={saved}
                onClick={() => {
                  onSave({
                    mode: target,
                    src: art(chosen),
                    model,
                    title: person || title,
                    prompt: brief,
                  });
                  setSaved(true);
                }}
              >
                {saved ? <Check size={16} /> : <FolderOpen size={16} />}
                {saved ? "Saved" : "Save sample"}
              </button>
            )}
          </div>
          <div className="tr-references">
            <b>Try an example</b>
            <div>
              {clips.map((id) => (
                <button
                  key={id}
                  aria-label={"Use sample " + id}
                  aria-pressed={!source && id === chosen}
                  onClick={() => {
                    setSource(null);
                    setChosen(id);
                    setView("Preview");
                    setError("");
                  }}
                >
                  <img alt="" src={art(id)} />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
export default function ToolRoutes(props: Props) {
  const { path } = props;
  if (path === "/moodboard") return <Moodboard {...props} />;
  if (
    path === "/apps" ||
    path === "/effects" ||
    categories.some(([slug]) => path === "/apps/" + slug)
  )
    return <Gallery {...props} key={path} />;
  const item =
    apps.find((a) => a.path === path) ||
    effects.find((e) => e.path === path || effectUse(e) === path) ||
    (path === "/effects/use" ? effects[0] : undefined);
  if (item && path.startsWith("/effects/examples/"))
    return <Examples item={item} {...props} key={path} />;
  return <Editor {...props} item={item} key={path} />;
}
