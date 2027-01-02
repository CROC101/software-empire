"use client";
import { link } from "@/lib/base";
import { titles as articleHeadings } from "@/lib/learn-titles";

import { useState, useEffect, type ReactNode } from "react";
import {
  ArrowRight,
  ArrowLeft,
  ArrowUpRight,
  ChevronRight,
  Search,
  Heart,
  Check,
  CircleCheck,
  GraduationCap,
  BookOpen,
  Box,
  Monitor,
  Wallet,
  User,
  Users,
  LifeBuoy,
  Clapperboard,
  Blocks,
  Coins,
  CreditCard,
  Briefcase,
  Undo2,
  X,
  Sparkles,
} from "lucide-react";
import { course, lessons, guideNames, stories, sentence, questions, helpRoot } from "@/lib/learn";
import { blogs, type Create } from "@/lib/content";
import { art } from "@/lib/art";
import "./learn-routes.css";

type Props = {
  path: string;
  go: (path: string) => void;
  create: Create;
  favorite: (id: number, title?: string) => void;
  favoriteIds: number[];
};
type Go = Props["go"];
function Jump({
  to,
  go,
  children,
  active,
  className,
}: {
  to: string;
  go: Go;
  children: ReactNode;
  active?: boolean;
  className?: string;
}) {
  return (
    <a
      href={link(to)}
      aria-current={active ? "page" : undefined}
      className={className}
      onClick={(e) => {
        if (e.ctrlKey || e.shiftKey || e.metaKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        go(to);
      }}
    >
      {children}
    </a>
  );
}

const examples: [string, number, number, string, string][] = [
  [
    "Video",
    237,
    272,
    "A person on a city street",
    "Night tracking shot, neon shop signs reflected on wet pavement. The rider turns to look back.",
  ],
  [
    "Locations",
    239,
    318,
    "View of a city",
    "A quiet rooftop at blue hour. Distant windows soften into gold circles behind a lone figure.",
  ],
  [
    "Characters",
    6,
    191,
    "Portrait of a woman",
    "Tight portrait, dark hair, a band of red light cutting across her eyes. She looks straight into the lens.",
  ],
  [
    "Product",
    168,
    5,
    "A pair of sunglasses",
    "Low-angle fashion shot, glossy red glasses against a cloudless sky, hard midday light.",
  ],
];
const courseKey = "hf-academy-lessons";
const lessonLink = (slug: string) => course + "/" + slug;
const pad = (n: number) => String(n).padStart(2, "0");
function Academy({ path, go }: Props) {
  const [done, setDone] = useState<string[]>([]);
  const [tab, setTab] = useState(0);
  const [stored, setStored] = useState(true);
  useEffect(() => {
    try {
      const parsed = JSON.parse(localStorage.getItem(courseKey) || "[]");
      if (Array.isArray(parsed))
        setDone(lessons.map(([slug]) => slug).filter((id) => parsed.includes(id)));
    } catch {
      setStored(false);
    }
  }, []);
  function complete(id: string) {
    const updated = done.includes(id) ? done.filter((i) => i !== id) : [...done, id];
    setDone(updated);
    try {
      localStorage.setItem(courseKey, JSON.stringify(updated));
      setStored(true);
    } catch {
      setStored(false);
    }
  }
  const index = lessons.findIndex(([id]) => path === lessonLink(id));
  const next = lessons.find(([id]) => !done.includes(id)) || lessons[0];
  const [slug, title, img, task, tool] = lessons[Math.max(index, 0)];
  const [, before, after, start, result] = examples[tab];
  const list = (
    <section className="ln-lessons">
      <div className="ln-row">
        <h2>Course content</h2>
        <span>
          {done.length} / {lessons.length} complete
        </span>
      </div>
      <progress max={lessons.length} value={done.length} aria-label="Lessons completed" />
      {lessons.map(([id, label, poster], i) => (
        <Jump key={id} go={go} to={lessonLink(id)} active={index === i}>
          <span>{pad(i + 1)}</span>
          <img src={art(poster)} alt="" loading="lazy" />
          <strong>{label}</strong>
          {done.includes(id) ? (
            <CircleCheck color="var(--lime)" aria-label="Completed" size={18} />
          ) : (
            <ChevronRight size={16} />
          )}
        </Jump>
      ))}
    </section>
  );
  if (path === "/academy")
    return (
      <div className="ln-academy">
        <section className="ln-cover">
          <img src={art(318)} alt="" />
          <div>
            <span className="ln-chip">
              <GraduationCap size={17} />
              Academy
            </span>
            <h1>
              Learn AI video
              <br />
              from zero.
            </h1>
            <p>
              Make your first short scene in seven practical lessons and take a field guide into
              your next project.
            </p>
            <Jump to={course} go={go} className="hf-btn">
              {done.length ? "Continue learning" : "Start for free"}
              <ArrowRight size={17} />
            </Jump>
            <small>Beginner level　·　Self-paced　·　Practice projects</small>
          </div>
        </section>
        <section className="ln-compare">
          <h2>What you’ll make.</h2>
          <p>Watch how framing, light and movement change a scene.</p>
          <div className="ln-tabs">
            {examples.map(([name], n) => (
              <button key={name} aria-pressed={tab === n} onClick={() => setTab(n)}>
                {name}
              </button>
            ))}
          </div>
          <div className="ln-takes">
            {[before, after].map((id, i) => (
              <figure key={id}>
                <img src={art(id)} loading="lazy" alt="" />
                <figcaption>
                  <strong>{i ? "After" : "Before"} the course</strong>
                  {i ? result : start}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
        <div className="ln-overview">
          <div>
            <GraduationCap size={34} />
            <h2>
              AI Creation
              <br />
              First Steps
            </h2>
            <p>
              Work on one brief from the first idea through the final shot. Save your progress on
              this device.
            </p>
            <Jump go={go} to={course} className="hf-btn white">
              Explore the course
              <ArrowRight size={16} />
            </Jump>
          </div>
          {list}
        </div>
      </div>
    );
  return (
    <div className="ln-course">
      <nav className="ln-crumbs">
        <Jump go={go} to="/academy">
          Academy
        </Jump>
        <ChevronRight size={15} />
        <Jump go={go} to={course}>
          AI Creation
        </Jump>
        {index >= 0 && (
          <>
            <ChevronRight size={15} />
            Lesson {index + 1}
          </>
        )}
      </nav>
      <div className="ln-class">
        <article>
          <figure>
            <img src={art(index < 0 ? 272 : img)} alt="" />
            <figcaption>
              <Clapperboard size={18} />
              {index < 0 ? "Bosona Academy" : "Lesson " + pad(index + 1)}
            </figcaption>
          </figure>
          {index < 0 ? (
            <>
              <h1>
                AI Creation<span> / </span>First Steps
              </h1>
              <p>
                Start with a single shot. Write a brief, choose your camera position, direct a
                subject and assemble a sequence. Each lesson comes with a short exercise you can try
                in the workspace.
              </p>
              <div className="ln-actions">
                <Jump go={go} to={lessonLink(next[0])} className="hf-btn">
                  {done.length === lessons.length
                    ? "Review lessons"
                    : done.length
                      ? "Continue learning"
                      : "Start course"}
                  <ArrowRight size={16} />
                </Jump>
                <span>Free　·　Beginner</span>
              </div>
            </>
          ) : (
            <>
              <h1>{title}</h1>
              <h3>Practice brief</h3>
              <p>{task}</p>
              <div className="ln-actions">
                <Jump go={go} to={tool} className="hf-btn white">
                  Open workspace <ArrowUpRight size={16} />
                </Jump>
                <button
                  onClick={() => complete(slug)}
                  aria-pressed={done.includes(slug)}
                  className="hf-btn"
                >
                  {done.includes(slug) ? "Completed" : "Mark complete"}
                  <Check size={16} />
                </button>
              </div>
              <small>
                {stored
                  ? "Progress is saved on this device."
                  : "Browser storage is unavailable. Progress lasts until you leave this page."}
              </small>
              <div className="ln-links">
                <Jump go={go} to={index ? lessonLink(lessons[index - 1][0]) : course}>
                  <ArrowLeft size={16} />
                  {index ? "Previous" : "Overview"}
                </Jump>
                <Jump
                  go={go}
                  to={index + 1 < lessons.length ? lessonLink(lessons[index + 1][0]) : course}
                >
                  {index + 1 < lessons.length ? "Next lesson" : "Back to course"}
                  <ArrowRight size={16} />
                </Jump>
              </div>
            </>
          )}
        </article>
        {list}
      </div>
    </div>
  );
}

type Article = {
  path: string;
  title: string;
  id: number;
  kind: string;
  text: string;
  mode: Parameters<Create>[0];
  prompt: string;
};
const briefs = [
  "Coach on the sideline, hand raised above a running track. Hold a clean profile and keep the camera fixed as the runners pass.",
  "A stone guardian emerges from the mist. A low camera glides backward as it raises its head toward the morning light.",
  "A red umbrella opens in a crowded station. Cut to rain gathering on its edge. The traveler beneath it recognizes someone across the platform.",
  "A paper boat drifts down a gutter after the rain. End on a child lifting it from a puddle at the other end of the street.",
  "Break a ten-second spot for a reusable water bottle into three shots. Plan one alternate for the closing product shot.",
  "A cyclist banks into a tight corner, leans upright and brakes gently. The loose hem of a jacket settles a moment later.",
  "Street-level portrait of a florist closing a shop at dusk. One warm fluorescent strip illuminates a bundle of violet flowers.",
  "Small amber bottle standing on frosted glass, broad white reflection on its left shoulder, dark green velvet backdrop.",
  "Open with a wrinkled shirt, cut to a steamer moving over the sleeve, end on a crisp cuff. Keep the right third clear for type.",
  "Layer a slow servo motor, a brief metal click and a distant hangar echo. Leave two beats of silence after the click.",
  "Low tracking shot beside a black coupe with a white racing stripe, crossing a wet intersection from left to right.",
  "Two rivals pause on opposite sides of a snow-covered bridge. Footprints converge, snow lifts into the air, and the camera holds.",
  "Sketch a one-button game about jumping puddles. Describe the idle pose, takeoff, landing, and how the background scrolls.",
  "Create a three-shot brief for a ceramic cup on a studio table. Keep the window to the left and vary only the focal length.",
  "Full-length character study, oversized ochre coat, high collar, brushed steel clasp. Show front and side views on neutral gray.",
  "Reveal a city block one window at a time after sundown. A slow push ends on the last apartment still in darkness.",
  "A single red scarf lifts off an empty station bench and crosses a wide locked frame. The train passes behind it.",
];
const articles: Article[] = [
  ...stories.map(
    ([slug, title, id, kind, text], i): Article => ({
      path: "/blog/" + slug,
      title: articleHeadings["/blog/" + slug] || title,
      id,
      kind,
      text,
      mode: i === 4 ? "Agentic" : i === 6 || i === 7 ? "Image" : "Video",
      prompt: briefs[i],
    }),
  ),
  ...blogs.map(({ id, title, text, mode }, i) => ({
    path: "/guides/" + guideNames[i],
    title,
    id,
    kind: "MCP Guides",
    text,
    mode,
    prompt: briefs[stories.length + i],
  })),
];
function StoryGrid({ items, go }: { items: Article[]; go: Go }) {
  return (
    <div className="ln-posts">
      {items.map((a) => (
        <Jump go={go} to={a.path} key={a.path}>
          <figure>
            <img src={art(a.id)} alt="" loading="lazy" />
          </figure>
          <small>
            {a.kind}
            <ArrowUpRight size={15} />
          </small>
          <h3>{a.title}</h3>
        </Jump>
      ))}
    </div>
  );
}
function Find({
  query,
  onChange,
  label,
}: {
  query: string;
  onChange: (query: string) => void;
  label: string;
}) {
  return (
    <div className="ln-find" role="search">
      <Search size={18} />
      <input
        aria-label={label}
        placeholder={label}
        value={query}
        onChange={(e) => onChange(e.target.value)}
      />
      {query && (
        <button type="button" aria-label="Clear search" onClick={() => onChange("")}>
          <X size={16} />
        </button>
      )}
    </div>
  );
}
const matches = (item: string, query: string) =>
  query
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .every((s) => item.toLowerCase().includes(s));
function Blog({ path, go, create, favoriteIds, favorite }: Props) {
  const [query, setQuery] = useState("");
  const [feature, setFeature] = useState(0);
  const current = articles.find((a) => a.path === path);
  if (current) {
    const { id, kind, title, text, mode, prompt } = current;
    const back = kind === "MCP Guides" ? "/guides" : "/blog/" + kind.toLowerCase();
    const saved = favoriteIds.includes(id);
    return (
      <div className="ln-reading">
        <article>
          <Jump go={go} to={back} className="ln-back">
            <ArrowLeft size={16} />
            {kind}
          </Jump>
          <h1>{title}</h1>
          <div className="ln-row">
            <span>Bosona Studio　·　Creative notes</span>
            <button aria-pressed={saved} onClick={() => favorite(id, title)}>
              <Heart size={17} fill={saved ? "currentColor" : "none"} />
              {saved ? "Saved" : "Save"}
            </button>
          </div>
          <img src={art(id)} alt="" />
          <section>
            <p>{text}</p>
            <h2>Try this brief</h2>
            <div className="ln-prompt">
              <p>{prompt}</p>
              <button className="hf-btn" onClick={() => create(mode, "", prompt)}>
                Try in {mode === "Agentic" ? "Control Room" : mode} <ArrowUpRight size={17} />
              </button>
            </div>
          </section>
        </article>
        <h2>Keep reading</h2>
        <StoryGrid
          go={go}
          items={articles.filter((a) => a !== current && a.kind === kind).slice(0, 3)}
        />
      </div>
    );
  }
  const lead = articles[feature];
  const tabs = [
    ["/blog", "All"],
    ["/blog/guides", "Guides"],
    ["/blog/editorials", "Editorials"],
    ["/guides", "MCP Guides"],
  ];
  const filter = tabs.find((t) => t[0] === path)?.[1] || "All";
  const visible = articles.filter(
    (a) =>
      (filter === "All" || a.kind === filter) &&
      matches([a.title, a.text, a.kind].join(" "), query),
  );
  const grouped = filter === "All" && !query.trim();
  return (
    <div className="ln-blog">
      <Jump className="ln-chip" go={go} to="/creator-hub">
        <BookOpen size={16} />
        Creator Hub
      </Jump>
      <h1>
        {filter === "All" ? (
          <>
            Guides, breakdowns, news
            <br />
            <span>From first prompt to final cut</span>
          </>
        ) : (
          filter
        )}
      </h1>
      {grouped && (
        <section className="ln-lead">
          <Jump go={go} to={lead.path}>
            <img src={art(lead.id)} alt="" />
            <div>
              <span className="ln-chip">{lead.kind}</span>
              <h2>{lead.title}</h2>
              <span className="hf-btn white">
                Read now <ArrowRight size={16} />
              </span>
            </div>
          </Jump>
          <div className="ln-pager">
            <button aria-label="Previous story" onClick={() => setFeature((feature + 2) % 3)}>
              <ArrowLeft size={18} />
            </button>
            {feature + 1} / 3
            <button aria-label="Next story" onClick={() => setFeature((feature + 1) % 3)}>
              <ArrowRight size={18} />
            </button>
          </div>
        </section>
      )}
      <div className="ln-controls">
        <nav className="ln-tabs">
          {tabs.map(([to, name]) => (
            <Jump key={to} go={go} to={to} active={to === path}>
              {name}
            </Jump>
          ))}
        </nav>
        <Find query={query} onChange={setQuery} label="Search articles" />
      </div>
      {grouped ? (
        tabs.slice(1).map(([to, name]) => (
          <section key={to}>
            <div className="ln-row">
              <h2>{name}</h2>
              <Jump to={to} go={go}>
                View all <ArrowRight size={15} />
              </Jump>
            </div>
            <StoryGrid go={go} items={visible.filter((a) => a.kind === name).slice(0, 6)} />
          </section>
        ))
      ) : (
        <StoryGrid go={go} items={visible} />
      )}
      {!visible.length && (
        <p role="status" className="ln-empty">
          No matching articles. Try a model name or tool.
        </p>
      )}
    </div>
  );
}

type Note = [string, string];
const groups: Record<string, [typeof Search, string, string]> = {
  "getting-started": [
    BookOpen,
    "Begin with a still frame, describe the main subject, then choose a format. The local workspace uses sample images so you can explore the controls.",
    "/academy",
  ],
  plans: [
    Wallet,
    "Compare the example plans using the billing switch. The original service lists current prices, plan changes and renewal dates for your account.",
    "/pricing",
  ],
  credits: [
    Coins,
    "The generation controls show sample costs. Exploring this workspace does not use credits on your account.",
    "/pricing",
  ],
  billing: [
    CreditCard,
    "The plan cards here are a preview. Connect your own billing provider to show receipts and payment status.",
    "/pricing",
  ],
  refunds: [
    Undo2,
    "There is no subscription behind this template. Connect your own billing provider before you offer refunds.",
    "/pricing",
  ],
  integrations: [
    Blocks,
    "Choose your editor from the integrations list to preview how the connection fits into a project. No editor is connected in this template.",
    "/plugins",
  ],
  troubleshooting: [
    LifeBuoy,
    "Save a copy of your prompt. Check for an error message, then note the model, settings and approximate time before contacting the support team.",
    "/library",
  ],
  tools: [
    Monitor,
    "Start with the kind of output you want. Browse the available apps for an example, then open a preset to adjust it.",
    "/apps",
  ],
  "ai-models": [
    Box,
    "Try the same prompt with two models. Compare the framing, fine details and how closely each matches the brief. The local previews use existing samples.",
    "/arena",
  ],
  account: [
    User,
    "The local profile only controls this browser. Add your own sign-in service for account recovery and privacy requests.",
    "/profile",
  ],
  business: [
    Briefcase,
    "The workspace includes a team preview. Add your own contact form for partnerships and contracts.",
    "/enterprise",
  ],
  community: [
    Users,
    "Explore creator profiles, shots and project pages. You can keep a local collection with the heart control.",
    "/community",
  ],
};
const toolNotes: Note[] = [
  [
    "Browse samples by task. Use the image editor for a single frame and Cinema Studio for a sequence of shots.",
    "/explore",
  ],
  [
    "Start with a framing reference. Describe the subject and camera movement, then use the shot controls to compare variations.",
    "/generate",
  ],
  [
    "Choose Mirage from the model selector. Start with a short action and one clear camera direction.",
    "/ai/video?model=mirage",
  ],
  [
    "Choose a campaign example and frame the product clearly. Write a single benefit and keep space free for the final message.",
    "/marketing-studio",
  ],
  [
    "Write a brief with a goal and the kind of output you need. Explore a skill or open a project to organize the next steps.",
    "/control-room",
  ],
  [
    "Apps are starting points for specific edits. Browse the gallery by category, then open an example to try its controls.",
    "/apps",
  ],
  [
    "For a layered image edit in this preview, open the editor, choose an image and make one change at a time.",
    "/layers",
  ],
  [
    "Pick a reference and plan a consistent look before moving your character between scenes.",
    "/ai-influencer-studio",
  ],
  [
    "Start with a sharp reference. Choose the scale, then check textures around hair, fabric and text in the preview.",
    "/upscale",
  ],
  [
    "Explore the anime workspace for a related example.",
    "/anime-studio",
  ],
  [
    "Plan a sequence of illustrated panels. Use the related anime examples here as a starting point.",
    "/anime-studio",
  ],
  [
    "Write an opening conflict and one visible reaction. Choose an example, then adjust your scene brief.",
    "/short-drama",
  ],
  [
    "Gather your preferred takes and plan the cut order. Choose the closest example in the editing workspace.",
    "/editing-room",
  ],
  [
    "Choose a format for your ad. Show a problem, introduce the product and end on its result.",
    "/ads-studio",
  ],
  [
    "Pick a short vertical format and introduce the subject in the first frame. Keep essential text near the center.",
    "/shorts-studio",
  ],
  [
    "Build the brief around narration. Choose a visual for each phrase so the story stays clear without a presenter.",
    "/faceless-studio",
  ],
  [
    "Use the audio preview to test short phrases.",
    "/audio",
  ],
  [
    "Choose an animation reference, define the character silhouette and describe one clear action per shot.",
    "/anime-studio",
  ],
];
const modelLinks = [
  "/arena",
  "/audio",
  "/ai/image?model=echo",
  "/character",
  "/generate",
  "/ai/video?model=driftline_2_6",
  "/ai/video?model=comet_4_5",
  "/ai/image?model=tiny-mango-3",
  "/ai/image",
  "/generate",
  "/ai/video?model=orrin_2_5",
  "/ai/video?model=happy_tidal",
  "/ai/image?model=quill-2",
  "/ai/video?model=lyra_video_2_0",
];
const tips: Record<string, Note> = {
  "what-is-bosona": [
    "Bosona brings image, video and audio tools into a creative workspace. Explore a project or follow a short exercise in the Academy.",
    "/academy",
  ],
  "how-do-i-create-my-first-generation": [
    "Choose a model, write a short description and set an aspect ratio. Generate a sample, then look in the library to find it again.",
    "/ai/image",
  ],
  "how-do-i-write-a-good-prompt": [
    "Name a subject, add one action and describe the light or framing. Try “A bicycle courier waits at dusk, close portrait under a warm street lamp.”",
    "/blog/guides",
  ],
  "what-is-the-bosona-api": [
    "An API lets software send a creative brief to a service. Explore the example request here. Use the live documentation for supported parameters.",
    "/api",
  ],
  "what-is-bosona-mcp": [
    "MCP connects creative tools to compatible assistants. Browse the supported clients in the integration preview.",
    "/mcp",
  ],
  "how-do-i-set-up-my-profile": [
    "Open the profile preview to personalize this device. Public creator profiles are separate from your local demo.",
    "/profile",
  ],
  "how-do-projects-work": [
    "Projects collect related shots under a single brief. Open a project and explore the creator’s other work.",
    "/community/projects",
  ],
  "how-do-contests-work": [
    "Browse the contest list, open a brief and inspect the sample entries. The dates and prizes are placeholders.",
    "/community/contests",
  ],
};
const topics = Object.keys(questions);
const questionPath = (topic: string, id = "") => helpRoot + "/" + topic + (id ? "/" + id : "");
const allQuestions = topics.flatMap((topic) =>
  questions[topic].map((id, index) => ({
    topic,
    id,
    index,
    path: questionPath(topic, id),
  })),
);
const popular = [0, 44, 3, 45, 62, 48];
function helpNote(topic: string, id: string, index: number): Note {
  if (tips[id]) return tips[id];
  if (topic === "tools") return toolNotes[index];
  if (topic === "ai-models" && index > 0) {
    const view = modelLinks[index];
    return [
      view.startsWith("/ai/video")
        ? "Choose your model in Video. Describe a single action, specify a camera move and set the framing before previewing."
        : view.startsWith("/ai/image")
          ? "Open the image workspace. Start with the subject, composition and lighting. Compare two variations by changing only one detail."
          : "Explore the related workspace below. Refer to the live guide for controls and features specific to this model.",
      view,
    ];
  }
  return [groups[topic][1], groups[topic][2]];
}
function Help({ path, go }: Props) {
  const [query, setQuery] = useState("");
  const [ask, setAsk] = useState(false);
  const [topic = "", slug = ""] = path.slice(helpRoot.length + 1).split("/");
  const selected = allQuestions.find((q) => path === q.path);
  const filtered = allQuestions.filter((q) =>
    matches(
      sentence(q.topic) + " " + sentence(q.id) + " " + (articleHeadings[q.path] || ""),
      query,
    ),
  );
  const results = ask
    ? allQuestions
        .map((q) => ({
          q,
          score: query
            .toLowerCase()
            .split(/\W+/)
            .filter(
              (s) =>
                s.length > 2 &&
                ![
                  "how",
                  "the",
                  "can",
                  "what",
                  "with",
                  "use",
                  "are",
                  "for",
                  "does",
                  "and",
                  "bosona",
                ].includes(s) &&
                q.id.includes(s),
            ).length,
        }))
        .filter((item) => item.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 4)
        .map((item) => item.q)
    : filtered;
  function rows(items: typeof allQuestions) {
    return (
      <div className="ln-rows">
        {items.map((q) => (
          <Jump go={go} to={q.path} key={q.path}>
            <BookOpen size={17} />
            <span>{articleHeadings[q.path] || sentence(q.id)}</span>
            <ChevronRight size={16} />
          </Jump>
        ))}
      </div>
    );
  }
  const note = selected && helpNote(topic, slug, selected.index);
  return (
    <div className={"ln-help" + (topic ? " ln-sub" : "")}>
      <section className="ln-help-head">
        <Jump to="/creator-hub" go={go} className="ln-chip">
          <BookOpen size={15} />
          Creator Hub
        </Jump>
        {!topic && <h1>How can we help?</h1>}
        <div className="ln-search">
          <Find query={query} onChange={setQuery} label="Search billing, models, account..." />
          <div className="ln-tabs">
            <button aria-pressed={!ask} onClick={() => setAsk(false)}>
              <Search size={15} />
              Search
            </button>
            <button aria-pressed={ask} onClick={() => setAsk(true)}>
              <Sparkles size={15} />
              Ask AI
            </button>
          </div>
        </div>
        {ask && <small>Preview mode uses keyword matching in the local help index.</small>}
      </section>
      {query.trim() ? (
        <section className="ln-results">
          <h2>
            {ask ? "Suggested reading" : "Search results"} <span>({results.length})</span>
          </h2>
          {ask && results[0] && (
            <p>{helpNote(results[0].topic, results[0].id, results[0].index)[0]}</p>
          )}
          {results.length ? (
            rows(results)
          ) : (
            <div className="ln-empty">
              <p>Try a tool name or a shorter phrase.</p>
              <button className="hf-btn glass" onClick={() => setQuery("")}>
                Clear search
              </button>
            </div>
          )}
        </section>
      ) : topic ? (
        <div className="ln-article">
          <aside>
            {topics.map((key) => {
              const Icon = groups[key][0];
              return (
                <Jump key={key} to={questionPath(key)} go={go} active={key === topic}>
                  <Icon size={16} />
                  {sentence(key)}
                </Jump>
              );
            })}
          </aside>
          <section>
            <nav className="ln-crumbs">
              <Jump go={go} to={helpRoot}>
                Help Center
              </Jump>
              <ChevronRight size={14} />
              <Jump go={go} to={questionPath(topic)}>
                {sentence(topic)}
              </Jump>
            </nav>
            <h1>{articleHeadings[path] || sentence(slug || topic)}</h1>
            {note && (
              <>
                <p>{note[0]}</p>
                <div className="ln-actions">
                  <Jump className="hf-btn white" to={note[1]} go={go}>
                    Explore locally
                    <ArrowRight size={16} />
                  </Jump>
                  <a
                    target="_blank"
                    rel="noopener noreferrer"
                    href="https://higgsfield.ai"
                  >
                    Layout modelled on Higgsfield
                    <ArrowUpRight size={16} />
                  </a>
                </div>
                <h2>Related questions</h2>
              </>
            )}
            {rows(allQuestions.filter((q) => q.topic === topic && q.id !== slug))}
          </section>
        </div>
      ) : (
        <>
          <section>
            <div className="ln-row">
              <h2>Popular topics</h2>
              <Jump go={go} to="/blog">
                Blog
                <ArrowRight size={16} />
              </Jump>
            </div>
            <div className="ln-popular">
              {popular.map((index) => {
                const q = allQuestions[index];
                return (
                  <Jump go={go} to={q.path} key={q.path}>
                    <small>
                      {sentence(q.topic)}
                      <ArrowUpRight size={16} />
                    </small>
                    <h3>{articleHeadings[q.path] || sentence(q.id)}</h3>
                    <p>{helpNote(q.topic, q.id, q.index)[0]}</p>
                  </Jump>
                );
              })}
            </div>
          </section>
          <section>
            <h2>All categories</h2>
            <div className="ln-topics">
              {topics.map((key) => {
                const Icon = groups[key][0];
                return (
                  <Jump key={key} go={go} to={questionPath(key)}>
                    <Icon size={21} />
                    <div>
                      <strong>{sentence(key)}</strong>
                      <small>{questions[key].length} articles</small>
                    </div>
                    <ChevronRight size={17} />
                  </Jump>
                );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
}

export default function LearnRoutes(props: Props) {
  return (
    <main className="hf-learn">
      {props.path.startsWith("/academy") ? (
        <Academy {...props} />
      ) : props.path.startsWith("/creator-hub") ? (
        <Help {...props} />
      ) : (
        <Blog {...props} />
      )}
    </main>
  );
}
