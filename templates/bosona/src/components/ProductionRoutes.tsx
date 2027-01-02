"use client";
import { LocalImage } from "./LocalImage";
import { base } from "@/lib/base";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Search,
  Plus,
  Heart,
  Layers,
  House,
  Users,
  Folder,
  Clapperboard,
  ChevronDown,
  ArrowUpRight,
  ArrowRight,
  ArrowLeft,
  Upload,
  Video,
  Image as Photo,
  Check,
  Sparkles,
  Play,
  Pause,
  Scissors,
  X,
  PanelLeft,
  Camera,
  FileText,
  RotateCcw,
  Monitor,
  Smartphone,
} from "lucide-react";
import type { Create, Open } from "../lib/content";
import { posters } from "../lib/content";
import { art } from "../lib/art";
import type { StudioAsset } from "../lib/studio";
import { cinemaFrames, dramaFrames, galleries, studios, type Preset } from "../lib/production";
import "./production-routes.css";

type Props = {
  path: string;
  go: (url: string) => void;
  create: Create;
  open: Open;
  prompt: string;
  assets: StudioAsset[];
  onSave: (asset: StudioAsset) => void;
};
type Project = {
  title: string;
  id: number;
  brief: string;
  settings?: Record<string, string>;
  mode?: string;
};
function useCollection<T>(key: string, fallback: T) {
  const [items, setItems] = useState(fallback);
  useEffect(() => {
    try {
      const saved = localStorage.getItem("hf-production-v1" + key);
      if (saved && Array.isArray(JSON.parse(saved))) setItems(JSON.parse(saved));
    } catch {}
  }, [key]);
  const replace = (next: T) => {
    setItems(next);
    try {
      localStorage.setItem("hf-production-v1" + key, JSON.stringify(next));
    } catch {}
  };
  return [items, replace] as const;
}
function SearchBox({
  value,
  change,
  label,
}: {
  value: string;
  change: (value: string) => void;
  label: string;
}) {
  return (
    <label className="pr-search">
      <Search size={16} />
      <input
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(e) => change(e.target.value)}
      />
      {value && (
        <button aria-label="Clear" onClick={() => change("")}>
          <X size={16} />
        </button>
      )}
    </label>
  );
}
function Tabs({
  values,
  selected,
  change,
}: {
  values: string[];
  selected: string;
  change: (value: string) => void;
}) {
  return (
    <div className="pr-tabs">
      {values.map((v) => (
        <button key={v} aria-pressed={v === selected} onClick={() => change(v)}>
          {v}
        </button>
      ))}
    </div>
  );
}
function Choices({
  options,
  settings,
  update,
}: {
  options: Record<string, string[]>;
  settings: Record<string, string>;
  update: (settings: Record<string, string>) => void;
}) {
  return (
    <div className="pr-choices">
      {Object.entries(options).map(([key, list]) => (
        <label key={key}>
          <span>{key}</span>
          <strong>{settings[key] || list[0]}</strong>
          <ChevronDown size={13} />
          <select
            value={settings[key] || list[0]}
            aria-label={key}
            onChange={(e) => update({ ...settings, [key]: e.target.value })}
          >
            {list.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
      ))}
    </div>
  );
}
function compose(brief: string, values: Record<string, string>, options: Record<string, string[]>) {
  return [brief, ...Object.keys(options).map((k) => k + " " + (values[k] || options[k][0]))]
    .filter(Boolean)
    .join(" · ");
}
function Dialog({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="pr-dialog"
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div>
        <div className="pr-line">
          <h2>{title}</h2>
          <button aria-label="Close" className="pr-button" onClick={close}>
            <X size={16} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
function Script({ onText }: { onText: (s: string) => void }) {
  const [file, setFile] = useState("");
  return (
    <label className="pr-script">
      <Upload size={23} />
      <strong>{file || "Upload your script"}</strong>
      <small>TXT or MD · up to 1 MB · local preview</small>
      <input
        type="file"
        accept=".txt,.md"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          if (f.size > 1024 * 1024 || !/[.](md|txt)$/i.test(f.name)) {
            setFile("Choose a text or Markdown file under 1 MB");
            return;
          }
          try {
            onText((await f.text()).slice(0, 4000));
            setFile(f.name);
          } catch {
            setFile("Could not read this file");
          }
        }}
      />
    </label>
  );
}
function ImageRef({ change }: { change?: (url: string) => void }) {
  const [img, setImg] = useState(""),
    [error, setError] = useState("");
  useEffect(
    () => () => {
      if (img) URL.revokeObjectURL(img);
    },
    [img],
  );
  return (
    <div className="pr-reference">
      {img ? (
        <button
          className="pr-button"
          aria-label="Remove reference"
          onClick={() => {
            setImg("");
            change?.("");
          }}
        >
          <LocalImage alt="Reference" src={img} />
          <X size={14} />
        </button>
      ) : (
        <label className="pr-button">
          <Plus size={16} />
          Add reference
          <input
            aria-label="Add reference"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              if (file.size > 20 * 1024 * 1024 || !/^image\/(jpeg|png|webp)$/.test(file.type)) {
                setError("Choose a PNG, JPG or WebP under 20 MB");
                return;
              }
              const url = URL.createObjectURL(file);
              setImg(url);
              change?.(url);
              setError("");
            }}
          />
        </label>
      )}
      {error && <small>{error}</small>}
    </div>
  );
}

