"use client";
import { base } from "@/lib/base";
import { useState, useEffect } from "react";
import {
  ArrowUp,
  ArrowUpRight,
  Boxes,
  Check,
  ChevronRight,
  Cpu,
  Folder,
  Gamepad2,
  Grid2x2,
  MessageSquare,
  Plus,
  Plug,
  Rocket,
  Search,
  Trash2,
} from "lucide-react";
import { Jump, useRemember, type ProductProps as Props } from "./RouteUI";
import { agentNav, skills, games, pluginNames, brands, shortcuts } from "@/lib/directory";
import { art } from "@/lib/art";
import { apps } from "@/lib/tools";

const icons = [Plus, Folder, Boxes, Plug, Rocket, Cpu, Grid2x2, Gamepad2];
const machines = [
  ["RTX 6000", "48 GB", "Blender · 3D scenes"],
  ["H100", "80 GB", "Model development"],
  ["H200", "141 GB", "High-resolution video"],
  ["B300", "288 GB", "Large AI workloads"],
] as const;

function Compute({ path, go }: Props) {
  const [computer, select] = useRemember("computers", [] as string[]);
  const [env, setEnv] = useState("Blender");
  const [choice, pick] = useState(0);
  const mine = path === "/gpu/my-computers";
  const title = mine
    ? "My computers & GPUs"
    : path === "/gpu"
      ? "Explore NVIDIA GPUs"
      : "GPUs for inference and rendering";
  return (
    <main className="rt-wrap">
      {path === "/gpu" && (
        <section className="rt-gpu">
          <img src={art(111)} alt="" />
          <div>
            <small>BOSONA GPU</small>
            <h1>Rent a cloud computer with a GPU.</h1>
            <p>Run Blender, Artcraft and your LoRAs</p>
            <div className="rt-row">
              <Jump className="hf-btn" go={go} href="/gpu/all">
                Launch a computer <ArrowUpRight size={16} />
              </Jump>
              <Jump go={go} className="hf-btn glass" href="/mcp?tab=sage">
                Connect Sage MCP
              </Jump>
            </div>
          </div>
        </section>
      )}
      <nav className="rt-tabs">
        {[
          ["Explore", "/gpu"],
          ["All GPUs", "/gpu/all"],
          ["My computers & GPUs", "/gpu/my-computers"],
        ].map(([n, h]) => (
          <Jump go={go} key={h} href={h} current={path === h}>
            {n}
          </Jump>
        ))}
      </nav>
      <div className="rt-split">
        {path === "/gpu" ? (
          <h2>{title}</h2>
        ) : (
          <h1 style={{ fontSize: "clamp(24px,3vw,40px)" }}>{title}</h1>
        )}
        <small>Local simulation · No rental charges</small>
      </div>
      {mine ? (
        computer.length ? (
          <div className="rt-entries">
            {computer.map((c, i) => (
              <div className="rt-machine" key={c}>
                <Cpu />
                <span>
                  <b>{c}</b>
                  <small>Ready · Preview</small>
                </span>
                <button
                  aria-label="Remove computer"
                  onClick={() => select(computer.filter((_, j) => j !== i))}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="rt-blank">
            <Cpu size={54} />
            <h2>No computers yet</h2>
            <Jump href="/gpu/all" go={go} className="hf-btn">
              Explore GPUs
            </Jump>
          </div>
        )
      ) : (
        <>
          <div className="rt-grid rt-machines">
            {machines.map(([name, memory, area], i) => (
              <button key={name} aria-pressed={i === choice} onClick={() => pick(i)}>
                <Cpu size={32} />
                <h2>{name}</h2>
                <b>{memory}</b>
                <small>{area}</small>
                {i === choice && <Check size={16} />}
              </button>
            ))}
          </div>
          <div className="rt-config rt-machine-form">
            <h2>{machines[choice][0]}</h2>
            <div className="rt-tabs">
              {["Blender", "Artcraft", "Python", "Desktop"].map((t) => (
                <button key={t} aria-pressed={t === env} onClick={() => setEnv(t)}>
                  {t}
                </button>
              ))}
            </div>
            <button
              className="hf-btn"
              onClick={() => {
                select([...new Set([...computer, machines[choice][0] + " · " + env])]);
                go("/gpu/my-computers");
              }}
            >
              Launch demo <ArrowUpRight size={16} />
            </button>
          </div>
        </>
      )}
    </main>
  );
}

type Draft = { title: string; kind: string };
type Card = { title: string; description: string; cover: number; href?: string };
const presets: Card[] = skills.map(([title, cover, description]) => ({
  title,
  cover,
  description,
}));
function Agent({ path, prompt, go, show }: Props) {
  const name = agentNav.find((n) => n[1] === path)?.[0] || "New chat";
  const gaming = name === "Games",
    market = name === "Apps",
    home = name === "New chat",
    creation = home || gaming || market,
    projects = name === "Projects",
    deploy = name === "Deploy";
  const [drafts, save] = useRemember<Draft[]>("agent-projects", []);
  const [mine, store] = useRemember<Card[]>("my-skills", []);
  const [text, write] = useState(prompt),
    [project, setProject] = useState<Draft | null>(null);
  const [filter, setFilter] = useState(""),
    [personal, setPersonal] = useState(false);
  const [newSkill, setNewSkill] = useState(false),
    [label, setLabel] = useState(""),
    [desc, setDesc] = useState("");
  const [model, choose] = useState(gaming ? "Game" : market ? "App" : "Auto");
  const [download, setDownload] = useState("");
  const [order, setOrder] = useState(false);
  const hasTabs = gaming || name === "Skills" || market;
  const cards: Card[] = gaming
    ? games.map(([description, cover, title]) => ({ title, cover, description, href: "/playable" }))
    : market
      ? apps.map((a) => ({ ...a, href: a.path }))
      : name === "Connectors"
        ? pluginNames.map((title, i) => ({
            title,
            description: "Open plugin guide",
            cover: brands[i],
            href: shortcuts[title],
          }))
        : personal
          ? mine
          : [...mine, ...presets];
  const shown = cards.filter((c) =>
    (c.title + " " + c.description).toLowerCase().includes(filter.toLowerCase()),
  );
  if (order) shown.sort((a, b) => a.title.localeCompare(b.title));
  const recent = drafts.filter(
    (d) =>
      (!personal || d.kind === (gaming ? "Game" : "App")) &&
      d.title.toLowerCase().includes(filter.toLowerCase()),
  );
  function begin() {
    if (!text.trim()) return;
    const idea = { title: text.trim(), kind: model };
    save([idea, ...drafts.filter((d) => d.title !== idea.title)].slice(0, 30));
    setProject(idea);
    write("");
  }
  function reset() {
    setProject(null);
    write("");
    go("/control-room");
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        e.preventDefault();
        reset();
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  function load(d: Draft) {
    if (!home) go("/control-room", d.title);
    else {
      setProject(d);
      choose(d.kind);
      write("");
      window.scrollTo(0, 0);
    }
  }
  function exportDraft(d: Draft) {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(d, null, 2)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "bosona-project.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setDownload(d.title);
  }
  return (
    <main className="rt-agent">
      <aside>
        <strong>
          <img src={base + "/icon.svg"} alt="" />
          Control Room
        </strong>
        <nav>
          {agentNav.map(([n, h], i) => {
            const Icon = icons[i];
            return (
              <Jump key={n} go={i === 0 ? reset : go} href={h} current={h === path}>
                <Icon size={16} />
                {n}
                {i === 0 && <kbd>Ctrl ↵</kbd>}
              </Jump>
            );
          })}
          <button onClick={() => show("search")}>
            <Search size={16} /> Search <kbd>Ctrl K</kbd>
          </button>
        </nav>
        <section>
          <small>Chats</small>
          {drafts.slice(0, 10).map((d) => (
            <button key={d.title} onClick={() => load(d)}>
              <MessageSquare size={14} />
              <span>{d.title}</span>
            </button>
          ))}
        </section>
        <Jump href="/pricing" go={go}>
          Pricing
          <ArrowUpRight size={16} />
        </Jump>
      </aside>
      <section className="rt-agent-main">
        {creation ? (
          <div className="rt-center">
            {(gaming || market) && (
              <nav className="rt-tabs">
                <Jump go={go} href="/faceless-studio">
                  Faceless Studio
                </Jump>
                <Jump go={go} href="/control-room/gaming" current={gaming}>
                  Games
                </Jump>
                <Jump go={go} href="/control-room/marketplace/apps" current={market}>
                  Apps
                </Jump>
              </nav>
            )}
            {project ? (
              <div className="rt-plan">
                <small>Local project · {project.kind}</small>
                <h2>{project.title}</h2>
                <div className="rt-grid">
                  {(project.kind === "Game"
                    ? [
                        ["Design the setting", "/playable"],
                        ["Build the character", "/character"],
                        ["Create a trailer", "/ai/video"],
                      ]
                    : [
                        ["Create a moodboard", "/moodboard"],
                        ["Frame the scene", "/ai/image"],
                        ["Direct the sequence", "/generate"],
                      ]
                  ).map(([label, href], i) => (
                    <button className="rt-card" key={href} onClick={() => go(href, project.title)}>
                      <img alt="" src={art([237, 295, 80][i])} />
                      <b>
                        {label}
                        <ArrowUpRight size={14} />
                      </b>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <h1>
                {gaming
                  ? "Build your own game in minutes"
                  : market
                    ? "Build your own app"
                    : "What are we creating?"}
              </h1>
            )}
            <div className="rt-compose">
              <textarea
                aria-label="Describe your project"
                placeholder="Describe your idea or ask anything..."
                value={text}
                onChange={(e) => write(e.target.value)}
                onKeyDown={(e) => {
                  if (
                    e.key === "Enter" &&
                    !e.shiftKey &&
                    !e.ctrlKey &&
                    !e.metaKey &&
                    !e.nativeEvent.isComposing
                  ) {
                    e.preventDefault();
                    begin();
                  }
                }}
              />
              <div className="rt-row">
                <button aria-label="Add skill" onClick={() => go("/control-room/skills")}>
                  <Plus size={19} />
                </button>
                <select
                  aria-label="Project type"
                  value={model}
                  onChange={(e) => choose(e.target.value)}
                >
                  {["Auto", "Image", "Video", "Game", "App"].map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
                <button disabled={!text.trim()} aria-label="Create project" onClick={begin}>
                  <ArrowUp size={20} />
                </button>
              </div>
            </div>
            <small>
              Also in{" "}
              <Jump go={go} href="/mcp?tab=parley">
                Parley
              </Jump>{" "}
              and{" "}
              <Jump go={go} href="/mcp?tab=sage">
                Sage MCP
              </Jump>
            </small>
          </div>
        ) : (
          <h1>{name}</h1>
        )}
        {!home && (
          <div className="rt-split">
            <nav className="rt-tabs">
              {hasTabs && (
                <>
                  <button aria-pressed={!personal} onClick={() => setPersonal(false)}>
                    Explore
                  </button>
                  <button aria-pressed={personal} onClick={() => setPersonal(true)}>
                    My {name.toLowerCase()}
                  </button>
                </>
              )}
              {name === "Skills" && (
                <button onClick={() => setNewSkill(!newSkill)}>
                  <Plus size={14} />
                  Create new
                </button>
              )}
            </nav>
            <label className="rt-search">
              <Search size={16} />
              <input
                aria-label="Search collection"
                placeholder="Search"
                type="search"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              />
            </label>
          </div>
        )}
        {newSkill && (
          <form
            className="rt-config"
            onSubmit={(e) => {
              e.preventDefault();
              store([{ title: label.trim(), cover: 318, description: desc.trim() }, ...mine]);
              setLabel("");
              setDesc("");
              setPersonal(true);
              setNewSkill(false);
              setFilter("");
            }}
          >
            <input
              required
              placeholder="Skill name"
              aria-label="Skill name"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
            />
            <textarea
              required
              aria-label="Skill instructions"
              placeholder="What does this skill do?"
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
            />
            <button disabled={!label.trim() || !desc.trim()} className="hf-btn">
              Save skill
            </button>
          </form>
        )}
        {projects || deploy || (personal && (gaming || market)) ? (
          <>
            <p>
              {deploy
                ? "Download a project brief as JSON. Files stay on your device."
                : "Project briefs saved on this device."}
            </p>
            {!recent.length ? (
              <div className="rt-blank">
                <Folder size={38} />
                <p>No matching projects</p>
                <button className="hf-btn" onClick={reset}>
                  New chat
                </button>
              </div>
            ) : (
              recent.map((d) => (
                <div className="rt-draft" key={d.title}>
                  <button onClick={() => (deploy ? exportDraft(d) : load(d))}>
                    {d.title}
                    <small>
                      {deploy ? (download === d.title ? "Downloaded" : "Export JSON") : d.kind}
                    </small>
                  </button>
                  <button
                    aria-label="Delete project"
                    onClick={() => save(drafts.filter((x) => x !== d))}
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))
            )}
          </>
        ) : (
          <>
            <div className="rt-split">
              <h2>
                {home
                  ? "Skills"
                  : gaming
                    ? "Hot Right Now"
                    : name === "Connectors"
                      ? "Creative tools"
                      : personal
                        ? "My skills"
                        : market
                          ? "Agentic apps"
                          : "Community"}
              </h2>
              {home ? (
                <Jump go={go} href="/control-room/skills">
                  All skills <ChevronRight size={14} />
                </Jump>
              ) : (
                <button onClick={() => setOrder(!order)}>{order ? "A–Z" : "Relevance"}</button>
              )}
            </div>
            {!shown.length && <p>No matching items</p>}
            <div className="rt-grid">
              {shown
                .slice(0, home ? 4 : shown.length)
                .map(({ title, cover, description, href }, i) => (
                  <button
                    className="rt-card"
                    key={title + i}
                    onClick={() =>
                      go(
                        href || "/control-room",
                        gaming ? title + " · " + description : description,
                      )
                    }
                  >
                    <img loading="lazy" alt="" src={art(cover)} />
                    <b>
                      {title}
                      <ArrowUpRight size={15} />
                    </b>
                    <small>{description}</small>
                  </button>
                ))}
            </div>
          </>
        )}
      </section>
    </main>
  );
}
export default function AgentRoutes(props: Props) {
  return props.path.startsWith("/gpu") ? <Compute {...props} /> : <Agent {...props} />;
}
