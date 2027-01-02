"use client";
import { base, here, link } from "@/lib/base";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  Search,
  Languages,
  Building2,
  Home as HomeIcon,
  Users,
  Folder,
  UserCircle,
  Sparkles,
  Menu,
  Tag,
  ArrowUpRight,
  X,
} from "lucide-react";
import { menus, searchItems, samples, type Create, type Open } from "@/lib/content";
import { studioModes, type StudioAsset, type StudioMode } from "@/lib/studio";
import {
  clean,
  historyURL,
  routeLabel,
  routeGroup,
  screenFor,
  sceneFor,
  itemPath,
  paths,
} from "@/lib/routes";
import { primary, shortcuts, policies } from "@/lib/directory";
import { productionPaths } from "@/lib/production";
import { toolPaths } from "@/lib/tools";
import { socialPaths } from "@/lib/social";
import { learnPaths } from "@/lib/learn";
import dynamic from "next/dynamic";
import { changelog, landingPages } from "@/lib/public-pages";
import { art } from "@/lib/art";
import type { PanelName, Item } from "./Panel";

// Keep the selected view in exported HTML. Other workspaces load only when visited.
const Home = dynamic(() => import("./Home"));
const Studio = dynamic(() => import("./Studio"));
const ProductionRoutes = dynamic(() => import("./ProductionRoutes"));
const CommunityRoutes = dynamic(() => import("./CommunityRoutes"));
const ToolRoutes = dynamic(() => import("./ToolRoutes"));
const LearnRoutes = dynamic(() => import("./LearnRoutes"));
const ProductRoutes = dynamic(() => import("./ProductRoutes"));
const Panel = dynamic(() => import("./Panel"));
const LandingRoutes = dynamic(() => import("./LandingRoutes"));
const ReleaseRoutes = dynamic(() => import("./ReleaseRoutes"));
type Prefs = { likes: Item[]; assets: StudioAsset[]; th: boolean; tasks: number[] | null };
const defaults: Prefs = { likes: [], assets: [], th: false, tasks: null };
const key = "hf-template-workspace-v1";
const thai: Record<string, string> = {
  Home: "หน้าแรก",
  Image: "ภาพ",
  Video: "วิดีโอ",
  Audio: "เสียง",
  Studios: "สตูดิโอ",
  Community: "ชุมชน",
  Contests: "ประกวด",
  Learn: "เรียนรู้",
  More: "เพิ่มเติม",
  Pricing: "ราคา",
  Library: "คลัง",
  Profile: "โปรไฟล์",
  Enterprise: "องค์กร",
};
const nav = ["Home", ...Object.keys(menus)];
function followLink(
  e: React.MouseEvent<HTMLAnchorElement>,
  url: string,
  go: (url: string) => void,
) {
  if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || e.button !== 0) return;
  e.preventDefault();
  go(url);
}
export default function Workspace({ initialPath }: { initialPath: string }) {
  const [url, setUrl] = useState(initialPath),
    [brief, setBrief] = useState("");
  const path = clean(url);
  const scene = sceneFor(url);
  const current = routeGroup(path);
  const standalone = path === "/generate";
  const isAgent = path.startsWith("/control-room");
  const [prefs, setPrefs] = useState(defaults),
    [ready, setReady] = useState(false);
  const [panel, setPanel] = useState<PanelName | null>(null);
  const [item, setItem] = useState<Item>({ id: 0, title: "" }),
    [menu, setMenu] = useState("");
  const [notice, setNotice] = useState(""),
    [showOffer, setShowOffer] = useState(true);

  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { th, likes, tasks, assets } = prefs;
  const t = (w: string) => (th && thai[w]) || w;
  const startText = th ? "เริ่มต้นใช้งาน" : "Get started";
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key) || "null");
      if (saved && Array.isArray(saved.assets) && Array.isArray(saved.likes))
        setPrefs({ ...defaults, ...saved });
    } catch {}
    setReady(true);
    const sync = () => {
      const legacy = new URLSearchParams(location.hash.slice(1));
      const mode = legacy.get("studio") as StudioMode;
      const target = Object.hasOwn(studioModes, mode)
        ? screenFor(mode, legacy.get("model") || "")
        : undefined;
      if (target || !location.pathname.endsWith("/"))
        history.replaceState(
          history.state,
          "",
          historyURL(target || here() + location.search + location.hash),
        );
      setUrl(clean(here()) + location.search);
      setBrief(history.state?.brief || "");
      setPanel(null);
      setMenu("");
    };
    const keys = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenu("");
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setMenu("");
        setPanel("search");
      }
    };
    sync();
    window.addEventListener("popstate", sync);
    window.addEventListener("keydown", keys);
    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener("keydown", keys);
      if (timeout.current) clearTimeout(timeout.current);
    };
  }, []);
  useEffect(() => {
    if (!ready) return;
    document.documentElement.lang = th ? "th" : "en";
    try {
      localStorage.setItem(key, JSON.stringify(prefs));
    } catch (error) {
      // A sandboxed preview has no storage at all; only a full one is worth a message.
      if (error instanceof DOMException && error.name === "QuotaExceededError")
        setNotice("Storage is full. Changes are temporary.");
    }
  }, [prefs, ready, th]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 2600);
    return () => clearTimeout(timer);
  }, [notice]);
  useEffect(() => {
    document.title = routeLabel(path) + " · Bosona template";
  }, [path]);
  function hover(next: string) {
    if (timeout.current) clearTimeout(timeout.current);
    if (!next) {
      setMenu("");
      return;
    }
    timeout.current = setTimeout(() => setMenu(next), menu ? 65 : 190);
  }
  function show(next: PanelName | null) {
    if (next === "enterprise" || next === "pricing" || next === "library") return go("/" + next);
    hover("");
    setPanel(next);
  }
  function mark(n: number) {
    setPrefs((old) =>
      old.tasks && !old.tasks.includes(n) ? { ...old, tasks: [...old.tasks, n] } : old,
    );
  }
  function go(next = "/", prompt = "") {
    hover("");
    setPanel(null);
    const target = clean(next);
    if (!paths.includes(target)) {
      setNotice("Opening the route directory");
      next = "/routes";
    }
    if (target === "/mcp") mark(1);
    if (next !== clean(here()) + location.search || prompt !== brief)
      history.pushState({ brief: prompt }, "", historyURL(next));
    setUrl(next);
    setBrief(prompt);
    window.scrollTo(0, 0);
  }
  const create: Create = (mode, model = "", prompt = "") => {
    if (mode === "Image" && (!model || model === "Tiny Mango 3")) mark(0);
    if (mode === "Video" && (!model || model === "Driftline 2.6")) mark(2);
    go(screenFor(mode, model), prompt);
  };
  const open: Open = (id, title) => {
    const target = itemPath(id);
    if (target) return go(target);
    setItem({ id, title });
    show("detail");
  };
  function follow(group: string, title?: string) {
    const target = title ? shortcuts[title] : primary[group];
    if (target) go(target);
  }
  const favoriteIds = likes.map((x) => x.id);
  function favorite(id: number, title?: string) {
    const label = title || searchItems.find((x) => x.id === id)?.title || "Community · " + id;
    setPrefs((old) => ({
      ...old,
      likes: old.likes.some((x) => x.id === id)
        ? old.likes.filter((x) => x.id !== id)
        : [{ id, title: label }, ...old.likes],
    }));
    setNotice(favoriteIds.includes(id) ? "Removed from library" : "Saved to library");
  }
  function save(asset: StudioAsset) {
    setPrefs((old) => ({
      ...old,
      assets: [
        asset,
        ...old.assets.filter((x) => x.src !== asset.src || x.prompt !== asset.prompt),
      ].slice(0, 100),
    }));
    setNotice("Saved to library");
  }
  function startDemo() {
    setPrefs((old) => ({ ...old, tasks: old.tasks || [] }));
    show(null);
    if (!scene) create("Image", "Tiny Mango 3");
  }
  const active = current;
  const routeProps = {
    path,
    url,
    go,
    open,
    create,
    prompt: brief,
    assets,
    onSave: save,
    favoriteIds,
    favorite,
    likes,
    removeAsset: (i: number) =>
      setPrefs({ ...prefs, assets: assets.filter((_, idx) => idx !== i) }),
    start: startDemo,
    show,
  };
  const routed = path.startsWith(changelog) ? (
    <ReleaseRoutes {...routeProps} />
  ) : landingPages[path] ? (
    <LandingRoutes {...routeProps} />
  ) : productionPaths.includes(path) ? (
    <ProductionRoutes {...routeProps} />
  ) : toolPaths.includes(path) ? (
    <ToolRoutes {...routeProps} />
  ) : socialPaths.includes(path) ? (
    <CommunityRoutes {...routeProps} />
  ) : learnPaths.includes(path) ? (
    <LearnRoutes {...routeProps} />
  ) : (
    <ProductRoutes {...routeProps} />
  );
  const offer = !!scene && showOffer && !tasks;
  return (
    <div
      className={scene ? "site creating" : "site"}
      data-ready={ready}
      style={{ "--header": offer ? "97px" : "52px" } as CSSProperties}
    >
      {!standalone && (
        <header className="hf-head" onMouseLeave={() => hover("")}>
          {offer && (
            <div className="offer">
              <Tag size={14} fill="currentColor" />{" "}
              <span>Get an additional discount on premium plans after signing up</span>
              <button onClick={() => show("pricing")}>Get your discount</button>
              <button aria-label="Dismiss offer" onClick={() => setShowOffer(false)}>
                <X size={18} />
              </button>
            </div>
          )}
          <div className="topbar">
            <button
              aria-label="Bosona home"
              className="brand"
              onMouseEnter={() => hover("")}
              onClick={() => go()}
            >
              <span className="brand-icon">
                <img alt="" src={base + "/art/mark.svg"} />
              </span>
              <b>Bosona</b>
            </button>
            <nav aria-label="Main navigation">
              {nav.map((name) => (
                <a
                  href={link(primary[name])}
                  key={name}
                  data-nav={name}
                  aria-current={active === name ? "page" : undefined}
                  aria-expanded={menus[name] ? menu === name : undefined}
                  onMouseEnter={() => {
                    if (matchMedia("(hover:hover)").matches) hover(menus[name] ? name : "");
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowDown" && menus[name]) {
                      e.preventDefault();
                      hover("");
                      setMenu(name);
                      requestAnimationFrame(
                        () => document.querySelector<HTMLAnchorElement>(".mega a")?.focus(),
                      );
                    }
                  }}
                  onClick={(e) => followLink(e, primary[name], go)}
                >
                  {t(name)}
                  {name === "Studios" && <em>New</em>}
                </a>
              ))}
              <button
                aria-label="Search"
                className="search-link"
                onClick={() => show("search")}
                onMouseEnter={() => hover("")}
              >
                <Search size={18} strokeWidth={1.6} />
              </button>
            </nav>
            <div className="right-actions" onMouseEnter={() => hover("")}>
              <button
                className="top-btn square language"
                aria-label="Language"
                onClick={() => show("language")}
              >
                <Languages size={17} />
              </button>
              <button className="top-btn enterprise-link" onClick={() => show("enterprise")}>
                <Building2 size={16} />
                {t("Enterprise")}
              </button>
              <button className="top-btn price" onClick={() => show("pricing")}>
                <img alt="" src={base + "/art/tag.svg"} />
                {t("Pricing")}
                <i>43% OFF</i>
              </button>
              {tasks ? (
                <>
                  <button
                    className="top-btn square"
                    aria-label="Library"
                    onClick={() => show("library")}
                  >
                    <Folder size={17} fill="currentColor" />
                  </button>
                  <button
                    aria-label="Demo account"
                    className="avatar"
                    onClick={() => show("start")}
                  >
                    D
                  </button>
                </>
              ) : (
                <button className="primary-top" onClick={() => show("start")}>
                  {startText}
                </button>
              )}
              <button
                className="top-btn square compact"
                aria-label="All tools"
                onClick={() => show("menu")}
              >
                <Menu size={17} />
              </button>
            </div>
          </div>
          {menu && (
            <div
              className="mega-wrap"
              onMouseEnter={() => {
                if (timeout.current) clearTimeout(timeout.current);
              }}
            >
              <div
                className={"mega " + (menu === "Contests" ? "challenges" : "")}
                onBlur={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget)) hover("");
                }}
              >
                {menus[menu].map(([title, id], i) => (
                  <a
                    key={title}
                    href={link(shortcuts[title])}
                    onClick={(e) => followLink(e, shortcuts[title], go)}
                  >
                    <img alt="" src={art(id)} />
                    {menu === "Contests" && (
                      <>
                        <small>{i === 1 ? "Weekly Challenge" : "Contest"}</small>
                        <em>{i === 3 ? "Winners" : "Active"}</em>
                        <strong>{["Sample prize", "Sample credits", "Sample prize", "Sample prize"][i]}</strong>
                      </>
                    )}
                    <b>{title}</b>
                  </a>
                ))}
              </div>
            </div>
          )}
        </header>
      )}
      {menu && <div className="dimmer" onClick={() => hover("")} />}
      {standalone ? (
        <div key={url}>{routed}</div>
      ) : scene ? (
        <Studio
          key={path + brief + scene.model}
          mode={scene.mode}
          initialModel={scene.model}
          initialPrompt={brief}
          onModel={(m) => {
            const next = screenFor(scene.mode, m);
            if (clean(next) === path) {
              history.replaceState({ ...history.state, brief }, "", historyURL(next));
            }
          }}
          samples={samples}
          onClose={() => go()}
          onSave={(asset) => save({ ...asset, mode: scene.mode })}
        />
      ) : (
        <>
          {path === "/" ? (
            <Home
              go={go}
              th={th}
              create={create}
              open={open}
              start={() => show("start")}
              pricing={() => show("pricing")}
              tasks={tasks}
              favoriteIds={favoriteIds}
              onFavorite={favorite}
            />
          ) : (
            <div key={url + brief}>{routed}</div>
          )}
          {!isAgent && (
            <footer className="hf-footer">
              <button onClick={() => go()}>
                <img src={base + "/art/wordmark.svg"} alt="Bosona" />
              </button>
              <span>Unofficial template, not connected to Higgsfield</span>
              <button onClick={() => show("library")}>{t("Library")}</button>
              <button onClick={() => show("language")}>EN / ไทย</button>
              <button onClick={() => show("menu")}>All tools</button>
              <a href="https://higgsfield.ai" rel="noopener noreferrer" target="_blank">
                Layout modelled on Higgsfield <ArrowUpRight size={14} />
              </a>
              <a href={link("/routes/")} onClick={(e) => followLink(e, "/routes", go)}>
                Route directory
              </a>
              <a href={link("/creator-hub/help-center/")}>Help center</a>
              <a href={link("/creator-hub/changelog/")}>What's new</a>
              <a href={link("/about/")}>About</a>
              {Object.entries(policies).map(([href, label]) => (
                <a key={href} href={link(href + "/")}>
                  {label}
                </a>
              ))}
            </footer>
          )}
          <nav className="mobile-tabs" aria-label="Mobile navigation">
            <button className={active === "Home" ? "selected" : ""} onClick={() => go()}>
              <HomeIcon fill="currentColor" />
              {t("Home")}
            </button>
            <button
              className={active === "Community" ? "selected" : ""}
              onClick={() => go("/community")}
            >
              <Users fill="currentColor" />
              {t("Community")}
            </button>
            <button aria-label="Create" onClick={() => show("menu")}>
              <Sparkles fill="currentColor" />
            </button>
            <button onClick={() => show("library")}>
              <Folder fill="currentColor" />
              {t("Library")}
            </button>
            <button onClick={() => go("/profile")}>
              <UserCircle />
              {t("Profile")}
            </button>
          </nav>
        </>
      )}
      {panel && (
        <Panel
          key={panel}
          name={panel}
          show={show}
          item={item}
          likes={likes}
          assets={assets}
          th={th}
          language={(value) => {
            setPrefs({ ...prefs, th: value });
            show(null);
          }}
          create={create}
          open={open}
          favorite={favorite}
          removeAsset={(index) =>
            setPrefs({ ...prefs, assets: assets.filter((_, i) => i !== index) })
          }
          follow={follow}
          navigate={go}
          start={startDemo}
          signedIn={!!tasks}
          leave={() => {
            setPrefs({ ...prefs, tasks: null });
            go();
          }}
        />
      )}
      {notice && !panel && (
        <div role="status" className="notice">
          {notice}
        </div>
      )}
    </div>
  );
}