function Cinema({ path, go, assets, create, onSave, prompt }: Props) {
  const [projects, store] = useCollection<Project[]>(path, []);
  const [stars, saveStars] = useCollection<number[]>("/stars", []);
  const [query, search] = useState(""),
    [section, select] = useState("Home"),
    [draft, setDraft] = useState<Project | null>(null),
    [collapsed, toggle] = useState(false);
  const [frame, pick] = useState(0),
    [settings, set] = useState<Record<string, string>>({}),
    [saved, save] = useState(false);
  const options = {
    Lens: ["35mm", "24mm", "50mm", "85mm"],
    Camera: ["Dolly in", "Orbit", "Handheld", "Locked"],
    Frame: ["2.39:1", "16:9", "4:3"],
  };
  function edit(p: Project) {
    setDraft(p);
    set(p.settings || {});
    save(false);
  }
  function make(id = cinemaFrames[frame][0], brief = prompt) {
    edit({ id, brief, title: "" });
  }
  function persist(p: Project) {
    const next = { ...p, settings, title: p.title.trim() || "Untitled " + (projects.length + 1) };
    store([next, ...projects.filter((x) => x.title !== next.title)].slice(0, 36));
    setDraft(next);
    save(true);
  }
  const hero = cinemaFrames[frame];
  const gallery =
    section === "My favorites" ? cinemaFrames.filter(([id]) => stars.includes(id)) : cinemaFrames;
  return (
    <main className={"pr-cinema " + (collapsed ? "pr-collapsed" : "")}>
      <aside>
        <div className="pr-line">
          <button className="pr-brand" onClick={() => go("/")}>
            <img src={base + "/icon.svg"} alt="" />
            Cinema Studio
          </button>
          <button
            className="pr-button"
            aria-label="Toggle sidebar"
            onClick={() => toggle(!collapsed)}
          >
            <PanelLeft size={16} />
          </button>
        </div>
        <div className="pr-sidebar">
          <button onClick={() => go("/")}>
            <ArrowLeft />
            Bosona AI
          </button>
          {[House, Clapperboard, Layers, Heart, Users].map((Icon, i) => {
            const name = ["Home", "My generations", "My elements", "My favorites", "Community"][i];
            return (
              <button
                key={name}
                aria-pressed={name === section}
                onClick={() => (i === 4 ? go("/community") : select(name))}
              >
                <Icon />
                {name}
              </button>
            );
          })}
          <h3>Projects</h3>
          <SearchBox value={query} change={search} label="Find project…" />
          <button className="pr-button bright" onClick={() => make()}>
            <Plus />
            New project
          </button>
          {projects
            .filter((p) => p.title.toLowerCase().includes(query.toLowerCase()))
            .map((p) => (
              <button key={p.title} onClick={() => edit(p)}>
                <Folder />
                {p.title}
              </button>
            ))}
          {query && !projects.some((p) => p.title.toLowerCase().includes(query.toLowerCase())) && (
            <p>No matching projects</p>
          )}
        </div>
      </aside>
      <div className="pr-canvas">
        <div className="pr-line">
          <div className="pr-row">
            {collapsed && (
              <button
                className="pr-button pr-show-sidebar"
                onClick={() => toggle(false)}
                aria-label="Show sidebar"
              >
                <PanelLeft size={18} />
              </button>
            )}
            <button onClick={() => go("/")} className="pr-button">
              <ArrowLeft size={14} />
              Explore
            </button>
          </div>
          <button className="pr-button" onClick={() => go("/library")}>
            <Folder size={15} />
            Library
          </button>
        </div>
        {section === "Home" && (
          <div className="pr-cinehero">
            <img key={hero[0]} src={art(hero[0])} alt="" />
            <div>
              <strong>
                <Clapperboard size={17} /> Cinema Studio 4.0
              </strong>
              <h1>
                Bring your
                <br />
                stories to life
              </h1>
              <button className="pr-button bright" onClick={() => make()}>
                <Plus size={18} />
                New project
              </button>
            </div>
            <div className="pr-film-nav">
              {cinemaFrames.slice(0, 4).map(([id, t], i) => (
                <button key={id} aria-label={t} aria-pressed={frame === i} onClick={() => pick(i)}>
                  <img src={art(id)} alt="" />
                </button>
              ))}
            </div>
          </div>
        )}
        <h2>{section === "Home" ? "Explore" : section}</h2>
        <div className="pr-grid">
          {section === "My generations"
            ? assets.map((a, i) => (
                <button
                  className="pr-tile"
                  key={i}
                  onClick={() => create(a.mode === "Video" ? "Video" : "Image", a.model, a.prompt)}
                >
                  <img src={a.src} alt="" />
                  <b>{a.title}</b>
                </button>
              ))
            : gallery.map(([id, title, cat]) => (
                <div className="pr-tile" key={id}>
                  <button onClick={() => make(id, title + " · " + cat)}>
                    <img src={art(id)} alt="" />
                    <b>{title}</b>
                    <small>{cat}</small>
                  </button>
                  <button
                    aria-label={"Favorite " + title}
                    className="pr-heart"
                    aria-pressed={stars.includes(id)}
                    onClick={() =>
                      saveStars(stars.includes(id) ? stars.filter((n) => n !== id) : [id, ...stars])
                    }
                  >
                    <Heart size={17} fill={stars.includes(id) ? "currentColor" : "none"} />
                  </button>
                </div>
              ))}
        </div>
        {!(section === "My generations" ? assets.length : gallery.length) && (
          <div className="pr-empty">
            <Folder size={30} />
            <p>
              {section === "My favorites"
                ? "Select a heart to keep a frame here."
                : "Save a preview from the studio to add it here."}
            </p>
            <button className="pr-button" onClick={() => select("Home")}>
              Explore frames
            </button>
          </div>
        )}
      </div>
      {draft && (
        <Dialog title="Cinema project" close={() => setDraft(null)}>
          <img className="pr-cover" alt="Selected frame" src={art(draft.id)} />
          <input
            placeholder="Project name"
            aria-label="Project name"
            value={draft.title}
            maxLength={70}
            onChange={(e) => {
              setDraft({ ...draft, title: e.target.value });
              save(false);
            }}
          />
          <textarea
            aria-label="Shot description"
            placeholder="Describe the first shot…"
            value={draft.brief}
            maxLength={4000}
            onChange={(e) => {
              setDraft({ ...draft, brief: e.target.value });
              save(false);
            }}
          />
          <Choices
            options={options}
            settings={settings}
            update={(v) => {
              set(v);
              save(false);
            }}
          />
          <div className="pr-line">
            <button
              className="pr-button"
              onClick={() => {
                persist(draft);
                onSave({
                  title: draft.title || "Cinema project",
                  prompt: compose(draft.brief, settings, options),
                  src: art(draft.id),
                  model: "Cinema Studio",
                  mode: "Studios",
                });
              }}
            >
              {saved ? <Check size={16} /> : <Folder size={16} />}
              {saved ? "Saved" : "Save project"}
            </button>
            <button
              className="pr-button bright"
              onClick={() => {
                persist(draft);
                create(
                  "Video",
                  "Driftline 2.6",
                  compose(draft.brief || draft.title, settings, options),
                );
              }}
            >
              Direct shot
              <ArrowRight size={16} />
            </button>
          </div>
        </Dialog>
      )}
    </main>
  );
}

