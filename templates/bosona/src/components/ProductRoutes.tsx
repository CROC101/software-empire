"use client";
import { base, link } from "@/lib/base";
import { titles as productHeadings } from "@/lib/social-titles";

import { useState } from "react";
import {
  ArrowUpRight,
  Check,
  ChevronRight,
  Clipboard,
  Download,
  Folder,
  Heart,
  Layers,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { art } from "@/lib/art";
import { menus } from "@/lib/content";
import { shortcuts, pluginNames, brands } from "@/lib/directory";
import { historyURL, paths, routeGroup, routeLabel } from "@/lib/routes";
import { apps, effects } from "@/lib/tools";
import { socialProjects } from "@/lib/social";
import dynamic from "next/dynamic";
import "./routes.css";

import { Jump, type ProductProps as Props } from "./RouteUI";
const BusinessRoutes = dynamic(() => import("./BusinessRoutes"));
const AgentRoutes = dynamic(() => import("./AgentRoutes"));
const ArenaRoutes = dynamic(() => import("./ArenaRoutes"));
const catalogue = paths.map((href) => ({ href, title: routeLabel(href), group: routeGroup(href) }));
const groups = ["All", ...new Set(catalogue.map((p) => p.group))];
const covers = new Map<string, number>([
  ...Object.values(menus)
    .flat()
    .map(([label, id]) => [shortcuts[label], id] as [string, number]),
  ...[...apps, ...effects].map((a) => [a.path, a.cover] as [string, number]),
  ...socialProjects.map((p) => [p.path, p.id] as [string, number]),
]);
function Directory({ url, path, go }: Props) {
  const params = new URLSearchParams(url.split("?")[1]);
  const [q, setQ] = useState(params.get("q") || ""),
    [group, setGroup] = useState(params.get("group") || "All");
  const terms = q.trim().toLowerCase().split(/\s+/);
  const filtered = catalogue.filter((p) =>
    terms.every((t) => (p.href + " " + p.title + " " + p.group).toLowerCase().includes(t)),
  );
  const shown = filtered.filter((p) => group === "All" || group === p.group);
  function update(next: string, cat: string) {
    setQ(next);
    setGroup(cat);
    const qs = new URLSearchParams();
    if (next) qs.set("q", next);
    if (cat !== "All") qs.set("group", cat);
    history.replaceState(history.state, "", historyURL(path + (qs.size ? "?" + qs : "")));
  }
  return (
    <main className="rt-wrap">
      <header className="rt-dirhead">
        <section>
          <small>Bosona &nbsp; / &nbsp; {paths.length} pages</small>
          <h1>{path === "/routes" ? "All routes" : "Search"}</h1>
        </section>
        <label className="rt-search">
          <Search size={19} />
          <input
            type="search"
            aria-label="Find a page"
            placeholder="Search tools, titles or paths"
            value={q}
            onChange={(e) => update(e.target.value, group)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && shown[0]) go(shown[0].href);
            }}
          />
        </label>
      </header>
      <nav className="rt-tabs" aria-label="Route categories">
        {groups.map((g) => (
          <button key={g} aria-pressed={group === g} onClick={() => update(q, g)}>
            {g}{" "}
            <small>
              {g === "All" ? filtered.length : filtered.filter((p) => p.group === g).length}
            </small>
          </button>
        ))}
      </nav>
      {!shown.length && (
        <div className="rt-blank">
          <p>No matching pages</p>
          <button className="hf-btn" onClick={() => update("", "All")}>
            Clear filters
          </button>
        </div>
      )}
      {groups.slice(1).map((g) => {
        const list = shown.filter((x) => x.group === g);
        if (!list.length) return null;
        return (
          <section key={g} className="rt-block">
            <h2>
              {g} <small>{list.length}</small>
            </h2>
            <div className="rt-entries">
              {list.map(({ href, title }) => (
                <Jump key={href} go={go} href={href}>
                  {covers.has(href) ? (
                    <img alt="" loading="lazy" src={art(covers.get(href)!)} />
                  ) : (
                    <span className="rt-tile">
                      <Layers size={19} />
                    </span>
                  )}
                  <span>
                    <b>{title}</b>
                    <small>{href}</small>
                  </span>
                  <ArrowUpRight size={17} />
                </Jump>
              ))}
            </div>
          </section>
        );
      })}
    </main>
  );
}
function Explore({ go }: Props) {
  return (
    <main className="rt-wrap">
      <div className="rt-split">
        <h1>Explore</h1>
        <Jump go={go} href="/routes" className="hf-btn glass">
          All routes <ArrowUpRight size={16} />
        </Jump>
      </div>
      {Object.entries(menus).map(([key, list]) => (
        <section key={key} className="rt-block">
          <h2>{key}</h2>
          <div className="rt-grid">
            {list.map(([title, id]) => (
              <Jump key={title} go={go} href={shortcuts[title]} className="rt-card">
                <img alt="" src={art(id)} loading="lazy" />
                <b>
                  {title}
                  <ArrowUpRight size={17} />
                </b>
              </Jump>
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}
function Library({ assets, likes, path, go, removeAsset, open, create, favorite }: Props) {
  const fav = path.endsWith("/favorites");
  const [removing, setRemoving] = useState(-1);
  const [query, setQuery] = useState("");
  const items = fav
    ? likes.map((item) => ({ ...item, src: art(item.id), asset: null }))
    : assets.map((asset, i) => ({ id: i, asset, src: asset.src, title: asset.title }));
  const results = items.filter((x) =>
    (x.title + " " + (x.asset?.prompt || "") + " " + (x.asset?.model || ""))
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  return (
    <main className="rt-wrap">
      <div className="rt-dirhead">
        <h1>Library</h1>
        <label className="rt-search">
          <Search size={17} />
          <input
            type="search"
            aria-label="Find a saved item"
            placeholder="Search your library"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      </div>
      <nav className="rt-tabs">
        <Jump go={go} href="/library" current={!fav}>
          <Folder size={15} /> Assets {assets.length}
        </Jump>
        <Jump go={go} href="/library/favorites" current={fav}>
          <Heart size={15} /> Favorites {likes.length}
        </Jump>
      </nav>
      {results.length === 0 ? (
        <div className="rt-blank">
          <div className="rt-stack">
            {[210, 295, 237].map((i) => (
              <img alt="" key={i} src={art(i)} />
            ))}
          </div>
          <h2>
            {query ? "No results" : fav ? "Save the shots you love" : "Your creations go here"}
          </h2>
          <p>
            {query
              ? "Try a different search."
              : fav
                ? "Use the heart on a project to find it here."
                : "Save a preview in the studio to keep it on this device."}
          </p>
          {query ? (
            <button className="hf-btn white" onClick={() => setQuery("")}>
              Clear search
            </button>
          ) : (
            <button className="hf-btn" onClick={() => go(fav ? "/community" : "/ai/image")}>
              {fav ? "Explore projects" : "Create image"} <ArrowUpRight size={17} />
            </button>
          )}
        </div>
      ) : (
        <div className="rt-grid">
          {results.map(({ id, asset, title, src }) => (
            <article className="rt-saved" key={id}>
              <button
                className="rt-card"
                onClick={() =>
                  asset ? create(asset.mode || "Image", asset.model, asset.prompt) : open(id, title)
                }
              >
                <img alt="" src={src} />
                <b>{title}</b>
              </button>
              <div className="rt-row">
                {asset ? (
                  <>
                    <small>{asset.model}</small>
                    <a download href={link(src)} aria-label="Download">
                      <Download size={16} />
                    </a>
                    {removing === id ? (
                      <>
                        <button
                          onClick={() => {
                            removeAsset(id);
                            setRemoving(-1);
                          }}
                        >
                          Remove
                        </button>
                        <button aria-label="Cancel" onClick={() => setRemoving(-1)}>
                          <X size={16} />
                        </button>
                      </>
                    ) : (
                      <button aria-label="Delete" onClick={() => setRemoving(id)}>
                        <Trash2 size={16} />
                      </button>
                    )}
                  </>
                ) : (
                  <button onClick={() => favorite(id, title)}>
                    <Heart size={16} fill="currentColor" /> Unsave
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
function Connectors({ path, url, go, create }: Props) {
  const mcp = path === "/mcp",
    api = path === "/api",
    index = pluginNames.findIndex((n) => shortcuts[n] === path);
  const plugin = pluginNames[index],
    target = new URLSearchParams(url.split("?")[1]).get("tab") === "sage" ? "Sage" : "Parley";
  const [selected, choose] = useState(0),
    [copied, copy] = useState(false);
  const [task, setTask] = useState("Image");
  const [subject, setSubject] = useState(
    "A night drive through downtown, reflections in the wet asphalt, anamorphic lens",
  );
  const sample = api
    ? JSON.stringify({ output: task.toLowerCase(), prompt: subject }, null, 2)
    : target === "Sage"
      ? "https://mcp.example.com/mcp"
      : "@Bosona " + subject;
  const steps = mcp
    ? target === "Sage"
      ? [
          "Open Sage’s connector settings",
          "Use the Bosona connector address",
          "Connect from your Sage account",
        ]
      : [
          "Find Bosona in Parley plugins",
          "Choose the Bosona integration",
          "Mention @Bosona in your chat",
        ]
    : api
      ? ["Choose Image or Video", "Enter a prompt", "Preview the request in the studio"]
      : [
          "Open " + (plugin || "your creative app"),
          "Find Bosona in the plugin directory",
          "Choose your canvas and describe a shot",
        ];
  const images = api
    ? [237, 318, 80]
    : mcp
      ? [target === "Sage" ? 252 : 254, 295, 80]
      : [brands[index] || 289, 237, 295];
  return (
    <main className="rt-wrap rt-connect">
      <nav className="rt-tabs">
        {[
          ["MCP", "/mcp"],
          ["Plugins", "/plugins"],
          ["API", "/api"],
        ].map(([n, h]) => (
          <Jump key={h} href={h} go={go} current={path.startsWith(h)}>
            {n}
          </Jump>
        ))}
      </nav>
      <h1>
        {api
          ? "Bosona API"
          : mcp
            ? "Generate images & videos inside " + target
            : plugin
              ? productHeadings[path] || "Bosona is now inside " + plugin.replace(/^Workbench /, "")
              : "Bosona plugins"}
      </h1>
      {mcp ? (
        <nav className="rt-tabs">
          {["Parley", "Sage"].map((n) => (
            <Jump key={n} href={"/mcp?tab=" + n.toLowerCase()} go={go} current={target === n}>
              <img alt="" src={base + "/art/" + (n === "Sage" ? "sage" : "parley") + ".svg"} />
              {n}
            </Jump>
          ))}
        </nav>
      ) : !api ? (
        <nav className="rt-tabs">
          {pluginNames.map((n) => (
            <Jump key={n} href={shortcuts[n]} current={plugin === n} go={go}>
              {n}
            </Jump>
          ))}
        </nav>
      ) : null}
      <div className="rt-workbench">
        <div className="rt-frame">
          <img src={art(images[selected])} alt="" />
          <span>
            {plugin || (api ? "API playground" : mcp ? target : "Plugins")} &nbsp; / &nbsp; Preview
          </span>
        </div>
        <section className="rt-config">
          <h2>{api ? "Request preview" : mcp ? "How to connect?" : "Get started"}</h2>
          {steps.map((line, i) => (
            <button key={line} aria-pressed={selected === i} onClick={() => choose(i)}>
              <small>0{i + 1}</small>
              {line}
              <ChevronRight size={14} />
            </button>
          ))}
          <div className="rt-tabs">
            {["Image", "Video"].map((t) => (
              <button key={t} aria-pressed={task === t} onClick={() => setTask(t)}>
                {t}
              </button>
            ))}
          </div>
          <textarea
            aria-label="Prompt"
            value={subject}
            onChange={(e) => {
              setSubject(e.target.value);
              copy(false);
            }}
          />
          {(mcp || api) && (
            <button
              className="rt-copy"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(sample);
                  copy(true);
                } catch {
                  copy(false);
                }
              }}
            >
              <code>{sample}</code>
              {copied ? <Check size={16} /> : <Clipboard size={16} />}
            </button>
          )}
          <button
            disabled={!subject.trim()}
            className="hf-btn"
            onClick={() => create(task === "Image" ? "Image" : "Video", "", subject)}
          >
            Try in studio <ArrowUpRight size={16} />
          </button>
          <small>Local preview · No service connected</small>
        </section>
      </div>
      <div className="rt-block">
        <h2>Explore integrations</h2>
        <div className="rt-grid">
          {pluginNames.map((n, i) => (
            <Jump key={n} href={shortcuts[n]} go={go} className="rt-card">
              <img src={art(brands[i])} alt="" />
              <b>
                {n}
                <ArrowUpRight size={16} />
              </b>
            </Jump>
          ))}
        </div>
      </div>
    </main>
  );
}
export default function ProductRoutes(props: Props) {
  const { path } = props;
  if (path === "/routes" || path === "/search") return <Directory {...props} />;
  if (path === "/explore") return <Explore {...props} />;
  if (path.startsWith("/library")) return <Library {...props} />;
  if (path.startsWith("/control-room") || path.startsWith("/gpu"))
    return <AgentRoutes {...props} />;
  if (path.startsWith("/arena")) return <ArenaRoutes {...props} />;
  if (path === "/api" || path.startsWith("/plugins") || path === "/mcp")
    return <Connectors {...props} />;
  return <BusinessRoutes {...props} />;
}
