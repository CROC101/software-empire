"use client";
import { link } from "@/lib/base";
import { useRef, useState, useEffect } from "react";
import {
  ArrowUpRight,
  Check,
  ChevronRight,
  Download,
  Folder,
  Heart,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { art } from "../lib/art";
import { blogs, films, menus, searchItems, type Create, type Open } from "../lib/content";
import { studioModes, type StudioAsset, type StudioMode } from "../lib/studio";
import { paths, routeLabel, routeGroup } from "../lib/routes";
import "./panel.css";

export type PanelName =
  | "start"
  | "library"
  | "pricing"
  | "search"
  | "detail"
  | "language"
  | "enterprise"
  | "menu";
export type Item = { id: number; title: string };
interface Props {
  name: PanelName;
  show: (p: PanelName | null) => void;
  item: Item;
  likes: Item[];
  assets: StudioAsset[];
  th: boolean;
  language: (th: boolean) => void;
  create: Create;
  open: Open;
  favorite: (id: number, title?: string) => void;
  removeAsset: (i: number) => void;
  follow: (group: string) => void;
  navigate: (path: string) => void;
  start: () => void;
  signedIn: boolean;
  leave: () => void;
}
const plans = [
  ["Basic", 9, "For your first images and short clips"],
  ["Pro", 29, "For filmmakers and independent creators"],
  ["Ultimate", 49, "For larger batches and custom workflows"],
] as const;
const libraryMode = (model: string) =>
  (Object.keys(studioModes) as StudioMode[]).find((key) =>
    studioModes[key].models.includes(model),
  ) ?? "Image";

export default function Panel(props: Props) {
  const {
    name,
    show,
    signedIn,
    item,
    likes,
    assets,
    language,
    th,
    start,
    leave,
    follow,
    create,
    open,
    favorite,
    removeAsset,
  } = props;
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [annual, setAnnual] = useState(true);
  const [removing, setRemoving] = useState(-1);
  useEffect(() => {
    const el = dialog.current!;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    el.showModal();
    return () => {
      el.close();
      document.body.style.overflow = overflow;
    };
  }, []);
  useEffect(() => {
    dialog.current?.scrollTo(0, 0);
    setRemoving(-1);
    setQuery("");
    if (name === "search") input.current?.focus();
  }, [name]);
  const titles = {
    start: signedIn ? "Your workspace" : "Get started",
    library: "Library",
    pricing: "Choose a plan",
    search: "Search",
    detail: item.title,
    language: "Language",
    enterprise: "Bosona Enterprise",
    menu: "Menu",
  };
  const close = () => show(null);
  function startDemo() {
    close();
    start();
  }
  function go(group: string) {
    close();
    follow(group);
  }
  const liked = likes.some((l) => l.id === item.id);
  const article = blogs.find((x) => x.id === item.id);
  const film = films.find(
    ([id, title]) => id === item.id || title.toLowerCase() === item.title.toLowerCase(),
  );
  const contest = [51, 57, 75, 270, 158, 193].includes(item.id);
  const mcp = item.id === 63 || item.id === 61;
  const poster = item.id >= 90 && item.id <= 107;
  const mode = article?.mode ?? (mcp ? "Agentic" : contest || film || poster ? "Studios" : "Image");
  const summary =
    article?.text ??
    film?.[3] ??
    (contest
      ? "Develop a short animation around a character who faces an unexpected choice. Build the opening shot, then use the same character in the final frame. This demo lets you try the brief without submitting an entry."
      : mcp
        ? "Explore a creative workflow for Sage and Bosona. Start with a single brief, then define the subject, camera angle and motion for each shot. Use the local studio to try a storyboard prompt."
        : poster
          ? "Build your own take on this film poster. Start with a bold silhouette, a single light source and a memorable setting."
          : "Use this project as a starting point. Describe a new subject, setting and camera angle to explore it in the studio.");
  const searchFor = query.trim().toLowerCase().split(/\s+/);
  const matches = searchItems.filter(({ title, mode }) =>
    searchFor.every((word) => (title + " " + (mode || "")).toLowerCase().includes(word)),
  );
  const routeHits =
    name === "search" && query.trim()
      ? paths.filter((path) =>
          searchFor.every((word) =>
            (path + " " + routeLabel(path) + " " + routeGroup(path)).toLowerCase().includes(word),
          ),
        )
      : [];
  function choose(hit: (typeof searchItems)[number]) {
    if (hit.mode && !blogs.some((b) => b.id === hit.id)) create(hit.mode, hit.model || hit.title);
    else open(hit.id, hit.title);
  }
  const libraryButton = (
    <button className="hf-btn glass" onClick={() => show("library")}>
      <Folder size={16} /> Library
    </button>
  );

  return (
    <dialog
      ref={dialog}
      aria-label={titles[name]}
      className={"hfp hfp-" + name}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
    >
      <div className="hfp-inside">
        <button className="hfp-close" onClick={close} aria-label="Close">
          <X size={19} />
        </button>
        {name === "detail" && <img className="hfp-cover" src={art(item.id)} alt="" />}
        {name === "start" && !signedIn && (
          <img className="hfp-cover hfp-hero" src={art(49)} alt="" />
        )}
        <div className="hfp-pad">
          <h2>{titles[name]}</h2>
          {name === "start" &&
            (signedIn ? (
              <>
                <p>
                  Your demo is active on this device. Open your saved work or start a new project.
                </p>
                <div className="hfp-actions">
                  <button className="hf-btn" onClick={() => create("Image")}>
                    Create image
                  </button>
                  {libraryButton}
                  <button className="hf-btn glass" onClick={() => props.navigate("/profile")}>
                    Profile
                  </button>
                </div>
                <button
                  className="hfp-exit"
                  onClick={() => {
                    close();
                    leave();
                  }}
                >
                  Leave demo
                </button>
              </>
            ) : (
              <>
                <p>
                  Explore the studio, try sample prompts and save your favorite projects in this
                  browser. No account required.
                </p>
                <button className="hf-btn hfp-full" onClick={startDemo}>
                  Continue in demo <ArrowUpRight size={17} />
                </button>
              </>
            ))}

          {name === "detail" && (
            <>
              <p>{summary}</p>
              <div className="hfp-actions">
                <button
                  className="hf-btn"
                  onClick={() =>
                    create(
                      mode,
                      mode === "Studios" ? "Anime Studio" : undefined,
                      article?.text ?? film?.[3] ?? item.title,
                    )
                  }
                >
                  Open in Studio <ArrowUpRight size={16} />
                </button>
                <button
                  className="hf-btn glass"
                  aria-pressed={liked}
                  onClick={() => favorite(item.id, item.title)}
                >
                  <Heart size={16} fill={liked ? "currentColor" : "none"} />
                  {liked ? "Saved" : "Save"}
                </button>
              </div>
            </>
          )}

          {name === "language" && (
            <>
              <p>Choose a language for the home page and navigation.</p>
              {["English", "ไทย"].map((title, i) => (
                <button
                  className="hfp-line"
                  key={title}
                  aria-pressed={th === !!i}
                  onClick={() => {
                    language(!!i);
                    close();
                  }}
                >
                  {title}
                  {th === !!i && <Check size={17} />}
                </button>
              ))}
            </>
          )}

          {name === "menu" && (
            <>
              <div className="hfp-actions">
                <button className="hf-btn glass" onClick={() => show("search")}>
                  <Search size={16} /> Search
                </button>
                {libraryButton}
              </div>
              <button className="hfp-line" onClick={() => props.navigate("/routes")}>
                All routes <ChevronRight size={16} />
              </button>
              {["Home", ...Object.keys(menus)].map((group) => (
                <button className="hfp-line" key={group} onClick={() => go(group)}>
                  {group}
                  <ChevronRight size={16} />
                </button>
              ))}
              {(["language", "pricing", "enterprise", "start"] as const).map((p) => (
                <button className="hfp-line" key={p} onClick={() => show(p)}>
                  {p === "pricing" ? "Pricing" : titles[p]}
                  <ChevronRight size={16} />
                </button>
              ))}
            </>
          )}

          {name === "pricing" && (
            <>
              <p>Sample plans in USD. Explore the demo without a payment or subscription.</p>
              <div className="hfp-toggle">
                {["Monthly", "Yearly"].map((label, i) => (
                  <button key={label} aria-pressed={annual === !!i} onClick={() => setAnnual(!!i)}>
                    {label}
                  </button>
                ))}
              </div>
              {plans.map(([label, price, desc]) => {
                const monthly = annual ? Math.round(price * 0.57) : price;
                return (
                  <div key={label} className="hfp-plan">
                    <div>
                      <strong>{label}</strong>
                      <small>{desc}</small>
                    </div>
                    <div>
                      <strong>${monthly}</strong> / mo
                      <small>{annual ? "$" + monthly * 12 + " per year" : "Billed monthly"}</small>
                    </div>
                  </div>
                );
              })}
              <button
                className="hf-btn hfp-full"
                onClick={signedIn ? () => create("Image") : startDemo}
              >
                Continue in demo
              </button>
            </>
          )}
          {name === "enterprise" && (
            <>
              <p>
                Bring your team’s references, prompts and campaign previews into one creative
                workspace.
              </p>
              <img className="hfp-enterprise-cover" src={art(47)} alt="" />
              <div className="hfp-actions">
                <button className="hf-btn" onClick={() => create("Studios", "Ads Studio")}>
                  Explore Ads Studio
                </button>
                <button className="hf-btn glass" onClick={() => show("pricing")}>
                  See plans
                </button>
              </div>
            </>
          )}

          {name === "search" && (
            <>
              <form
                className="hfp-query"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (routeHits[0]) props.navigate(routeHits[0]);
                  else if (matches[0]) choose(matches[0]);
                }}
              >
                <Search size={19} />
                <input
                  ref={input}
                  aria-label="Search tools and projects"
                  placeholder="Search tools and projects"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                {query && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => {
                      setQuery("");
                      input.current?.focus();
                    }}
                  >
                    <X size={16} />
                  </button>
                )}
              </form>
              {routeHits.slice(0, 8).map((path) => (
                <button className="hfp-line" key={path} onClick={() => props.navigate(path)}>
                  <span>
                    {routeLabel(path)} <small> · {routeGroup(path)}</small>
                  </span>
                  <ChevronRight size={16} />
                </button>
              ))}
              <button
                className="hfp-line"
                onClick={() => props.navigate("/search?q=" + encodeURIComponent(query.trim()))}
              >
                {query.trim()
                  ? "See all matching pages (" + routeHits.length + ")"
                  : "Browse all pages"}
                <ArrowUpRight size={16} />
              </button>
              {!routeHits.length && !matches.length && (
                <p>No results. Try a model or project title.</p>
              )}
              {matches.map((hit, i) => (
                <button className="hfp-row" onClick={() => choose(hit)} key={hit.id + "-" + i}>
                  <img src={art(hit.id)} loading="lazy" alt="" />
                  <span>{hit.title}</span>
                  <ChevronRight size={16} />
                </button>
              ))}
            </>
          )}

          {name === "library" && (
            <>
              {!likes.length && !assets.length && (
                <>
                  <p>Save a favorite project or keep a sample from the studio to find it here.</p>
                  <button className="hf-btn" onClick={() => create("Image")}>
                    Create image
                  </button>
                </>
              )}
              {!!assets.length && <h3>Studio assets</h3>}
              {assets.map((a, i) => (
                <div className="hfp-group" key={a.title + i}>
                  <button
                    className="hfp-row"
                    onClick={() => create(a.mode || libraryMode(a.model), a.model, a.prompt)}
                    title="Open in Studio"
                  >
                    <img src={a.src} alt="" />
                    <span>
                      {a.title}
                      <small>{a.model}</small>
                    </span>
                  </button>
                  <a className="hfp-icon" href={link(a.src)} download aria-label={"Download " + a.title}>
                    <Download size={16} />
                  </a>
                  {removing === i ? (
                    <>
                      <button
                        className="hfp-icon hfp-delete"
                        onClick={() => {
                          removeAsset(i);
                          setRemoving(-1);
                        }}
                      >
                        Remove
                      </button>
                      <button
                        className="hfp-icon"
                        aria-label="Cancel removal"
                        onClick={() => setRemoving(-1)}
                      >
                        <X size={15} />
                      </button>
                    </>
                  ) : (
                    <button
                      className="hfp-icon"
                      aria-label={"Remove " + a.title}
                      onClick={() => setRemoving(i)}
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              ))}
              {!!likes.length && <h3>Favorites</h3>}
              {likes.map((l) => (
                <div key={l.id} className="hfp-group">
                  <button className="hfp-row" onClick={() => open(l.id, l.title)}>
                    <img src={art(l.id)} alt="" />
                    <span>{l.title}</span>
                  </button>
                  <button
                    className="hfp-icon"
                    aria-label={"Unsave " + l.title}
                    onClick={() => favorite(l.id, l.title)}
                  >
                    <Heart size={17} fill="currentColor" />
                  </button>
                </div>
              ))}
            </>
          )}
        </div>
      </div>
    </dialog>
  );
}