function Stories({ path, go, prompt, create, open }: Props) {
  const anime = path === "/anime-studio";
  const [mode, setMode] = useState(anime ? "Image" : "Video"),
    [brief, write] = useState(prompt),
    [settings, set] = useState<Record<string, string>>({});
  const tabs = anime ? ["Explore", "My anime"] : ["Open projects", "My projects"];
  const [tab, choose] = useState(tabs[0]),
    [query, search] = useState(""),
    [editing, edit] = useState(anime || !!prompt);
  const [projects, store] = useCollection<Project[]>(path, []);
  const options: Record<string, string[]> = anime
    ? {
        Style: ["Auto", "Cel shading", "Manga", "Watercolor"],
        Tempo: ["Auto", "Slow", "Fast"],
        Language: ["Auto", "Japanese", "Thai", "English"],
      }
    : {
        Format: ["16:9", "9:16"],
        Episodes: ["1", "3", "6"],
        Genre: ["Drama", "Mystery", "Romance"],
      };
  const entries: Project[] =
    tab === tabs[1]
      ? projects
      : anime
        ? posters.map((title, i) => ({ title, id: 90 + i, brief: title }))
        : dramaFrames.map(([id, title, genre]) => ({ id, title, brief: genre + " · " + title }));
  function send() {
    if (!brief.trim()) {
      start();
      return;
    }
    const title = Array.from(brief.trim()).slice(0, 52).join("");
    const next = { title, id: anime ? 83 : 268, brief, mode, settings };
    store([next, ...projects.filter((x) => x.title !== title)].slice(0, 36));
    create(
      mode === "Image" ? "Image" : "Video",
      mode === "Image" ? "Tiny Mango 3" : "Driftline 2.6",
      compose(brief, settings, options),
    );
  }
  function start(text = "") {
    edit(true);
    write(text);
    requestAnimationFrame(
      () => document.querySelector<HTMLTextAreaElement>(".pr-story textarea")?.focus(),
    );
  }
  return (
    <main className={"pr-wrap pr-story " + (anime ? "pr-anime" : "pr-drama")}>
      <section className="pr-stage">
        <img className="pr-back" src={art(anime ? 210 : 285)} alt="" />
        <h1>{studios[path]}</h1>
        <p>
          {anime
            ? "Create your cast, then tell their story one shot at a time."
            : "From a single script to a cast, scenes and episodes."}
        </p>
        {!anime && !editing ? (
          <>
            <Script onText={start} />
            <button className="pr-button white" onClick={() => start()}>
              Start without script
              <ArrowRight size={16} />
            </button>
          </>
        ) : (
          <div className="pr-composer">
            {anime ? (
              <Tabs values={["Image", "Video"]} selected={mode} change={setMode} />
            ) : (
              <div className="pr-row">
                <FileText size={16} /> Script
              </div>
            )}
            <textarea
              placeholder={
                anime
                  ? "Describe your character or the opening scene…"
                  : "Paste a script or write the first scene…"
              }
              aria-label="Story prompt"
              value={brief}
              onChange={(e) => write(e.target.value)}
              maxLength={4000}
            />
            <div className="pr-line">
              <Choices options={options} settings={settings} update={set} />
              <button className="pr-button bright" disabled={!brief.trim()} onClick={send}>
                <Sparkles size={16} />
                Generate
              </button>
            </div>
          </div>
        )}
        <div className="pr-row">
          <button onClick={() => go("/mcp")}>
            Try in Sage <ArrowUpRight size={14} />
          </button>
          <button onClick={() => go("/mcp?tab=parley")}>
            Try in Parley <ArrowUpRight size={14} />
          </button>
        </div>
      </section>
      <div className="pr-line">
        <Tabs values={tabs} selected={tab} change={choose} />
        <SearchBox value={query} change={search} label="Search series" />
      </div>
      <div className={"pr-grid " + (anime ? "portrait" : "")}>
        <button className="pr-new" onClick={() => start()}>
          <Plus size={26} />
          Create project
        </button>
        {entries
          .filter((x) => x.title.toLowerCase().includes(query.trim().toLowerCase()))
          .map((x) => (
            <button
              className="pr-tile"
              key={x.title}
              onClick={() => {
                if (tab !== tabs[1]) return open(x.id, x.title);
                set(x.settings || {});
                if (x.mode) setMode(x.mode);
                start(x.brief);
              }}
            >
              <img loading="lazy" alt="" src={art(x.id)} />
              <b>{x.title}</b>
            </button>
          ))}
      </div>
    </main>
  );
}

function Gallery({ path, go, create, prompt, assets, onSave }: Props) {
  const cfg = galleries[path];
  const cards = path === "/musical-cards",
    marketing = path === "/marketing-studio",
    ads = path === "/ads-studio",
    factory = path === "/content-factory",
    faceless = path === "/faceless-studio";
  const [filter, pick] = useState("All"),
    [query, search] = useState(""),
    [brief, write] = useState(prompt);
  const [stars, saveStars] = useCollection<number[]>(path + "/stars", []);
  const [settings, set] = useState<Record<string, string>>({}),
    [selected, select] = useState<Preset | null>(null),
    [saved, save] = useState(false);
  const [recipient, setRecipient] = useState(""),
    [source, change] = useState("Explore");
  const [bySage, switchMcp] = useState(factory);
  const [reference, setReference] = useState<Preset | null>(null);
  const ready = faceless || factory;
  const shown = cfg.examples.filter(
    ([id, title, cat]) =>
      (filter === "All" || cat === filter) &&
      (source !== "Favourites" || stars.includes(id)) &&
      title.toLowerCase().includes(query.trim().toLowerCase()),
  );
  function start(preset?: Preset) {
    const template = preset || reference || shown[0] || cfg.examples[0];
    select(template);
    save(false);
    write(preset ? template[1] : brief);
  }
  function useTemplate(t: Preset) {
    if (ready) {
      setReference(t);
      write(t[1]);
      pick(faceless ? t[2] : "All");
      switchMcp(false);
      document.querySelector<HTMLTextAreaElement>(".pr-gallery textarea")?.focus();
      return;
    }
    start(t);
  }
  function description() {
    return compose(
      [studios[path], selected?.[2] || filter, recipient, brief].filter(Boolean).join(" · "),
      settings,
      cfg.options,
    );
  }
  const mode = ads && settings.Format && settings.Format !== "Static ad" ? "Video" : cfg.mode;
  function direct() {
    create(mode, mode === "Image" ? "Tiny Mango 3" : "Lyra 2", description());
  }
  const title = faceless
    ? "Create your Faceless channel"
    : factory
      ? "Generate viral faceless short videos inside Sage with Bosona MCP"
      : ads
        ? "Every ad format, ready to launch"
        : studios[path];
  const banner = [cfg.examples[1][0], cfg.examples[0][0], cfg.examples[3][0]];
  return (
    <main className={"pr-wrap pr-gallery pr-" + path.slice(1)}>
      {ads && (
        <Tabs
          values={[
            "Home",
            "Social Ads",
            "Ad multiplier",
            "Skills",
            "All media",
            "Brands",
            "Products",
            "Avatars",
            "My generations",
          ]}
          selected={source === "Explore" ? "Home" : source}
          change={(name) => {
            if (name === "Skills") return go("/control-room/skills");
            if (name === "All media") return go("/library");
            if (name === "Social Ads" || name === "Ad multiplier") {
              set({
                ...settings,
                Placement: name === "Social Ads" ? "Feed" : "Reels",
                Format: name === "Social Ads" ? "Static ad" : "Video",
              });
              return start();
            }
            change(name);
            search("");
            pick(
              name === "Brands"
                ? "Brand and Fashion"
                : name === "Products"
                  ? "Product Showcase"
                  : name === "Avatars"
                    ? "UGC"
                    : "All",
            );
          }}
        />
      )}
      {factory && <Tabs values={["Explore", "My generations"]} selected={source} change={change} />}
      <section className="pr-stage">
        {ready && <img className="pr-back" alt="" src={art(faceless ? 264 : 210)} />}
        {!ready && (
          <div className="pr-gallery-art">
            {banner.map((id) => (
              <img key={id} alt="" src={art(id)} />
            ))}
          </div>
        )}
        <div className="pr-title">
          {(ads || ready) && <strong>{studios[path]}</strong>}
          <h1>{path === "/shorts-studio" ? "Bosona Shorts Studio" : title}</h1>
          <p>{cfg.subtitle}</p>
          {ready ? (
            <div className="pr-composer">
              {factory ? (
                <Tabs
                  values={["Generate in Sage", "Generate here"]}
                  selected={bySage ? "Generate in Sage" : "Generate here"}
                  change={(s) => switchMcp(s === "Generate in Sage")}
                />
              ) : (
                <Tabs
                  values={["Education", "History", "Kids", "Storytelling"]}
                  selected={filter}
                  change={(v) => {
                    pick(v);
                    setReference(null);
                  }}
                />
              )}
              <textarea
                value={brief}
                maxLength={4000}
                onChange={(e) => write(e.target.value)}
                aria-label="Topic"
                placeholder="Make a video about…"
              />
              <div className="pr-line">
                <ImageRef />
                {faceless ? (
                  <Script onText={write} />
                ) : (
                  <Choices options={cfg.options} settings={settings} update={set} />
                )}
                <button
                  className="pr-button bright"
                  onClick={() => (bySage ? go("/mcp") : start())}
                >
                  {bySage ? "Generate in Sage" : cfg.action}
                  <ArrowRight size={15} />
                </button>
              </div>
            </div>
          ) : (
            <div className="pr-row">
              <button className="pr-button bright" onClick={() => start()}>
                {cfg.action}
                <ArrowRight size={16} />
              </button>
              <button className="pr-button glass" onClick={() => go("/mcp")}>
                Bosona MCP
                <ArrowUpRight size={15} />
              </button>
            </div>
          )}
        </div>
      </section>
      {marketing && (
        <Tabs
          values={["Explore", "Favourites", "My generations"]}
          selected={source}
          change={change}
        />
      )}
      {source === "My generations" ? (
        <div className="pr-grid">
          {assets.map((a, i) => (
            <button
              className="pr-tile"
              onClick={() => create(a.mode === "Image" ? "Image" : "Video", a.model, a.prompt)}
              key={i}
            >
              <img alt="" src={a.src} />
              <b>{a.title}</b>
            </button>
          ))}
          {!assets.length && <p>Save a preview to see it here.</p>}
        </div>
      ) : (
        <>
          <div className="pr-line">
            <h2>
              {factory
                ? "Trending styles"
                : faceless
                  ? "Made by Bosona"
                  : ads
                    ? "Trending right now"
                    : "Explore templates"}
            </h2>
            <SearchBox value={query} change={search} label="Search templates" />
          </div>
          <Tabs
            values={["All", ...new Set(cfg.examples.map((e) => e[2]))]}
            selected={filter}
            change={pick}
          />
          <div className={"pr-grid " + (marketing || ads ? "" : "portrait")}>
            {shown.map(([id, label, cat]) => (
              <div key={id} className="pr-tile">
                <button onClick={() => useTemplate([id, label, cat])}>
                  <img src={art(id)} alt="" />
                  <b>{label}</b>
                  <small>{cat}</small>
                  <span className="pr-reuse">
                    {cards ? "Use this template" : ready ? "Use as reference" : "Recreate"}
                    <ArrowUpRight size={16} />
                  </span>
                </button>
                {marketing && (
                  <button
                    className="pr-heart"
                    aria-pressed={stars.includes(id)}
                    aria-label={"Favourite " + label}
                    onClick={() =>
                      saveStars(stars.includes(id) ? stars.filter((n) => n !== id) : [id, ...stars])
                    }
                  >
                    <Heart size={17} fill={stars.includes(id) ? "currentColor" : "none"} />
                  </button>
                )}
              </div>
            ))}
          </div>
          {!shown.length && (
            <div className="pr-empty">
              <Search size={24} />
              <p>No templates in this selection.</p>
              <button
                className="pr-button"
                onClick={() => {
                  pick("All");
                  search("");
                  change("Explore");
                }}
              >
                View all
              </button>
            </div>
          )}
        </>
      )}
      {selected && (
        <Dialog title={studios[path]} close={() => select(null)}>
          <div className="pr-card-view">
            <img src={art(selected[0])} alt={selected[1]} />
            {cards && (
              <strong>
                {recipient && recipient + ", "}
                {brief}
              </strong>
            )}
          </div>
          {cards ? (
            <input
              value={recipient}
              onChange={(e) => {
                setRecipient(e.target.value);
                save(false);
              }}
              maxLength={48}
              aria-label="Recipient"
              placeholder="Who is this for?"
            />
          ) : (
            <ImageRef />
          )}
          <textarea
            aria-label="Creative brief"
            placeholder={cards ? "Write a greeting…" : "Describe your project…"}
            value={brief}
            onChange={(e) => {
              write(e.target.value);
              save(false);
            }}
            maxLength={cards ? 110 : 1500}
          />
          <Choices
            options={cfg.options}
            settings={settings}
            update={(v) => {
              set(v);
              save(false);
            }}
          />
          <div className="pr-line">
            <button
              className="pr-button"
              onClick={() => {
                onSave({
                  title: brief.slice(0, 52) || selected[1],
                  src: art(selected[0]),
                  prompt: description(),
                  model: studios[path],
                  mode: "Studios",
                });
                save(true);
              }}
            >
              {saved ? "Saved" : "Save preview"}
            </button>
            <button className="pr-button bright" onClick={direct}>
              Open in {mode}
              <ArrowUpRight size={16} />
            </button>
          </div>
          <small>
            {cards
              ? "Visual greeting preview only. No audio is generated."
              : "Preview uses bundled artwork. References stay in this tab."}
          </small>
        </Dialog>
      )}
    </main>
  );
}

function Editor({ path, create, onSave, prompt }: Props) {
  const cutting = path === "/editing-room",
    property = path === "/property-studio";
  const frames = property
    ? [237, 239, 285, 320]
    : cutting
      ? [318, 80, 191, 83, 237, 7]
      : [210, 83, 111, 191, 158, 228];
  const [index, pick] = useState(0),
    [playing, play] = useState(false),
    [portrait, vertical] = useState(!cutting && !property),
    [selected, set] = useState<Record<string, string>>({}),
    [ref, upload] = useState(""),
    [saved, save] = useState(false);
  const [timeline, replace] = useState(frames.slice(0, 4)),
    [caption, write] = useState(prompt);
  const options: Record<string, string[]> = property
    ? {
        Room: ["Exterior", "Living room", "Kitchen", "Bedroom"],
        Style: ["Modern", "Minimal", "Industrial"],
        Light: ["First Light", "Sunset", "Night"],
      }
    : cutting
      ? { Transition: ["Cut", "Dissolve", "Fade"], Duration: ["2 sec", "3 sec", "5 sec"] }
      : { Action: ["Explore", "Try now", "See more"], Theme: ["Dark", "Light"] };
  const action = selected.Action || "Explore";
  const current = timeline[index];
  useEffect(() => {
    if (!playing) return;
    const t = window.setInterval(
      () => pick((i) => (i + 1) % timeline.length),
      parseInt(selected.Duration || "2") * 1000,
    );
    return () => clearInterval(t);
  }, [playing, timeline.length, selected.Duration]);
  useEffect(() => save(false), [index, caption, selected, portrait, timeline]);
  const brief = compose(
    [studios[path], caption, portrait ? "9:16" : "16:9", "Frames " + timeline.join(", ")]
      .filter(Boolean)
      .join(" · "),
    selected,
    options,
  );
  return (
    <main className="pr-wrap pr-editor">
      <div className="pr-line">
        <h1>{studios[path]}</h1>
        <div className="pr-row">
          <button
            className="pr-button"
            onClick={() => {
              pick(0);
              replace(frames.slice(0, 4));
              play(false);
              set({});
              write("");
            }}
          >
            <RotateCcw size={15} />
            Reset
          </button>
          <button
            className="pr-button bright"
            onClick={() =>
              create(
                property ? "Image" : "Video",
                property ? "Tiny Mango 3" : "Driftline 2.6",
                brief,
              )
            }
          >
            Open in {property ? "Image" : "Video"}
            <ArrowUpRight size={15} />
          </button>
        </div>
      </div>
      <div className="pr-edit-grid">
        <section className="pr-view">
          <div className="pr-line">
            <div className="pr-row">
              <button
                className="pr-button"
                aria-pressed={!portrait}
                onClick={() => vertical(false)}
              >
                <Monitor size={16} />
                16:9
              </button>
              <button className="pr-button" aria-pressed={portrait} onClick={() => vertical(true)}>
                <Smartphone size={16} />
                9:16
              </button>
            </div>
            <small>
              Preview · {index + 1} / {timeline.length}
            </small>
          </div>
          <div className="pr-screen">
            <div
              className={portrait ? undefined : "landscape"}
              style={{ aspectRatio: portrait ? "9 / 16" : "16 / 9" }}
            >
              {ref ? (
<LocalImage src={ref} alt="Frame preview" style={{
                  filter:
                    selected.Light === "Night"
                      ? "brightness(.6) saturate(.7)"
                      : selected.Light === "Sunset"
                        ? "sepia(.4)"
                        : undefined,
                }} />
) : (
<img
                src={art(current)}
                alt="Frame preview"
                style={{
                  filter:
                    selected.Light === "Night"
                      ? "brightness(.6) saturate(.7)"
                      : selected.Light === "Sunset"
                        ? "sepia(.4)"
                        : undefined,
                }}
              />
)}
              <div>
                <strong>{caption}</strong>
                {!property && !cutting && (
                  <button
                    className={"pr-button " + (selected.Theme === "Light" ? "white" : "bright")}
                    onClick={() => pick((i) => (i + 1) % timeline.length)}
                  >
                    {action}
                    <ArrowRight size={15} />
                  </button>
                )}
              </div>
            </div>
          </div>
          <div className="pr-row">
            <button className="pr-button" onClick={() => play(!playing)}>
              {playing ? <Pause size={15} /> : <Play size={15} />}
              {playing ? "Pause" : "Play sequence"}
            </button>
            {timeline.map((id, i) => (
              <button
                key={i}
                className="pr-cell"
                aria-label={"Frame " + (i + 1)}
                aria-pressed={i === index}
                onClick={() => {
                  play(false);
                  pick(i);
                }}
              >
                <img src={art(id)} alt="" />
              </button>
            ))}
          </div>
        </section>
        <aside>
          <h2>{property ? "Stage a room" : cutting ? "Shot settings" : "Interactive scene"}</h2>
          <label>
            {property ? "Listing title" : cutting ? "Caption" : "Headline"}
            <textarea
              value={caption}
              maxLength={100}
              onChange={(e) => write(e.target.value)}
              placeholder="Add text to your frame…"
            />
          </label>
          <Choices options={options} settings={selected} update={set} />
          <ImageRef change={upload} />
          <h3>{property ? "Choose a property" : "Replace selected frame"}</h3>
          <div className="pr-bank">
            {frames.map((id, i) => (
              <button
                key={id}
                aria-label={"Select sample " + (i + 1)}
                className="pr-cell"
                aria-pressed={current === id}
                onClick={() => {
                  play(false);
                  replace(timeline.map((f, n) => (index === n ? id : f)));
                }}
              >
                <img alt="" src={art(id)} />
              </button>
            ))}
          </div>
          <button
            disabled={!!ref}
            className="pr-button"
            onClick={() => {
              play(false);
              onSave({
                title: caption || studios[path],
                model: studios[path],
                prompt: brief,
                mode: "Studios",
                src: art(current),
              });
              save(true);
            }}
          >
            {saved ? <Check size={16} /> : cutting ? <Scissors size={16} /> : <Camera size={16} />}
            {saved ? "Saved" : "Save sample frame"}
          </button>
          <small>
            {ref
              ? "Uploaded references stay in this tab. Remove to return to the sample sequence."
              : "Local storyboard preview. The library stores the still and your brief."}
          </small>
        </aside>
      </div>
    </main>
  );
}
export default function ProductionRoutes(props: Props) {
  const { path } = props;
  return (
    <div key={path} className="pr-root">
      {path === "/generate" ? (
        <Cinema {...props} />
      ) : path === "/anime-studio" || path === "/short-drama" ? (
        <Stories {...props} />
      ) : galleries[path] ? (
        <Gallery {...props} />
      ) : (
        <Editor {...props} />
      )}
    </div>
  );
}
